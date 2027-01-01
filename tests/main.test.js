// Where the address leads: a live video with the button Back, and a searched place without the cameras. The parts
// that draw are left out.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import fs from "node:fs";
import counts from "../src/cameras/counts.json";
import { createView } from "../src/globe/view.js";

const ORBIT = fs.readFileSync(new URL("../public/station.json", import.meta.url), "utf8");

const parts = vi.hoisted(() => ({ canLoadCameras: true }));
const nothing = () => {};

vi.mock("../src/globe/globe.js", () => ({
  createGlobe: () => ({
    flyTo: parts.flyTo,
    getHomeDistance: () => 4,
    onFrame: (frame) => (parts.frame = frame),
    requestDraw() {},
    pick: () => null,
    getDegreesPerPixel: () => 0.01,
    isEarthHidden: () => parts.isOnStreets === true,
    view: parts.view,
  }),
}));
vi.mock("../src/street/street.js", () => ({ startStreets() {} }));
vi.mock("../src/globe/earth/earth.js", () => ({
  createEarth: () => ({
    uniforms: { uSun: {} },
    setTime() {},
    showFirst: async () => {
      parts.hasFirstEarth = true;
    },
    async showFine() {
      parts.fineAsks += 1;
      if (parts.isCut) {
        throw new Error("no line");
      }
    },
    async showClouds() {
      parts.cloudAsks += 1;
      if (parts.isCut) {
        throw new Error("no line");
      }
      return "2026-12-26";
    },
  }),
}));
vi.mock("../src/cameras/camera-view.js", () => ({
  createCameraView: () => ({
    open(camera, how) {
      parts.shown = camera;
      parts.how = how;
      parts.opened += 1;
    },
    close(landDistance) {
      parts.shown = null;
      parts.landDistance = landDistance;
    },
    getCamera: () => parts.shown,
    skip() {},
    playOn() {},
    leaveForGlobe() {
      parts.globePresses += 1;
      return false;
    },
    renew() {},
    isWaiting: () => false,
    isPlaying: () => parts.isPlaying,
    isInAd: () => parts.isInAd,
  }),
}));
vi.mock("../src/cameras/cameras.js", async (importOriginal) => {
  const { createCameras, findNearestOfAll } = await importOriginal();
  return {
    createCameras,
    findNearestOfAll,
    async loadCameras() {
      await parts.camerasWait;
      if (!parts.canLoadCameras) {
        throw new Error("no line");
      }
      return createCameras([CAMERA]);
    },
  };
});
vi.mock("../src/cameras/roads/roads.js", () => ({
  ROAD_COUNTRY_NAMES: ["norway", "iowa"],
  ONLY_VIDEO_COUNTRIES: new Set(),
  VIDEO_COUNTRIES: new Set(),
  findRoadCountry: (id) => /^road-(norway|iowa)-/.exec(id)?.[1] ?? null,
  // As if Hawaii was in Iowa.
  listRoadCountries: ({ longitude }) => {
    if (longitude < -80) {
      return ["iowa"];
    }
    return longitude > 0 ? ["norway"] : [];
  },
  async loadRoads(country) {
    parts.roadLoads.push(country);
    await parts.roadsWait;
    if (!parts.canLoadRoads) {
      throw new Error("no line");
    }
    return country === "norway" ? [ROAD] : [ROAD_OF_IOWA, ROAD_AT_FILM];
  },
}));
vi.mock("../src/films/more-films.js", async (importOriginal) => ({
  ...(await importOriginal()),
  async loadMoreFilms() {
    parts.filmLoads += 1;
    if (!parts.canLoadFilms) {
      throw new Error("no line");
    }
    return [FILM_OF_TIMBUKTU, FILM_AT_TEIDE, FILM_OF_SHIBUYA];
  },
}));
vi.mock("../src/search/search-box.js", () => ({
  createSearch(options) {
    parts.goToPlace = options.goToPlace;
    parts.goToFound = options.goToCamera;
    parts.getSearched = () => options.getLists().cameras.map(({ id }) => id);
    return { listsHaveCome() {}, camerasHaveChanged() {} };
  },
}));
vi.mock("../src/screen/words.js", () => ({
  showGlobeWords() {},
  showHint: (isWaiting) => (parts.saysWindyIsSilent = isWaiting),
  showNoCameras: () => (parts.saysNoCameras = true),
  showNoGlobe() {},
  showNote: (note) => (parts.note = note),
  showNearest: (nearest) => (parts.nearest = nearest),
  showPlaceWords: (...words) => (parts.placeWords = words),
  showWayToTown: (camera, way) => (parts.wayToTown = way),
  updateWords() {},
}));
vi.mock("../src/globe/dots/camera-dots.js", () => ({
  DOT_LOOKS: {},
  createCameraDots(_, first, { isOpened }) {
    parts.isOpened = isOpened;
    const all = [];
    function add(cameras) {
      if (cameras.all.some(({ id }) => id === parts.badDot)) {
        throw new Error("no room");
      }
      all.push(...cameras.all);
      parts.withDot.push(...cameras.all.map(({ id }) => id));
    }
    add(first);
    return {
      add,
      setVisible() {},
      showSaved: (_, savedDots) => (parts.savedDots = savedDots),
      updateOpened: (ids) =>
        parts.recolored.push(...ids.filter((id) => all.some((one) => one.id === id))),
      getGap: (index) => (all[index].id === FILM_AT_TEIDE.id ? 0 : 1),
    };
  },
}));
vi.mock("../src/station/station-dot.js", async (importOriginal) => ({
  ...(await importOriginal()),
  createStationDot() {
    parts.withDot.push("live-space-station");
    return { setVisible() {}, showSaved() {}, choose() {} };
  },
}));
vi.mock("../src/station/station-name.js", () => ({
  createStationName: () => ({ put() {}, setVisible() {}, end() {} }),
}));
vi.mock("../src/station/tail.js", async (importOriginal) => ({
  ...(await importOriginal()),
  createTail: () => ({ setVisible() {} }),
}));
vi.mock("../src/globe/earth/borders.js", () => ({ createBorders: () => ({ load() {} }) }));
vi.mock("../src/globe/sky/space.js", () => ({ createSpace: () => ({ setTime() {} }) }));
vi.mock("../src/globe/plus.js", () => ({ createPlus: () => ({ putOn() {} }) }));
vi.mock("../src/globe/press-ring.js", () => ({ createPressRing: () => ({ putOn() {} }) }));
vi.mock("../src/screen/press-look.js", () => ({ startPressLook: () => ({ buzz() {} }) }));
vi.mock("../src/globe/turn.js", () => ({
  createTurn(_, mayTurn) {
    parts.mayTurn = mayTurn;
    return { wait() {}, isTurning() {} };
  },
}));
vi.mock("../src/globe/hands.js", () => ({ addHands() {} }));
vi.mock("../src/places/names.js", () => ({ createNames: () => (parts.hasNames = true) }));
vi.mock("../src/windy/windy.js", async (importOriginal) => ({
  ...(await importOriginal()),
  // "" as in the app that is online: no webcams of Windy.
  get WINDY_SERVICE() {
    return parts.windyService;
  },
}));
vi.mock("../src/windy/windy-dots.js", () => ({
  NEAR: 3,
  createWindyDots(_, __, { farthest, getPointsBefore, onChange }) {
    if (farthest === Infinity) {
      parts.hearWindy = onChange;
    } else {
      parts.getPointsBeforeWindy = getPointsBefore;
    }
    return {
      cameras: {
        all: [],
        points: new Float32Array(),
        findByAddress: () => null,
        findInTown: () => null,
      },
      hasDots: () => false,
      isSilent: () => parts.isWindySilent,
      // What stands before the dots of Windy when they make room.
      giveWay: () => parts.windyGaveWayTo.push(getPointsBefore().length / 3),
      dots: { setVisible() {}, showSaved() {}, updateOpened() {} },
    };
  },
}));
vi.mock("../src/places/places.js", async (importOriginal) => ({
  ...(await importOriginal()),
  async loadPlaces() {
    if (parts.isCut) {
      throw new Error("no line");
    }
    const places = { all: [TROMSO], landmarks: [] };
    places.addLandmarks = async () => {
      places.landmarks = [LOFOTEN];
      return true;
    };
    places.addSmall = async () => {
      places.all = [TROMSO, SMALL_TOWN];
      return true;
    };
    return places;
  },
}));
vi.mock("../src/films/film-screen.js", () => ({
  createFilmScreen: (options) => (parts.film = options),
}));
vi.mock("../src/saved/star.js", () => ({ createStar: () => ({ show() {} }) }));
vi.mock("../src/screen/share.js", () => ({ createShare: () => ({ clear() {} }) }));
vi.mock("../src/saved/saved-panel.js", () => ({
  createSavedPanel({ savedList, play }) {
    parts.playSaved = play;
    parts.savedList = savedList;
    return { close() {}, isOpen: () => parts.isListOpen, listsHaveCome() {}, update() {} };
  },
}));
vi.mock("../src/screen/about/about.js", () => ({
  createAbout({ lookAt }) {
    parts.lookAt = lookAt;
    return {
      isOpen: () => parts.isAboutOpen,
      close: () => (parts.isAboutOpen = false),
      setCloudDay() {},
    };
  },
}));
vi.mock("../src/screen/credits.js", () => ({ startGlobeCredit: () => () => {} }));
vi.mock("../src/screen/place-label.js", () => ({ getLabelBox: () => null, updateLabel() {} }));
vi.mock("../src/screen/kind-switch.js", () => ({
  createKindSwitch(chooseKind) {
    parts.chooseKind = chooseKind;
    return {
      show: (kind) => (parts.kind = kind),
      showCounts: (counts) => parts.counts.push(counts),
    };
  },
}));
vi.mock("../src/screen/pointing.js", () => ({
  createPointing: () => ({
    leave() {},
    hold: () => (parts.small = null),
    stepTo: (camera) => parts.keepSmall(camera),
    peekHasClosed() {},
    letGo() {},
    listsHaveChanged() {},
    isOnDot: () => false,
    hasDotInView: () => parts.hasDotInView,
  }),
}));
vi.mock("../src/screen/peek.js", () => ({
  createPeek(_, { onKeep, onClose }) {
    // As a press on a dot does.
    parts.keepSmall = (camera) => {
      parts.small = camera;
      onKeep(camera);
    };
    return {
      getPinned: () => parts.small,
      getCamera: () => parts.small,
      getBox: () => null,
      isWaiting: () => parts.isSmallWaiting,
      updateTime() {},
      closeByKey() {
        const isShown = parts.small !== null;
        parts.small = null;
        onClose();
        return isShown;
      },
    };
  },
}));
vi.mock("../src/screen/quiet-screen.js", () => ({
  createQuietScreen({ isLoading }) {
    parts.isLoading = isLoading;
    return { wake: () => (parts.wakes += 1) };
  },
}));
vi.mock("../src/screen/screen-light.js", () => ({ createScreenLight: () => ({ keepOn() {} }) }));
vi.mock("../src/screen/sun-line.js", () => ({ startSunLine() {} }));
vi.mock("../src/screen/tips.js", () => ({ startTips() {} }));
vi.mock("../src/screen/fixed-boxes.js", () => ({ followFixedBoxes: () => () => [] }));
vi.mock("../src/screen/tour.js", () => ({
  createTour(_, { goToNext, onChange, getStayMs }) {
    parts.goToNext = goToNext;
    parts.getStayMs = getStayMs;
    parts.stopTour = () => {
      parts.isTourOn = false;
      onChange();
    };
    return {
      stop: () => parts.isTourOn && parts.stopTour(),
      isOn: () => parts.isTourOn,
      isPlaying: (goTo) => parts.isTourOn && parts.goToNext === goTo,
      beginStay: () => (parts.stays += 1),
      play(goTo) {
        parts.isTourOn = true;
        parts.goToNext = goTo;
        onChange();
        goTo();
      },
      skip: () => parts.goToNext(),
    };
  },
}));

const CAMERA = {
  id: "teide",
  name: "Teide",
  latitude: 28.3,
  longitude: -16.5,
  zone: "Atlantic/Canary",
  smallPicture: null,
  isGood: true,
  isGoodAtNight: true,
  source: {},
};
const ROAD = {
  ...CAMERA,
  isGood: false,
  isGoodAtNight: false,
  id: "road-norway-oslo",
  name: "Oslo",
  latitude: 59.9,
  longitude: 10.7,
};
const ROAD_OF_IOWA = {
  ...ROAD,
  id: "road-iowa-ames",
  name: "Ames",
  latitude: 42,
  longitude: -93.6,
};
const AMES = { name: "Ames", latitude: 42.03, longitude: -93.62, zone: "America/Chicago" };
const HILO = { name: "Hilo", latitude: 19.45, longitude: -155.2, zone: "Pacific/Honolulu" };
const ROAD_AT_FILM = { ...ROAD, ...HILO, id: "road-iowa-hilo" };
const OSLO = { name: "Oslo", latitude: 59.91, longitude: 10.75, zone: "Europe/Oslo" };
const TIMBUKTU = { name: "Timbuktu", latitude: 16.77, longitude: -3, zone: "Africa/Bamako" };
const FILM_OF_TIMBUKTU = { ...ROAD, ...TIMBUKTU, id: "live-TOWN__-abcd", youtube: "TOWN__-abcd" };
const FILM_AT_TEIDE = { ...CAMERA, isGood: false, id: "live-TEIDE_-abcd", youtube: "TEIDE_-abcd" };
// Its address is one of those where something happens (happenings.js).
const FILM_OF_SHIBUYA = {
  ...FILM_OF_TIMBUKTU,
  name: "Tokyo",
  latitude: 35.66,
  longitude: 139.7,
  id: "live-dfVK7ld38Ys",
  youtube: "dfVK7ld38Ys",
  isGoodAtNight: true,
};
const TROMSO = { name: "Tromsø", country: "NO", latitude: 69.65, longitude: 18.96, thousands: 72 };
const SMALL_TOWN = {
  name: "Taoudenni",
  country: "ML",
  latitude: 22.67,
  longitude: -3.98,
  thousands: 1,
};
const LOFOTEN = {
  name: "Lofoten",
  country: "NO",
  latitude: 68.23,
  longitude: 14.56,
  isLandmark: true,
};
const LISBON = { name: "Lisbon", latitude: 38.7, longitude: -9.1, zone: "Europe/Lisbon" };
const FILM = "#live-kilauea";

// The first load of all files takes seconds on a busy computer, and no test should wait for it. Without a page the app stops at once.
await import("../src/main.js").catch(nothing);

let page;
let steps;
let at;
let elements;

// The history of a browser, with "" for the globe.
function makeHistory(address) {
  steps = [address];
  let states = [null];
  at = 0;
  const tell = () => page.dispatchEvent(new Event("hashchange"));
  const goBack = () => {
    at -= 1;
    page.dispatchEvent(new Event("popstate"));
    tell();
  };
  vi.stubGlobal("location", {
    pathname: "/",
    search: "",
    get hash() {
      return steps[at];
    },
    set hash(hash) {
      const next = hash === "" ? "" : `#${hash.replace("#", "")}`;
      if (next !== steps[at]) {
        steps = [...steps.slice(0, at + 1), next];
        states = [...states.slice(0, at + 1), null];
        at += 1;
        tell();
      }
    },
  });
  vi.stubGlobal("history", {
    get state() {
      return states[at];
    },
    replaceState(state, __, address = steps[at]) {
      steps[at] = address.replace(/^[^#]*/, "");
      states[at] = state;
    },
    back: goBack,
    go: goBack,
  });
}

function makeElement() {
  const element = Object.assign(new EventTarget(), {
    open: false,
    returnValue: "",
    classList: { add() {}, remove() {}, toggle() {}, contains: () => true },
    focus: vi.fn(),
    click: () => element.dispatchEvent(new Event("click")),
    attributes: {},
    setAttribute: (name, value) => (element.attributes[name] = value),
    querySelector: () => ({}),
    contains: (other) => other === element,
    getBoundingClientRect: () => ({ top: 840 }),
    showModal() {
      element.open = true;
    },
    close(value) {
      if (element.open) {
        element.open = false;
        element.returnValue = value ?? element.returnValue;
        // The browser tells it a moment later.
        setTimeout(() => element.dispatchEvent(new Event("close")));
      }
    },
  });
  return element;
}

const stubDown = (answer) =>
  vi.stubGlobal("fetch", async (address) => {
    expect(address).toBe("down.json");
    return (await answer).clone();
  });

// All time in here is made up, so a slow computer changes nothing.
const wait = (ms) => vi.advanceTimersByTimeAsync(ms);
const waitABit = () => wait(80);

// A fresh window. Nothing of the one before it goes on.
function openWindow(address) {
  vi.clearAllTimers();
  vi.resetModules();
  elements = new Map();
  page = new EventTarget();
  makeHistory(address);
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  vi.stubGlobal("removeEventListener", page.removeEventListener.bind(page));
}

// The time goes on until this is done, or until the next test has a page of its own.
async function waitFor(work) {
  const mine = page;
  let isDone = false;
  const end = () => (isDone = true);
  work.then(end, end);
  while (!isDone && page === mine) {
    await wait(10);
  }
  return work;
}

const start = () => waitFor(import("../src/main.js"));
const search = (entry) => waitFor(parts.goToPlace(entry));

async function startWithAllLists() {
  vi.stubGlobal("navigator", {});
  await start();
  await wait(5000);
  expect(parts.withDot).toContain("road-iowa-ames");
}

beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(parts, {
    counts: [],
    withDot: [],
    note: "",
    canLoadCameras: true,
    camerasWait: null,
    hasNames: false,
    windyService: "",
    canLoadRoads: true,
    canLoadFilms: true,
    filmLoads: 0,
    roadsWait: null,
    roadLoads: [],
    saysNoCameras: false,
    view: { distance: 4 },
    shown: null,
    small: null,
    isSmallWaiting: false,
    opened: 0,
    placeWords: null,
    flyTo: vi.fn(),
    hasDotInView: true,
    isAboutOpen: false,
    globePresses: 0,
    isTourOn: false,
    isPlaying: false,
    isInAd: false,
    wakes: 0,
    stays: 0,
    hasFirstEarth: false,
    isCut: false,
    fineAsks: 0,
    cloudAsks: 0,
    badDot: null,
    getPointsBeforeWindy: null,
    hearWindy: null,
    isWindySilent: false,
    saysWindyIsSilent: false,
    windyGaveWayTo: [],
    recolored: [],
  });
  openWindow("");
  const get = (id) => elements.get(id) ?? elements.set(id, makeElement()).get(id);
  // The dev server knows no down.json, and sends the page in its place.
  stubDown(new Response("<!doctype html>"));
  vi.stubGlobal("document", {
    getElementById: get,
    querySelectorAll: () => [],
    documentElement: makeElement(),
    body: makeElement(),
    fonts: { ready: Promise.resolve() },
  });
  // Who saves data gets a list only when it is needed.
  vi.stubGlobal("navigator", { connection: { saveData: true } });
  vi.stubGlobal("innerWidth", 1440);
  vi.stubGlobal("innerHeight", 900);
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "" }));
  vi.stubGlobal("setInterval", nothing);
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {}, removeItem() {} });
  vi.spyOn(console, "error").mockImplementation(nothing);
});

afterEach(async () => {
  // What is on its way comes to its next wait, and that one never ends. So nothing goes on without a page.
  await wait(0);
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("a live video opens at once, and Back leads to the camera before it", async () => {
  await start();
  location.hash = "teide";
  location.hash = FILM;
  expect(parts.shown.id).toBe("live-kilauea");
  history.back();
  expect(location.hash).toBe("#teide");
  expect(parts.shown).toBe(CAMERA);
});

test("a search of a town opens its live video at once", async () => {
  await start();
  await search({ place: HILO, spot: "Hawaii" });
  expect(location.hash).toBe(FILM);
  expect(parts.shown.id).toBe("live-kilauea");
});

test("no live video opens before the visitor opens one, also with their filter on and all lists here", async () => {
  vi.stubGlobal("localStorage", {
    getItem: (key) => (key === "meanwhile-shows" ? "films" : null),
    setItem() {},
    removeItem() {},
  });
  await startWithAllLists();
  expect(parts.kind).toBe("films");
  // Whoever is about to press random loads its picture. A live video has none.
  elements.get("random").dispatchEvent(new Event("pointerenter"));
  await waitABit();
  expect(parts.opened).toBe(0);
  elements.get("random").click();
  expect(parts.opened).toBe(1);
  expect(parts.shown.youtube).toBeDefined();
});

test("the search finds all kinds whatever the filter says, and another kind sets the filter to all", async () => {
  parts.windyService = "/windy-service";
  await start();
  const all = parts.getSearched();
  expect(all).toEqual(expect.arrayContaining(["teide", "live-kilauea"]));
  for (const [kind, camera] of [
    ["webcams", CAMERA],
    ["films", CAMERA],
    ["pictures", { id: "live-kilauea" }],
  ]) {
    parts.chooseKind(kind);
    expect(parts.getSearched()).toEqual(all);
    parts.goToFound(camera);
    expect(parts.shown.id).toBe(camera.id);
    expect(parts.kind).toBe("all");
  }
  // One of the chosen kind leaves the filter as it is.
  parts.chooseKind("pictures");
  parts.goToFound(CAMERA);
  expect(parts.kind).toBe("pictures");
});

test("the filter changes at once, and stops the tour", async () => {
  await start();
  location.hash = "teide";
  parts.isTourOn = true;
  parts.chooseKind("films");
  expect(parts.kind).toBe("films");
  expect(parts.shown).toBeNull();
  expect(parts.isTourOn).toBe(false);
});

test("under the webcams random and the tour say it when Windy does not answer", async () => {
  parts.windyService = "/windy-service";
  await start();
  parts.chooseKind("webcams");
  expect(parts.saysWindyIsSilent).toBe(false);
  parts.isWindySilent = true;
  parts.hearWindy();
  expect(parts.saysWindyIsSilent).toBe(true);
  const goOn = [
    () => elements.get("random").dispatchEvent(new Event("click")),
    () => parts.goToNext(),
  ];
  for (const go of goOn) {
    parts.note = "";
    parts.isTourOn = true;
    go();
    await waitABit();
    expect(parts.note).toBe("Windy does not answer right now.");
    expect(parts.opened).toBe(0);
    expect(parts.isTourOn).toBe(false);
  }
});

test("under the webcams random goes to a far one, unless the visitor went on meanwhile", async () => {
  parts.windyService = "/windy-service";
  let answer;
  vi.stubGlobal("fetch", async (path) => {
    if (path === "down.json") {
      return new Response("");
    }
    await answer;
    return Response.json([[7, "Harbor", "Auckland", "New Zealand", -36.8, 174.7]]);
  });
  Object.assign(parts.view, { latitude: 28, longitude: -16 });
  await start();
  parts.chooseKind("webcams");
  let come;
  answer = new Promise((resolve) => (come = resolve));
  elements.get("random").click();
  location.hash = "teide";
  come();
  await waitABit();
  expect(location.hash).toBe("#teide");
  parts.chooseKind("webcams");
  elements.get("random").click();
  await waitABit();
  expect(location.hash).toBe("#windy-7");
  expect(parts.shown.name).toBe("Auckland, New Zealand");
  expect(parts.kind).toBe("webcams");
});

test("the sunrise tour opens a camera in the morning, and says so when nowhere the sun comes up", async () => {
  await start();
  const press = () => elements.get("sunrise").dispatchEvent(new Event("click"));
  // 25 minutes after midnight in Greenwich the sun comes up over the Bay of Bengal, where no camera of the best ones stands.
  vi.setSystemTime(new Date("2026-12-27T00:25:00Z"));
  press();
  expect(parts.note).toBe("No camera sees a sunrise right now. Try again in half an hour.");
  expect(parts.isTourOn).toBe(false);
  expect(parts.opened).toBe(0);
  // Sunrise in Cape Town is at 05:36 there, 03:36 UTC.
  vi.setSystemTime(new Date("2026-12-27T03:50:00Z"));
  press();
  expect(parts.isTourOn).toBe(true);
  expect(parts.opened).toBe(1);
  expect(parts.shown.zone).toMatch(/^Africa\//);
});

test("random waits for the cameras, but not for who moves the globe meanwhile", async () => {
  for (const movesGlobe of [false, true]) {
    openWindow("");
    let come;
    stubDown(new Promise((resolve) => (come = resolve)));
    const starting = start();
    await waitABit();
    const random = Object.assign(elements.get("random"), { id: "random" });
    // In a browser the window hears it before the button.
    random.click = () => {
      const press = new Event("click", { cancelable: true });
      Object.defineProperty(press, "target", { value: { closest: () => random } });
      page.dispatchEvent(press);
    };
    const go = vi.fn();
    random.click();
    random.click = go;
    if (movesGlobe) {
      elements.get("globe").dispatchEvent(new Event("wheel"));
    }
    come(new Response(""));
    await starting;
    expect(go).toHaveBeenCalledTimes(movesGlobe ? 0 : 1);
  }
});

test("the tour goes on when the address comes back to the camera that shows", async () => {
  await start();
  location.hash = "teide";
  parts.isTourOn = true;
  page.dispatchEvent(new Event("hashchange"));
  expect(parts.isTourOn).toBe(true);
  expect(parts.opened).toBe(1);
});

test('the Earth stays at the sun of "About" when a press closes the window, until someone presses the globe', async () => {
  await start();
  document.body.classList.contains = () => false;
  const press = (target) => {
    const event = new Event("pointerdown");
    Object.defineProperty(event, "target", { value: target });
    page.dispatchEvent(event);
  };
  expect(parts.mayTurn()).toBe(true);
  parts.lookAt("day");
  press(document.getElementById("about"));
  expect(parts.mayTurn()).toBe(false);
  press(document.getElementById("globe"));
  expect(parts.mayTurn()).toBe(true);
});

test("the globe turns to a searched place, also without the list of the cameras", async () => {
  parts.canLoadCameras = false;
  await start();
  parts.goToPlace({ place: LISBON, spot: "Portugal" });
  expect(parts.flyTo.mock.calls[0][0]).toMatchObject({ latitude: 38.7, longitude: -9.1 });
  expect(parts.placeWords).toEqual([LISBON, "Portugal", undefined, "place"]);
});

describe("without the list of the cameras", () => {
  test.each(["", "#teide"])(
    "a line says so, and they come when the browser is online (%s)",
    async (hash) => {
      parts.canLoadCameras = false;
      steps = [hash];
      // The line goes when the words of the globe come.
      parts.note = null;
      await start();
      await waitABit();
      expect(parts.saysNoCameras).toBe(true);
      expect(parts.note).toBeNull();

      parts.canLoadCameras = true;
      page.dispatchEvent(new Event("online"));
      await waitABit();
      expect(parts.withDot).toContain("teide");
      expect(parts.shown).toBe(hash === "" ? null : CAMERA);
      expect(parts.note).toBe(hash === "" ? "" : null);
    },
  );
});

test("the globe button and Escape go from a camera to its land, then out to the whole Earth, and the button says so", async () => {
  await start();
  const getWords = () => elements.get("back-tip").textContent;
  const isOff = () => elements.get("back").attributes["aria-disabled"];
  const pressEscape = () =>
    page.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }));
  parts.frame();
  expect([getWords(), isOff()]).toEqual(["This is the whole Earth", true]);
  for (const goBack of [() => elements.get("back").click(), pressEscape]) {
    location.hash = "teide";
    expect([getWords(), isOff()]).toEqual(["Back to the land around it", false]);
    goBack();
    expect(parts.shown).toBeNull();
    expect(parts.landDistance).toBeCloseTo(1.2);
    expect(parts.flyTo).not.toHaveBeenCalled();
    parts.view.distance = parts.landDistance;
    parts.frame();
    expect(getWords()).toBe("Out to the whole Earth");
    goBack();
    expect(parts.flyTo.mock.lastCall[0].distance).toBe(Infinity);
    parts.view.distance = 4;
    parts.frame();
    expect(getWords()).toBe("This is the whole Earth");
    parts.flyTo.mockClear();
    goBack();
    expect(parts.flyTo).not.toHaveBeenCalled();
  }
});

test("a small picture that is kept colors its dot as an opened one, and closes the window About", async () => {
  await start();
  parts.isAboutOpen = true;
  parts.keepSmall(CAMERA);
  expect(new Set(parts.recolored)).toEqual(new Set(["teide"]));
  expect(parts.isAboutOpen).toBe(false);
});

test("from the streets the first press leads out to the land, and the next one to the whole Earth", async () => {
  await start();
  parts.isOnStreets = true;
  parts.view.distance = 1.003;
  parts.frame();
  expect(elements.get("back-tip").textContent).toBe("Out to the land around it");
  elements.get("back").click();
  expect(parts.flyTo.mock.lastCall[0].distance).toBeCloseTo(1.2);
  parts.isOnStreets = false;
  parts.view.distance = 1.2;
  parts.frame();
  elements.get("back").click();
  expect(parts.flyTo.mock.lastCall[0].distance).toBe(Infinity);
});

test("a camera that opens gets the color of the opened ones, also when its list comes later", async () => {
  await start();
  location.hash = "teide";
  expect(new Set(parts.recolored)).toEqual(new Set(["teide"]));
  expect(parts.isOpened("teide")).toBe(true);
  expect(parts.isOpened("live-kilauea")).toBe(false);
});

test("Back from a place goes out to the whole Earth when no dot is in view there, and else it stays", async () => {
  parts.canLoadCameras = false;
  await start();
  for (const [hasDotInView, distances] of [
    [true, []],
    // The flight itself stops at the whole Earth.
    [false, [Infinity]],
  ]) {
    parts.goToPlace({ place: LISBON, spot: "Portugal" });
    parts.hasDotInView = hasDotInView;
    parts.flyTo.mockClear();
    elements.get("back").click();
    expect(parts.flyTo.mock.calls.map(([{ distance }]) => distance)).toEqual(distances);
  }
});

test("who turns the phone on the way out of a place sees the whole Earth", async () => {
  await start();
  await search({ place: LISBON, spot: "Portugal" });
  parts.hasDotInView = false;
  elements.get("back").click();
  const { view, flyTo, setFarthest, step } = createView({ ...LISBON, distance: 1.9 });
  setFarthest(4);
  flyTo({ ...view, distance: parts.flyTo.mock.lastCall[0].distance }, 1000);
  step(0);
  step(300);
  setFarthest(9);
  step(1000);
  expect(view.distance).toBe(9);
});

describe("the address of a searched place", () => {
  const TOWN = "#taoudenni@22.67,-3.98";

  test("opens the same place in a fresh window, also a small one and a country", async () => {
    for (const [address, name, spot] of [
      ["#tromso@69.65,18.96", "Tromsø", "Norway"],
      [TOWN, "Taoudenni", "Mali"],
      ["#lofoten@68.23,14.56", "Lofoten", "Norway"],
      ["#country-no", "Norway", "Tromsø"],
      // The list got another name for it since the link was sent.
      ["#an-old-name@69.65,18.96", "Tromsø", "Norway"],
    ]) {
      openWindow(address);
      await start();
      await waitABit();
      expect(parts.placeWords.slice(0, 2)).toEqual([expect.objectContaining({ name }), spot]);
      expect(location.hash).toBe(address);
    }
  });

  test("goes with Back and forward, from a camera too", async () => {
    await start();
    await search({ place: LISBON, spot: "Portugal", isCountry: false });
    expect(location.hash).toBe("#lisbon@38.7,-9.1");
    location.hash = "teide";
    parts.placeWords = null;
    history.back();
    expect(parts.shown).toBeNull();
    expect(parts.placeWords[0]).toBe(LISBON);
    elements.get("back").click();
    expect(location.hash).toBe("");
    parts.placeWords = null;
    history.back();
    expect(parts.placeWords[0]).toBe(LISBON);
  });

  test.each(["#nowhere@1.5,2.5", "#country-xx", "#@", "#x@99999,1"])(
    "of no place (%s) opens the globe with a short line",
    async (address) => {
      steps = [address];
      await start();
      await waitABit();
      expect(parts.placeWords).toBeNull();
      expect(parts.shown).toBeNull();
      expect(parts.note).toMatch(/^There is no (place|camera) at this address\.$/);
    },
  );
});

test("who saves data gets the list of the road cameras only from near", async () => {
  await start();
  document.body.classList.contains = () => false;
  parts.frame();
  await waitABit();
  expect(parts.roadLoads).toEqual([]);
  // Near, but over the sea.
  Object.assign(parts.view, { latitude: 40, longitude: -30, distance: 1.2 });
  parts.frame();
  await waitABit();
  expect(parts.roadLoads).toEqual([]);
  Object.assign(parts.view, { latitude: 61, longitude: 9 });
  parts.frame();
  parts.frame();
  await waitABit();
  expect(parts.roadLoads).toEqual(["norway"]);
  Object.assign(parts.view, { latitude: 42, longitude: -93 });
  parts.frame();
  await waitABit();
  expect(parts.roadLoads).toEqual(["norway", "iowa"]);
});

test("a search loads the list of its own country, and the one that was there stays", async () => {
  await start();
  await search({ place: AMES, spot: "United States" });
  expect(location.hash).toBe("#road-iowa-ames");
  expect(parts.roadLoads).toEqual(["iowa"]);
  await search({ place: OSLO, spot: "Norway" });
  expect(location.hash).toBe("#road-norway-oslo");
  history.back();
  await waitABit();
  expect(parts.shown.name).toBe("Ames");
  expect(parts.roadLoads).toEqual(["iowa", "norway"]);
});

test("a town with no other camera opens its road camera", async () => {
  await start();
  await search({ place: OSLO, spot: "Norway" });
  expect(location.hash).toBe("#road-norway-oslo");
  expect(parts.shown.name).toBe("Oslo");
});

test("a town with a camera of its own opens that one, and asks for no roads", async () => {
  await start();
  await search({ place: { ...CAMERA, latitude: 28.35 }, spot: "Spain" });
  expect(parts.shown).toBe(CAMERA);
  expect(parts.roadLoads).toEqual([]);
});

test("a searched town still shows when the road cameras do not come", async () => {
  parts.canLoadRoads = false;
  await start();
  await search({ place: OSLO, spot: "Norway" });
  expect(parts.placeWords[0]).toBe(OSLO);
});

test("random and the tour never go to a road camera, also from one", async () => {
  await start();
  for (const goOn of [
    () => elements.get("random").dispatchEvent(new Event("click")),
    () => parts.goToNext(),
  ]) {
    await search({ place: OSLO, spot: "Norway" });
    expect(parts.shown.id).toBe("road-norway-oslo");
    goOn();
    expect(parts.shown.id).not.toMatch(/^road-/);
  }
});

test("random and the tour go to a plain live video where something happens, as soon as the list is here", async () => {
  await start();
  parts.chooseKind("films");
  const goOn = [
    () => elements.get("random").dispatchEvent(new Event("click")),
    () => parts.goToNext(),
  ];
  const listStops = () =>
    Array.from({ length: 200 }, (_, i) => {
      goOn[i % 2]();
      return parts.shown.id;
    });
  // The list does not come.
  parts.canLoadFilms = false;
  await search({ place: TIMBUKTU, spot: "Mali" });
  expect(listStops()).not.toContain(FILM_OF_SHIBUYA.id);
  parts.canLoadFilms = true;
  await search({ place: TIMBUKTU, spot: "Mali" });
  const stops = listStops();
  expect(stops).toContain(FILM_OF_SHIBUYA.id);
  expect(stops).not.toContain(FILM_OF_TIMBUKTU.id);
});

test("a shared link opens a road camera", async () => {
  steps = ["#road-norway-oslo"];
  await start();
  await waitABit();
  expect(parts.shown.id).toBe("road-norway-oslo");
  expect(parts.saysNoCameras).toBe(false);
});

test("a link to a road camera without its list says that the cameras did not load", async () => {
  steps = ["#road-norway-oslo"];
  parts.canLoadRoads = false;
  await start();
  await waitABit();
  expect(parts.shown).toBeNull();
  expect(parts.saysNoCameras).toBe(true);
});

describe("the space station", () => {
  const ADDRESS = "#live-space-station";
  // Its place does not matter here, only that it has one.
  const answerWithOrbit = () =>
    vi.stubGlobal("fetch", async (address) =>
      address === "station.json"
        ? Response.json({ ...JSON.parse(ORBIT), at: new Date().toISOString() })
        : new Response(""),
    );

  test("a link opens its live video", async () => {
    answerWithOrbit();
    steps = [ADDRESS];
    await start();
    await waitABit();
    expect(parts.shown.youtube).toBe("1NnJYU17ulc");
    expect(parts.shown.isInSpace).toBe(true);
    expect(Math.abs(parts.shown.latitude)).toBeLessThan(52);
  });

  test.each([
    ["all", "all"],
    ["films", "films"],
    ["pictures", "all"],
    ["webcams", "all"],
  ])("a link in the filter %s opens it in %s, that shows its dot", async (before, after) => {
    answerWithOrbit();
    parts.windyService = "/windy-service";
    steps = [ADDRESS];
    await start();
    await waitABit();
    location.hash = "";
    parts.chooseKind(before);
    location.hash = ADDRESS;
    expect(parts.shown.isInSpace).toBe(true);
    expect(parts.kind).toBe(after);
  });

  test("a link says one quiet line when nobody knows where it is", async () => {
    steps = [ADDRESS];
    await start();
    await waitABit();
    expect(parts.shown).toBeNull();
    expect(parts.note).toContain("space station");
    expect(parts.withDot).not.toContain("live-space-station");
    expect(console.error).not.toHaveBeenCalled();
  });

  test("it comes by itself after all lists, and no town, walk or tour leads to it", async () => {
    answerWithOrbit();
    await startWithAllLists();
    expect(parts.withDot.at(-1)).toBe("live-space-station");
    // Every place is far from Teide, and still none of them is nearest to the station.
    for (let longitude = -180; longitude < 180; longitude += 10) {
      parts.placeWords = null;
      parts.goToPlace({
        place: { country: "NO", latitude: 0, longitude },
        isCountry: true,
        spot: "",
      });
      await Promise.resolve();
      await Promise.resolve();
      expect(parts.placeWords?.[2]?.camera.id).not.toBe("live-space-station");
    }
  });
});

const never = new Promise(nothing);
const keepSaved = (...ids) =>
  vi.stubGlobal("localStorage", {
    getItem: (key) => (key === "meanwhile-saved" ? JSON.stringify(ids) : null),
    setItem() {},
  });

test("a saved road camera whose list does not come holds up no other camera", async () => {
  keepSaved("road-norway-oslo");
  parts.roadsWait = never;
  steps = ["#teide"];
  await start();
  expect(parts.roadLoads).toEqual(["norway"]);
  expect(parts.shown).toBe(CAMERA);
});

test("a saved camera takes room from the others only while the filter shows it", async () => {
  keepSaved("live-kilauea", "teide", "road-norway-oslo");
  await startWithAllLists();
  const listWithRoom = () =>
    ["live-kilauea", "teide", "road-norway-oslo"].filter(
      (id) => parts.savedDots.getGap({ id }) !== undefined,
    );
  expect(listWithRoom()).toEqual(["live-kilauea", "teide", "road-norway-oslo"]);
  parts.chooseKind("pictures");
  expect(listWithRoom()).toEqual(["teide", "road-norway-oslo"]);
  parts.chooseKind("films");
  expect(listWithRoom()).toEqual(["live-kilauea"]);
  parts.chooseKind("all");
  expect(listWithRoom()).toEqual(["live-kilauea", "teide", "road-norway-oslo"]);
});

test("the names of the towns come also when the cameras are slow and one is saved", async () => {
  keepSaved("teide");
  parts.windyService = "/windy-service";
  parts.camerasWait = new Promise((resolve) => setTimeout(resolve, 80));
  await start();
  expect(parts.hasNames).toBe(true);
  expect(console.error).not.toHaveBeenCalled();
});

test("the list of a saved road camera is asked again a minute after it did not come", async () => {
  keepSaved("road-norway-oslo", "road-norway-gone");
  parts.canLoadRoads = false;
  await start();
  await wait(59 * 1000);
  expect(parts.roadLoads).toEqual(["norway"]);
  parts.canLoadRoads = true;
  await wait(10 * 60 * 1000);
  expect(parts.roadLoads).toEqual(["norway", "norway"]);
});

test("a saved webcam that Windy did not answer for is asked again after a minute, not at each change", async () => {
  parts.windyService = "/windy-service";
  keepSaved("windy-77");
  let asked = 0;
  vi.stubGlobal("fetch", async (address) => {
    asked += address === "/windy-service/webcams/77" ? 1 : 0;
    return new Response("", { status: 502 });
  });
  await start();
  await wait(1000);
  for (let i = 0; i < 20; i++) {
    page.dispatchEvent(Object.assign(new Event("storage"), { key: "meanwhile-saved" }));
    await wait(100);
  }
  expect(asked).toBe(1);
  await wait(70 * 1000);
  expect(asked).toBe(2);
});

test("a searched place shows after some seconds when the list of its road cameras is slow", async () => {
  parts.roadsWait = never;
  await start();
  parts.goToPlace({ place: OSLO, spot: "Norway" });
  await wait(1000);
  expect(parts.placeWords).toBeNull();
  await wait(2500);
  expect(parts.placeWords[0]).toBe(OSLO);
});

test("who moves the globe or presses Escape while a search waits for its list stays there", async () => {
  await start();
  let come;
  const leaves = [
    () => elements.get("globe").dispatchEvent(new Event("pointerdown")),
    () => page.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" })),
  ];
  for (const leave of leaves) {
    parts.roadsWait = new Promise((resolve) => (come = resolve));
    parts.goToPlace({ place: leave === leaves[0] ? OSLO : AMES, spot: "" });
    leave();
    come();
    await waitABit();
    expect(location.hash).toBe("");
    expect(parts.placeWords).toBeNull();
  }
});

test("who chooses another filter while a search waits for its list keeps that filter, and stays on the globe", async () => {
  let come;
  parts.roadsWait = new Promise((resolve) => (come = resolve));
  await start();
  parts.chooseKind("pictures");
  parts.goToPlace({ place: OSLO, spot: "Norway" });
  parts.chooseKind("films");
  come();
  await waitABit();
  expect([parts.kind, parts.shown, location.hash]).toEqual(["films", null, ""]);
});

test("the tour stays at a live video that starts late after all, and leaves one that does not", async () => {
  await start();
  parts.isTourOn = true;
  parts.shown = FILM_AT_TEIDE;
  parts.goToNext = vi.fn();
  parts.film.onNews("is-late");
  parts.isPlaying = true;
  parts.film.onNews("plays");
  vi.advanceTimersByTime(5000);
  expect(parts.goToNext).not.toHaveBeenCalled();

  parts.isPlaying = false;
  parts.film.onNews("is-dead");
  vi.advanceTimersByTime(5000);
  expect(parts.goToNext).toHaveBeenCalledTimes(1);
});

test("the tour waits a minute for the ads before a live video, and the video then has its whole time", async () => {
  await start();
  parts.isTourOn = true;
  parts.shown = FILM_AT_TEIDE;
  parts.goToNext = vi.fn();
  parts.isInAd = true;
  parts.film.onNews("shows-ad", false);
  vi.advanceTimersByTime(5000);
  expect(parts.goToNext).not.toHaveBeenCalled();
  expect(parts.note).toMatch(/^YouTube shows an ad first/);
  expect(parts.getStayMs()).toBe(60_000);
  parts.isInAd = false;
  parts.stays = 0;
  parts.film.onNews("plays", true);
  expect(parts.stays).toBe(1);
  // Without an ad its time runs from the start, also when it stops for a moment.
  parts.film.onNews("plays", false);
  expect(parts.stays).toBe(1);
});

test("Back of the browser brings the buttons back, and a step of the tour does not", async () => {
  await start();
  location.hash = "teide";
  parts.wakes = 0;
  history.back();
  expect(parts.shown).toBeNull();
  expect(parts.wakes).toBe(1);
  keepSaved("teide");
  parts.wakes = 0;
  parts.isTourOn = true;
  parts.goToNext();
  await waitABit();
  expect(parts.wakes).toBe(0);
});

describe("a shared link whose list is slow", () => {
  const LINE = "The camera is on its way.";
  test("shows the globe and a quiet line, and the camera of the road comes when it is here", async () => {
    let come;
    parts.roadsWait = new Promise((resolve) => (come = resolve));
    steps = ["#road-norway-oslo"];
    await start();
    expect(parts.hasFirstEarth).toBe(true);
    expect(parts.note).toBe(LINE);
    expect(parts.shown).toBeNull();
    come();
    await waitABit();
    expect(parts.shown.id).toBe("road-norway-oslo");
    expect(parts.how.flightMs).toBeGreaterThan(0);
  });

  test("shows the globe while Windy is slow, and says when it does not answer", async () => {
    let fail;
    parts.windyService = "/windy-service";
    const slow = new Promise((_, reject) => (fail = reject));
    vi.stubGlobal("fetch", async (path) => (path === "down.json" ? new Response("") : slow));
    steps = ["#windy-1234567"];
    await start();
    expect(parts.hasFirstEarth).toBe(true);
    expect(parts.note).toBe(LINE);
    fail(new Error("too late"));
    await waitABit();
    expect(parts.note).toBe("Windy does not answer right now.");
  });

  test("opens at once, with no line and no flight, when the list is quick", async () => {
    steps = ["#road-norway-oslo"];
    await start();
    expect(parts.shown.id).toBe("road-norway-oslo");
    expect(parts.how.flightMs).toBe(0);
    await wait(500);
    expect(parts.note).toBe("");
  });

  test.each([
    [
      "presses Escape",
      () => page.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" })),
    ],
    ["searches a place", () => parts.goToPlace({ place: LISBON, spot: "" }), "#lisbon@38.7,-9.1"],
    ["chooses another filter", () => parts.chooseKind("films")],
  ])("stays away when the visitor %s in that time", async (_, goOn, address = "") => {
    let come;
    parts.roadsWait = new Promise((resolve) => (come = resolve));
    steps = ["#road-norway-oslo"];
    await start();
    goOn();
    come();
    await waitABit();
    expect(location.hash).toBe(address);
    expect(parts.note).toBe("");
    expect(parts.shown).toBeNull();
  });
});

describe("the way on while an address waits for its list", () => {
  test("a searched town shows, also when the search gives its step in the history back", async () => {
    parts.roadsWait = never;
    steps = ["#road-norway-oslo"];
    await start();
    parts.goToPlace({ place: LISBON, spot: "Portugal" });
    const newURL = "https://meanwhile.test/#road-norway-oslo";
    page.dispatchEvent(Object.assign(new Event("hashchange"), { newURL }));
    await waitABit();
    expect(parts.placeWords?.[0]).toBe(LISBON);
  });

  test("another camera that opens at once never gets the line of the one that waited", async () => {
    parts.roadsWait = never;
    await start();
    location.hash = "road-norway-oslo";
    location.hash = "teide";
    await wait(500);
    expect(parts.shown).toBe(CAMERA);
    expect(parts.note).toBe("");
  });

  test("a step of the walk ends the waiting, so the screen can go quiet", async () => {
    steps = ["#teide"];
    await start();
    await search({ place: AMES, spot: "Iowa" });
    parts.roadsWait = never;
    location.hash = "road-norway-oslo";
    expect(parts.isLoading()).toBe(true);
    elements.get("walk-next").click();
    expect(location.hash).not.toBe("#road-norway-oslo");
    expect(parts.isLoading()).toBe(false);
  });
});

test("a press on the globe closes a camera without a picture", async () => {
  await start();
  const press = () =>
    elements
      .get("globe")
      .dispatchEvent(Object.assign(new Event("pointerdown"), { clientX: 1, clientY: 1 }));
  press();
  expect(parts.globePresses).toBe(1);
});

test('"Play these" takes pictures and live videos in their order, round and round', async () => {
  keepSaved("live-kilauea", "teide", "live-monterey");
  await start();
  await waitABit();
  parts.playSaved();
  for (const id of ["live-kilauea", "teide", "live-monterey", "live-kilauea"]) {
    expect(parts.shown.id).toBe(id);
    parts.goToNext();
  }
  expect(parts.isTourOn).toBe(true);
});

test("a tour stays 30 seconds at its first live video, 2 minutes at the next ones, and 14 seconds at a picture", async () => {
  keepSaved("live-kilauea", "teide", "live-monterey");
  await start();
  await waitABit();
  for (let tours = 0; tours < 2; tours++) {
    parts.playSaved();
    for (const seconds of [30, 14, 120, 120]) {
      expect(parts.getStayMs()).toBe(seconds * 1000);
      parts.goToNext();
    }
    parts.stopTour();
    parts.shown = null;
  }
});

test("the tour stays where it is as long as the saved list is open", async () => {
  const eachSecond = [];
  vi.stubGlobal("setInterval", (act, ms) => ms === 1000 && eachSecond.push(act));
  await start();
  const waitASecond = () => eachSecond.forEach((act) => act());
  parts.stays = 0;
  parts.isListOpen = true;
  waitASecond();
  expect(parts.stays).toBe(1);
  parts.isListOpen = false;
  waitASecond();
  expect(parts.stays).toBe(1);
});

test('in "Play these" the arrows go through the saved cameras, and the tour goes on from there', async () => {
  keepSaved("live-kilauea", "teide", "live-monterey");
  await start();
  await waitABit();
  parts.playSaved();
  parts.stays = 0;
  const seen = ["walk-next", "walk-next", "walk-next", "walk-back"].map((arrow) => {
    elements.get(arrow).click();
    return parts.shown.id;
  });
  expect(seen).toEqual(["teide", "live-monterey", "live-kilauea", "live-monterey"]);
  expect(parts.how.isInPlace).toBe(true);
  expect(parts.stays).toBe(4);
  expect(parts.isTourOn).toBe(true);
  parts.goToNext();
  expect(parts.shown.id).toBe("live-kilauea");
  // Without the tour they lead around again: back to the camera that showed before.
  parts.stopTour();
  elements.get("walk-back").click();
  elements.get("walk-back").click();
  expect(parts.shown.id).toBe("teide");
});

test("the dots of Windy make room when a list of ours comes later", async () => {
  parts.windyService = "/windy-service";
  await start();
  const before = parts.getPointsBeforeWindy().length / 3;
  await search({ place: OSLO, spot: "Norway" });
  // Three live videos, then one road camera.
  expect(parts.windyGaveWayTo).toEqual([before + 3, before + 4]);
});

test("the dots of Windy come also without the list of the cameras", async () => {
  parts.windyService = "/windy-service";
  parts.canLoadCameras = false;
  await start();
  expect(parts.getPointsBeforeWindy()).toHaveLength(0);
});

test("a road list that fails holds up no other country", async () => {
  parts.badDot = "road-norway-oslo";
  await start();
  await search({ place: OSLO, spot: "Norway" });
  await search({ place: AMES, spot: "Iowa" });
  expect(parts.shown?.id).toBe("road-iowa-ames");
});

test("a search stops the tour, so its next step does not take the place away", async () => {
  await start();
  parts.isTourOn = true;
  const searching = search({ place: OSLO, spot: "Norway" });
  expect(parts.isTourOn).toBe(false);
  await searching;
  expect(parts.shown.id).toBe("road-norway-oslo");
});

test("all lists load by themselves after the globe stands", async () => {
  vi.stubGlobal("navigator", {});
  await start();
  await wait(5000);
  expect(parts.filmLoads).toBe(1);
  expect(parts.roadLoads).toEqual(["norway", "iowa"]);
});

test("the names, the fine Earth and the clouds that did not come are asked again when the browser is online, until they are here", async () => {
  parts.isCut = true;
  await start();
  await waitABit();
  const getAsks = () => [parts.fineAsks, parts.cloudAsks];
  expect(getAsks()).toEqual([1, 1]);
  expect(parts.hasNames).toBe(false);
  parts.isCut = false;
  for (let i = 0; i < 3; i++) {
    page.dispatchEvent(new Event("online"));
    await waitABit();
    expect(getAsks()).toEqual([2, 2]);
  }
  expect(parts.hasNames).toBe(true);
});

test("a town opens a plain live video, and a best camera comes before it", async () => {
  await start();
  await search({ place: TIMBUKTU, spot: "Mali" });
  expect(location.hash).toBe("#live-TOWN__-abcd");
  expect(parts.shown.id).toBe("live-TOWN__-abcd");
  await search({ place: CAMERA, spot: "Spain" });
  expect(parts.shown).toBe(CAMERA);
});

describe("the walk from camera to camera", () => {
  const press = (id) => elements.get(id).dispatchEvent(new Event("click"));
  const pressKey = (key, more) =>
    page.dispatchEvent(Object.assign(new Event("keydown", { cancelable: true }), { key }, more));
  const getName = (id) => elements.get(id).attributes["aria-label"];
  const isOff = (id) => elements.get(id).attributes["aria-disabled"] === true;

  async function startAtTeide() {
    await startWithAllLists();
    location.hash = "teide";
  }

  test("leads from one small picture to the next and back, and the globe and its address stay", async () => {
    await startWithAllLists();
    parts.keepSmall(CAMERA);
    press("walk-next");
    expect(parts.small.id).toBe(FILM_AT_TEIDE.id);
    pressKey("ArrowRight");
    const third = parts.small.id;
    expect(["teide", FILM_AT_TEIDE.id]).not.toContain(third);
    press("walk-back");
    press("walk-back");
    expect(parts.small).toBe(CAMERA);
    expect(isOff("walk-back")).toBe(true);
    expect(location.hash).toBe("");
    expect(parts.shown).toBeNull();
  });

  test("goes on from a small picture to the open camera on the same trail", async () => {
    await startWithAllLists();
    parts.keepSmall(CAMERA);
    press("walk-next");
    location.hash = FILM_AT_TEIDE.id;
    expect(parts.shown.id).toBe(FILM_AT_TEIDE.id);
    expect(parts.small).toBeNull();
    press("walk-back");
    expect(parts.shown).toBe(CAMERA);
    expect(isOff("walk-back")).toBe(true);
  });

  test("Escape closes the small picture first, and moves the globe only with the next press", async () => {
    await startWithAllLists();
    parts.flyTo.mockClear();
    parts.view.distance = 1.5;
    parts.keepSmall(CAMERA);
    pressKey("Escape");
    expect(parts.small).toBeNull();
    expect(parts.flyTo).not.toHaveBeenCalled();
    expect(isOff("walk-next")).toBe(true);
    pressKey("Escape");
    expect(parts.flyTo).toHaveBeenCalled();
  });

  test("goes to the nearest one and back in one step of the history, and Back leaves it", async () => {
    await startAtTeide();
    expect(isOff("walk-back")).toBe(true);
    press("walk-back");
    expect(parts.shown).toBe(CAMERA);
    press("walk-next");
    expect(parts.shown.id).toBe(FILM_AT_TEIDE.id);
    expect(parts.how.isInPlace).toBe(true);
    press("walk-next");
    const third = parts.shown.id;
    expect(["teide", FILM_AT_TEIDE.id]).not.toContain(third);
    press("walk-back");
    press("walk-back");
    expect(parts.shown).toBe(CAMERA);
    press("walk-next");
    press("walk-next");
    expect(parts.shown.id).toBe(third);
    history.back();
    expect(location.hash).toBe("");
    expect(parts.shown).toBeNull();
    pressKey("ArrowRight");
    expect(parts.shown).toBeNull();
  });

  test("left on the globe opens the last camera again as a step of its own", async () => {
    await startWithAllLists();
    location.hash = "road-iowa-ames";
    elements.get("back").click();
    expect(parts.shown).toBeNull();
    expect(getName("walk-back")).toMatch(/^Back to Ames/);
    expect(isOff("walk-next")).toBe(true);
    pressKey("ArrowLeft");
    expect(parts.shown.id).toBe("road-iowa-ames");
    history.back();
    expect(parts.shown).toBeNull();
  });

  test("goes with the arrow keys and N, but not while someone types or where a part of the page used the key", async () => {
    await startAtTeide();
    pressKey("ArrowRight");
    expect(parts.shown.id).toBe(FILM_AT_TEIDE.id);
    pressKey("ArrowLeft");
    expect(parts.shown).toBe(CAMERA);
    pressKey("n");
    document.activeElement = { tagName: "INPUT" };
    pressKey("ArrowLeft");
    document.activeElement = null;
    pressKey("ArrowLeft", { altKey: true });
    pressKey("ArrowLeft", { repeat: true });
    const used = Object.assign(new Event("keydown", { cancelable: true }), { key: "ArrowLeft" });
    used.preventDefault();
    page.dispatchEvent(used);
    expect(parts.shown.id).toBe(FILM_AT_TEIDE.id);
  });

  test("goes back to the camera before random or a link, and forward again", async () => {
    await startAtTeide();
    location.hash = "road-iowa-ames";
    press("walk-back");
    expect(parts.shown).toBe(CAMERA);
    press("walk-next");
    expect(parts.shown.id).toBe("road-iowa-ames");
    elements.get("random").click();
    expect(parts.shown.id).not.toBe("road-iowa-ames");
    press("walk-back");
    expect(parts.shown.id).toBe("road-iowa-ames");
    // Random was a step of its own, and the arrow went back over it: the next Back leads to the camera before.
    history.back();
    expect(parts.shown).toBe(CAMERA);
  });

  test("stays in the chosen kind, says how far the next one is, and ends at the last one", async () => {
    await startAtTeide();
    await parts.chooseKind("pictures");
    // The roads without a video come in their own frames.
    await waitABit();
    location.hash = "teide";
    // From 28.3° N 16.5° W to 59.9° N 10.7° E.
    expect(getName("walk-next")).toMatch(/^Next camera: Oslo, 4,\d00 km$/);
    const stops = [];
    while (!isOff("walk-next") && stops.length < 10) {
      press("walk-next");
      stops.push(parts.shown.id);
    }
    expect(stops).toEqual(["road-norway-oslo", "road-iowa-ames", "road-iowa-hilo"]);
    press("walk-next");
    expect(parts.shown.id).toBe("road-iowa-hilo");
  });
});

test("a shared link opens a plain live video, and says it when its list does not come", async () => {
  steps = ["#live-TOWN__-abcd"];
  await start();
  await waitABit();
  expect(parts.shown.id).toBe(FILM_OF_TIMBUKTU.id);
  parts.canLoadFilms = false;
  openWindow("#live-TOWN__-abcd");
  await start();
  await waitABit();
  expect(parts.saysNoCameras).toBe(true);
});

describe("the cameras that do not work today", () => {
  const ALL = ["live-kilauea", "teide", "live-TOWN__-abcd", "road-norway-oslo", "road-iowa-ames"];
  const hide = (...hidden) => stubDown(Response.json({ hidden, failing: { teide: 1 } }));

  test("have no dot, in no list, and the others keep theirs", async () => {
    hide("live-kilauea", "teide", "live-TOWN__-abcd", "road-norway-oslo");
    await startWithAllLists();
    const seen = ALL.filter((id) => parts.withDot.includes(id));
    expect(seen).toEqual(["road-iowa-ames"]);
    expect(parts.withDot).toContain("live-monterey");
    expect(parts.withDot).toContain("live-TEIDE_-abcd");
  });

  test("do not count in the number, that shows one time. What is no address of ours changes nothing", async () => {
    hide(
      "live-kilauea",
      "live-TOWN__-abcd",
      "teide",
      "teide",
      "nowhere",
      "road-atlantis-1",
      7,
      null,
    );
    await startWithAllLists();
    const { all, pictures, films } = counts;
    expect(parts.counts).toEqual([{ all: all - 3, pictures: pictures - 1, films: films - 2 }]);
  });

  test("a road camera counts as a live video when the file says that it has one", async () => {
    stubDown(
      Response.json({ hidden: ["teide", "road-norway-oslo"], videos: ["road-norway-oslo"] }),
    );
    await startWithAllLists();
    const { all, pictures, films } = counts;
    expect(parts.counts).toEqual([{ all: all - 2, pictures: pictures - 1, films: films - 1 }]);
  });

  test.each([
    ["is not there", () => new Response("", { status: 404 })],
    ["is a page", () => new Response("<!doctype html>")],
    ["is cut off", () => new Response('{ "hidden": ["teide"')],
    ["is null", () => Response.json(null)],
    ["has no list", () => Response.json({ hidden: "teide" })],
    ["never comes", () => never],
  ])("all show when the file %s", async (_, answer) => {
    stubDown(answer());
    await startWithAllLists();
    expect(ALL.filter((id) => !parts.withDot.includes(id))).toEqual([]);
    expect(parts.counts).toEqual([counts]);
    expect(console.error).not.toHaveBeenCalled();
  });

  test.each(["live-kilauea", "teide", "live-TOWN__-abcd", "road-norway-oslo"])(
    "a link to %s opens the globe with a short line",
    async (id) => {
      hide(id);
      steps = [`#${id}`];
      await start();
      await waitABit();
      expect(parts.shown).toBeNull();
      expect(parts.note).toBe("There is no camera at this address.");
      expect(parts.saysNoCameras).toBe(false);
    },
  );

  test("a saved one has no row, and is there again when it works", async () => {
    const saved = ["live-kilauea", "road-norway-oslo", "teide", "live-TOWN__-abcd"];
    keepSaved(...saved);
    const getRows = () => parts.savedList.getCameras().map(({ id }) => id);
    hide("live-kilauea", "road-norway-oslo", "live-TOWN__-abcd");
    await start();
    await waitABit();
    expect(getRows()).toEqual(["teide"]);
    expect(parts.savedList.getAddresses()).toEqual(saved);

    hide();
    openWindow("");
    await start();
    await waitABit();
    expect(getRows()).toEqual(saved);
  });
});
