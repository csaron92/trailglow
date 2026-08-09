/**
 * The activity model.
 *
 * Both the video replay and the image card need to answer the same question
 * over and over: "at this point along the route, what is the position / clock
 * / elevation gain / pace?" A `Track` precomputes the cumulative series once
 * and answers all of those by fraction of total distance, so callers never
 * touch the parallel arrays or repeat the segment lookup.
 */

/**
 * @typedef {object} TrackStats
 * @property {number} totalKm
 * @property {number} totalTimeMs
 * @property {number|null} avgSecPerKm
 * @property {number|null} avgHR
 * @property {number|null} maxHR
 * @property {number|null} avgCad
 * @property {number|null} totalElevGain
 * @property {number|null} avgSpeedKmh
 */

const EARTH_RADIUS_M = 6371000;

/** Half-width of the window used to read instantaneous pace, in metres. */
const PACE_WINDOW_HALF_M = 100;

/**
 * Build a track from parsed GPX output.
 *
 * @param {import('./gpx.js').TrackPoint[]} points
 * @param {{minLat: number, maxLat: number, minLng: number, maxLng: number}} bounds
 */
export function createTrack(points, bounds) {
  const distances = cumulativeDistances(points);
  const elapsed = elapsedTimes(points);
  const elevGains = cumulativeElevGain(points);

  const totalDistance = distances[distances.length - 1];
  const totalTime = elapsed[elapsed.length - 1];

  /**
   * Locate the segment containing `fraction` of the total distance.
   *
   * Returns the index of the segment's end point and how far into that
   * segment the target lies, so every `…At()` method below is a one-line
   * lerp between `i - 1` and `i`.
   *
   * @param {number} fraction 0–1
   * @returns {{i: number, t: number}}
   */
  function locate(fraction) {
    const target = fraction * totalDistance;
    // First index in [1, n-1] whose cumulative distance reaches the target.
    let lo = 1;
    let hi = distances.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (distances[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    const i = lo;
    const segLen = distances[i] - distances[i - 1];
    const t = segLen > 0 ? (target - distances[i - 1]) / segLen : 0;
    return { i, t };
  }

  /** Lerp any per-point series at `fraction`. */
  function sample(series, fraction) {
    const { i, t } = locate(fraction);
    return series[i - 1] + t * (series[i] - series[i - 1]);
  }

  return {
    points,
    bounds,
    distances,
    elapsed,
    totalDistance,
    totalTime,

    /** Geographic centre of the bounding box, as `[lng, lat]`. */
    get center() {
      return [
        (bounds.minLng + bounds.maxLng) / 2,
        (bounds.minLat + bounds.maxLat) / 2,
      ];
    },

    /** Bounding box in the `[[w, s], [e, n]]` form MapLibre expects. */
    get boundingBox() {
      return [
        [bounds.minLng, bounds.minLat],
        [bounds.maxLng, bounds.maxLat],
      ];
    },

    /**
     * Interpolated position at `fraction` along the route.
     * @param {number} fraction 0–1
     * @returns {{lat: number, lng: number, ele: number}}
     */
    positionAt(fraction) {
      const { i, t } = locate(fraction);
      const a = points[i - 1];
      const b = points[i];
      return {
        lat: a.lat + t * (b.lat - a.lat),
        lng: a.lng + t * (b.lng - a.lng),
        ele: a.ele + t * (b.ele - a.ele),
      };
    },

    /** Milliseconds elapsed since the start, at `fraction`. */
    timeAt(fraction) {
      if (elapsed.length === 0) return 0;
      return sample(elapsed, fraction);
    },

    /** Cumulative metres climbed, at `fraction`. */
    elevGainAt(fraction) {
      if (elevGains.length === 0) return 0;
      return sample(elevGains, fraction);
    },

    /**
     * Instantaneous pace in seconds per kilometre, averaged over a ~200 m
     * window so it does not jitter with every GPS sample. Returns 0 when the
     * track has no timestamps or the window is too short to be meaningful.
     */
    paceAt(fraction) {
      if (elapsed.length < 2) return 0;
      const current = fraction * totalDistance;
      const before = Math.max(0, current - PACE_WINDOW_HALF_M);
      const after = Math.min(totalDistance, current + PACE_WINDOW_HALF_M);
      const dtMs =
        sample(elapsed, after / totalDistance) -
        sample(elapsed, before / totalDistance);
      const dM = after - before;
      if (dM < 1 || dtMs <= 0) return 0;
      return dtMs / 1000 / (dM / 1000);
    },

    /**
     * Every completed interval along the route, with the position of the
     * milestone so the map can pin it.
     *
     * `seconds` and `secPerKm` are null when the interval has no measurable
     * duration — GPX exports without timestamps still get their markers, just
     * without split times printed next to them.
     *
     * @param {number} intervalKm Kilometres per split (1 for runs, 5 for rides).
     * @returns {Array<{km: number, seconds: number|null, secPerKm: number|null, distance: number, position: {lat: number, lng: number, ele: number}}>}
     */
    splits(intervalKm = 1) {
      const out = [];
      if (totalDistance <= 0) return out;
      const count = Math.floor(totalDistance / 1000 / intervalKm);
      let previousMs = 0;
      for (let n = 1; n <= count; n++) {
        const distance = n * intervalKm * 1000;
        const fraction = distance / totalDistance;
        const elapsedMs = this.timeAt(fraction);
        const splitMs = elapsedMs - previousMs;
        previousMs = elapsedMs;
        const timed = splitMs > 0;
        out.push({
          km: n * intervalKm,
          seconds: timed ? splitMs / 1000 : null,
          secPerKm: timed ? splitMs / 1000 / intervalKm : null,
          distance,
          position: this.positionAt(fraction),
        });
      }
      return out;
    },

    /**
     * Whole-activity summary. Fields the GPX has no data for are null, and
     * the UI hides those stats rather than showing zeroes.
     * @returns {TrackStats}
     */
    get stats() {
      const totalKm = totalDistance / 1000;
      const hr = series(points, "hr");
      const cad = series(points, "cad");
      return {
        totalKm,
        totalTimeMs: totalTime,
        avgSecPerKm:
          totalTime > 0 && totalDistance > 0
            ? totalTime / 1000 / totalKm
            : null,
        avgHR: hr.length >= 2 ? Math.round(mean(hr)) : null,
        maxHR: hr.length >= 2 ? Math.round(Math.max(...hr)) : null,
        avgCad: cad.length >= 2 ? Math.round(mean(cad)) : null,
        totalElevGain: elevGains.length
          ? elevGains[elevGains.length - 1]
          : null,
        avgSpeedKmh:
          totalTime > 0 && totalDistance > 0
            ? totalKm / (totalTime / 1000 / 3600)
            : null,
      };
    },
  };
}

/** Cumulative distance in metres at each point. */
function cumulativeDistances(points) {
  const out = [0];
  for (let i = 1; i < points.length; i++) {
    out.push(out[i - 1] + haversine(points[i - 1], points[i]));
  }
  return out;
}

/** Milliseconds since the first point, 0 for every point if untimed. */
function elapsedTimes(points) {
  const start = points[0]?.time ? new Date(points[0].time).getTime() : 0;
  return points.map((p) => (p.time ? new Date(p.time).getTime() - start : 0));
}

/** Cumulative elevation gain, counting only the climbs. */
function cumulativeElevGain(points) {
  const out = [0];
  for (let i = 1; i < points.length; i++) {
    const delta = points[i].ele - points[i - 1].ele;
    out.push(out[i - 1] + (delta > 0 ? delta : 0));
  }
  return out;
}

/** Great-circle distance between two points, in metres. */
function haversine(a, b) {
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Non-null, non-NaN values of one point field. */
function series(points, key) {
  return points.map((p) => p[key]).filter((v) => v != null && !isNaN(v));
}

function mean(values) {
  return values.reduce((a, b) => a + b, 0) / values.length;
}
