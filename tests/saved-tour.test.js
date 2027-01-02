// "Play these": the tour goes round through the saved cameras, and ends when none is saved any more.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createSavedList } from "../src/saved/saved-list.js";
import { createSavedTour } from "../src/saved/saved-tour.js";
import { createMoment } from "../src/screen/moment.js";
import { createTour } from "../src/screen/tour.js";

vi.mock("../src/data/camera-pictures.js", () => ({ getFullPicture: async () => null }));

const STAY_MS = 14_000;
const [teide, paranal] = ["teide", "paranal"].map((id) => ({ id }));

let savedList;
let savedTour;
let tour;
let shown;
let stopped;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("document", { hidden: false });
  shown = null;
  stopped = { textContent: "" };
  savedList = createSavedList({
    getStorage: () => null,
    findCamera: (id) => [teide, paranal].find((camera) => camera.id === id) ?? null,
  });
  const button = Object.assign(new EventTarget(), {
    classList: { toggle() {} },
    querySelector: () => ({}),
    setAttribute() {},
    style: { setProperty() {} },
  });
  tour = createTour(button, {
    moment: createMoment({ textContent: "" }),
    stopped,
    next: {},
    left: {},
    about: "",
    onChange() {},
    goToNext() {},
    getPlace: () => shown,
    getStayMs: () => STAY_MS,
  });
  savedTour = createSavedTour({
    savedList,
    getCamera: () => shown,
    tour,
    show: (camera) => (shown = camera),
  });
  savedList.toggle(teide);
  savedList.toggle(paranal);
  savedTour.play();
});

afterEach(() => {
  tour.stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("it goes round through the saved cameras", () => {
  expect(shown).toBe(paranal);
  vi.advanceTimersByTime(STAY_MS);
  expect(shown).toBe(teide);
  vi.advanceTimersByTime(STAY_MS);
  expect(shown).toBe(paranal);
});

test("with one camera left it stays there, and goes on when another one is saved", () => {
  savedList.toggle(teide);
  vi.advanceTimersByTime(3 * STAY_MS);
  expect(shown).toBe(paranal);
  expect(savedTour.isPlaying()).toBe(true);
  savedList.toggle(teide);
  vi.advanceTimersByTime(STAY_MS);
  expect(shown).toBe(teide);
});

test("it ends at the time of the next place when none is saved any more, and the last camera stays on the screen", () => {
  savedList.toggle(teide);
  savedList.toggle(paranal);
  vi.advanceTimersByTime(STAY_MS);
  expect(savedTour.isPlaying()).toBe(false);
  expect(stopped.textContent).toBe("The tour has stopped.");
  expect(shown).toBe(paranal);
});

test("who saves the camera again before that keeps the tour", () => {
  savedList.toggle(teide);
  savedList.toggle(paranal);
  vi.advanceTimersByTime(STAY_MS / 2);
  savedList.toggle(paranal);
  vi.advanceTimersByTime(STAY_MS);
  expect(savedTour.isPlaying()).toBe(true);
});
