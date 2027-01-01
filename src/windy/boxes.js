// Which boxes of the Earth to ask Windy about. The boxes lie on a fixed grid, the same as in windy/worker.js: 8 by 8 at zoom 4, and with
// each step twice as many each way.
import { toHalfTurn } from "../globe/sphere.js";

const LEAST_ZOOM = 4;
const MOST_ZOOM = 18;
const PARTS = 8;
export const MOST_BOXES = 8;
// The whole globe shows more of the largest boxes than that.
export const MOST_BOXES_FROM_FAR = 16;

// The largest boxes with hardly any town, by row and column: the open sea and the ice. Nobody asks for one of these from far.
export const EMPTY_BOXES = new Set(
  [
    ["7/0", "7/1", "7/2", "7/3", "7/6", "7/7"],
    ["5/0", "3/1", "2/0", "2/1"],
    ["1/0", "1/1", "1/3", "1/4", "1/5", "1/6"],
    ["0/0", "0/1", "0/2", "0/3", "0/4", "0/5", "0/6", "0/7"],
  ]
    .flat()
    .map((box) => `/clusters/${LEAST_ZOOM}/${box}`),
);

// The path of the box that holds a place.
export function getBox(zoom, { latitude, longitude }) {
  const count = PARTS * 2 ** (zoom - LEAST_ZOOM);
  const row = Math.min(count - 1, Math.floor(((latitude + 90) / 180) * count));
  const column = Math.floor(((toHalfTurn(longitude) + 180) / 360) * count);
  return `/clusters/${zoom}/${row}/${column}`;
}

// The smallest boxes that still cover all these places with so many of them, the ones with the most places first. When even the largest
// boxes are more, the ones with few places stay out.
export function chooseBoxes(places, most = MOST_BOXES) {
  for (let zoom = MOST_ZOOM; zoom >= LEAST_ZOOM; zoom--) {
    const counts = new Map();
    for (const place of places) {
      const box = getBox(zoom, place);
      if (!EMPTY_BOXES.has(box)) {
        counts.set(box, (counts.get(box) ?? 0) + 1);
      }
    }
    if (counts.size <= most || zoom === LEAST_ZOOM) {
      const boxes = [...counts].sort(([, a], [, b]) => b - a).map(([box]) => box);
      return boxes.slice(0, most);
    }
  }
  return [];
}
