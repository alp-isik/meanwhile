// The search while the lists are on their way, or when the cameras never come.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const LISBON = { name: "Lisbon", country: "PT", latitude: 38.7, longitude: -9.1, thousands: 500 };
const CAMERA = { id: "lisbon-port", name: "Lisbon", spot: "The port" };
const elements = new Map();
let lists;
let goToPlace;
let search;
let windowStep;

function makeElement() {
  const element = new EventTarget();
  return Object.assign(element, {
    value: "",
    children: [],
    append(...more) {
      element.children.push(...more);
    },
    replaceChildren(...next) {
      element.children = next;
    },
    setAttribute() {},
    removeAttribute() {},
    scrollIntoView() {},
    blur() {},
  });
}

const get = (id) => elements.get(id) ?? elements.set(id, makeElement()).get(id);
// What a screen reader says of a camera, and the second text of a place.
const getResults = () =>
  get("search-results").children.map(
    ({ ariaLabel, children, textContent }) => ariaLabel ?? children[1]?.textContent ?? textContent,
  );

function press(key) {
  get("search-text").dispatchEvent(Object.assign(new Event("keydown"), { key }));
}

function type(value) {
  get("search-text").value = value;
  get("search-text").dispatchEvent(new Event("input"));
}

// Each search has a page of its own, so no other one listens to its keys.
async function openSearch(nextLists) {
  vi.resetModules();
  elements.clear();
  vi.stubGlobal("document", {
    getElementById: get,
    createElement: makeElement,
    activeElement: get("search-text"),
  });
  lists = nextLists;
  lists.places.addMoreNames ??= async () => true;
  lists.places.landmarks ??= [];
  lists.places.addLandmarks ??= async () => true;
  goToPlace = vi.fn();
  windowStep = { add: vi.fn(), open: vi.fn(), leave: vi.fn() };
  const { createSearch } = await import("../src/search/search-box.js");
  search = createSearch({ getLists: () => nextLists, goToCamera: vi.fn(), goToPlace, windowStep });
}

beforeEach(async () => {
  vi.stubGlobal("addEventListener", () => {});
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("requestAnimationFrame", (run) => run());
  const places = {
    all: [LISBON],
    addSmall: async () => true,
    addMoreNames: async () => {
      LISBON.secondNames = ["Lisboa"];
      return true;
    },
  };
  await openSearch({ cameras: null, places });
  type("lisbon");
});

afterEach(() => vi.unstubAllGlobals());

test("without the cameras the search still finds a place, and goes there", () => {
  expect(getResults()).toEqual(["Portugal"]);
  press("Enter");
  expect(goToPlace.mock.calls[0][0].place).toBe(LISBON);
});

test("a second name is found as soon as it is here", async () => {
  get("search-text").value = "lisboa";
  await vi.waitFor(() => expect(getResults()).toEqual(["Portugal"]));
});

test("cameras that come late join the results", async () => {
  await vi.waitFor(() => expect(getResults()).toHaveLength(1));
  lists.cameras = [CAMERA];
  search.camerasHaveChanged();
  expect(getResults()).toEqual(["Portugal", "Lisbon, Photo: The port"]);
});

test("only the row of a camera or a live video has the sign of its kind", async () => {
  const film = { id: "live-lisbon", name: "Lisbon", spot: "The bridge", youtube: "abc" };
  lists.cameras = [CAMERA, film];
  search.camerasHaveChanged();
  await vi.waitFor(() => expect(getResults()).toHaveLength(3));
  const signs = get("search-results").children.map(({ children }) => children[2].innerHTML);
  expect(signs[0]).toBe("");
  expect(signs[1]).toContain("<svg");
  expect(signs[2]).toContain("<svg");
  expect(signs[1]).not.toBe(signs[2]);
});

test("the best one is the first row, the arrow down goes to the next and the arrow up back", async () => {
  const [big, middle, small] = [makeParis(2000, 48), makeParis(50, 33), makeParis(20, 36)];
  await openSearch({ cameras: null, places: { all: [small, big, middle], addSmall: vi.fn() } });
  type("paris");
  press("ArrowDown");
  press("ArrowDown");
  press("ArrowUp");
  press("Enter");
  expect(goToPlace.mock.calls[0][0].place).toBe(middle);
});

const makeParis = (thousands, latitude, country = "US") => ({
  ...LISBON,
  name: "Paris",
  country,
  latitude,
  thousands,
});

test("the chosen line stays chosen when a list comes in, also between two places of one name", async () => {
  const [big, middle, small] = [makeParis(2000, 48), makeParis(50, 33), makeParis(20, 36)];
  let giveSmall;
  const places = {
    all: [big, small],
    addSmall: () =>
      new Promise((resolve) => {
        giveSmall = () => {
          places.all = [big, small, middle];
          resolve(true);
        };
      }),
  };
  await openSearch({ cameras: null, places });
  type("paris");
  press("ArrowDown");
  await vi.waitFor(() => expect(giveSmall).toBeDefined());
  giveSmall();
  await vi.waitFor(() => expect(getResults()).toHaveLength(3));
  press("Enter");
  expect(goToPlace.mock.calls[0][0].place).toBe(small);
});

test("the chosen line stays chosen when its state comes", async () => {
  const [big, small] = [makeParis(2000, 48), makeParis(20, 36)];
  let giveNames;
  const places = {
    all: [big, small],
    addSmall: async () => true,
    addMoreNames: () =>
      new Promise((resolve) => {
        giveNames = () => {
          small.state = "Tennessee";
          resolve(true);
        };
      }),
  };
  await openSearch({ cameras: null, places });
  type("paris");
  press("ArrowDown");
  await vi.waitFor(() => expect(giveNames).toBeDefined());
  giveNames();
  await vi.waitFor(() => expect(getResults()).toContain("Tennessee, United States"));
  press("Enter");
  expect(goToPlace.mock.calls[0][0].place).toBe(small);
});

test("the chosen line stays in the list when seven better ones come", async () => {
  const chosen = makeParis(20, 36);
  const better = Array.from({ length: 9 }, (_, i) => makeParis(100, i));
  const places = { all: [makeParis(2000, 48), chosen], addSmall: vi.fn(async () => false) };
  await openSearch({ cameras: null, places });
  type("paris");
  press("ArrowDown");
  await vi.waitFor(() => expect(places.addSmall).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 5));
  places.all = [...places.all, ...better];
  search.listsHaveCome();
  expect(getResults()).toHaveLength(7);
  press("Enter");
  expect(goToPlace.mock.calls[0][0].place).toBe(chosen);
});

test("a new text begins at the best one again", async () => {
  const all = [makeParis(2000, 48), makeParis(20, 36)];
  await openSearch({ cameras: null, places: { all, addSmall: async () => true } });
  type("pari");
  press("ArrowDown");
  type("paris");
  press("Enter");
  expect(goToPlace.mock.calls[0][0].place).toBe(all[0]);
});

test("with all small places and many cameras here already, no piece of the first search is long", async () => {
  // How many names are read between two breaths of the page.
  let read = 0;
  let most = 0;
  const count = (entry, name) =>
    Object.defineProperty({ ...entry }, "name", {
      get() {
        read += 1;
        most = Math.max(most, read);
        return name;
      },
    });
  const wait = setTimeout;
  vi.stubGlobal("setTimeout", (go, ms) =>
    wait(() => {
      read = 0;
      go();
    }, ms),
  );
  const all = Array.from({ length: 23_000 }, (_, i) =>
    count(LISBON, i === 22_999 ? "Zanzibar" : "Oslo"),
  );
  const cameras = Array.from({ length: 9_000 }, (_, i) =>
    count(CAMERA, i === 8_999 ? "Quayside" : "Oslo"),
  );
  await openSearch({ cameras, places: { all, addSmall: async () => true } });
  type("zanzibar");
  await vi.waitFor(() => expect(getResults()).toEqual(["Portugal"]));
  type("quayside");
  await vi.waitFor(() => expect(getResults()).toEqual(["Quayside, Photo: The port"]));
  // Each entry reads its name two times.
  expect(most).toBeLessThanOrEqual(2 * 7_000);
});

test("the button Back closes the results, like Escape, and Forward finds the same again", () => {
  const [, words] = windowStep.open.mock.lastCall;
  const found = getResults();
  expect(found).not.toEqual([]);
  Object.assign(get("search-text"), { blur: vi.fn(), focus() {} });
  const [name, { open, close }] = windowStep.add.mock.calls[0];
  windowStep.leave.mockClear();
  close();
  expect(get("search-text").value).toBe("");
  expect(get("search-text").blur).toHaveBeenCalled();
  expect(getResults()).toEqual([]);
  expect(windowStep.leave).toHaveBeenCalledWith(name);
  open(words);
  expect(get("search-text").value).toBe("lisbon");
  expect(getResults()).toEqual(found);
});

test("all text of one search is the same step, also without a result, and closing it gives it back", () => {
  windowStep.leave.mockClear();
  ["lisb", "zzzz", ""].forEach(type);
  expect(windowStep.leave).not.toHaveBeenCalled();
  press("Escape");
  expect(windowStep.leave).toHaveBeenCalled();
});

test("an empty search offers words to tap, and a tap searches the word", async () => {
  const volcano = { id: "etna", name: "Etna", spot: "The volcano" };
  await openSearch({
    cameras: [volcano],
    places: { all: [LISBON], addSmall: async () => true },
  });
  Object.assign(get("search-text"), { focus() {} });
  get("search-text").dispatchEvent(new Event("focus"));
  expect(getResults()).toContain("Volcanoes");
  // Enter alone opens none of them.
  press("Enter");
  expect(get("search-text").value).toBe("");
  await vi.waitFor(() => expect(get("search-results").children).not.toHaveLength(0));
  press("ArrowDown");
  press("Enter");
  expect(get("search-text").value).toBe("Volcanoes");
  await vi.waitFor(() => expect(getResults()).toEqual(["Etna, Photo: The volcano"]));
});

test("while the cameras are on their way, the word for a thing shows no town", async () => {
  const beach = { ...LISBON, name: "Beach", country: "US" };
  await openSearch({ cameras: null, places: { all: [beach], addSmall: async () => true } });
  type("beach");
  expect(getResults()).toEqual([]);
  expect(get("search-message").textContent).toBe("The cameras are on their way.");
});

test("the button in the line takes the text away", () => {
  Object.assign(get("search-text"), { focus() {} });
  expect(get("search-clear").hidden).toBe(false);
  get("search-clear").dispatchEvent(new Event("click"));
  expect(get("search-text").value).toBe("");
  expect(get("search-clear").hidden).toBe(true);
});

test("a city state and its city are two lines, and the chosen one stays chosen", async () => {
  const singapore = { ...makeParis(5000, 1.3), name: "Singapore", country: "SG", isCapital: true };
  const addMoreNames = vi.fn(() => new Promise(() => {}));
  const places = { all: [singapore], addSmall: async () => true, addMoreNames };
  await openSearch({ cameras: null, places });
  type("singapore");
  expect(getResults()).toHaveLength(2);
  press("ArrowDown");
  await vi.waitFor(() => expect(addMoreNames).toHaveBeenCalled());
  lists.cameras = [];
  search.camerasHaveChanged();
  press("Enter");
  expect(goToPlace.mock.calls[0][0].isCountry).toBeUndefined();
});

const makePlace = (name, thousands) => ({ ...LISBON, name, thousands, secondNames: undefined });
const openWith = (...all) =>
  openSearch({ cameras: [], places: { all, addSmall: async () => true } });
// Until all lists have come.
async function typeAndWait(value) {
  type(value);
  await new Promise((resolve) => setTimeout(resolve, 20));
}
const getMessage = () => get("search-message").textContent;

test("a far guess is only offered: Enter opens it after an arrow key, not by itself", async () => {
  const guess = makePlace("Santo Niño", 100);
  await openWith(guess);
  await typeAndWait("santorini");
  expect(getMessage()).toBe("No place with this name. Did you mean:");
  expect(getResults()).toEqual(["Portugal"]);
  press("Enter");
  expect(goToPlace).not.toHaveBeenCalled();
  press("ArrowDown");
  // A list that comes in now changes nothing of the choice.
  search.camerasHaveChanged();
  press("Enter");
  expect(goToPlace.mock.calls[0][0].place).toBe(guess);
});

test("the arrow up goes from the open question to the last guess", async () => {
  const [near, far] = [makePlace("Santo Niño", 100), makePlace("Santo Nino", 20)];
  await openWith(near, far);
  await typeAndWait("santorini");
  press("ArrowUp");
  press("Enter");
  expect(goToPlace.mock.calls[0][0].place).toBe(far);
});

test.each([
  ["reykjavic", "Reykjavík"],
  ["istambul", "Istanbul"],
  ["olso", "Oslo"],
])("one typing mistake still opens the town with Enter: %s", async (text, name) => {
  const town = makePlace(name, 500);
  await openWith(town);
  await typeAndWait(text);
  expect(getMessage()).toBe("");
  press("Enter");
  expect(goToPlace.mock.calls[0][0].place).toBe(town);
});

test.each([
  ["pizza", "Jizzax"],
  ["wakanda", "Akanda"],
  ["narnia", "Narnaul"],
])("another word is no typing mistake: %s is not %s", async (text, name) => {
  await openWith(makePlace(name, 500));
  await typeAndWait(text);
  press("Enter");
  expect(goToPlace).not.toHaveBeenCalled();
});

test("while one list is asked for again, what was found stays", async () => {
  const [near, small] = [makePlace("Vaasa", 60), makePlace("Vaajakoski", 5)];
  const all = [near, ...Array.from({ length: 5000 }, (_, i) => makePlace(`Other ${i}`, 1)), small];
  await openWith(...all);
  lists.places.addMoreNames = async () => false;
  await openSearch(lists);
  type("vaajako");
  await vi.waitFor(() => expect(getResults()).toHaveLength(1));
  // The second try never ends, so nothing of it can come after this test.
  lists.places.addMoreNames = vi.fn(() => new Promise(() => {}));
  type("vaajakos");
  await vi.waitFor(() => expect(lists.places.addMoreNames).toHaveBeenCalled());
  expect(getResults()).toHaveLength(1);
});
