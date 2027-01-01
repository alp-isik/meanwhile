// The small box of a button: when it opens and closes, and where it stands. The page is a small stand-in, with boxes that the test gives.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const WINDOW = { width: 1000, height: 700 };
const WORDS = { left: 16, right: 400, top: 647, bottom: 693 };
const TIP = { offsetWidth: 200, offsetHeight: 28 };
let hears;
let inWords;
let resize;

function makeButton(left, top, { isInWords = false, hasTip = true } = {}) {
  const classes = new Set();
  const styles = new Map();
  const tip = {
    ...TIP,
    get parentElement() {
      return button;
    },
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      toggle: (name, isOn) => (isOn ? classes.add(name) : classes.delete(name)),
    },
    style: { setProperty: (name, value) => styles.set(name, parseFloat(value)) },
  };
  const button = {
    closest: () => button,
    matches: () => true,
    querySelector: () => (hasTip ? tip : null),
    getBoundingClientRect: () => ({ left, top, width: 36, bottom: top + 36 }),
    isOpen: () => classes.has("is-open"),
    setWidth: (width) => (tip.offsetWidth = width),
    isBelow: () => classes.has("is-below"),
    get: (name) => styles.get(name),
  };
  if (isInWords) {
    inWords.add(button);
  }
  return button;
}

const send = (type, event = {}) => hears[type].forEach((hear) => hear(event));
const point = (target, pointerType = "mouse") => send("pointerover", { target, pointerType });
const rest = (button) => {
  point(button);
  vi.advanceTimersByTime(150);
};

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  hears = {};
  inWords = new Set();
  const listen = (type, hear) => (hears[type] = [...(hears[type] ?? []), hear]);
  const words = {
    contains: (button) => inWords.has(button),
    getBoundingClientRect: () => WORDS,
  };
  vi.stubGlobal("document", {
    getElementById: () => words,
    addEventListener: listen,
    documentElement: { addEventListener: listen },
  });
  vi.stubGlobal("addEventListener", listen);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(hear) {
        resize = hear;
      }
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("innerWidth", WINDOW.width);
  vi.stubGlobal("innerHeight", WINDOW.height);
  (await import("../src/screen/tips.js")).startTips();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("a mouse that only passes opens nothing, and one that rests opens the box", () => {
  const button = makeButton(500, 652);
  point(button);
  vi.advanceTimersByTime(100);
  point(makeButton(0, 0, { hasTip: false }));
  vi.advanceTimersByTime(500);
  expect(button.isOpen()).toBe(false);
  rest(button);
  expect(button.isOpen()).toBe(true);
});

test("from one button to the next the box comes at once, and only one is open", () => {
  const first = makeButton(500, 652);
  const second = makeButton(544, 652);
  rest(first);
  point(second);
  vi.advanceTimersByTime(0);
  expect([first.isOpen(), second.isOpen()]).toEqual([false, true]);
});

test("a finger opens nothing, and the focus of the keyboard opens it at once", () => {
  const button = makeButton(500, 652);
  point(button, "touch");
  vi.advanceTimersByTime(500);
  expect(button.isOpen()).toBe(false);
  send("focusin", { target: button });
  expect(button.isOpen()).toBe(true);
  send("focusout");
  expect(button.isOpen()).toBe(false);
});

test.each([
  ["Escape", "keydown", { key: "Escape" }],
  ["a press", "pointerdown", {}],
])("%s closes it until the mouse comes back", (_, type, event) => {
  const button = makeButton(500, 652);
  rest(button);
  send(type, event);
  // The mouse goes on over the sign in the same button.
  rest(button);
  expect(button.isOpen()).toBe(false);
  point(makeButton(0, 0, { hasTip: false }));
  rest(button);
  expect(button.isOpen()).toBe(true);
});

test("it stands over the middle of its button, and at an edge it stays in the window", () => {
  const middle = makeButton(500, 652);
  rest(middle);
  expect([middle.get("--left"), middle.get("--top"), middle.isBelow()]).toEqual([418, 617, false]);
  const last = makeButton(960, 652);
  rest(last);
  expect(last.get("--left") + TIP.offsetWidth).toBeLessThan(WINDOW.width);
  // The point still leads to the middle of the button.
  expect(last.get("--left") + last.get("--origin")).toBe(978);
});

test("it stays over its button when its words change", () => {
  const button = makeButton(500, 652);
  rest(button);
  button.setWidth(100);
  resize();
  expect(button.get("--left")).toBe(468);
});

test("it stands under a button at the top, and under one below the words of the bar", () => {
  const top = makeButton(500, 20);
  rest(top);
  expect([top.get("--top"), top.isBelow()]).toEqual([63, true]);
  WORDS.top = 566;
  WORDS.bottom = 612;
  const low = makeButton(16, 618);
  rest(low);
  expect(low.isBelow()).toBe(true);
  const star = makeButton(150, 567, { isInWords: true });
  rest(star);
  expect(star.isBelow()).toBe(false);
});
