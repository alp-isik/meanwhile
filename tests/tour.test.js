// The button of the tour, and what the bar says when it starts, while it runs and when it stops.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createMoment } from "../src/screen/moment.js";
import { createTour } from "../src/screen/tour.js";

const ABOUT = "Tour of the world: a new place every 14 s to 2 min";
const PICTURE = { stayMs: 14_000 };
const FILM = { stayMs: 120_000 };
let button;
let label;
let bar;
let tour;
let stops;
let place;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("document", { hidden: false });
  label = {};
  const style = {};
  button = Object.assign(new EventTarget(), {
    classList: { toggle() {} },
    querySelector: () => label,
    setAttribute() {},
    style: { setProperty: (name, value) => (style[name] = value) },
    getDone: () => Number.parseFloat(style["--tour-done"]),
  });
  bar = {
    message: { textContent: "" },
    stopped: { textContent: "" },
    next: { hidden: true },
    left: { textContent: "" },
  };
  stops = 0;
  place = null;
  tour = createTour(button, {
    ...bar,
    moment: createMoment(bar.message),
    about: ABOUT,
    onChange() {},
    goToNext: () => (stops += 1),
    getPlace: () => place,
    getStayMs: () => place?.stayMs ?? 14_000,
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const press = () => button.dispatchEvent(new Event("click"));

test("at its start the tour says once what happens, and then the words of the place show again", () => {
  press();
  expect(bar.message.textContent).toBe(ABOUT);
  vi.advanceTimersByTime(7_000);
  expect(bar.message.textContent).toBe("");
  vi.advanceTimersByTime(8_000);
  expect(stops).toBe(2);
  expect(bar.message.textContent).toBe("");
});

test("the words go at once when the tour stops, and come again with the next one", () => {
  press();
  press();
  expect(bar.message.textContent).toBe("");
  press();
  vi.advanceTimersByTime(5_000);
  expect(bar.message.textContent).toBe(ABOUT);
});

test("the end of a tour leaves the words of the button that ended it", () => {
  press();
  bar.message.textContent = "A random place";
  press();
  expect(bar.message.textContent).toBe("A random place");
});

test("at a video the bar counts down to the next place, and the button fills", () => {
  press();
  place = FILM;
  vi.advanceTimersByTime(30_000);
  expect(bar.next.hidden).toBe(false);
  expect(bar.left.textContent).toBe("1:30");
  expect(button.getDone()).toBeCloseTo(25);
  vi.advanceTimersByTime(85_000);
  expect(bar.left.textContent).toBe("0:05");
});

test("while a camera loads, or the old one still shows, there is no time to count", () => {
  press();
  vi.advanceTimersByTime(2_000);
  expect(bar.next.hidden).toBe(true);
  place = PICTURE;
  vi.advanceTimersByTime(12_000);
  expect(stops).toBe(2);
  expect(bar.next.hidden).toBe(true);
  expect(button.getDone()).toBe(0);
  place = { ...PICTURE };
  vi.advanceTimersByTime(1_000);
  expect(bar.left.textContent).toBe("0:13");
});

test("a camera that came by an arrow has its whole time, also one that the tour left", () => {
  press();
  place = PICTURE;
  vi.advanceTimersByTime(14_000);
  tour.beginStay();
  vi.advanceTimersByTime(1_000);
  expect(bar.left.textContent).toBe("0:13");
});

test("the tour waits while a film has the whole screen, and gives it its whole time after that", () => {
  press();
  place = FILM;
  document.fullscreenElement = {};
  vi.advanceTimersByTime(300_000);
  expect(stops).toBe(1);
  document.fullscreenElement = null;
  vi.advanceTimersByTime(119_000);
  expect(stops).toBe(1);
  vi.advanceTimersByTime(2_000);
  expect(stops).toBe(2);
});

test("the button says what a press does, and a screen reader hears the end once", () => {
  press();
  expect(label.textContent).toBe("Stop tour");
  expect(bar.stopped.textContent).toBe("");
  place = PICTURE;
  vi.advanceTimersByTime(3_000);
  press();
  expect(label.textContent).toBe("Tour of the world");
  expect(bar.stopped.textContent).toBe("The tour has stopped.");
  expect(bar.next.hidden).toBe(true);
  press();
  expect(bar.stopped.textContent).toBe("");
});
