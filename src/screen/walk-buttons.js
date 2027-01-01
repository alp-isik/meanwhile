// The two arrows of the walk (../cameras/walk.js): to the next camera around, and back through those that just showed. Both keep
// their place, and one that leads nowhere is only dimmed, so nothing moves and the keyboard stays on it. They work the same for the small
// picture of a dot (peek.js). On the globe with none the way back opens the camera that showed last.
import { createWalk } from "../cameras/walk.js";
import { getFullPicture } from "../data/camera-pictures.js";
import { findNearest, toPoints } from "../globe/sphere.js";
import { formatKm, nameAlone } from "../places/places.js";

const HERE_KM = 0.05;

// "right here", "400 m", "2 km", and far away in round numbers.
function formatStep(km) {
  if (km < HERE_KM) {
    return "right here";
  }
  if (km < 0.95) {
    return `${Math.round(km * 10) * 100} m`;
  }
  return km < 100 ? `${Math.round(km)} km` : formatKm(km);
}

// Farther away than this the name of the town says more than the spot.
const TOWN_KM = 10;

// { name: "Bergen", way: "300 km" }, and in the same town the spot: { name: "Bygdøy", way: "2 km" }. from: null on the globe.
function describeStep(from, to) {
  if (from === null) {
    return { name: nameAlone(to), way: to.spot };
  }
  const { km } = findNearest(toPoints([to]), from);
  const name = to.name === from.name || km < TOWN_KM ? to.spot : nameAlone(to);
  return { name, way: formatStep(km) };
}

const loadPicture = (camera) => getFullPicture(camera).catch(() => {});

// getLists: gives { cameras } of each list that shows. getCamera: the one on the screen, whole or as a small picture, or null. isSmall():
// true for a small picture, that needs no large one before. goTo: goes to another one.
// getListSteps: gives { next, back } while a list plays, whose order the arrows follow, else null.
// isWaiting: true while a picture is on its way. moment: from createMoment(), says what an arrow did.
export function createWalkButtons({
  getLists,
  getCamera,
  isSmall,
  getListSteps,
  goTo,
  isWaiting,
  moment,
}) {
  const get = (id) => document.getElementById(id);
  const message = get("walk-message");
  const walk = createWalk(getLists);
  let ahead = null;
  // The camera that an arrow led to.
  let pressed = null;
  // The arrows that said already what they do.
  const said = new Set();

  function sayWhatItDid(step) {
    if (said.has(step)) {
      return;
    }
    // After a way back the right arrow goes forward on it, and that is not the nearest one.
    const next = said.has(-1) ? "Next camera" : "Nearest camera";
    const inList = getListSteps() !== null;
    said.add(step);
    if (inList) {
      moment.tell(step === 1 ? "Next saved camera" : "Saved camera before");
    } else {
      moment.tell(step === 1 ? next : "Camera before");
    }
  }

  function createArrow(button, labels, step) {
    const place = button.querySelector(".tip span");
    const way = button.querySelector(".tip b");
    let camera = null;
    const loadBefore = () => camera !== null && !isSmall() && loadPicture(camera);
    button.addEventListener("pointerenter", loadBefore);
    button.addEventListener("focus", loadBefore);
    button.addEventListener("click", () => {
      if (camera === null) {
        moment.tell(getCamera() === null ? labels.onGlobe : labels.none, { isHeard: false });
      } else {
        sayWhatItDid(step);
        pressed = camera;
        // In a list the trail of the walk takes the camera as one that came in another way.
        if (getListSteps() === null) {
          walk.ask(camera, step);
        }
        goTo(camera);
      }
    });
    return {
      getCamera: () => camera,
      show(next) {
        camera = next;
        const here = camera === null ? null : describeStep(getCamera(), camera);
        place.textContent = here?.name;
        way.textContent = here?.way;
        button.setAttribute("aria-disabled", camera === null);
        button.setAttribute(
          "aria-label",
          camera === null ? labels.none : `${labels.to} ${here.name}, ${here.way}`,
        );
      },
    };
  }

  const next = createArrow(
    get("walk-next"),
    {
      to: "Next camera:",
      none: "No other camera to go to",
      onGlobe: "Open a camera first: this goes to the next one",
    },
    1,
  );
  const back = createArrow(
    get("walk-back"),
    {
      to: "Back to",
      none: "No camera showed before this one",
      onGlobe: "No camera showed yet",
    },
    -1,
  );

  // When other lists show, or after an answer about the live videos. On the globe nothing is the next one.
  function update() {
    const steps = getListSteps() ?? {
      next: getCamera() === null ? null : walk.findNext(),
      back: walk.getBefore(),
    };
    next.show(steps.next);
    back.show(steps.back);
  }

  // For a new camera on the screen, or the globe.
  function show() {
    const camera = getCamera();
    walk.arrive(camera);
    update();
    // The focus stays on the arrow, so a screen reader hears here where it is now.
    const isStep = camera !== null && camera === pressed;
    pressed = null;
    message.textContent = isStep ? `${nameAlone(camera)}: ${camera.spot}` : "";
  }

  // Who walks gets the next picture before the press, one ahead and only after the one on the screen. Runs each second.
  function loadAhead() {
    const camera = next.getCamera();
    if (
      getCamera() === null ||
      isSmall() ||
      !walk.hasSteps() ||
      navigator.connection?.saveData ||
      isWaiting() ||
      camera === ahead
    ) {
      return;
    }
    ahead = camera;
    if (camera !== null) {
      loadPicture(camera);
    }
  }

  return { show, update, loadAhead, getSeen: walk.getSeen };
}
