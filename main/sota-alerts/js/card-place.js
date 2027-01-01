// Where the card of a summit (a Leaflet popup) goes in the map: completely
// inside it, clear of the map's controls, and without a move of the map.
// Pure, no DOM and no Leaflet: map.js measures and applies (positionCard()).
// All values are CSS px in the map's own coordinates; a box is {x, y, w, h}.
//
// The order: above the pin (Leaflet's own place), else below, else right
// of it, else left of it. Above and below slide sideways, then further away
// from the pin, to pass a control. If none of these fits, the card goes into
// the tallest free column of the map, with its height limited to it by
// cardMaxSize().

export const GAP = 8;      // free space to the edge of the map and to a control
const BELOW = 14;          // from the pin's point to the top of a card below it
const SIDE = 24;           // from the pin's point to the side of a card beside it
const TIP = 24;            // half the tip and its rounded corner

const hits = (x, y, w, h, o, gap) =>
  x < o.x + o.w + gap && o.x - gap < x + w && y < o.y + o.h + gap && o.y - gap < y + h;

const byDistance = (values, from) => [...new Set(values.map(Math.round))].sort((a, b) => Math.abs(a - from) - Math.abs(b - from));

// The columns of width w that run from the top to the bottom of the map:
// for each left edge, the free height between the controls above and below
// it. A control in the upper half limits from above, else from below.
function columns(map, w, obstacles, gap){
  const lefts = [gap, map.w - gap - w, ...obstacles.flatMap(o => [o.x - gap - w, o.x + o.w + gap])]
    .filter(x => x >= gap && x <= map.w - gap - w);
  return lefts.map(x => {
    let top = gap, bottom = map.h - gap;
    for (const o of obstacles){
      if (!(x < o.x + o.w + gap && o.x - gap < x + w)) continue;
      if (o.y + o.h / 2 < map.h / 2) top = Math.max(top, o.y + o.h + gap);
      else bottom = Math.min(bottom, o.y - gap);
    }
    return { x, top, bottom };
  });
}

// The largest card that still fits in one column: its content scrolls
// above this height.
export function cardMaxSize({ map, cardWidth, obstacles = [], gap = GAP }){
  const maxW = map.w - 2 * gap;
  const w = Math.min(cardWidth, maxW);
  const maxH = Math.max(0, ...columns(map, w, obstacles, gap).map(c => c.bottom - c.top));
  return { maxW, maxH };
}

// map {w, h}; card {w, h}; natural {x, y}: Leaflet's top left of the card
// above the pin; anchor {x, y}: the pin's point; obstacles: the controls.
// Returns the top left {x, y} of the card, and whether the tip shows (only
// where the card is above its pin) with its shift that keeps it on the pin.
export function placeCard({ map, card, natural, anchor, obstacles = [], gap = GAP }){
  const { w, h } = card;
  const minX = gap, maxX = map.w - gap - w, minY = gap, maxY = map.h - gap - h;
  const fits = (x, y) => x >= minX && x <= maxX && y >= minY && y <= maxY
    && !obstacles.some(o => hits(x, y, w, h, o, gap));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
  // a place on the same line: as is, at an edge, or beside a control
  const slide = x0 => byDistance([x0, ...obstacles.flatMap(o => [o.x - gap - w, o.x + o.w + gap])]
    .map(x => clamp(x, minX, maxX)), x0);
  // further away from the pin, past a control: up (-1) or down (+1)
  const away = (y0, dir) => byDistance([y0, ...obstacles.map(o => dir < 0 ? o.y - gap - h : o.y + o.h + gap)]
    .filter(y => dir < 0 ? y <= y0 : y >= y0), y0);
  // beside the pin: centred on it, else past a control above or below
  const beside = y0 => byDistance([clamp(y0, minY, maxY), ...obstacles.flatMap(o => [o.y - gap - h, o.y + o.h + gap])], y0);
  const candidates = [
    ['above', away(natural.y, -1), slide(natural.x)],
    ['below', away(anchor.y + BELOW, 1), slide(natural.x)],
    ['right', beside(anchor.y - h / 2), [anchor.x + SIDE]],
    ['left', beside(anchor.y - h / 2), [anchor.x - SIDE - w]],
  ];
  const result = (x, y, side) => ({
    x, y,
    tip: side === 'above' && y === Math.round(natural.y) && Math.abs(x - natural.x) < w / 2 - TIP,
    tipShift: Math.round(natural.x - x) || 0, // never -0
  });
  for (const [side, ys, xs] of candidates){
    for (const y of ys) for (const x of xs) if (fits(x, y)) return result(x, y, side);
  }
  // the tallest column, the nearest one to the pin of those
  const best = columns(map, w, obstacles, gap)
    .sort((a, b) => (b.bottom - b.top) - (a.bottom - a.top) || Math.abs(a.x - natural.x) - Math.abs(b.x - natural.x))[0]
    || { x: minX, top: minY, bottom: map.h - gap };
  return result(Math.round(best.x), Math.round(clamp(natural.y, best.top, Math.max(best.top, best.bottom - h))), 'column');
}
