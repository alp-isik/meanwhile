// The picture of the moon, when it does not come at first. Without a graphics card.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { createMoonBall } from "../src/globe/sky/moon-ball.js";
import { getMoonPoint } from "../src/globe/sky/moon.js";
import { toSpherePoint } from "../src/globe/sphere.js";

const NOW = new Date("2026-12-27T00:00:00Z");
let page;
let drawFrame;

beforeEach(() => {
  page = new EventTarget();
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  vi.stubGlobal("removeEventListener", page.removeEventListener.bind(page));
  vi.stubGlobal("createImageBitmap", async () => ({}));
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("it is asked again when the browser is online, and one time only when it is here", async () => {
  performance.mark("globe-fine");
  const fetch = vi.fn(async () => new Response("", { status: 503 }));
  vi.stubGlobal("fetch", fetch);
  const camera = new PerspectiveCamera();
  const { latitude, longitude } = getMoonPoint(NOW);
  camera.lookAt(new Vector3(...toSpherePoint(latitude, longitude)));
  camera.updateMatrixWorld();
  const globe = {
    camera,
    scene: { add() {} },
    onFrame: (frame) => (drawFrame = frame),
    requestDraw() {},
  };
  createMoonBall(globe, { value: new Vector3(1, 0, 0) }, 0.005).setTime(NOW);
  drawFrame(0);
  await vi.waitFor(() => expect(console.error).toHaveBeenCalled());
  drawFrame(1);
  expect(fetch).toHaveBeenCalledTimes(1);

  fetch.mockImplementation(async () => new Response("moon"));
  page.dispatchEvent(new Event("online"));
  // It fades in, so the globe draws on.
  await vi.waitFor(() => expect(drawFrame(2)).toBe(true));
  page.dispatchEvent(new Event("online"));
  drawFrame(3);
  expect(fetch).toHaveBeenCalledTimes(2);
});
