/**
 * The glowing route line on an image card.
 *
 * The glow is three passes of the same path — wide and faint, medium, then a
 * bright core — because canvas shadows alone give a muddy halo at this size.
 */
import { fitTrackToRegion } from "./geometry.js";

/** Long activities are decimated to this many points; more is invisible. */
const MAX_POINTS = 2000;

/** Width, opacity and shadow spread of each pass, outermost first. */
const PASSES = [
  { width: 10, alpha: 0.2, blur: 40 },
  { width: 5, alpha: 0.55, blur: 18 },
  { width: 2.5, alpha: 1, blur: 8 },
];

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Array<{lat: number, lng: number}>} points
 * @param {import('./geometry.js').Region} region
 * @param {{color: string, scale: number}} style
 */
export function drawTrackPath(ctx, points, region, style) {
  if (!points || points.length < 2) return;

  const { project } = fitTrackToRegion(points, region);
  const step = Math.max(1, Math.floor(points.length / MAX_POINTS));

  const path = [];
  for (let i = 0; i < points.length; i += step) {
    path.push(project(points[i].lat, points[i].lng));
  }
  // Always include the finish, whatever the decimation stride lands on.
  const last = points[points.length - 1];
  path.push(project(last.lat, last.lng));

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
  };

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = style.color;
  ctx.shadowColor = style.color;

  for (const pass of PASSES) {
    trace();
    ctx.lineWidth = pass.width * style.scale;
    ctx.globalAlpha = pass.alpha;
    ctx.shadowBlur = pass.blur * style.scale;
    ctx.stroke();
  }

  // Start and finish markers.
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 12 * style.scale;
  ctx.fillStyle = "#ffffff";
  for (const dot of [path[0], path[path.length - 1]]) {
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 5 * style.scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
