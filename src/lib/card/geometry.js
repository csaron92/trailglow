/**
 * Fitting a route into a rectangle on the card.
 *
 * The card uses a plain equirectangular projection with a cos(latitude)
 * correction rather than true Web Mercator. Over a single activity the
 * difference is invisible, and it keeps the track, the OSM tile backdrop and
 * the fade mask all agreeing on where a coordinate lands.
 */

/** Fraction of the region the route fills, leaving a margin around it. */
const INSET = 0.9;

/**
 * @typedef {object} Region
 * @property {number} x
 * @property {number} y
 * @property {number} width
 * @property {number} height
 */

/**
 * Work out where a route's coordinates land inside `region`.
 *
 * @param {Array<{lat: number, lng: number}>} points
 * @param {Region} region
 */
export function fitTrackToRegion(points, region) {
  let minLat = Infinity,
    maxLat = -Infinity,
    minLng = Infinity,
    maxLng = -Infinity;
  for (const p of points) {
    if (p.lat < minLat) minLat = p.lat;
    if (p.lat > maxLat) maxLat = p.lat;
    if (p.lng < minLng) minLng = p.lng;
    if (p.lng > maxLng) maxLng = p.lng;
  }

  // A route that never turns would otherwise divide by zero.
  const latRange = maxLat - minLat || 0.001;
  const lngRange = maxLng - minLng || 0.001;
  const midLat = (minLat + maxLat) / 2;
  const midLng = (minLng + maxLng) / 2;

  const cosLat = Math.cos((midLat * Math.PI) / 180);
  const geoWidth = lngRange * cosLat;
  const geoHeight = latRange;

  // Letterbox: fit to whichever axis runs out first.
  const trackAspect = geoWidth / geoHeight;
  const regionAspect = region.width / region.height;
  const drawWidth =
    trackAspect > regionAspect
      ? region.width * INSET
      : region.height * INSET * trackAspect;
  const drawHeight =
    trackAspect > regionAspect
      ? (region.width * INSET) / trackAspect
      : region.height * INSET;

  const offsetX = region.x + (region.width - drawWidth) / 2;
  const offsetY = region.y + (region.height - drawHeight) / 2;

  return {
    drawWidth,
    drawHeight,

    /**
     * Project a coordinate to canvas pixels.
     * @param {number} lat
     * @param {number} lng
     */
    project(lat, lng) {
      return {
        x: offsetX + (((lng - minLng) * cosLat) / geoWidth) * drawWidth,
        y: offsetY + drawHeight - ((lat - minLat) / geoHeight) * drawHeight,
      };
    },

    /**
     * The geographic box the *whole* region covers, not just the part the
     * route occupies. The tile backdrop needs this to know how much map to
     * fetch so the imagery extends past the route to the region's edges.
     */
    get regionBounds() {
      const width = (region.width / drawWidth) * lngRange;
      const height = (region.height / drawHeight) * latRange;
      return {
        minLng: midLng - width / 2,
        maxLng: midLng + width / 2,
        minLat: midLat - height / 2,
        maxLat: midLat + height / 2,
        width,
        height,
      };
    },
  };
}
