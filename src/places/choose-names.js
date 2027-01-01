// Which names show on the globe: the most important first, as many as there is room for. Two names never touch.
const ROOM_PIXELS = 14;
// A new name needs so much more room than one that shows already, so none comes and goes while the globe turns slowly.
const NEW_PIXELS = 6;
// Between the point of a place and its name.
export const GAP_PIXELS = 8;
const LINE_PIXELS = 20;

function touches(a, b, room, more) {
  return (
    a.left < b.right + room + more &&
    b.left < a.right + room + more &&
    a.top < b.bottom + more &&
    b.top < a.bottom + more
  );
}

// The name of a country stands around its point, the name of a city beside it.
function getBox({ x, y, width, isCountry }) {
  const left = isCountry ? x - width / 2 : x - 3;
  const right = isCountry ? x + width / 2 : x + GAP_PIXELS + width;
  return { left, right, top: y - LINE_PIXELS / 2, bottom: y + LINE_PIXELS / 2 };
}

// spots: { x, y, width, isCountry, isShown } in pixels of the window, the most important first. taken: boxes where no name may lie.
// apart: two points are at least so far from each other, so the cities do not all stand in one part of the world.
export function chooseNames(spots, most, taken, apart = 0) {
  const boxes = [...taken];
  const chosen = [];
  for (const spot of spots) {
    if (chosen.length === most) {
      break;
    }
    const box = getBox(spot);
    const more = spot.isShown === false ? NEW_PIXELS : 0;
    const isFree =
      !boxes.some((other) => touches(box, other, ROOM_PIXELS, more)) &&
      !chosen.some(({ x, y }) => Math.hypot(x - spot.x, y - spot.y) < apart + more);
    if (isFree) {
      boxes.push(box);
      chosen.push(spot);
    }
  }
  return chosen;
}

export const getBoxes = (spots) => spots.map(getBox);
