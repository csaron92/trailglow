/**
 * The shareable image card.
 *
 * One render function drives both the on-screen preview and the 1080px export,
 * scaling every dimension from a 1080-wide reference so what you see is what
 * downloads. Layout is four stacked bands: header, route, stats, footer.
 */
import { site } from "../config.js";
import { formatTime, formatPace, formatSplit } from "../format.js";
import { BG_PRESETS } from "../theme.js";
import { drawMapBackdrop } from "./backdrop.js";
import { drawSplitsList } from "./splits-list.js";
import { drawStatsGrid } from "./stats-grid.js";
import { drawTrackPath } from "./track-path.js";

/** Export dimensions. Previews are the same shapes, smaller. */
export const CARD_SIZES = {
  portrait: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
};

export const PREVIEW_SIZES = {
  portrait: { width: 270, height: 480 },
  square: { width: 360, height: 360 },
};

/** All dimensions below are in reference pixels, multiplied by `scale`. */
const REFERENCE_WIDTH = 1080;
const PAD = 80;
const FOOTER_HEIGHT = 80;
const HEADER_HEIGHT = { portrait: 240, square: 160 };
const STATS_HEIGHT = { portrait: 520, square: 240 };
const TITLE_SIZE = { portrait: 80, square: 60 };
const TITLE_TOP = { portrait: 56, square: 44 };
const SUBTITLE_SIZE = 26;

/**
 * @typedef {object} CardOptions
 * @property {"portrait"|"square"} format
 * @property {string} runName
 * @property {string} font          Heading font family.
 * @property {number} bgIndex       Index into BG_PRESETS.
 * @property {string} accent        Route and unit colour.
 * @property {boolean} showTrack
 * @property {boolean} showMap      Draw the OSM tile backdrop.
 * @property {Record<string, boolean>} show Which stats to include.
 * @property {ReturnType<import('../track.js').createTrack>} track
 */

/**
 * Paint a card onto `canvas`, which must already be sized.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {CardOptions} options
 */
export async function renderCard(canvas, options) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const { width: W, height: H } = canvas;
  const scale = W / REFERENCE_WIDTH;
  const portrait = options.format === "portrait";
  const px = (n) => Math.round(n * scale);

  const { track } = options;
  const stats = track.stats;
  const headerH = px(HEADER_HEIGHT[options.format]);
  const statsH = px(STATS_HEIGHT[options.format]);
  const footerH = px(FOOTER_HEIGHT);
  const pad = px(PAD);

  const routeRegion = {
    x: pad,
    y: headerH,
    width: W - pad * 2,
    height: H - headerH - statsH - footerH,
  };

  ctx.clearRect(0, 0, W, H);
  drawBackground(ctx, W, H, BG_PRESETS[options.bgIndex]);

  if (options.showMap && track.points.length > 1) {
    await drawMapBackdrop(ctx, track.points, routeRegion);
  }
  if (options.showTrack && track.points.length > 1) {
    drawTrackPath(ctx, track.points, routeRegion, {
      color: options.accent,
      scale,
    });
  }

  drawRule(ctx, pad, W - pad, headerH - px(12), options.accent, scale);

  drawSplitsList(
    ctx,
    track.splits(1),
    { width: W, top: headerH, height: routeRegion.height, pad },
    scale,
    formatSplit,
  );

  await drawHeader(ctx, W, scale, portrait, options, stats);

  drawStatsGrid(
    ctx,
    cardStats(stats, options.show),
    { width: W, top: H - statsH - footerH, height: statsH },
    { scale, font: options.font, accent: options.accent, portrait },
  );

  drawFooter(ctx, W, H, scale);
}

/** Vertical gradient plus a vignette to pull focus to the middle. */
function drawBackground(ctx, W, H, preset) {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  preset.stops.forEach((color, i) =>
    gradient.addColorStop(i / Math.max(1, preset.stops.length - 1), color),
  );
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  const vignette = ctx.createRadialGradient(
    W / 2,
    H * 0.45,
    H * 0.15,
    W / 2,
    H * 0.5,
    H * 0.8,
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}

function drawRule(ctx, x1, x2, y, color, scale) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5 * scale;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

/** Run name, with the distance beneath it as a subtitle. */
async function drawHeader(ctx, W, scale, portrait, options, stats) {
  if (!options.runName) return;

  const titleSize = Math.round(TITLE_SIZE[options.format] * scale);
  const titleY = Math.round(TITLE_TOP[options.format] * scale);

  // Google Fonts loads asynchronously; without this the first render of a
  // newly picked font would silently fall back to the generic sans-serif.
  try {
    await document.fonts.load(`900 ${titleSize}px '${options.font}'`);
  } catch {
    // Font unavailable — the fallback in the font stack takes over.
  }

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = `900 ${titleSize}px '${options.font}', sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.97)";
  ctx.shadowColor = options.accent;
  ctx.shadowBlur = Math.round(28 * scale);
  ctx.fillText(options.runName, W / 2, titleY);
  ctx.restore();

  if (!stats) return;
  const subtitleSize = Math.round(SUBTITLE_SIZE * scale);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = `600 ${subtitleSize}px 'Inter', sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.32)";
  ctx.fillText(
    `${stats.totalKm.toFixed(2)} KM`,
    W / 2,
    titleY + titleSize + Math.round(8 * scale),
  );
  ctx.restore();
}

function drawFooter(ctx, W, H, scale) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.font = `500 ${Math.round(20 * scale)}px 'Inter', sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillText(
    `${site.name} • ${site.domain}`,
    W / 2,
    H - Math.round(24 * scale),
  );
  ctx.restore();
}

/**
 * The stat cells to show, in display order.
 *
 * A stat is dropped when the toggle is off *or* the GPX carried no such data —
 * a card with an empty "AVG HR" cell looks broken, so the grid simply closes up.
 *
 * @param {import('../track.js').TrackStats} stats
 * @param {Record<string, boolean>} show
 */
function cardStats(stats, show) {
  if (!stats) return [];
  const candidates = [
    ["time", "TIME", stats.totalTimeMs, (v) => formatTime(v), null],
    ["pace", "AVG PACE", stats.avgSecPerKm, (v) => formatPace(v), "/km"],
    ["distance", "DISTANCE", stats.totalKm, (v) => v.toFixed(2), "km"],
    [
      "elevGain",
      "ELEV GAIN",
      stats.totalElevGain,
      (v) => String(Math.round(v)),
      "m",
    ],
    ["avgHR", "AVG HR", stats.avgHR, (v) => String(v), "bpm"],
    ["maxHR", "MAX HR", stats.maxHR, (v) => String(v), "bpm"],
    ["cadence", "CADENCE", stats.avgCad, (v) => String(v), "spm"],
    ["speed", "AVG SPEED", stats.avgSpeedKmh, (v) => v.toFixed(1), "km/h"],
  ];

  return candidates
    .filter(([key, , value]) => show[key] && value)
    .map(([, label, value, format, unit]) => ({
      label,
      value: format(value),
      unit,
    }));
}
