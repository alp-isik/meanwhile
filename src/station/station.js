// The International Space Station: one dot that moves, with the live video of NASA. It has the parts of a film (../films/films.js), and
// its place changes all the time. Without its orbit it is not there at all.
import { toFilm } from "../films/films.js";
import { getSunHeight } from "../globe/sky/sun.js";
import { toSpherePoint } from "../globe/sphere.js";
import { findStationPlace, findStationWay } from "./orbit.js";
import { TAIL_PIXELS, TAIL_POINTS } from "./tail.js";

const ADDRESS = "live-space-station";
// In radii of the Earth, so 1000 km. The true 420 km look as if it lay on the ground. Higher, it would leave the window at the edge.
const HEIGHT = 0.16;
// From near it comes down with the eye, or it would be behind us: this part of our height at most.
const MOST_OF_HEIGHT = 0.1;
// While the globe rests, a smaller step is no reason to draw it.
const STEP_PIXELS = 0.5;
const HOUR_MS = 60 * 60 * 1000;
// With the sun this far under the horizon the ground is dark.
const DARK_DEGREES = -6;

export const isStation = (address) => address === ADDRESS;

export const STATION = {
  ...toFilm({
    id: ADDRESS,
    before: "on the",
    name: "International Space Station",
    spot: "Flying 420 km above us",
    // It has the time of UTC, that stands in the corner already.
    zone: "",
    youtube: "1NnJYU17ulc",
    by: "NASA",
  }),
  isInSpace: true,
  otherNames: ["ISS", "NASA", "Space Station"],
};

// getOrbit: from orbit-data.js. addDot(point) and addTail(way): give its dot and its tail, as createStationDot() and createTail() do.
// name: from createStationName().
export function createStation(globe, { getOrbit, addDot, addTail, name }) {
  // Only one object for ever, so the picture, the words and the globe that hold it see each new place.
  const camera = { ...STATION };
  const point = new Float32Array(3);
  // The points of the tail, the first one at the dot.
  const way = new Float32Array(TAIL_POINTS * 3);
  let orbit = null;
  let dot = null;
  let tail = null;
  let isVisible = true;
  let askedAtMs = 0;

  function move() {
    const height = Math.min(HEIGHT, MOST_OF_HEIGHT * (globe.view.distance - 1));
    const degrees = TAIL_PIXELS * globe.getDegreesPerPixel();
    const places = findStationWay(orbit, new Date(), degrees, TAIL_POINTS);
    places.forEach(({ latitude, longitude }, i) =>
      way.set(
        toSpherePoint(latitude, longitude).map((part) => part * (1 + height)),
        i * 3,
      ),
    );
    Object.assign(camera, places[0], { height });
    point.set(way.subarray(0, 3));
  }

  // Only what moves the globe draws it: this takes the place of the moment along.
  globe.onFrame(() => {
    if (dot !== null && isVisible) {
      move();
      name.put(globe.getPoint(camera), isInWindow());
    }
  });

  // Gives true when it is on the globe.
  async function load() {
    askedAtMs = Date.now();
    orbit = (await getOrbit()) ?? orbit;
    if (orbit === null) {
      return false;
    }
    move();
    if (dot === null) {
      const { choose, ...rest } = addDot(point);
      dot = {
        ...rest,
        // The label of the mouse says the name too.
        choose(isChosen) {
          if (isChosen) {
            name.end();
          }
          choose(isChosen);
        },
      };
      dot.setVisible(isVisible);
      tail = addTail(way);
      tail.setVisible(isVisible);
    }
    return true;
  }

  function isInWindow({ x, y } = globe.getPoint(camera)) {
    const { width, height } = globe.size;
    return !globe.isBehindEarth(camera) && x > 0 && y > 0 && x < width && y < height;
  }

  return {
    load,
    // Takes its camera to the place of this moment, for who needs it while the globe does not show.
    move,
    find: (address) => (dot !== null && isStation(address) ? camera : null),
    getCameras: () => (dot === null ? [] : [camera]),
    // For who points at it: { camera, dot }, or null when it does not show.
    getShown: () => (dot === null || !isVisible ? null : { camera, dot }),
    setVisible(nextIsVisible) {
      isVisible = nextIsVisible;
      tail?.setVisible(isVisible);
      dot?.setVisible(isVisible);
      name.setVisible(isVisible);
    },
    showSaved: (addresses) => dot?.showSaved(addresses.includes(camera.id)),
    isInTheDark: () => getSunHeight(new Date(), camera) < DARK_DEGREES,
    // Runs each second while the globe shows. Gives true when the dot took a step that someone can see.
    step() {
      if (dot === null || !isVisible || document.hidden) {
        return false;
      }
      if (Date.now() - askedAtMs > HOUR_MS) {
        // A page can stay open for days, and the data of a new day is a little better.
        load();
      }
      const before = globe.getPoint(camera);
      const next = globe.getPoint({ ...camera, ...findStationPlace(orbit, new Date()) });
      const isStep = Math.hypot(next.x - before.x, next.y - before.y) >= STEP_PIXELS;
      if (!isStep || !(isInWindow(before) || isInWindow(next))) {
        return false;
      }
      move();
      globe.requestDraw();
      return true;
    },
  };
}
