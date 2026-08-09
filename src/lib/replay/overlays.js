/**
 * The overlays burned into the recorded video.
 *
 * These mirror the HTML overlay shown live over the map. Sizes are expressed
 * against `REFERENCE_WIDTH` and scaled to whatever the map canvas actually is,
 * so the recording matches the preview at any device pixel ratio.
 */
import { site } from "../config.js";

/** CSS width of the preview the overlay sizes were designed against. */
const REFERENCE_WIDTH = 338;

const FONT = "'Inter', sans-serif";

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {object} frame
 * @param {boolean} frame.branding
 * @param {{text: string, opacity: number}} frame.toast
 * @param {Array<{label: string, value: string, suffix?: string}>} frame.stats
 */
export function drawRecordingOverlays(ctx, w, h, frame) {
  const scale = w / REFERENCE_WIDTH;
  if (frame.branding) drawWatermark(ctx, w, scale);
  if (frame.toast.text && frame.toast.opacity > 0) {
    drawToast(ctx, w, scale, frame.toast);
  }
  if (frame.stats.length > 0) drawStats(ctx, w, h, scale, frame.stats);
}

/** "CREATED WITH / <app> / <domain>", top right. */
function drawWatermark(ctx, w, scale) {
  const pad = Math.round(16 * scale);
  const smallSize = Math.round(9 * scale);
  const bigSize = Math.round(14 * scale);
  const urlSize = Math.round(8 * scale);

  ctx.save();
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = scale;

  ctx.font = `italic 500 ${smallSize}px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 6 * scale;
  ctx.fillText("CREATED WITH", w - pad, pad);

  ctx.font = `italic 900 ${bigSize}px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.shadowColor = "rgba(0,0,0,0.7)";
  ctx.shadowBlur = 8 * scale;
  ctx.fillText(site.name, w - pad, pad + smallSize + 2 * scale);

  ctx.font = `500 ${urlSize}px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 4 * scale;
  ctx.fillText(site.domain, w - pad, pad + smallSize + bigSize + 4 * scale);

  ctx.restore();
}

/** The "KM 5 — 4:52" pill that pops in as each milestone is passed. */
function drawToast(ctx, w, scale, toast) {
  const y = Math.round(48 * scale);
  const fontSize = Math.round(18 * scale);

  ctx.save();
  ctx.font = `italic 900 ${fontSize}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.globalAlpha = toast.opacity;

  const textWidth = ctx.measureText(toast.text).width;
  const padX = Math.round(16 * scale);
  const padY = Math.round(8 * scale);

  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath();
  ctx.roundRect(
    w / 2 - textWidth / 2 - padX,
    y - padY,
    textWidth + padX * 2,
    fontSize + padY * 2,
    Math.round(12 * scale),
  );
  ctx.fill();

  ctx.fillStyle = "white";
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 8 * scale;
  ctx.shadowOffsetY = 2 * scale;
  ctx.fillText(toast.text, w / 2, y);
  ctx.restore();
}

/**
 * The stat row along the bottom. Four stats wrap to a 2×2 grid; anything
 * fewer sits in a single row, and three or more shrink to fit.
 */
function drawStats(ctx, w, h, scale, stats) {
  const n = stats.length;
  const compact = n >= 3;
  const labelSize = Math.round((compact ? 8 : 10) * scale);
  const valueSize = Math.round((compact ? 24 : 36) * scale);
  const suffixSize = Math.round((compact ? 8 : 10) * scale);
  const bottomPad = Math.round(24 * scale);
  const gap = Math.round(4 * scale);
  const cellH = labelSize + gap + valueSize;

  ctx.save();
  ctx.textAlign = "center";

  if (n >= 4) {
    const rowGap = Math.round(12 * scale);
    const startY = h - bottomPad - (2 * cellH + rowGap);
    const colW = w / 2;
    stats.forEach((stat, i) => {
      const x = colW * (i % 2) + colW / 2;
      const y = startY + Math.floor(i / 2) * (cellH + rowGap);
      drawStat(
        ctx,
        scale,
        { labelSize, valueSize, suffixSize, gap },
        x,
        y,
        stat,
      );
    });
  } else {
    const colW = w / n;
    const startY = h - bottomPad - cellH;
    stats.forEach((stat, i) => {
      const x = colW * i + colW / 2;
      drawStat(
        ctx,
        scale,
        { labelSize, valueSize, suffixSize, gap },
        x,
        startY,
        stat,
      );
    });
  }

  ctx.restore();
}

/** One label-over-value pair, centred on `cx`. */
function drawStat(ctx, scale, sizes, cx, cy, stat) {
  ctx.font = `italic 700 ${sizes.labelSize}px ${FONT}`;
  ctx.fillStyle = "white";
  ctx.textBaseline = "top";
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 8 * scale;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2 * scale;
  ctx.fillText(stat.label.toUpperCase(), cx, cy);

  const valueY = cy + sizes.labelSize + sizes.gap;
  ctx.shadowColor = "rgba(0,0,0,0.7)";
  ctx.shadowBlur = 12 * scale;
  ctx.textBaseline = "top";

  if (!stat.suffix) {
    ctx.font = `italic 900 ${sizes.valueSize}px ${FONT}`;
    ctx.fillText(stat.value, cx, valueY);
    return;
  }

  // Measure both parts so the pair as a whole stays centred on `cx`.
  ctx.font = `italic 900 ${sizes.valueSize}px ${FONT}`;
  const valueWidth = ctx.measureText(stat.value).width;
  ctx.font = `italic 700 ${sizes.suffixSize}px ${FONT}`;
  const suffixWidth = ctx.measureText(stat.suffix).width;

  ctx.font = `italic 900 ${sizes.valueSize}px ${FONT}`;
  ctx.fillText(stat.value, cx - suffixWidth / 2, valueY);
  ctx.font = `italic 700 ${sizes.suffixSize}px ${FONT}`;
  ctx.fillText(stat.suffix, cx + valueWidth / 2, valueY);
}
