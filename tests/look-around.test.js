// The hand in a picture on an upright phone. The window is 400 x 900 with a bar of 100, and the picture 1600 x 800: a quarter shows.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createLookAround } from "../src/cameras/look-around.js";

const SIZE = { width: 1600, height: 800 };
let nowMs;
let frames;
let hears;
let line;
let look;
let layer;
let isCalm;
let onLook;

function makeElement() {
  const names = new Set();
  return {
    style: {},
    classList: {
      add: (name) => names.add(name),
      remove: (name) => names.delete(name),
      toggle: (name, isOn) => (isOn ? names.add(name) : names.delete(name)),
      contains: (name) => names.has(name),
    },
  };
}

const makePicture = (isSoft = false) => ({
  element: makeElement(),
  content: makeElement(),
  size: SIZE,
  isSoft,
});

function run(ms) {
  for (let passed = 0; passed < ms; passed += 16) {
    nowMs += 16;
    vi.advanceTimersByTime(16);
    frames.splice(0).forEach((step) => step(nowMs));
  }
}

const send = (type, x, id = 1) =>
  hears[type]({
    type,
    pointerId: id,
    pointerType: "touch",
    button: 0,
    clientX: x,
    clientY: 400,
    timeStamp: nowMs,
  });

function tap(x) {
  send("pointerdown", x);
  run(32);
  send("pointerup", x);
  run(64);
}

// It rests at its end, so it throws nothing.
function swipe(from, to) {
  send("pointerdown", from);
  send("pointermove", to);
  run(160);
  send("pointerup", to);
  run(1500);
}

const getLeft = ({ content }) => Math.round(parseFloat(content.style.translate));
const getZoom = ({ content }) => content.style.scale;

beforeEach(() => {
  vi.useFakeTimers();
  nowMs = 0;
  frames = [];
  hears = {};
  isCalm = false;
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.stubGlobal("document", { getElementById: () => ({ offsetHeight: 100 }) });
  vi.stubGlobal("requestAnimationFrame", (step) => frames.push(step));
  line = { ...makeElement(), firstElementChild: makeElement() };
  layer = {
    clientWidth: 400,
    clientHeight: 900,
    addEventListener: (type, hear) => (hears[type] = hear),
    setPointerCapture() {},
  };
  onLook = vi.fn();
  look = createLookAround(layer, line, () => isCalm, onLook);
  look.start();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("the picture goes with the finger, to its edge and no farther", () => {
  const picture = makePicture();
  look.show(picture);
  swipe(300, 200);
  expect(getLeft(picture)).toBe(-100);
  swipe(390, 0);
  swipe(390, 0);
  expect(getLeft(picture)).toBe(-600);
});

test("a double tap shows it whole, and the next one fills the window again", () => {
  const picture = makePicture();
  look.show(picture);
  tap(200);
  tap(200);
  run(2000);
  expect(getZoom(picture)).toBe(0.25);
  expect(picture.element.classList.contains("is-small")).toBe(true);
  tap(0);
  tap(0);
  run(2000);
  expect(getZoom(picture)).toBe(1);
  expect(getLeft(picture)).toBe(600);
});

test("two fingers that come closer show it whole", () => {
  const picture = makePicture();
  look.show(picture);
  send("pointerdown", 100, 1);
  send("pointerdown", 300, 2);
  send("pointermove", 130, 1);
  send("pointerup", 130, 1);
  send("pointerup", 300, 2);
  run(2000);
  expect(getZoom(picture)).toBe(0.25);
});

test("a new picture of the camera stays where the thumb put it, and another camera starts at its focus", () => {
  look.show(makePicture());
  swipe(300, 200);
  const next = makePicture();
  look.show(next);
  expect(getLeft(next)).toBe(-100);
  look.start();
  const other = makePicture();
  look.show(other);
  expect(getLeft(other)).toBe(0);
});

test("who turns the phone to its side and back finds the same part of the picture", () => {
  const picture = makePicture();
  look.show(picture);
  swipe(300, 200);
  Object.assign(layer, { clientWidth: 900, clientHeight: 400 });
  look.fit();
  Object.assign(layer, { clientWidth: 400, clientHeight: 900 });
  look.fit();
  expect(getLeft(picture)).toBe(-100);
});

test("a hand that moves the picture is told, so a tour waits, and a tap is not", () => {
  look.show(makePicture());
  tap(200);
  expect(onLook).not.toHaveBeenCalled();
  swipe(300, 200);
  expect(onLook).toHaveBeenCalled();
});

test("a drag that wakes the quiet screen moves the picture, also without its press", () => {
  const picture = makePicture();
  look.show(picture);
  send("pointermove", 300);
  send("pointermove", 200);
  run(160);
  send("pointerup", 200);
  run(1500);
  expect(getLeft(picture)).toBe(-100);
});

test("the first wide photo moves a little and comes back, and only that one", () => {
  const picture = makePicture();
  look.show(picture);
  run(1900);
  expect(getLeft(picture)).toBeLessThan(-40);
  expect(line.classList.contains("is-shown")).toBe(true);
  run(4000);
  expect(getLeft(picture)).toBe(0);
  expect(line.classList.contains("is-shown")).toBe(false);
  look.start();
  look.show(makePicture());
  run(1900);
  expect(line.classList.contains("is-shown")).toBe(false);
});

test("with less motion only the line shows", () => {
  isCalm = true;
  const picture = makePicture();
  look.show(picture);
  run(1000);
  expect(line.classList.contains("is-shown")).toBe(true);
  expect(getLeft(picture)).toBe(0);
});

test("a pen over the glass moves nothing, and the first touch of it does", () => {
  const picture = makePicture();
  look.show(picture);
  const move = (clientX, buttons) =>
    hears.pointermove({
      type: "pointermove",
      pointerId: 1,
      pointerType: "pen",
      button: -1,
      buttons,
      clientX,
      clientY: 400,
      timeStamp: nowMs,
    });
  move(300, 0);
  move(100, 0);
  run(1500);
  expect(onLook).not.toHaveBeenCalled();
  move(300, 1);
  move(200, 1);
  expect(onLook).toHaveBeenCalled();
});
