/** Palettes and fonts offered in the UI. */

export const TRAIL_COLORS = [
  { name: "Cyan", value: "#00d4ff" },
  { name: "Lime", value: "#a3e635" },
  { name: "Magenta", value: "#e040fb" },
  { name: "Orange", value: "#ff9100" },
  { name: "Red", value: "#ff1744" },
  { name: "Yellow", value: "#ffea00" },
  { name: "Spring", value: "#00e676" },
  { name: "Pink", value: "#ff4081" },
];

/** Card background gradients, top to bottom. */
export const BG_PRESETS = [
  { name: "Night Run", stops: ["#0f0c29", "#302b63", "#24243e"] },
  { name: "Lava", stops: ["#200122", "#6f0000"] },
  { name: "Deep Ocean", stops: ["#1a1a2e", "#0f3460"] },
  { name: "Forest", stops: ["#0f2027", "#203a43", "#2c5364"] },
  { name: "Dark Sunset", stops: ["#2c1654", "#6a0572", "#c0392b"] },
  { name: "Midnight", stops: ["#000000", "#1c1c2e"] },
  { name: "Charcoal", stops: ["#1c1c2c", "#2d2d3d"] },
  { name: "Pure Black", stops: ["#000000", "#000000"] },
];

/**
 * Heading fonts for the image card. `display` is the short label shown on the
 * picker button; all of these are loaded from Google Fonts in `+page.svelte`,
 * so adding one here means adding it to that stylesheet URL too.
 */
export const HEADING_FONTS = [
  { name: "Oswald", display: "Oswald", weight: 700 },
  { name: "Bebas Neue", display: "Bebas Neue", weight: 400 },
  { name: "Barlow Condensed", display: "Barlow", weight: 900 },
  { name: "Russo One", display: "Russo One", weight: 400 },
  { name: "Anton", display: "Anton", weight: 400 },
  { name: "Black Han Sans", display: "Black Han", weight: 400 },
];
