// The dots of a long list, in parts. To find the room of thousands of dots takes too long for one frame on a weak laptop, so they come a
// few hundred at a time. They give way to all that came before.
import { createCrowd } from "./dot-gaps.js";

// To find the room of so many dots is short enough for one frame, also on a weak laptop.
const DOTS_AT_ONCE = 300;

// The parts of a list, in its order.
export function cutParts(all) {
  const count = Math.ceil(all.length / DOTS_AT_ONCE);
  return Array.from({ length: count }, (_, part) =>
    all.slice(part * DOTS_AT_ONCE, (part + 1) * DOTS_AT_ONCE),
  );
}

// The same list in an order with some of all of it in each part, so the first ones do not fill one corner of the map.
export function mixParts(all) {
  const count = Math.ceil(all.length / DOTS_AT_ONCE);
  return Array.from({ length: count }, (_, part) =>
    all.filter((_, i) => i % count === part),
  ).flat();
}

// Tells each part which dot stands out, and only its own part draws it. parts: a list of { start, cameras, dots }. The rest: as in
// choose() of createCameraDots().
export function chooseInParts(parts, index, point) {
  parts.forEach(({ start, cameras, dots }) => {
    const isHere = index >= start && index < start + cameras.all.length;
    dots.choose(isHere ? index - start : -1, point);
  });
}

// The dots of the part that holds this camera: { dots, index }, with its number in that part.
export function findPart(parts, index) {
  const { start, dots } = parts.findLast((part) => part.start <= index);
  return { dots, index: index - start };
}

// The dots of one list that comes in parts. inFront: the points of the dots that all of these give way to.
// addDots(cameras, inFront): gives the dots of the first part, as createCameraDots() does, and the others join them. There inFront is what
// now() of a crowd gave.
export function createDotParts(inFront, addDots) {
  const crowd = createCrowd(inFront);
  let dots = null;
  return {
    // cameras: { all, points } of a part, from createCameras().
    add(cameras) {
      if (dots === null) {
        dots = addDots(cameras, crowd.now());
      } else {
        dots.add(cameras, crowd.now());
      }
      crowd.add(cameras.points);
    },
    // The points of another list: the dots that come after this give way to them too.
    keepFree: (points) => crowd.add(points),
    showSaved: (addresses, savedDots) => dots.showSaved(addresses, savedDots),
    updateOpened: (ids) => dots.updateOpened(ids),
    setVisible: (isVisible) => dots.setVisible(isVisible),
    choose: (index, point) => dots.choose(index, point),
    isShown: (index) => dots.isShown(index),
    getGap: (index) => dots.getGap(index),
  };
}
