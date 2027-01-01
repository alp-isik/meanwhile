// The Earth that turns by itself. The clock and the drawing are those of the test.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createTurn } from "../src/globe/turn.js";

const FRAME_MS = 100;
let frame;
let globe;

// How many degrees it turns in so many seconds.
function watch(seconds) {
  const before = globe.view.longitude;
  for (let ms = 0; ms < seconds * 1000; ms += FRAME_MS) {
    vi.advanceTimersByTime(FRAME_MS);
    frame(performance.now());
  }
  return Math.abs(globe.view.longitude - before);
}

function start(isTouch) {
  vi.stubGlobal("matchMedia", () => ({ matches: isTouch }));
  globe = {
    view: { latitude: 0, longitude: 0, distance: 4 },
    getHomeDistance: () => 4,
    onFrame: (next) => (frame = next),
    moveTo: (next) => Object.assign(globe.view, next),
    placeCamera() {},
    requestDraw() {},
  };
  return createTurn(globe, () => true);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("document", { hidden: false });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("with a mouse it goes on turning, one turn in 10 minutes", () => {
  start(false);
  watch(300);
  expect(watch(10)).toBeCloseTo(6, 0);
});

test("on a touch screen it comes to rest softly after two minutes, and a touch starts it again", () => {
  const turn = start(true);
  watch(60);
  expect(watch(10)).toBeCloseTo(6, 0);
  watch(51);
  const last = [watch(1), watch(1), watch(1)];
  expect(last[0]).toBeGreaterThan(last[1]);
  expect(last[1]).toBeGreaterThan(last[2]);
  watch(5);
  expect(turn.isTurning()).toBe(false);
  expect(watch(60)).toBe(0);
  turn.wait();
  watch(10);
  expect(watch(10)).toBeCloseTo(6, 0);
});
