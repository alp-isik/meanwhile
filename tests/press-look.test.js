// The look of a press and its buzz, on a page that only keeps what it is told.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { startPressLook } from "../src/screen/press-look.js";

let page;
let buzzes;
let isCalm;
let button;

function send(type, target) {
  const event = new Event(type);
  Object.defineProperty(event, "target", { value: target });
  page.get(type).forEach((hear) => hear(event));
}

beforeEach(() => {
  vi.useFakeTimers();
  page = new Map();
  buzzes = [];
  isCalm = false;
  vi.stubGlobal("document", {
    addEventListener: (type, hear) => page.set(type, [...(page.get(type) ?? []), hear]),
  });
  vi.stubGlobal("navigator", { vibrate: (ms) => buzzes.push(ms) });
  const classes = new Set();
  const classList = { add: (name) => classes.add(name), remove: (name) => classes.delete(name) };
  button = { classList, isLit: () => classes.has("is-pressed"), closest: () => button };
  startPressLook(() => isCalm);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("a button is lit with the touch, long enough to see it after a quick tap, and then never", () => {
  send("pointerdown", button);
  expect(button.isLit()).toBe(true);
  vi.advanceTimersByTime(40);
  send("pointerup", button);
  vi.advanceTimersByTime(150);
  expect(button.isLit()).toBe(true);
  vi.advanceTimersByTime(100);
  expect(button.isLit()).toBe(false);
});

test("a long press is lit until the finger goes, also when the phone takes the touch away", () => {
  send("pointerdown", button);
  vi.advanceTimersByTime(3_000);
  expect(button.isLit()).toBe(true);
  send("pointercancel", button);
  vi.advanceTimersByTime(1);
  expect(button.isLit()).toBe(false);
});

test("a second press soon after a quick tap is lit as long as the finger stays", () => {
  send("pointerdown", button);
  vi.advanceTimersByTime(40);
  send("pointerup", button);
  vi.advanceTimersByTime(100);
  send("pointerdown", button);
  vi.advanceTimersByTime(2_000);
  expect(button.isLit()).toBe(true);
  send("pointerup", button);
  vi.advanceTimersByTime(1);
  expect(button.isLit()).toBe(false);
});

test("a press on a button buzzes, but not beside one, with less motion or on a phone without it", () => {
  send("click", button);
  expect(buzzes).toEqual([10]);
  send("click", { closest: () => null });
  isCalm = true;
  send("click", button);
  expect(buzzes).toEqual([10]);
  isCalm = false;
  vi.stubGlobal("navigator", {});
  expect(() => send("click", button)).not.toThrow();
});
