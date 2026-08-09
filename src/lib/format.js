/** Display formatting for the numbers shown on videos and cards. */

/**
 * Elapsed time as `mm:ss`, or `hh:mm:ss` once past an hour.
 * @param {number} ms
 */
export function formatTime(ms) {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h >= 1 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/**
 * Distance with unit, dropping precision as the number grows.
 * @param {number} meters
 */
export function formatDistance(meters) {
  if (meters < 1000) return `${Math.round(meters)} m`;
  const km = meters / 1000;
  if (km < 10) return `${km.toFixed(2)} km`;
  return `${km.toFixed(1)} km`;
}

/**
 * @param {number} meters
 */
export function formatElevation(meters) {
  return `${Math.round(meters)} m`;
}

/**
 * A duration as `m:ss`, with minutes running past 60 rather than rolling over
 * into hours — split columns line up better that way.
 * @param {number} seconds
 */
export function formatSplit(seconds) {
  if (!isFinite(seconds) || seconds <= 0) return "--:--";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Pace as `m:ss`. Returns `--:--` for the implausible values you get from
 * GPS noise at a standstill.
 * @param {number} secPerKm
 */
export function formatPace(secPerKm) {
  if (secPerKm > 3600) return "--:--";
  return formatSplit(secPerKm);
}
