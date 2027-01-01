// What happens at the point that the mouse, a finger or the keyboard looks at. The one camera that a press would open there is chosen: its
// dot stands out, with its name next to it. Where no camera is near, it says which place lies there, and a press flies closer.
import { isOfKind } from "../cameras/camera-kind.js";
import { findNearestOfAll } from "../cameras/cameras.js";
import { findCamerasHere } from "../cameras/cameras-here.js";
import { DEGREES, EARTH_KM, toSpherePoint } from "../globe/sphere.js";
import { describeWay } from "../places/places.js";
import { clearMessage, sayForKey, stopMessage } from "./key-message.js";
import { hideLabel, showDotLabel, showLabel } from "./place-label.js";
import { showGlobeWords, showNote } from "./words.js";

// The point is on a dot when it is so near on the screen. A finger is thick.
const DOT_PIXELS = 14;
const FINGER_PIXELS = 32;
// With no camera so near the place of a press, the note says that there is none yet.
const NEAR_KM = 100;
// After a press the hand is never quite still.
const STILL_PIXELS = 6;
// The label of a dot keeps so far away from the mouse, or from the finger that hides what lies under it.
const MOUSE_ROOM = 16;
const FINGER_ROOM = 44;
const CLOSER = 2.4;
// Who is that near already comes down by this part of the height with each press.
const HALF = 0.5;
const FLIGHT_MS = 900;
// Closer to the edge of the Earth the plus lies so flat that nobody sees it, so there the mouse is an arrow already. 1 is the middle.
const FLATTEST = 0.12;
// What the filter looks for.
const WANTED = { pictures: "photo", films: "live video" };

// getLists: gives { kind, cameras, dots, places, more, station } as far as they have come, else null. more: a list of { cameras, dots }, of
// the plain live videos and the road cameras. station: { camera, dot } of the space station, that flies over all of them.
// moment: from createMoment(), says it when a press can open nothing. peek: from createPeek(), the small picture that comes out of a dot.
export function createPointing(globe, { getLists, plus, mark, openCamera, moment, isCalm, peek }) {
  // The camera whose dot the mouse or a finger is on, or null.
  let restsOn = null;
  // The camera on its way to the window. Its dot stands out until its picture covers the globe.
  let held = null;
  // Where the press on it was.
  let pressedAt = null;
  // The dots that know which one stands out.
  let told = [];
  // The camera of the label, with all that share its dot. Worked out only when another dot stands out, other lists show, or
  // the height is another one.
  let shared = { camera: null, height: 0, here: [] };
  // What the last look at a point was: { x, y, by }, or null while nobody looks.
  let looked = null;

  // The dot that stands out while nobody points: that of the camera on its way, or of the small picture that stays.
  const getKept = () => held ?? peek.getPinned();

  const getStation = () => getLists().station ?? null;

  // It lies over the ground, so its point in the window counts and not its place.
  function isOnStation(x, y, reach) {
    const station = getStation();
    if (station === null || globe.isBehindEarth(station.camera)) {
      return false;
    }
    const at = globe.getPoint(station.camera);
    return Math.hypot(at.x - x, at.y - y) < reach;
  }

  const getDotLists = () => {
    const { cameras, dots, more } = getLists();
    return cameras === null ? [] : [{ cameras, dots }, ...more];
  };

  // The camera that a press opens at this point of the window, or null: the station, else the nearest one that has a dot, when it is
  // near enough. place: the one under the point, or null beside the Earth. reach: in pixels.
  function findTarget(x, y, place, reach) {
    if (isOnStation(x, y, reach)) {
      return getStation().camera;
    }
    const lists = getDotLists();
    if (lists.length === 0 || place === null) {
      return null;
    }
    const { camera, km } = findNearestOfAll(lists, place);
    const pixels = km / (globe.getDegreesPerPixel() * DEGREES * EARTH_KM);
    return pixels < reach ? camera : null;
  }

  // If a dot shows on this side of the Earth, in the middle half of the window over `bottom` (in pixels, the upper edge of the bar). A
  // few small ones at the edge are easy to miss, above all at night.
  function hasDotInView(bottom) {
    const isInMiddle = (at, length) => at > length / 4 && at < (length * 3) / 4;
    const isInView = (place) => {
      const { x, y } = globe.getPoint(place);
      return isInMiddle(x, globe.size.width) && isInMiddle(y, bottom);
    };
    const station = getStation();
    if (station !== null && !globe.isBehindEarth(station.camera) && isInView(station.camera)) {
      return true;
    }
    return getDotLists().some(({ cameras, dots }) =>
      cameras.all.some(
        (camera, i) => dots.isShown(i) && globe.getSteepness(camera) > FLATTEST && isInView(camera),
      ),
    );
  }

  const hasCameraNear = (place) =>
    getDotLists().some(({ cameras }) => cameras.findNearest(place).km < NEAR_KM);

  function getCamerasHere(camera) {
    const height = globe.getDegreesPerPixel();
    if (shared.camera !== camera || shared.height !== height) {
      shared = { camera, height, here: findCamerasHere(getDotLists(), camera) };
    }
    return shared.here;
  }

  // Only one dot stands out, of all lists.
  function choose(camera) {
    const lists = getDotLists();
    // By its address: a list that came again holds the same camera as another object.
    const places = lists.map(({ cameras }) =>
      camera === null ? -1 : cameras.all.findIndex(({ id }) => id === camera.id),
    );
    const station = getStation();
    const isOfStation = station !== null && station.camera === camera;
    const hasDot = places.some((index) => index !== -1);
    const ground = hasDot ? toSpherePoint(camera.latitude, camera.longitude) : null;
    station?.dot.choose(isOfStation);
    const next = lists.map(({ dots }) => dots);
    told.filter((dots) => !next.includes(dots)).forEach((dots) => dots.choose(-1, null));
    lists.forEach(({ dots }, i) => dots.choose(places[i], ground));
    told = next;
  }

  // The plus is the mouse on the Earth, and beside it the arrow comes back. Always one of the two.
  function showPlus(place, isMouse = true) {
    plus.putOn(place);
    globe.canvas.classList.toggle("is-on-earth", isMouse && place !== null);
  }

  // The place on the Earth under a point, or null beside it.
  function pick(x, y) {
    const place = globe.pick(x, y);
    return place !== null && globe.getSteepness(place) > FLATTEST ? place : null;
  }

  function leave() {
    looked = null;
    stopMessage();
    peek.leave();
    showPlus(null);
    globe.canvas.classList.remove("is-on-dot");
    choose(getKept());
    restsOn = null;
    hideLabel();
  }

  // The globe turns under a mouse that rests: the plus stays with the mouse, and no names rush by.
  function follow(x, y) {
    leave();
    if (document.body.classList.contains("is-resting")) {
      return;
    }
    showPlus(pick(x, y));
  }

  // Gives the words of the label, or "" without one.
  function lookAt(x, y, by) {
    const { isFinger = false, isMouse = false } = by;
    const place = pick(x, y);
    const camera = findTarget(x, y, place, isFinger ? FINGER_PIXELS : DOT_PIXELS);
    if (place === null && camera === null) {
      leave();
      return "";
    }
    looked = { x, y, by };
    choose(camera ?? getKept());
    restsOn = camera;
    globe.canvas.classList.toggle("is-on-dot", isMouse && camera !== null);
    showPlus(camera === null || !(isMouse || isFinger) ? place : null, isMouse);
    const { places } = getLists();
    if (camera === null) {
      peek.leave();
    } else if (isMouse) {
      peek.watch(camera, getCamerasHere(camera), { x, y });
    }
    if (camera !== null) {
      const hand = { x, y, reach: isFinger ? FINGER_ROOM : MOUSE_ROOM };
      const here = getCamerasHere(camera);
      const words = showDotLabel(here, camera, globe.getPoint(camera), hand, globe.size);
      // The small picture has the same words under it.
      if (peek.getCamera() === camera) {
        hideLabel();
      }
      return words;
    }
    if (places === null) {
      hideLabel();
      return "";
    }
    const nearest = places.findNearest(place);
    const text = describeWay(nearest.place, nearest.km);
    showLabel(nearest.place, text, { x, y }, globe.size.seat.roomWidth);
    return text;
  }

  function point(x, y) {
    if (pressedAt !== null && Math.hypot(x - pressedAt.x, y - pressedAt.y) < STILL_PIXELS) {
      return;
    }
    pressedAt = null;
    clearMessage();
    lookAt(x, y, { isMouse: true });
  }

  // The mouse rests somewhere else, and keeps its arrow. The plus stays in the middle.
  const pointWithKey = (x, y) => sayForKey(lookAt(x, y, { isKey: true }));

  // A finger lies on the globe, and did not move yet.
  function touch(x, y) {
    clearMessage();
    lookAt(x, y, { isFinger: true });
  }

  // This camera is on its way to the window.
  function hold(camera) {
    held = camera;
    peek.giveWay();
    clearMessage();
    leave();
  }

  function letGo() {
    held = null;
    pressedAt = null;
    leave();
  }

  function press(x, y, isFinger = false) {
    const place = globe.pick(x, y);
    const { cameras, places, kind } = getLists();
    if (cameras === null) {
      moment.tell("The cameras are on their way.");
      return;
    }
    const camera = findTarget(x, y, place, isFinger ? FINGER_PIXELS : DOT_PIXELS);
    // A press beside the small picture only closes it.
    if (camera === null && peek.getPinned() !== null) {
      peek.close();
      leave();
      return;
    }
    // A thumb that hit nothing moves nothing: it zooms with two fingers.
    if (camera === null && isFinger) {
      leave();
      moment.tell("No camera there. Two fingers zoom in.");
      return;
    }
    mark.putOn(null);
    if (camera !== null && peek.press(camera, getCamerasHere(camera), { x, y }, isFinger)) {
      // A finger that went up looks at nothing.
      looked = isFinger ? null : looked;
      choose(camera);
      hideLabel();
      return;
    }
    if (camera !== null) {
      pressedAt = { x, y };
      hold(camera);
      openCamera(camera);
      return;
    }
    if (place === null) {
      return;
    }
    leave();
    showPlus(pick(x, y));
    const distance = Math.min(1 + (globe.view.distance - 1) * HALF, CLOSER);
    globe.flyTo({ ...place, distance }, isCalm() ? 0 : FLIGHT_MS);
    // Of the webcams of Windy only some are here, so nobody knows that there is none.
    if (hasCameraNear(place) || kind === "webcams") {
      showGlobeWords();
      return;
    }
    const near = places === null ? "here" : `near ${places.findNearest(place).place.name}`;
    showGlobeWords();
    showNote(`There is no ${WANTED[kind] ?? "open camera"} ${near} yet.`);
  }

  // Enter opens the camera of the small picture, until the keys lead to another dot.
  function pressWithKey(x, y) {
    const pinned = peek.getPinned();
    if (pinned !== null && !looked?.by.isKey) {
      hold(pinned);
      openCamera(pinned);
      return;
    }
    press(x, y);
    if (peek.getPinned() !== null) {
      sayForKey(
        "A small picture shows. Enter opens the camera, and the arrow keys lead to the next one.",
      );
    }
  }

  // An arrow of the bar led from one small picture to this camera. gap: how far the next more important dot is.
  function stepTo(camera, gap) {
    looked = null;
    pressedAt = null;
    peek.step(camera, getCamerasHere(camera), gap);
    choose(camera);
  }

  // The small picture is gone: its dot does not stand out any more.
  function peekHasClosed() {
    if (looked === null) {
      choose(getKept());
    }
  }

  // While a small picture is kept, these keys lead to the next one and do not turn the globe.
  const leavesKey = (key) =>
    peek.getPinned() !== null && (key === "ArrowLeft" || key === "ArrowRight");

  // True while the mouse rests on a dot.
  const isOnDot = () => restsOn !== null;

  // The kind changed, or more dots came: another camera may be the nearest one to the same point now.
  function listsHaveChanged() {
    shared = { camera: null, height: 0, here: [] };
    const pinned = peek.getPinned();
    if (pinned !== null && !isOfKind(pinned, getLists().kind)) {
      peek.close();
    }
    if (looked === null) {
      choose(getKept());
      return;
    }
    const { x, y, by } = looked;
    if (by.isKey) {
      pointWithKey(x, y);
    } else {
      lookAt(x, y, by);
    }
  }

  // The dot of the station took a step: away from a mouse that rests, or under it. Its label goes with it.
  function stationHasMoved() {
    const { camera } = getStation();
    if (looked === null) {
      if (held === camera) {
        choose(held);
      }
      return;
    }
    const { x, y, by } = looked;
    if (restsOn === camera || isOnStation(x, y, by.isFinger ? FINGER_PIXELS : DOT_PIXELS)) {
      lookAt(x, y, by);
    }
  }

  return {
    hasDotInView,
    isOnDot,
    point,
    follow,
    pointWithKey,
    touch,
    leave,
    press,
    pressWithKey,
    stepTo,
    peekHasClosed,
    leavesKey,
    hold,
    letGo,
    listsHaveChanged,
    stationHasMoved,
  };
}
