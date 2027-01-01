// The space station: where its orbit comes, how high it floats, when its dot takes a step, and where its tail lies.
import fs from "node:fs";
import { Line3, Vector3 } from "three";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getOrbit } from "../src/station/orbit-data.js";
import { createStation } from "../src/station/station.js";

const ORBIT = JSON.parse(
  fs.readFileSync(new URL("../public/station.json", import.meta.url), "utf8"),
);
const START = new Date(ORBIT.at);
const DAY_MS = 24 * 60 * 60 * 1000;

let asked;
let answer;

beforeEach(() => {
  vi.useFakeTimers({ now: START });
  asked = [];
  answer = () => Response.json(ORBIT);
  vi.stubGlobal("fetch", async (address) => {
    asked.push(address);
    return answer();
  });
  vi.stubGlobal("document", { hidden: false });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("the orbit comes from our own site, and nobody else is asked", async () => {
  expect(await getOrbit()).not.toBe(null);
  expect(asked).toEqual(["station.json"]);
});

test("an orbit that no new one followed goes on for a month", async () => {
  vi.setSystemTime(START.getTime() + 29 * DAY_MS);
  expect(await getOrbit()).not.toBe(null);
  vi.setSystemTime(START.getTime() + 31 * DAY_MS);
  expect(await getOrbit()).toBe(null);
});

test("without a network, or with a broken file, there is no orbit and no error", async () => {
  answer = () => Promise.reject(new TypeError("no line"));
  expect(await getOrbit()).toBe(null);
  answer = () => new Response("no", { status: 404 });
  expect(await getOrbit()).toBe(null);
  answer = () => new Response("{");
  expect(await getOrbit()).toBe(null);
});

// A window where one degree is so many pixels.
function createGlobe(pixels) {
  const frames = [];
  return {
    view: { distance: 4 },
    size: { width: 1e6, height: 1e6 },
    getDegreesPerPixel: () => 1 / pixels,
    isBehindEarth: () => false,
    getPoint: ({ latitude, longitude }) => ({
      x: 5e5 + longitude * pixels,
      y: 5e5 - latitude * pixels,
    }),
    onFrame: (frame) => frames.push(frame),
    requestDraw: vi.fn(() => frames.forEach((frame) => frame())),
  };
}

// The place of the dot, and what its name was told.
let points;
let name;

async function start(globe, askOrbit = getOrbit, addTail = () => ({ setVisible() {} })) {
  points = null;
  name = { put: vi.fn(), setVisible: vi.fn(), end: vi.fn() };
  const addDot = (point) => {
    points = point;
    return { setVisible() {}, showSaved() {}, choose() {} };
  };
  const station = createStation(globe, { getOrbit: askOrbit, addDot, addTail, name });
  await station.load();
  return station;
}

test("without its orbit it is not there, and nothing of it runs", async () => {
  const globe = createGlobe(5);
  const addTail = vi.fn();
  const station = await start(globe, async () => null, addTail);
  expect(addTail).not.toHaveBeenCalled();
  expect(station.find("live-space-station")).toBe(null);
  expect(station.getCameras()).toEqual([]);
  expect(station.getShown()).toBe(null);
  expect(station.step()).toBe(false);
  expect(globe.requestDraw).not.toHaveBeenCalled();
});

test("the globe is drawn only for a step that shows, and never in a hidden tab", async () => {
  const globe = createGlobe(5);
  const station = await start(globe);
  const camera = station.find("live-space-station");
  const before = { ...camera };
  // It flies about 0.07 degrees in a second: a third of a pixel here.
  vi.advanceTimersByTime(1000);
  expect(station.step()).toBe(false);
  expect(camera).toEqual(before);
  vi.advanceTimersByTime(2000);
  document.hidden = true;
  expect(station.step()).toBe(false);
  document.hidden = false;
  expect(station.step()).toBe(true);
  expect(globe.requestDraw).toHaveBeenCalledTimes(1);
  expect(camera.longitude).not.toBe(before.longitude);
});

test("its tail lies where it just was, the newest point at the dot, and moves with it", async () => {
  let way;
  const globe = createGlobe(5);
  const station = await start(globe, getOrbit, (points) => {
    way = points;
    return { setVisible() {} };
  });
  const getPoints = () =>
    Array.from({ length: way.length / 3 }, (_, i) => new Vector3(...way.slice(i * 3, i * 3 + 3)));
  const getDot = () => new Vector3(...points);

  const before = getDot();
  expect(getPoints()[0]).toEqual(before);
  vi.advanceTimersByTime(20000);
  expect(station.step()).toBe(true);

  const [newest, ...older] = getPoints();
  expect(newest).toEqual(getDot());
  // Each point is farther back than the one before it, and all fly as high as the dot.
  const ways = older.map((point) => point.distanceTo(newest));
  expect(ways).toEqual(ways.toSorted((a, b) => a - b));
  expect(ways[0]).toBeGreaterThan(0);
  getPoints().forEach((point) => expect(point.length()).toBeCloseTo(before.length(), 5));
  // The dot of 20 seconds ago is on the line, to about 6 km.
  const line = new Line3();
  const gaps = older.map((point, i) =>
    line
      .set(getPoints()[i], point)
      .closestPointToPoint(before, true, new Vector3())
      .distanceTo(before),
  );
  expect(Math.min(...gaps)).toBeLessThan(0.001);
});

test("its tail is as long on the screen from far as from near: 8 to 11 times the width of the dot", async () => {
  // The dots of the cameras are 4.4 pixels wide. The Earth turns under the station, so over the ground its way is a bit shorter.
  for (const pixels of [5, 50, 500]) {
    let way;
    await start(createGlobe(pixels), getOrbit, (points) => {
      way = points;
      return { setVisible() {} };
    });
    const degrees = new Vector3(...way.slice(0, 3)).angleTo(new Vector3(...way.slice(-3)));
    const length = (degrees / Math.PI) * 180 * pixels;
    expect(length).toBeGreaterThan(8 * 4.4);
    expect(length).toBeLessThan(11 * 4.4);
  }
});

test("the filter for cameras with pictures hides it, and its tail", async () => {
  const globe = createGlobe(5);
  const tail = { setVisible: vi.fn() };
  const station = await start(globe, getOrbit, () => tail);
  station.setVisible(false);
  expect(tail.setVisible).toHaveBeenLastCalledWith(false);
  vi.advanceTimersByTime(10000);
  expect(station.getShown()).toBe(null);
  expect(station.step()).toBe(false);
});

test("from far it floats well outside of the Earth, and from near it is never behind the eye", async () => {
  for (const [distance, least] of [
    [4.7, 0.15],
    [1.03, 0],
  ]) {
    const globe = createGlobe(5);
    globe.view.distance = distance;
    await start(globe);
    const height = new Vector3(...points).length() - 1;
    expect(height).toBeGreaterThan(least);
    expect(height).toBeLessThan((distance - 1) / 2);
  }
});

test("its name is told where the dot is, and when the Earth hides it", async () => {
  const globe = createGlobe(5);
  const station = await start(globe);
  globe.requestDraw();
  const at = globe.getPoint(station.find("live-space-station"));
  expect(name.put).toHaveBeenLastCalledWith(at, true);
  globe.isBehindEarth = () => true;
  globe.requestDraw();
  expect(name.put).toHaveBeenLastCalledWith(expect.anything(), false);
});

test("its own name goes for good when someone points at it", async () => {
  const station = await start(createGlobe(5));
  station.getShown().dot.choose(false);
  expect(name.end).not.toHaveBeenCalled();
  station.getShown().dot.choose(true);
  expect(name.end).toHaveBeenCalled();
});
