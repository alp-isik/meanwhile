// The cameras that stand on the same spot share one dot. Which ones they are is worked out from the places of the cameras that are here
// now, of all lists that show, only for the one dot or the one camera that somebody looks at.
//
// From the height of the land two dots so close would touch, so only the more important one shows (dot-gaps.js). A camera without a dot
// of its own belongs to the nearest one that has one. Close to the ground, over the streets, each camera has its own dot as soon as it
// has the room, and only those on exactly the same spot still share one.
import { EARTH_KM, toSpherePoint } from "../globe/sphere.js";

export const SPOT_KM = 0.55;
// On a ball of size 1.
const SPOT = SPOT_KM / EARTH_KM;
// A camera can give way to one that gives way too, so its dot may stand a bit farther away.
const REACH = 3 * SPOT;

// All cameras of the lists closer than this to a point: { camera, point, hasDot }.
function listAround(lists, [x, y, z], reach) {
  return lists.flatMap(({ cameras: { all, points }, dots }) => {
    const around = [];
    const { length } = all;
    for (let i = 0; i < length; i++) {
      // Almost all are far away, and one number says it. Only a near one gets a list for its point.
      if (Math.abs(points[i * 3] - x) >= reach) {
        continue;
      }
      const away =
        (points[i * 3] - x) ** 2 + (points[i * 3 + 1] - y) ** 2 + (points[i * 3 + 2] - z) ** 2;
      if (away < reach ** 2) {
        const point = [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]];
        around.push({
          camera: all[i],
          point,
          hasDot: dots.getGap(i) >= SPOT || dots.isShown?.(i) === true,
        });
      }
    }
    return around;
  });
}

// The way from one point to another, squared: it says which one is nearer, without a root for each pair.
const getSquare = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

// Of the ones with a dot, the nearest one. Of two just as near, always the same one.
function findDot(withDot, point) {
  let nearest = null;
  let least = REACH ** 2;
  for (const one of withDot) {
    const square = getSquare(one.point, point);
    if (square < least) {
      least = square;
      nearest = one.camera.id;
    }
  }
  return nearest;
}

// The cameras that share a dot with this one, and itself, always in the same order. lists: { cameras, dots } of each list that shows.
// The tools have no window, and their dots no isShown().
export function findCamerasHere(lists, camera) {
  const point = toSpherePoint(camera.latitude, camera.longitude);
  const around = listAround(lists, point, 3 * REACH);
  const withDot = around.filter(({ hasDot }) => hasDot);
  // Of two dots just as near, its own point in the list finds the same one again.
  const listed = around.find((one) => one.camera.id === camera.id);
  const dot = findDot(withDot, listed?.point ?? point);
  const here = around.filter((one) => findDot(withDot, one.point) === dot);
  return dot !== null && listed ? here.map((one) => one.camera) : [camera];
}
