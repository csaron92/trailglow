/**
 * GPX parsing. Deliberately dumb: this turns XML into a flat array of points
 * and nothing else. Everything derived from those points — distance, pace,
 * splits, stats — lives in `track.js`.
 */

/**
 * @typedef {object} TrackPoint
 * @property {number} lat
 * @property {number} lng
 * @property {number} ele        Elevation in metres, 0 when absent.
 * @property {string} time       ISO timestamp, empty string when absent.
 * @property {number|null} hr    Heart rate in bpm.
 * @property {number|null} cad   Cadence, normalised to steps/min.
 */

/**
 * Parse a GPX document into track points and their bounding box.
 *
 * @param {string} gpxString Raw GPX XML.
 * @returns {{ points: TrackPoint[], bounds: {minLat: number, maxLat: number, minLng: number, maxLng: number} }}
 * @throws {Error} If the document contains no track points.
 */
export function parseGPX(gpxString) {
  const doc = new DOMParser().parseFromString(gpxString, "application/xml");

  const trkpts = doc.querySelectorAll("trkpt");
  if (trkpts.length === 0) {
    throw new Error("No track points found in GPX file");
  }

  const points = [];
  let minLat = Infinity,
    maxLat = -Infinity;
  let minLng = Infinity,
    maxLng = -Infinity;

  trkpts.forEach((pt) => {
    const lat = parseFloat(pt.getAttribute("lat"));
    const lng = parseFloat(pt.getAttribute("lon"));
    const eleNode = pt.querySelector("ele");
    const timeNode = pt.querySelector("time");

    points.push({
      lat,
      lng,
      ele: eleNode ? parseFloat(eleNode.textContent) : 0,
      time: timeNode ? timeNode.textContent : "",
      ...parseExtensions(pt.querySelector("extensions")),
    });

    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  });

  return { points, bounds: { minLat, maxLat, minLng, maxLng } };
}

/**
 * Pull heart rate and cadence out of a `<extensions>` node.
 *
 * Vendors disagree on namespaces here (Garmin's `ns3:`, Strava's re-exports,
 * Suunto's own schema), so we match on local names and take the first value
 * we find rather than trying to support each schema by name.
 *
 * @param {Element|null} extNode
 * @returns {{hr: number|null, cad: number|null}}
 */
function parseExtensions(extNode) {
  let hr = null;
  let cad = null;
  if (!extNode) return { hr, cad };

  for (const tag of extNode.querySelectorAll("*")) {
    const local = tag.localName.toLowerCase();
    if (local === "hr" && hr === null) {
      const v = parseFloat(tag.textContent);
      if (!isNaN(v)) hr = v;
    } else if ((local === "cad" || local === "cadence") && cad === null) {
      const v = parseFloat(tag.textContent);
      // Garmin (and most devices) record cadence as strides/min for one foot.
      // Running cadence is ~150–180 spm total, so raw values ~75–90 need ×2.
      // Cycle cadence is ~80–100 rpm (one foot), which should NOT be doubled.
      // Heuristic: if the raw value is under 120, assume single-foot and double it.
      if (!isNaN(v)) cad = v < 120 ? v * 2 : v;
    }
  }
  return { hr, cad };
}
