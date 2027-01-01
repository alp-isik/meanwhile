// The street map lies at the same place and the same scale as the globe over it, and takes its place only close to the ground.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { toPoints } from "../src/globe/sphere.js";

const map = { move: vi.fn(), keepFree: vi.fn(), getState: vi.fn() };
const say = vi.fn();
// Over the middle of the day.
const options = { isCalm: () => false, sun: { x: 0, y: 0, z: 1 }, getLists: () => [], say };
const createStreetMap = vi.fn();
const credit = { show: vi.fn() };
vi.mock("../src/street/street-map.js", () => ({ createStreetMap }));
vi.mock("../src/street/street-credit.js", () => ({ createStreetCredit: () => credit }));
const { getLevel, getNear, getPadding, startStreets } = await import("../src/street/street.js");

const toDistance = (km) => 1 + km / 6371;
let frame;
let nowMs;
let earth;
let globe;

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  map.getState.mockReturnValue("here");
  nowMs = 0;
  earth = { renderOrder: 0, visible: true };
  vi.stubGlobal("document", {
    createElement: () => ({ setAttribute() {}, remove() {} }),
  });
  globe = {
    view: { latitude: 0, longitude: 0, distance: 3 },
    size: { width: 1440, height: 900 },
    camera: { view: { offsetX: 0, offsetY: 0 } },
    canvas: { before() {} },
    scene: { children: [earth], add: (mesh) => globe.scene.children.push(mesh) },
    getDegreesPerPixel: () => 0.001,
    setNearest: vi.fn(),
    flyTo: vi.fn(async ({ distance }) => {
      globe.view.distance = distance;
    }),
    isCovered: () => false,
    requestDraw() {},
    onFrame: (next) => (frame = next),
  };
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function lookFrom(km) {
  globe.view.distance = toDistance(km);
  for (let i = 0; i < 30; i++) {
    nowMs += 50;
    frame(nowMs);
    await Promise.resolve();
  }
  await vi.dynamicImportSettled();
}

// At level 0 the Equator is 512 pixels long, and each level doubles that.
test("the level of the map gives a pixel the same length as on the globe", () => {
  const metersPerPixel = 40030173 / (512 * 2 ** 10);
  const height = (metersPerPixel * 900) / (2 * Math.tan(Math.PI / 12));
  expect(getLevel({ latitude: 0, distance: 1 + height / 6371000 }, 900)).toBeCloseTo(10, 3);
  // At 60 degrees the same height is one level less.
  expect(getLevel({ latitude: 60, distance: 1 + height / 6371000 }, 900)).toBeCloseTo(9, 3);
});

test("the middle of the map is where the middle of the Earth stands", () => {
  const size = { width: 400, height: 800 };
  expect(getPadding(size, { x: 200, y: 400 })).toEqual({ left: 0, right: 0, top: 0, bottom: 0 });
  expect(getPadding(size, { x: 200, y: 300 })).toEqual({ left: 0, right: 0, top: 0, bottom: 200 });
});

test("the Earth gives way over a range of height, not at one line", () => {
  expect(getNear(toDistance(700))).toBe(0);
  expect(getNear(toDistance(200))).toBe(1);
  const shares = [600, 500, 400, 300].map((km) => getNear(toDistance(km)));
  expect(shares).toEqual(shares.toSorted((a, b) => a - b));
  expect(shares[0]).toBeGreaterThan(0);
  expect(shares.at(-1)).toBeLessThan(1);
});

test("the map loads only for who comes near, and goes when they leave", async () => {
  createStreetMap.mockResolvedValue(map);
  startStreets(globe, options);
  await lookFrom(5000);
  expect(createStreetMap).not.toHaveBeenCalled();
  await lookFrom(800);
  await lookFrom(800);
  expect(createStreetMap).toHaveBeenCalledOnce();
  expect(map.move).not.toHaveBeenCalled();
  await lookFrom(100);
  expect(map.move).toHaveBeenCalled();
  expect(globe.isEarthHidden()).toBe(true);
  expect(earth.visible).toBe(false);
  expect(credit.show).toHaveBeenLastCalledWith(true);
  await lookFrom(1000);
  expect(earth.visible).toBe(true);
  expect(credit.show).toHaveBeenLastCalledWith(false);
});

test("the Earth stays until the streets of the place are here", async () => {
  createStreetMap.mockResolvedValue(map);
  map.getState.mockReturnValue("loading");
  startStreets(globe, options);
  await lookFrom(800);
  await lookFrom(200);
  expect(earth.visible).toBe(true);
  expect(globe.setNearest).not.toHaveBeenCalled();
  map.getState.mockReturnValue("here");
  await lookFrom(200);
  expect(earth.visible).toBe(false);
});

test("when a part of the streets does not come, a line says so once and the map stays", async () => {
  createStreetMap.mockResolvedValue(map);
  startStreets(globe, options);
  await lookFrom(800);
  await lookFrom(20);
  map.getState.mockReturnValue("broken");
  await lookFrom(20);
  expect(say).toHaveBeenCalledOnce();
  expect(earth.visible).toBe(false);
});

test("when nothing of the streets comes, the Earth comes back at a height where it is sharp, and later the map", async () => {
  createStreetMap.mockResolvedValue(map);
  startStreets(globe, options);
  await lookFrom(800);
  await lookFrom(20);
  map.getState.mockReturnValue("empty");
  globe.view.distance = toDistance(5);
  frame((nowMs += 50));
  expect(say).toHaveBeenCalledOnce();
  expect(globe.view.distance).toBe(1.03);
  await lookFrom(200);
  expect(earth.visible).toBe(true);
  expect(globe.setNearest).toHaveBeenLastCalledWith(1.03);
  map.getState.mockReturnValue("here");
  await lookFrom(200);
  expect(earth.visible).toBe(false);
});

test("without the map the globe stays as it is, and asks for it again later", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  createStreetMap.mockRejectedValueOnce(new Error("no network")).mockResolvedValue(map);
  startStreets(globe, options);
  await lookFrom(400);
  await lookFrom(200);
  expect(globe.setNearest).not.toHaveBeenCalled();
  expect(earth.visible).toBe(true);
  expect(createStreetMap).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(10000);
  await lookFrom(200);
  await lookFrom(200);
  expect(createStreetMap).toHaveBeenCalledTimes(2);
  expect(earth.visible).toBe(false);
});

test("the names of the map stay off the dots in the window, and only off those", async () => {
  createStreetMap.mockResolvedValue(map);
  const all = [0, 0.1, 0.2, 40].map((longitude) => ({ latitude: 0, longitude }));
  const lists = [{ cameras: { all, points: toPoints(all) }, dots: { isShown: (i) => i !== 1 } }];
  startStreets(globe, { ...options, getLists: () => lists });
  await lookFrom(800);
  await lookFrom(20);
  vi.advanceTimersByTime(1000);
  expect(map.keepFree).toHaveBeenLastCalledWith([
    [0, 0],
    [0.2, 0],
  ]);
});
