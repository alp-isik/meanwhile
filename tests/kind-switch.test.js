// The filter as a visitor meets it: one button that says what shows now, and the options that open under it.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const COUNTS = { all: 4312, pictures: 3161, films: 1151 };
const WEBCAMS = 67000;
const OPTIONS = ["show-all", "show-pictures", "show-films", "show-webcams"];
const elements = new Map();
let page;
let choose;
let filter;
let windowStep;

const get = (id) => elements.get(id) ?? elements.set(id, makeElement(id)).get(id);
const isInFilter = ({ id }) => id === "kinds-button" || OPTIONS.includes(id);

function send(target, type, more = {}) {
  const event = Object.assign(new Event(type, { cancelable: true }), more);
  Object.defineProperty(event, "target", { value: target });
  const isStopped = vi.spyOn(event, "stopPropagation");
  // The window hears it first, then the filter around the button, and the window again.
  page.capture[type]?.forEach((act) => act(event));
  if (isStopped.mock.calls.length > 0) {
    return "stopped";
  }
  if (isInFilter(target)) {
    get("kinds").listeners[type]?.forEach((act) => act(event));
  }
  page.bubble[type]?.forEach((act) => act(event));
  return "went on";
}

function makeElement(id) {
  const element = { id, hidden: false, textContent: "", attributes: {}, listeners: {} };
  const number = { textContent: "" };
  return Object.assign(element, {
    classList: { add() {} },
    querySelector: () => number,
    contains: (other) => other === element || (id === "kinds" && isInFilter(other)),
    setAttribute: (name, value) => (element.attributes[name] = String(value)),
    addEventListener: (type, act) => (element.listeners[type] ??= []).push(act),
    focus() {
      const before = document.activeElement;
      document.activeElement = element;
      if (isInFilter(before)) {
        send(before, "focusout", { relatedTarget: element });
      }
    },
    click: () => element.listeners.click.forEach((act) => act()),
  });
}

const button = () => get("kinds-button");
const says = () => `${get("kinds-name").textContent} ${get("kinds-count").textContent}`;
const isOpen = () => !get("kinds-options").hidden;
const press = (key) => send(document.activeElement, "keydown", { key });

beforeEach(async () => {
  vi.resetModules();
  elements.clear();
  page = { capture: {}, bubble: {} };
  vi.stubGlobal("document", { getElementById: get, activeElement: { id: "globe" } });
  vi.stubGlobal("addEventListener", (type, act, { capture = false } = {}) =>
    (page[capture ? "capture" : "bubble"][type] ??= []).push(act),
  );
  get("kinds-options").hidden = true;
  const { createKindSwitch } = await import("../src/screen/kind-switch.js");
  choose = vi.fn((kind) => filter.show(kind));
  windowStep = { add: vi.fn(), open: vi.fn(), leave: vi.fn() };
  filter = createKindSwitch(choose, windowStep, WEBCAMS);
  filter.showCounts(COUNTS);
  filter.show("all");
});

afterEach(() => vi.unstubAllGlobals());

test("the button says only what shows now, with a large number that reads well", () => {
  // 4,312 of ours and about 67,000 webcams.
  expect(says()).toBe("All ~71,300");
  expect(button().attributes["aria-label"]).toBe("Filter: All about 71,300");
  expect(isOpen()).toBe(false);
});

test("the quiet screen counts what the filter shows", () => {
  const quiet = ["all", "pictures", "films", "webcams"].map((kind) => {
    filter.show(kind);
    return get("live-count").textContent;
  });
  expect(quiet).toEqual([
    "About 71,300 cameras",
    "3,161 photos",
    "1,151 live videos",
    "About 67,000 webcams",
  ]);
});

test("an app with no webcams has no such choice, and its number is exact", async () => {
  const { createKindSwitch } = await import("../src/screen/kind-switch.js");
  page = { capture: {}, bubble: {} };
  filter = createKindSwitch(choose, windowStep, 0);
  filter.showCounts(COUNTS);
  expect(get("show-webcams").hidden).toBe(true);
  expect(get("kinds-note").hidden).toBe(true);
  expect(says()).toBe("All 4,312");
  expect(get("live-count").textContent).toBe("4,312 cameras");
  filter.show("films");
  press("v");
  expect(says()).toBe("All 4,312");
});

test("more cameras that come later change the number", () => {
  filter.show("pictures");
  filter.showCounts({ ...COUNTS, pictures: 9000 });
  expect(says()).toBe("Photos 9,000");
  filter.showCounts({ all: 30774, pictures: 27995, films: 2779 });
  filter.show("all");
  expect(says()).toBe("All ~97,800");
});

test("a press opens the options on the one that shows, and a choice closes them", () => {
  button().click();
  expect(isOpen()).toBe(true);
  expect(button().attributes["aria-expanded"]).toBe("true");
  expect(document.activeElement).toBe(get("show-all"));
  expect(OPTIONS.map((id) => get(id).querySelector("b").textContent)).toEqual([
    "~71,300",
    "3,161",
    "1,151",
    "~67,000",
  ]);

  get("show-pictures").click();
  expect(choose).toHaveBeenCalledWith("pictures");
  expect(says()).toBe("Photos 3,161");
  expect(isOpen()).toBe(false);
  expect(button().attributes["aria-expanded"]).toBe("false");
  expect(document.activeElement).toBe(button());
  expect(OPTIONS.map((id) => get(id).attributes["aria-pressed"])).toEqual([
    "false",
    "true",
    "false",
    "false",
  ]);
});

test("a second press on the button closes the options", () => {
  button().click();
  button().click();
  expect(isOpen()).toBe(false);
});

test("Escape closes the options and nothing else", () => {
  button().click();
  expect(press("Escape")).toBe("stopped");
  expect(isOpen()).toBe(false);
  expect(document.activeElement).toBe(button());
  expect(press("Escape")).toBe("went on");
});

test("the arrows go around the options", () => {
  button().click();
  press("ArrowDown");
  expect(document.activeElement).toBe(get("show-pictures"));
  press("End");
  press("ArrowDown");
  expect(document.activeElement).toBe(get("show-all"));
  press("ArrowUp");
  expect(document.activeElement).toBe(get("show-webcams"));
  expect(choose).not.toHaveBeenCalled();
});

test("a press outside or the focus that goes on closes the options, and the focus stays there", () => {
  button().click();
  send(get("show-films"), "pointerdown");
  expect(isOpen()).toBe(true);
  send(get("globe"), "pointerdown");
  expect(isOpen()).toBe(false);

  button().click();
  get("saved-button").focus();
  expect(isOpen()).toBe(false);
  expect(document.activeElement).toBe(get("saved-button"));
});

test("the V key goes to the next kind without opening", () => {
  const seen = ["v", "V", "v", "v"].map((key) => {
    press(key);
    return says();
  });
  expect(seen).toEqual([
    "Photos 3,161",
    "Live videos 1,151",
    "Webcams, last 24 h ~67,000",
    "All ~71,300",
  ]);
  expect(isOpen()).toBe(false);
});

test("the open filter is one step in the history, Back closes it and Forward opens it again", () => {
  send(get("globe"), "pointerdown");
  expect(windowStep.leave).not.toHaveBeenCalled();
  button().click();
  expect(windowStep.open).toHaveBeenCalledTimes(1);
  const [name, { open, close }] = windowStep.add.mock.calls[0];
  close();
  expect(isOpen()).toBe(false);
  expect(windowStep.leave).toHaveBeenCalledWith(name);
  open();
  expect(isOpen()).toBe(true);
});
