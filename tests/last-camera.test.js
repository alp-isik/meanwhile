// The mark of the last camera: where it stands on the globe, when it hides, and what a press on it opens.
import { beforeEach, expect, test, vi } from "vitest";
import { createLastCamera } from "../src/globe/last-camera.js";

const TEIDE = { id: "teide", latitude: 28.3, longitude: -16.5 };
let button;
let at;
let steepness;
let frame;
let pressed;
let last;
let isAway;

beforeEach(() => {
  button = Object.assign(new EventTarget(), {
    hidden: true,
    offsetWidth: 100,
    offsetHeight: 28,
    style: {},
    classList: { toggle: (_, isOn) => (button.isLeft = isOn) },
    setAttribute: (name, value) => (button[name] = value),
    querySelector: (name) => button.parts[name],
    parts: { span: {}, i: { offsetWidth: 20 } },
  });
  const bar = { getBoundingClientRect: () => ({ top: 700 }) };
  vi.stubGlobal("document", { getElementById: (id) => (id === "bar" ? bar : button) });
  vi.stubGlobal("addEventListener", () => {});
  at = { x: 200, y: 300 };
  steepness = 1;
  pressed = [];
  isAway = false;
  const globe = {
    size: { width: 390, height: 800, seat: { roomWidth: 390 } },
    onFrame: (next) => (frame = next),
    isCovered: () => false,
    getPoint: () => at,
    getSteepness: () => steepness,
    requestDraw() {},
  };
  last = createLastCamera(
    globe,
    (camera) => pressed.push(camera),
    () => isAway,
  );
});

test("nothing shows before the first camera", () => {
  frame();
  expect(button.hidden).toBe(true);
  expect(last.getBox()).toBe(null);
});

test("the ring stands on the dot with the name beside it, and a press opens the camera again", () => {
  last.putOn(TEIDE, "Teide");
  frame();
  expect(button.hidden).toBe(false);
  expect(button.parts.span.textContent).toBe("Teide");
  expect(button["aria-label"]).toBe("Open again: Teide");
  expect(last.getBox()).toEqual({ left: 190, right: 290, top: 286, bottom: 314 });
  button.dispatchEvent(new Event("click"));
  expect(pressed).toEqual([TEIDE]);
});

test("it gives way to a small picture, and comes back after it", () => {
  last.putOn(TEIDE, "Teide");
  isAway = true;
  frame();
  expect([button.hidden, last.getBox()]).toEqual([true, null]);
  isAway = false;
  frame();
  expect(button.hidden).toBe(false);
});

test("at the right edge the name goes to the other side, and stays in the window", () => {
  at = { x: 350, y: 300 };
  last.putOn(TEIDE, "Teide");
  frame();
  expect(button.isLeft).toBe(true);
  expect(last.getBox()).toMatchObject({ left: 260, right: 360 });
});

test("it hides behind the Earth and under the bar, and comes back", () => {
  last.putOn(TEIDE, "Teide");
  frame();
  steepness = -0.1;
  frame();
  expect([button.hidden, last.getBox()]).toEqual([true, null]);
  steepness = 1;
  frame();
  expect(button.hidden).toBe(false);
  at = { x: 200, y: 720 };
  frame();
  expect(button.hidden).toBe(true);
});
