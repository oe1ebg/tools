// Path check (pathcheck.js): which terrain tiles a path needs and the
// ground heights along it. Pure: no DOM and no request. api.js loads the
// tiles (loadTerrainTiles) and hands the pixels in through getPixels().
//
// Tiles: Mapterhorn, 512 px, Terrarium coding (height = R*256 + G + B/256 - 32768).

const R_EARTH = 6371008.8;
const TILE = 512;
export const MAX_DISTANCE_M = 1_000_000;
export const MAX_TILES = 80;
const rad = d => d * Math.PI / 180;
const deg = r => r * 180 / Math.PI;

export const decodeTerrarium = (r, g, b) => r * 256 + g + b / 256 - 32768;

// Fractional tile coordinates (tile units) of a point at zoom z.
function tileCoords(lat, lon, z){
  const n = 2 ** z, s = Math.sin(rad(lat));
  return { x: (lon + 180) / 360 * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n };
}

// The zoom follows the spacing of the samples: a pixel is at most half a
// step, and zoom 12 is the finest. A long path thus needs coarse tiles and
// not more of them: 12 up to about 100 km, 10 at 300 km, 8 at 1000 km.
function zoomFor(stepM, lat){
  const pixel0 = 40075016.686 * Math.cos(rad(lat)) / TILE; // m for each pixel at zoom 0
  return Math.max(0, Math.min(12, Math.ceil(Math.log2(pixel0 / (stepM / 2)))));
}

// Points of the great circle through a and b, `intervals` + 1 of them.
function greatCircle(a, b, intervals){
  const [p1, l1, p2, l2] = [rad(a.lat), rad(a.lon), rad(b.lat), rad(b.lon)];
  const d = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2));
  const points = [];
  for (let i = 0; i <= intervals; i++){
    const f = i / intervals;
    if (d === 0){ points.push({ lat: a.lat, lon: a.lon }); continue; }
    const A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
    const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
    const z = A * Math.sin(p1) + B * Math.sin(p2);
    points.push({ lat: deg(Math.atan2(z, Math.hypot(x, y))), lon: deg(Math.atan2(y, x)) });
  }
  return { distanceM: d * R_EARTH, points };
}

// The four pixels around a point for bilinear interpolation (pixel centres).
function neighbours(p, z){
  const t = tileCoords(p.lat, p.lon, z), n = 2 ** z, size = n * TILE;
  const gx = t.x * TILE - 0.5, gy = t.y * TILE - 0.5;
  const x0 = Math.floor(gx), y0 = Math.floor(gy);
  const wrapX = x => ((x % size) + size) % size;
  const clampY = y => Math.min(size - 1, Math.max(0, y));
  return { fx: gx - x0, fy: gy - y0, xs: [wrapX(x0), wrapX(x0 + 1)], ys: [clampY(y0), clampY(y0 + 1)] };
}

// -> { distanceM, stepM, intervals, zoom, points, tiles }
// Throws Error('too-long') above 1000 km and Error('too-many-tiles') above 80 tiles.
export function planProfile(a, b){
  const distanceM = greatCircle(a, b, 1).distanceM;
  if (distanceM > MAX_DISTANCE_M) throw new Error('too-long');
  const intervals = Math.max(2, Math.min(2000, Math.ceil(distanceM / 30)));
  const zoom = zoomFor(distanceM / intervals, (a.lat + b.lat) / 2);
  const { points } = greatCircle(a, b, intervals);
  const need = new Map();
  for (const p of points){
    const q = neighbours(p, zoom);
    for (const x of q.xs) for (const y of q.ys){
      const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
      need.set(`${tx}/${ty}`, { z: zoom, x: tx, y: ty });
    }
  }
  if (need.size > MAX_TILES) throw new Error('too-many-tiles');
  return { distanceM, stepM: distanceM / intervals, intervals, zoom, points, tiles: [...need.values()] };
}

// getPixels(z, x, y) -> Uint8ClampedArray (512 x 512 RGBA) of a tile of the plan.
// -> Float64Array of ground heights in m. At each end the higher of the
// tile height and the known height of the summit.
export function sampleProfile(plan, a, b, getPixels){
  const { zoom, points, intervals } = plan;
  const px = (X, Y) => {
    const d = getPixels(zoom, Math.floor(X / TILE), Math.floor(Y / TILE));
    const i = ((Y % TILE) * TILE + (X % TILE)) * 4;
    return decodeTerrarium(d[i], d[i + 1], d[i + 2]);
  };
  const out = new Float64Array(points.length);
  points.forEach((p, i) => {
    const q = neighbours(p, zoom), [x0, x1] = q.xs, [y0, y1] = q.ys;
    const top = px(x0, y0) * (1 - q.fx) + px(x1, y0) * q.fx;
    const bot = px(x0, y1) * (1 - q.fx) + px(x1, y1) * q.fx;
    out[i] = top * (1 - q.fy) + bot * q.fy;
  });
  if (Number.isFinite(a.knownHeightM)) out[0] = Math.max(out[0], a.knownHeightM);
  if (Number.isFinite(b.knownHeightM)) out[intervals] = Math.max(out[intervals], b.knownHeightM);
  return out;
}
