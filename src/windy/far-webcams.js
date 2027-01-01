// Random and the tour while only webcams show: a webcam in another part of the world. One question about a large box brings the webcams
// spread over it, and each box is asked at most once in a visit, so this costs less than a look around by hand.
import { findNearest, toPoints } from "../globe/sphere.js";
import { getBox } from "./boxes.js";

// Such a box is 11 degrees high and 22 wide.
const BOX_ZOOM = 5;
const FAR_KM = 3000;
// Some boxes are empty, and Windy may not answer.
const MOST_ASKS = 3;

const pickAny = (list) => list[Math.floor(Math.random() * list.length)] ?? null;

// getPlaces(): our own cameras. They stand all over the world, so a box around one is on land, and has webcams most of the time.
export function createFarWebcams(windy, getPlaces) {
  // By path, the webcams of each box that answered.
  const known = new Map();
  // Where the visitor was, so all parts of the world come before one comes again.
  const visited = new Set();

  function pickBox(here) {
    const from = toPoints([here]);
    const far = getPlaces().filter((place) => findNearest(from, place).km > FAR_KM);
    const boxes = [...new Set(far.map((place) => getBox(BOX_ZOOM, place)))];
    if (boxes.every((box) => visited.has(box))) {
      boxes.forEach((box) => visited.delete(box));
    }
    const box = pickAny(boxes.filter((one) => !visited.has(one)));
    visited.add(box);
    return box;
  }

  async function askBox(box) {
    if (!known.has(box)) {
      known.set(box, await windy.askBox(box));
    }
    return known.get(box);
  }

  // Gives a webcam far from here, or null when none came.
  return async function pickFarWebcam(here) {
    for (let asks = 0; asks < MOST_ASKS; asks++) {
      const box = pickBox(here);
      const webcam = box === null ? null : pickAny(await askBox(box).catch(() => []));
      if (webcam !== null) {
        return webcam;
      }
    }
    return null;
  };
}
