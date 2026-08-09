/**
 * The monospaced column of per-kilometre splits down the right of a card.
 *
 * How many fit depends on the activity, so the layout adapts: a 10k lists
 * every kilometre in one column, a marathon spills into two, and an ultra
 * lists only every fifth kilometre rather than shrinking to nothing.
 */

const FONT_SIZE = 18;
const LINE_HEIGHT = 26;
const COLUMN_WIDTH = 80;

/** Splits beyond a two-column layout are thinned to this interval. */
const THINNED_INTERVAL_KM = 5;

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Array<{km: number, seconds: number|null}>} allSplits
 * @param {{width: number, top: number, height: number, pad: number}} area
 * @param {number} scale
 * @param {(seconds: number) => string} formatSplit
 */
export function drawSplitsList(ctx, allSplits, area, scale, formatSplit) {
  const timed = allSplits.filter((s) => s.seconds !== null);
  if (timed.length === 0) return;

  const lineHeight = Math.round(LINE_HEIGHT * scale);
  const maxRows = Math.floor(area.height / lineHeight);
  const { splits, columns } = chooseLayout(timed, maxRows);

  const startY = area.top + Math.round(10 * scale);
  const rightEdge = area.width - area.pad - Math.round(4 * scale);
  const rowsPerColumn = Math.ceil(splits.length / columns);

  ctx.save();
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.font = `600 ${Math.round(FONT_SIZE * scale)}px 'Courier New', 'Courier', monospace`;
  ctx.shadowBlur = 0;

  splits.forEach((split, i) => {
    // Column 0 is the rightmost; extra columns stack to its left.
    const column = Math.floor(i / rowsPerColumn);
    const y = startY + (i % rowsPerColumn) * lineHeight;
    const right = rightEdge - column * Math.round(COLUMN_WIDTH * scale);

    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillText(`${split.km}`, right - Math.round(48 * scale), y);

    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fillText(formatSplit(split.seconds), right, y);
  });

  ctx.restore();
}

/** Fit the splits to the space: one column, then two, then thin them out. */
function chooseLayout(splits, maxRows) {
  if (splits.length <= maxRows) return { splits, columns: 1 };
  if (splits.length <= maxRows * 2) return { splits, columns: 2 };

  const thinned = splits.filter((s) => s.km % THINNED_INTERVAL_KM === 0);
  return { splits: thinned, columns: thinned.length <= maxRows ? 1 : 2 };
}
