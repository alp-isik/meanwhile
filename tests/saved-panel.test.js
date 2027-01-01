// The list of the saved cameras while the weather does not answer, and while the lists of the cameras are on their way.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const MINUTE_MS = 60 * 1000;
const CAMERAS = [
  { id: "hilo", name: "Hilo", latitude: 19.7, longitude: -155.1, zone: "Pacific/Honolulu" },
  { id: "teide", name: "Teide", latitude: 28.3, longitude: -16.5, zone: "Atlantic/Canary" },
];
const elements = new Map();
let shown;
let marked;
// If the star of each row is a filled one.
let starred;
let questions;
let page;
let isDown;
// The items of the open list, from the top.
let items;
let seenItems;
let focused;
// What ends the loading of each picture, and the row that comes into view.
let signals;
let showRow;
// The camera on the screen, or null on the globe. opened: the cameras that the list went to.
let onScreen;
let opened;

// The saved ids, each time that the small pictures of the others go.
const cleanings = vi.hoisted(() => []);
vi.mock("../src/saved/kept-frames.js", () => ({
  forgetOtherFrames: (ids) => cleanings.push([...ids]),
}));

const makeItem = (row) => ({
  row,
  replaceWith(next) {
    const box = items.includes(row.item) ? items : seenItems;
    box.splice(box.indexOf(row.item), 1, next);
  },
  querySelector: () => ({ focus: () => (focused = row.id) }),
  scrollIntoView() {},
});
const withItem = (row) => Object.assign(row, { item: makeItem(row) });

vi.mock("../src/saved/saved-row.js", () => ({
  createWaitingRow: (id) =>
    withItem({
      id,
      camera: null,
      showWait(isOnItsWay) {
        this.words = isOnItsWay ? "waits" : "is gone";
      },
    }),
  createSavedRow: (camera, { open, toggle }) =>
    withItem({
      id: camera.id,
      camera,
      words: camera.name,
      showDetail() {},
      showSaved: (isSaved) => (starred[camera.id] = isSaved),
      showHere: (isHere) => (marked[camera.id] = isHere),
      showTime() {},
      showTemperature: (degrees) => (shown[camera.id] = degrees),
      loadPicture: (signal) => (signals[camera.id] = signal),
      open,
      toggle,
    }),
}));

function makeElement() {
  return Object.assign(new EventTarget(), {
    open: false,
    classList: { toggle() {} },
    setAttribute() {},
    prepend() {},
    replaceChildren() {},
    querySelector: () => null,
    blur() {},
    focus() {},
    scrollTop: 0,
    show() {
      // A closed dialog has no place of its own.
      this.scrollTop = 0;
      this.open = true;
    },
    close() {
      this.open = false;
    },
  });
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  elements.clear();
  shown = {};
  marked = {};
  starred = {};
  questions = 0;
  isDown = true;
  onScreen = null;
  opened = [];
  items = [];
  signals = {};
  cleanings.length = 0;
  const get = (id) => elements.get(id) ?? elements.set(id, makeElement()).get(id);
  Object.assign(get("saved-list"), {
    prepend: (...more) => items.unshift(...more),
    replaceChildren: () => (items = []),
  });
  get("seen-list").replaceChildren = (...all) => (seenItems = all);
  vi.stubGlobal("document", { getElementById: get, hidden: false });
  page = new EventTarget();
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(tell) {
        showRow = (target) => tell([{ target, isIntersecting: true }]);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("fetch", async () => {
    questions += 1;
    if (isDown) {
      throw new Error("no line");
    }
    return Response.json(
      [19, 8].map((degrees) => ({ current: { temperature_2m: degrees, weather_code: 3 } })),
    );
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function createPanel({ ids, seen = [], purple = [], find, isOnItsWay = () => false }) {
  const { createSavedPanel } = await import("../src/saved/saved-panel.js");
  const listeners = [];
  const tell = () => listeners.forEach((listener) => listener());
  return createSavedPanel({
    seenList: {
      getAddresses: () => [...seen],
      clear: () => seen.splice(0),
      putBack: (old) => seen.push(...old),
    },
    openedList: {
      getAddresses: () => [...purple],
      clear: () => purple.splice(0),
      add: (old) => purple.push(...old),
    },
    savedList: {
      getAddresses: () => ids,
      getCameras: () => ids.map(find).filter((camera) => camera !== null),
      has: ({ id }) => ids.includes(id),
      toggle({ id }) {
        ids.includes(id) ? ids.splice(ids.indexOf(id), 1) : ids.unshift(id);
        tell();
      },
      onChange: (listener) => listeners.push(listener),
    },
    getCamera: () => onScreen,
    findCamera: find,
    isOnItsWay,
    describeCountry: () => "",
    onOpen() {},
    goToCamera: (camera) => opened.push(camera.id),
    windowStep: { add() {}, open() {}, leave() {} },
  });
}

const findCamera = (id) => CAMERAS.find((camera) => camera.id === id) ?? null;
const press = () => elements.get("saved-button").dispatchEvent(new Event("click"));

test("an open list asks the weather again after a minute, and a closed one asks nothing", async () => {
  const panel = await createPanel({ ids: ["hilo", "teide"], find: findCamera });
  const stay = async (ms) => {
    for (let i = 0; i < ms / 1000; i++) {
      await vi.advanceTimersByTimeAsync(1000);
      panel.update();
    }
    await vi.advanceTimersByTimeAsync(0);
  };
  press();
  await stay(5000);
  expect(questions).toBe(1);
  isDown = false;
  await stay(MINUTE_MS);
  expect(questions).toBe(2);
  expect(shown).toEqual({ hilo: 19, teide: 8 });

  panel.close();
  await stay(60 * MINUTE_MS);
  expect(questions).toBe(2);
});

test("all rows show at once in the saved order, and a camera that comes later takes its own row", async () => {
  const here = new Set(["teide"]);
  const waiting = new Set(["hilo", "gone-later"]);
  const panel = await createPanel({
    ids: ["gone", "hilo", "gone-later", "teide"],
    find: (id) => (here.has(id) ? findCamera(id) : null),
    isOnItsWay: (id) => waiting.has(id),
  });
  const getWords = () => items.map(({ row }) => row.words);
  press();
  expect(getWords()).toEqual(["waits", "waits", "Teide"]);
  const teide = items[2];
  here.add("hilo");
  waiting.clear();
  panel.listsHaveCome();
  expect(getWords()).toEqual(["Hilo", "is gone", "Teide"]);
  expect(items[2]).toBe(teide);
  press();
  press();
  expect(getWords()).toEqual(["Hilo", "Teide"]);
});

test("the list opens again where it was, with the focus on the camera that was opened from it", async () => {
  await createPanel({ ids: ["hilo", "teide"], find: findCamera });
  press();
  elements.get("saved-panel").scrollTop = 400;
  items[1].row.open();
  expect(elements.get("saved-panel").open).toBe(false);
  press();
  expect(elements.get("saved-panel").scrollTop).toBe(400);
  expect(focused).toBe("teide");
});

test("over an open camera the list marks it, has the focus there, and leads to another one", async () => {
  onScreen = CAMERAS[1];
  await createPanel({ ids: ["hilo", "teide"], find: findCamera });
  press();
  expect(marked).toEqual({ hilo: false, teide: true });
  expect(focused).toBe("teide");
  items[0].row.open();
  expect(opened).toEqual(["hilo"]);
  expect(elements.get("saved-panel").open).toBe(false);
});

test("a press on the camera that is open already only closes the list", async () => {
  onScreen = CAMERAS[1];
  await createPanel({ ids: ["hilo", "teide"], find: findCamera });
  press();
  items[1].row.open();
  expect(opened).toEqual([]);
  expect(elements.get("saved-panel").open).toBe(false);
});

test("Escape closes the list and not the camera behind it, wherever the focus is", async () => {
  await createPanel({ ids: ["hilo"], find: findCamera });
  let heard = 0;
  page.addEventListener("keydown", () => (heard += 1));
  const escape = () => page.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }));
  press();
  escape();
  expect(elements.get("saved-panel").open).toBe(false);
  expect(heard).toBe(0);
  escape();
  expect(heard).toBe(1);
});

test("the cross closes the list", async () => {
  await createPanel({ ids: ["hilo"], find: findCamera });
  press();
  elements.get("saved-close").dispatchEvent(new Event("click"));
  expect(elements.get("saved-panel").open).toBe(false);
});

test("a list that closes ends the loading of its pictures, and only then forgets those of a camera that is out", async () => {
  const ids = ["hilo", "teide"];
  await createPanel({ ids, find: findCamera });
  press();
  showRow(items[0]);
  expect(signals.hilo.aborted).toBe(false);
  ids.shift();
  expect(cleanings).toEqual([]);
  press();
  expect(signals.hilo.aborted).toBe(true);
  expect(cleanings).toEqual([["teide"]]);
  press();
  showRow(items[0]);
  expect(signals.teide.aborted).toBe(false);
});

const getSeenWords = () => seenItems.map(({ row }) => row.words);

test("those seen last stand under the saved ones, without the saved and the gone ones", async () => {
  await createPanel({ ids: ["hilo"], seen: ["gone", "hilo", "teide"], find: findCamera });
  press();
  expect(items.map(({ row }) => row.words)).toEqual(["Hilo"]);
  expect(getSeenWords()).toEqual(["Teide"]);
  expect(elements.get("seen-head").hidden).toBe(false);
  seenItems[0].row.open();
  expect(opened).toEqual(["teide"]);
});

test("with nothing seen its part does not show", async () => {
  await createPanel({ ids: ["hilo"], seen: ["hilo"], find: findCamera });
  press();
  expect(elements.get("seen-head").hidden).toBe(true);
  expect(elements.get("seen-list").hidden).toBe(true);
});

test("a star keeps one seen last, and it moves up only when the list opens again", async () => {
  const ids = ["hilo"];
  await createPanel({ ids, seen: ["teide"], find: findCamera });
  press();
  expect(starred.teide).toBe(false);
  seenItems[0].row.toggle();
  expect(ids).toEqual(["teide", "hilo"]);
  expect(starred.teide).toBe(true);
  expect(items).toHaveLength(1);
  press();
  press();
  expect(items.map(({ row }) => row.words)).toEqual(["Teide", "Hilo"]);
  expect(getSeenWords()).toEqual([]);
});

test("without a row Clear still shows, as long as a dot is purple", async () => {
  await createPanel({ ids: ["hilo"], seen: ["hilo"], purple: ["hilo"], find: findCamera });
  press();
  expect(getSeenWords()).toEqual([]);
  expect(elements.get("seen-head").hidden).toBe(false);
});

test("Clear forgets those seen last, and Undo brings them back until the list closes", async () => {
  const seen = ["teide", "hilo"];
  const purple = ["old", "hilo", "teide"];
  await createPanel({ ids: [], seen, purple, find: findCamera });
  const clear = elements.get("seen-clear");
  const pressClear = () => clear.dispatchEvent(new Event("click"));
  press();
  pressClear();
  expect([seen, purple, clear.textContent, seenItems.length]).toEqual([[], [], "Undo", 2]);
  pressClear();
  expect([seen, clear.textContent]).toEqual([["teide", "hilo"], "Clear"]);
  expect(purple).toEqual(["old", "hilo", "teide"]);
  pressClear();
  press();
  press();
  expect(seenItems).toEqual([]);
  expect(elements.get("seen-head").hidden).toBe(true);
});
