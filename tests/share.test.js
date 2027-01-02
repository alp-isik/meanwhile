// The share button of an open camera: the share window of a phone, the copied link of a computer, and the link to copy by hand.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createMoment } from "../src/screen/moment.js";

const HARBOR = { id: "live-oslo-harbor", name: "Oslo" };
const FJORD = { id: "live-geiranger", name: "Geiranger" };
const LINK = "https://alp.isik.no/meanwhile/#live-oslo-harbor";

let elements;
let page;
let camera;
let share;
let moment;

function makeElement(id) {
  const classes = new Set();
  const element = Object.assign(new EventTarget(), {
    id,
    textContent: "",
    value: "",
    hidden: id === "share-by-hand",
    isSelected: false,
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
    },
    focus: () => (page.activeElement = element),
    select: () => (element.isSelected = true),
  });
  return element;
}

const get = (id) => page.getElementById(id);

async function press() {
  get("share").dispatchEvent(new Event("click"));
  await vi.advanceTimersByTimeAsync(0);
}

// device: { isTouch, share, writeText }, as the browser gives them.
async function start({ isTouch = false, share: openWindow, writeText }) {
  vi.stubGlobal("matchMedia", () => ({ matches: isTouch }));
  vi.stubGlobal("navigator", {
    share: openWindow,
    clipboard: writeText && { writeText },
  });
  const { createShare } = await import("../src/screen/share.js");
  moment = createMoment(get("moment"));
  share = createShare(() => camera, moment);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  camera = HARBOR;
  elements = {};
  page = {
    title: "Meanwhile in Oslo",
    activeElement: null,
    getElementById: (id) => (elements[id] ??= makeElement(id)),
  };
  vi.stubGlobal("document", page);
  // What someone had in the address does not go along.
  vi.stubGlobal("location", {
    origin: "https://alp.isik.no",
    pathname: "/meanwhile/",
    search: "?view=59.9,10.7,2",
    hash: "#live-oslo-harbor",
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("a phone opens its share window with the place and the link, and the bar says nothing", async () => {
  const openWindow = vi.fn(async () => {});
  const writeText = vi.fn(async () => {});
  await start({ isTouch: true, share: openWindow, writeText });
  await press();
  expect(openWindow).toHaveBeenCalledExactlyOnceWith({
    title: "Meanwhile in Oslo",
    text: "Meanwhile in Oslo",
    url: LINK,
  });
  expect(writeText).not.toHaveBeenCalled();
  expect(get("moment").textContent).toBe("");
});

test("who closes the share window sees no error, and nothing is copied", async () => {
  const writeText = vi.fn(async () => {});
  const cancel = async () => {
    throw new DOMException("closed", "AbortError");
  };
  await start({ isTouch: true, share: cancel, writeText });
  await press();
  expect(writeText).not.toHaveBeenCalled();
  expect(get("moment").textContent).toBe("");
  expect(get("share-by-hand").hidden).toBe(true);
});

test("a second quick tap, while the share window comes, copies nothing", async () => {
  const writeText = vi.fn(async () => {});
  let isOpen = false;
  const openWindow = () => {
    if (isOpen) {
      return Promise.reject(new DOMException("one is open already", "InvalidStateError"));
    }
    isOpen = true;
    return new Promise(() => {});
  };
  await start({ isTouch: true, share: openWindow, writeText });
  await press();
  await press();
  expect(writeText).not.toHaveBeenCalled();
  expect(get("moment").textContent).toBe("");
  expect(get("share-by-hand").hidden).toBe(true);
});

test("a phone whose share window does not open copies the link", async () => {
  const writeText = vi.fn(async () => {});
  const fail = async () => {
    throw new DOMException("not allowed", "NotAllowedError");
  };
  await start({ isTouch: true, share: fail, writeText });
  await press();
  expect(writeText).toHaveBeenCalledExactlyOnceWith(LINK);
  expect(get("moment").textContent).toBe("Link copied");
});

test("a computer copies the link, also when it has a share window, and says so for a moment", async () => {
  const openWindow = vi.fn(async () => {});
  const writeText = vi.fn(async () => {});
  await start({ share: openWindow, writeText });
  await press();
  expect(openWindow).not.toHaveBeenCalled();
  expect(writeText).toHaveBeenCalledExactlyOnceWith(LINK);
  expect(get("moment").textContent).toBe("Link copied");
  expect(get("share").classList.contains("is-done")).toBe(true);
  await vi.advanceTimersByTimeAsync(5000);
  expect(get("moment").textContent).toBe("");
  expect(get("share").classList.contains("is-done")).toBe(false);
});

test("what another press says takes the place of the words, and the check mark goes in its own time", async () => {
  await start({ writeText: async () => {} });
  await press();
  expect(get("moment").textContent).toBe("Link copied");
  await vi.advanceTimersByTimeAsync(1000);
  moment.tell("Not saved any more");
  expect(get("moment").textContent).toBe("Not saved any more");
  expect(get("share").classList.contains("is-done")).toBe(true);
  await vi.advanceTimersByTimeAsync(2000);
  expect(get("share").classList.contains("is-done")).toBe(false);
  expect(get("moment").textContent).toBe("Not saved any more");
  await vi.advanceTimersByTimeAsync(1000);
  expect(get("moment").textContent).toBe("");
});

test("a screen reader hears that the link is copied", async () => {
  await start({ writeText: async () => {} });
  await press();
  expect(get("moment").ariaHidden).toBe("false");
});

test.each([
  ["the browser says no", async () => Promise.reject(new DOMException("no", "NotAllowedError"))],
  ["the page has no clipboard", undefined],
])("the link shows, ready to copy by hand, when %s", async (_, writeText) => {
  await start({ writeText });
  await press();
  expect(get("moment").textContent).toBe("");
  expect(get("share-by-hand").hidden).toBe(false);
  expect(get("share-link").value).toBe(LINK);
  expect(get("share-link").isSelected).toBe(true);
  expect(page.activeElement).toBe(get("share-link"));
});

test("Escape closes the line and not the camera, and the button has the keyboard again", async () => {
  await start({});
  await press();
  const escape = Object.assign(new Event("keydown"), { key: "Escape" });
  const stop = vi.spyOn(escape, "stopPropagation");
  get("share-link").dispatchEvent(escape);
  expect(stop).toHaveBeenCalled();
  expect(get("share-by-hand").hidden).toBe(true);
  expect(page.activeElement).toBe(get("share"));
});

test("the line stays while another window is in front, and goes when someone presses elsewhere", async () => {
  await start({});
  await press();
  get("share-link").dispatchEvent(new Event("blur"));
  expect(get("share-by-hand").hidden).toBe(false);
  page.activeElement = null;
  get("share-link").dispatchEvent(new Event("blur"));
  expect(get("share-by-hand").hidden).toBe(true);
});

test("a copy that ends at the next camera says nothing there", async () => {
  let finish;
  await start({ writeText: () => new Promise((resolve) => (finish = resolve)) });
  await press();
  camera = FJORD;
  share.clear();
  finish();
  await vi.advanceTimersByTimeAsync(0);
  expect(get("moment").textContent).toBe("");
});
