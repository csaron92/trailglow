/**
 * The faint street-map backdrop behind the route on an image card.
 *
 * Fetches OpenStreetMap raster tiles covering the card's map region, darkens
 * and desaturates them, then fades them to nothing at the edges so they read
 * as texture rather than as a map.
 */
import { fitTrackToRegion } from "./geometry.js";

const TILE_URL = "https://tile.openstreetmap.org";
const TILE_SIZE = 256;

/** Zoom is chosen to stay under this many tile requests. */
const MAX_TILES = 12;
const ZOOM_RANGE = { min: 9, max: 14, fallback: 13 };

/** How strongly the finished backdrop reads against the gradient. */
const BACKDROP_OPACITY = 0.18;

/** Radii of the fade mask, as a fraction of the region. */
const FADE_RADIUS = 0.62;

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Array<{lat: number, lng: number}>} points
 * @param {import('./geometry.js').Region} region
 */
export async function drawMapBackdrop(ctx, points, region) {
  if (!points || points.length < 2) return;

  const bounds = fitTrackToRegion(points, region).regionBounds;
  const zoom = chooseZoom(bounds);
  const grid = tileGrid(bounds, zoom);

  const sheet = await fetchTiles(grid);
  const backdrop = cropAndFade(sheet, grid, bounds, region);

  ctx.save();
  ctx.globalAlpha = BACKDROP_OPACITY;
  ctx.drawImage(backdrop, region.x, region.y);
  ctx.restore();
}

/** The most detailed zoom that still fits inside the tile budget. */
function chooseZoom(bounds) {
  for (let z = ZOOM_RANGE.max; z >= ZOOM_RANGE.min; z--) {
    const across = tileX(bounds.maxLng, z) - tileX(bounds.minLng, z) + 1;
    const down = tileY(bounds.minLat, z) - tileY(bounds.maxLat, z) + 1;
    if (across * down <= MAX_TILES) return z;
  }
  return ZOOM_RANGE.fallback;
}

/** The block of tiles covering `bounds`, plus the area that block spans. */
function tileGrid(bounds, zoom) {
  const xMin = tileX(bounds.minLng, zoom);
  const xMax = tileX(bounds.maxLng, zoom);
  const yMin = tileY(bounds.maxLat, zoom);
  const yMax = tileY(bounds.minLat, zoom);
  return {
    zoom,
    xMin,
    yMin,
    across: xMax - xMin + 1,
    down: yMax - yMin + 1,
    // Tiles snap to a grid, so the sheet always covers more ground than asked
    // for. The crop below trims it back to the region.
    span: {
      minLng: tileLngEdge(xMin, zoom),
      maxLng: tileLngEdge(xMax + 1, zoom),
      minLat: tileLatEdge(yMax + 1, zoom),
      maxLat: tileLatEdge(yMin, zoom),
    },
  };
}

/**
 * Draw every tile into one offscreen canvas. Individual failures are ignored —
 * a missing tile leaves a gap in a decorative backdrop, which beats failing
 * the whole card render.
 */
async function fetchTiles(grid) {
  const canvas = document.createElement("canvas");
  canvas.width = grid.across * TILE_SIZE;
  canvas.height = grid.down * TILE_SIZE;
  const ctx = canvas.getContext("2d");

  await Promise.all(
    Array.from({ length: grid.across * grid.down }, async (_, k) => {
      const col = k % grid.across;
      const row = Math.floor(k / grid.across);
      try {
        const res = await fetch(
          `${TILE_URL}/${grid.zoom}/${grid.xMin + col}/${grid.yMin + row}.png`,
        );
        const bitmap = await createImageBitmap(await res.blob());
        ctx.drawImage(bitmap, col * TILE_SIZE, row * TILE_SIZE);
      } catch {
        // Leave this tile blank.
      }
    }),
  );

  return canvas;
}

/**
 * Trim the tile sheet to the region, darken it, and fade it out radially so it
 * dissolves into the card instead of ending on a hard rectangle edge.
 */
function cropAndFade(sheet, grid, bounds, region) {
  const out = document.createElement("canvas");
  out.width = Math.round(region.width);
  out.height = Math.round(region.height);
  const ctx = out.getContext("2d");

  const spanLng = grid.span.maxLng - grid.span.minLng || 0.001;
  const spanLat = grid.span.maxLat - grid.span.minLat || 0.001;

  ctx.filter = "grayscale(100%) brightness(0.35) contrast(1.15)";
  ctx.drawImage(
    sheet,
    ((bounds.minLng - grid.span.minLng) / spanLng) * sheet.width,
    ((grid.span.maxLat - bounds.maxLat) / spanLat) * sheet.height,
    (bounds.width / spanLng) * sheet.width,
    (bounds.height / spanLat) * sheet.height,
    0,
    0,
    out.width,
    out.height,
  );
  ctx.filter = "none";

  // Keep the middle, dissolve the edges. Scaling the context turns the radial
  // gradient into an ellipse that matches the region's aspect ratio.
  ctx.save();
  ctx.translate(out.width / 2, out.height / 2);
  ctx.scale(out.width * FADE_RADIUS, out.height * FADE_RADIUS);
  const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  fade.addColorStop(0.0, "rgba(0,0,0,1)");
  fade.addColorStop(0.45, "rgba(0,0,0,1)"); // hold across the route itself
  fade.addColorStop(0.85, "rgba(0,0,0,0.4)");
  fade.addColorStop(1.0, "rgba(0,0,0,0)");
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = fade;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();

  return out;
}

// ── Web Mercator tile maths ────────────────────────────────────────────────

const tileX = (lng, z) => Math.floor(((lng + 180) / 360) * (1 << z));

const tileY = (lat, z) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(
    ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * (1 << z),
  );
};

const tileLngEdge = (x, z) => (x / (1 << z)) * 360 - 180;

const tileLatEdge = (y, z) => {
  const n = Math.PI - (2 * Math.PI * y) / (1 << z);
  return (180 / Math.PI) * Math.atan((Math.exp(n) - Math.exp(-n)) / 2);
};
