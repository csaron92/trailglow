/**
 * The chase camera.
 *
 * Three things happen in sequence: a zoom from the full-route overview down to
 * the runner, a steady follow from behind, and a zoom back out to a bird's-eye
 * view of the whole route. `step()` returns the pose for one frame; all of the
 * smoothing state stays in here.
 */

/** Pitch held for the whole replay, levelling off during the final zoom-out. */
const PITCH = 60;

/** Fraction of the replay spent zooming from the overview down to the runner. */
export const ZOOM_IN_FRACTION = 0.15;

/** How far ahead to look when deciding whether the route is a loop, in metres. */
const LOOKAHEAD_M = 400;

/** Per-frame ceiling on camera rotation, in degrees. Keeps turns from snapping. */
const MAX_TURN_PER_FRAME = 0.8;

/** How aggressively the camera chases the runner's heading and position. */
const BEARING_SMOOTHING = 0.03;
const POSITION_SMOOTHING = 0.08;

/**
 * @param {ReturnType<import('../track.js').createTrack>} track
 * @param {object} options
 * @param {number} options.followZoom   Zoom held while following.
 * @param {number} options.overviewZoom Zoom the replay opens on.
 * @param {number} options.birdsEyeZoom Zoom the replay closes on, at pitch 0.
 * @param {number} options.replayFrames Frames spent replaying the route.
 * @param {number} options.zoomOutFrames Frames spent zooming out afterwards.
 */
export function createFollowCamera(track, options) {
  const start = track.points[0];
  let lng = start.lng;
  let lat = start.lat;
  let bearing = 0;

  return {
    /**
     * Advance one frame and return the camera pose to apply.
     *
     * @param {number} frame Frame number, 1-based.
     * @param {number} routeFraction How far along the route the runner is, 0–1.
     * @param {{lat: number, lng: number}} position The runner's position.
     */
    step(frame, routeFraction, position) {
      if (frame <= options.replayFrames) {
        chase(routeFraction, position);
        return {
          center: [lng, lat],
          zoom: zoomForFraction(routeFraction),
          pitch: PITCH,
          bearing,
        };
      }
      return zoomOutPose(frame);
    },
  };

  /** Ease the camera toward the runner's position and heading. */
  function chase(routeFraction, position) {
    const dx = position.lng - lng;
    const dy = position.lat - lat;

    if (Math.abs(dx) > 1e-8 || Math.abs(dy) > 1e-8) {
      const target = (Math.atan2(dx, dy) * 180) / Math.PI; // degrees, 0 = north

      let diff = target - bearing;
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      diff = clamp(
        diff * BEARING_SMOOTHING,
        -MAX_TURN_PER_FRAME,
        MAX_TURN_PER_FRAME,
      );

      bearing += diff * loopSuppression(routeFraction, position);
    }

    lng += (position.lng - lng) * POSITION_SMOOTHING;
    lat += (position.lat - lat) * POSITION_SMOOTHING;
  }

  /**
   * How much of the requested rotation to actually apply, 0–1.
   *
   * On a track workout or any tight loop the heading swings through a full
   * circle every lap, and following it makes the video unwatchable. Comparing
   * distance travelled against net displacement over the next 400 m detects
   * that: a straight road scores ~1 and a closed loop scores ~0, so the camera
   * holds its angle through laps and still turns on point-to-point routes.
   */
  function loopSuppression(routeFraction, position) {
    const current = routeFraction * track.totalDistance;
    const ahead = Math.min(track.totalDistance, current + LOOKAHEAD_M);
    const pathDistance = ahead - current;
    if (pathDistance <= 10) return 1;

    const aheadPos = track.positionAt(ahead / track.totalDistance);
    const netDx = aheadPos.lng - position.lng;
    const netDy = aheadPos.lat - position.lat;
    // Rough metres per degree — only the ratio matters, so this need not be exact.
    const netDisplacement = Math.sqrt(netDx * netDx + netDy * netDy) * 111_000;

    const straightness = netDisplacement / pathDistance;
    return clamp((straightness - 0.15) / 0.55, 0, 1);
  }

  /** Overview zoom for the opening seconds, follow zoom from then on. */
  function zoomForFraction(routeFraction) {
    if (routeFraction >= ZOOM_IN_FRACTION) return options.followZoom;
    const t = routeFraction / ZOOM_IN_FRACTION;
    const eased = t * (2 - t); // ease-out
    return (
      options.overviewZoom + (options.followZoom - options.overviewZoom) * eased
    );
  }

  /** Pull back to a level, north-up view of the whole route. */
  function zoomOutPose(frame) {
    const t = (frame - options.replayFrames) / options.zoomOutFrames;
    const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic

    let bearingDiff = -bearing;
    if (bearingDiff > 180) bearingDiff -= 360;
    if (bearingDiff < -180) bearingDiff += 360;

    const [centerLng, centerLat] = track.center;
    return {
      center: [
        lng + (centerLng - lng) * eased,
        lat + (centerLat - lat) * eased,
      ],
      zoom:
        options.followZoom +
        (options.birdsEyeZoom - options.followZoom) * eased,
      pitch: PITCH * (1 - eased),
      bearing: bearing + bearingDiff * eased,
    };
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
