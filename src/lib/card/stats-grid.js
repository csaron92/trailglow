/**
 * The stat block along the bottom of an image card: a grid of
 * label / value / unit cells separated by hairline rules.
 */

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Array<{label: string, value: string, unit: string|null}>} stats
 * @param {{width: number, top: number, height: number}} area
 * @param {{scale: number, font: string, accent: string, portrait: boolean}} style
 */
export function drawStatsGrid(ctx, stats, area, style) {
  if (stats.length === 0) return;

  const { scale } = style;
  // Portrait is narrow enough that four across becomes unreadable.
  const cols = Math.min(stats.length, style.portrait ? 3 : 4);
  const rows = Math.ceil(stats.length / cols);

  const pad = Math.round(80 * scale);
  const cellW = (area.width - pad * 2) / cols;
  const cellH = area.height / rows;

  const valueSize = Math.round(
    (style.portrait ? (stats.length <= 3 ? 88 : 64) : 56) * scale,
  );
  const labelSize = Math.round(20 * scale);
  const unitSize = Math.round(22 * scale);

  ctx.save();
  ctx.textAlign = "center";

  // Rule separating the stats from the route above them.
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = scale;
  ctx.beginPath();
  ctx.moveTo(pad, area.top + 8 * scale);
  ctx.lineTo(area.width - pad, area.top + 8 * scale);
  ctx.stroke();

  stats.forEach((stat, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);

    // A short final row is centred rather than left-aligned under the others.
    const rowStart = row * cols;
    const inRow = Math.min(cols, stats.length - rowStart);
    const rowOffset = ((cols - inRow) * cellW) / 2;

    const cx = pad + rowOffset + col * cellW + cellW / 2;
    const midY = area.top + row * cellH + cellH * 0.5;

    if (col > 0) {
      ctx.strokeStyle = "rgba(255,255,255,0.07)";
      ctx.lineWidth = scale;
      ctx.beginPath();
      ctx.moveTo(
        pad + rowOffset + col * cellW,
        area.top + row * cellH + cellH * 0.15,
      );
      ctx.lineTo(
        pad + rowOffset + col * cellW,
        area.top + row * cellH + cellH * 0.85,
      );
      ctx.stroke();
    }

    ctx.font = `600 ${labelSize}px 'Inter', sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.42)";
    ctx.textBaseline = "bottom";
    ctx.shadowBlur = 0;
    ctx.fillText(stat.label, cx, midY - 4 * scale);

    ctx.font = `900 ${valueSize}px '${style.font}', sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.97)";
    ctx.textBaseline = "top";
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 14 * scale;
    ctx.fillText(stat.value, cx, midY);
    ctx.shadowBlur = 0;

    if (stat.unit) {
      ctx.font = `500 ${unitSize}px 'Inter', sans-serif`;
      ctx.fillStyle = style.accent;
      ctx.textBaseline = "top";
      ctx.fillText(stat.unit, cx, midY + valueSize + 2 * scale);
    }
  });

  ctx.restore();
}
