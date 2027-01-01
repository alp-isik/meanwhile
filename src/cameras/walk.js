// The trail of the cameras that showed, however each one came: by an arrow, a dot, the search, random or the tour. Left goes back along
// it, and right forward again. After its end comes the nearest camera that the trail does not hold, counted from the last camera that came
// in another way than by an arrow: so it fills that town first and slowly goes wider, and two cameras never send the visitor back and
// forth.
//
// A list that comes later changes only what lies after the end of the trail.
import { findNearest } from "../globe/sphere.js";

// getLists: gives { cameras } of each list that shows.
export function createWalk(getLists) {
  let trail = [];
  let index = 0;
  // The nearest ones count from here.
  let start = null;
  let isOnGlobe = true;
  let hasSteps = false;
  // The place in the trail of a step that was asked for, and its camera, until that camera shows.
  let asked = null;

  function findNew() {
    const seen = new Set(trail.map(({ id }) => id));
    let best = null;
    let least = Infinity;
    for (const { cameras } of getLists()) {
      const { all, points } = cameras;
      const isAsked = (i) => !seen.has(all[i].id);
      const { index: found, km } = findNearest(points, start, isAsked);
      if (km < least && found < all.length && isAsked(found)) {
        best = all[found];
        least = km;
      }
    }
    return best;
  }

  return {
    // The camera after the one on the screen, or null when all are seen.
    findNext: () => (start === null ? null : (trail[index + 1] ?? findNew())),
    // The camera before it, or null at the start. On the globe it is the camera that showed last.
    getBefore: () => trail[isOnGlobe ? index : index - 1] ?? null,
    // The cameras that showed last, the newest first. The one on the screen is none of them.
    getSeen: (most) =>
      trail
        .filter((_, at) => isOnGlobe || at !== index)
        .slice(-most)
        .reverse(),
    // If an arrow led to the camera on the screen.
    hasSteps: () => hasSteps,
    ask(camera, step) {
      // From the globe the way back leads to where the trail stands.
      asked = { camera, index: isOnGlobe ? index : index + step };
    },
    // Hears each camera that shows, or null for the globe, that keeps the trail. Gives "step" after an arrow, "new" for a camera that came
    // in another way, or "same" when nothing changed.
    arrive(camera) {
      const step = asked;
      asked = null;
      if (camera === null) {
        isOnGlobe = true;
        hasSteps = false;
        return "new";
      }
      const isHere = trail[index]?.id === camera.id;
      if (step?.camera.id === camera.id) {
        isOnGlobe = false;
        index = step.index;
        trail[index] = camera;
        hasSteps = true;
        return "step";
      }
      if (isHere && !isOnGlobe) {
        return "same";
      }
      isOnGlobe = false;
      hasSteps = false;
      start = camera;
      // The button Back of the browser goes along the trail too.
      if (trail[index - 1]?.id === camera.id) {
        index -= 1;
      } else if (!isHere) {
        trail = [...trail.slice(0, index + 1), camera];
        index = trail.length - 1;
      }
      return "new";
    },
  };
}
