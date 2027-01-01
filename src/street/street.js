// Close to the ground a street map takes the place of our Earth. It lies under the canvas of the globe, at the same place and the same
// scale. On the way down the Earth gets dark and calm, and fades away over it. The dots, the hand and the names stay those of the globe.
// The map is a large library, so it loads only for who comes near. When it or its tiles do not come, the Earth stays, or comes back.
import { DEGREES, EARTH_KM, toSpherePoint } from "../globe/sphere.js";
import { VIEW_DEGREES } from "../globe/seat.js";
import { NEAREST } from "../globe/view.js";
import { listDotsAround } from "./dots-around.js";
import { VEIL_ORDER, createVeil } from "./veil.js";
import { createStreetCredit } from "./street-credit.js";
import "./street.css";

const toDistance = (km) => 1 + km / EARTH_KM;
// From so high on it loads, so it is there when the visitor comes down.
const LOAD_AT = toDistance(900);
// The Earth gives way to the map between these two heights.
const [FIRST_KM, LAST_KM] = [620, 240];
// The way from one to the other takes this at least, such as when the map comes late.
const FADE_MS = 900;
// About level 17 of the map in a normal window: a few hundred meters from edge to edge.
const NEAREST_STREET = toDistance(0.75);
const TILE_PIXELS = 512;
// A map that did not load is asked again after so long, and each time after twice as long.
const [FIRST_RETRY_MS, LAST_RETRY_MS] = [8000, 5 * 60 * 1000];
// Out of the streets when their map stops.
const LEAVE_MS = 900;

// The names of the map make room for our dots when the globe rests so long. From higher up the map has no names.
const REST_MS = 200;
const NAMES_AT = toDistance(60);

const WORDS = {
  broken: "A part of the street map does not come. Trying again.",
  empty: "The street map does not come. Here is the Earth again.",
};

// How much of the way to the street map is done at this height: each step of a zoom counts the same.
export function getNear(distance) {
  const km = (distance - 1) * EARTH_KM;
  return Math.min(1, Math.max(0, Math.log(FIRST_KM / km) / Math.log(FIRST_KM / LAST_KM)));
}

// The level of the map with the same scale as the globe.
export function getLevel({ latitude, distance }, windowHeight) {
  const pixel = ((distance - 1) * 2 * Math.tan((VIEW_DEGREES / 2) * DEGREES)) / windowHeight;
  return Math.log2((2 * Math.PI * Math.cos(latitude * DEGREES)) / (TILE_PIXELS * pixel));
}

// The free room around the map that puts its middle where the middle of the Earth stands.
export function getPadding({ width, height }, { x, y }) {
  return {
    left: Math.max(0, 2 * x - width),
    right: Math.max(0, width - 2 * x),
    top: Math.max(0, 2 * y - height),
    bottom: Math.max(0, height - 2 * y),
  };
}

// 0 in the night, 1 by day. sun: its direction.
function getDay({ latitude, longitude }, sun) {
  const [x, y, z] = toSpherePoint(latitude, longitude);
  return Math.min(1, Math.max(0, (x * sun.x + y * sun.y + z * sun.z + 0.1) / 0.26));
}

// sun: its direction, from earth.js. getLists(): { cameras, dots } of each list that shows. say(text): shows a few words for a moment.
export function startStreets(globe, { isCalm, sun, getLists, say }) {
  const { view, size } = globe;
  const veil = createVeil(globe);
  const credit = createStreetCredit();
  // What the map covers needs no drawing, with what it was before.
  const hidden = new Map();
  let map = null;
  let isLoading = false;
  let retryMs = FIRST_RETRY_MS;
  // The map may show: its tiles were here when the Earth began to give way.
  let isOpen = false;
  let isEarthHidden = false;
  let share = 0;
  let lastMs = 0;
  let lastState = "here";
  let resting;

  function getCamera() {
    return {
      center: [view.longitude, view.latitude],
      zoom: getLevel(view, size.height),
      padding: getPadding(size, {
        x: size.width / 2 - globe.camera.view.offsetX,
        y: size.height / 2 - globe.camera.view.offsetY,
      }),
    };
  }

  async function load() {
    isLoading = true;
    const holder = document.createElement("div");
    holder.id = "street";
    holder.setAttribute("aria-hidden", "true");
    globe.canvas.before(holder);
    try {
      const { createStreetMap } = await import("./street-map.js");
      map = await createStreetMap(holder, getCamera(), globe.requestDraw);
      performance.mark("street-map");
      globe.requestDraw();
    } catch (error) {
      console.error(error);
      holder.remove();
      setTimeout(() => {
        isLoading = false;
        globe.requestDraw();
      }, retryMs);
      retryMs = Math.min(LAST_RETRY_MS, 2 * retryMs);
    }
  }

  function hideEarth() {
    for (const part of globe.scene.children) {
      if (part.renderOrder < VEIL_ORDER) {
        if (!hidden.has(part)) {
          hidden.set(part, part.visible);
        }
        part.visible = false;
      }
    }
  }

  function showEarth() {
    hidden.forEach((isVisible, part) => (part.visible = isVisible));
    hidden.clear();
  }

  function open() {
    isOpen = true;
    globe.setNearest(NEAREST_STREET);
  }

  // Our own Earth is not sharp so near, so the view goes up to where it is.
  function close() {
    isOpen = false;
    if (view.distance < NEAREST) {
      globe.flyTo({ ...view, distance: NEAREST }, isCalm() ? 0 : LEAVE_MS).then(() => {
        if (!isOpen) {
          globe.setNearest(NEAREST);
        }
      });
    } else {
      globe.setNearest(NEAREST);
    }
  }

  function followState() {
    const state = map.getState();
    if (state === "loading") {
      return;
    }
    if (isOpen && state !== lastState && WORDS[state] !== undefined) {
      say(WORDS[state]);
    }
    lastState = state;
    if (isOpen && state === "empty") {
      close();
    } else if (!isOpen && state === "here") {
      open();
    }
  }

  function keepDotsFree() {
    clearTimeout(resting);
    if (isEarthHidden && view.distance < NAMES_AT) {
      resting = setTimeout(() => map.keepFree(listDotsAround(globe, getLists())), REST_MS);
    }
  }

  globe.isEarthHidden = () => isEarthHidden;
  globe.onFrame((nowMs) => {
    const step = isCalm() ? 1 : Math.min(50, nowMs - lastMs) / FADE_MS;
    lastMs = nowMs;
    if (!isLoading && view.distance < LOAD_AT) {
      load();
    }
    if (map === null) {
      return false;
    }
    const near = getNear(view.distance);
    if (near === 0 && share === 0) {
      // Who comes down somewhere else waits for the tiles of that place.
      isOpen = false;
    } else if (!globe.isCovered()) {
      map.move(getCamera());
      followState();
    }
    const goal = isOpen ? near : 0;
    share += Math.min(step, Math.max(-step, goal - share));
    const shown = veil.setShare(share, getDay(view, sun));
    isEarthHidden = shown === 1;
    credit.show(shown > 0);
    if (isEarthHidden) {
      hideEarth();
    } else {
      showEarth();
    }
    keepDotsFree();
    return share !== goal;
  });
  globe.requestDraw();
}
