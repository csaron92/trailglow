/**
 * Which stats the replay overlay shows, and in what order.
 *
 * Shared so the live HTML overlay and the canvas overlay burned into the
 * recording always agree — they are two renderings of one list.
 */

/**
 * @param {{time: boolean, distance: boolean, elevGain: boolean, pace: boolean}} toggles
 * @param {{time: string, distance: string, elevGain: string, pace: string, paceLabel: string}} values
 * @returns {Array<{key: string, label: string, value: string, suffix?: string}>}
 */
export function overlayStats(toggles, values) {
  const stats = [];
  if (toggles.time) {
    stats.push({ key: "time", label: "Time", value: values.time });
  }
  if (toggles.distance) {
    stats.push({ key: "distance", label: "Distance", value: values.distance });
  }
  if (toggles.elevGain) {
    stats.push({
      key: "elevGain",
      label: "Elev. Gain",
      value: values.elevGain,
    });
  }
  if (toggles.pace) {
    stats.push({
      key: "pace",
      label: values.paceLabel,
      value: values.pace,
      suffix: " /km",
    });
  }
  return stats;
}

/** Placeholder values shown before the replay has run. */
export const PLACEHOLDER_VALUES = {
  time: "00:00",
  distance: "0.00 km",
  elevGain: "0 m",
  pace: "--:--",
  paceLabel: "Pace",
};
