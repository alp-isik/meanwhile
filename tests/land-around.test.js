// From how far the land around a camera shows after the visitor leaves it, and how the globe turns to the next one.
import { expect, test } from "vitest";
import { getLandDistance, getWayTo } from "../src/globe/land-around.js";
import { DEGREES } from "../src/globe/sphere.js";

const HEIGHT = 900;
const getPixel = (distance) => ((distance - 1) * 0.536) / HEIGHT;
const makeGlobe = (distance) => ({
  view: { distance },
  getDegreesPerPixel: () => getPixel(distance) / DEGREES,
});

test("a camera that stands alone shows a land as high as 700 km, from wherever the globe is now", () => {
  for (const distance of [1.1, 5]) {
    expect(getLandDistance(makeGlobe(distance), Infinity)).toBeCloseTo(1.2);
  }
});

test("one with a neighbor shows from so near that 10 pixels lie between their dots", () => {
  const gap = 0.001;
  for (const distance of [1.1, 5]) {
    const land = getLandDistance(makeGlobe(distance), gap);
    expect(gap / getPixel(land)).toBeCloseTo(10);
  }
});

test("one with a neighbor on the same street shows the land, not the street", () => {
  expect(getLandDistance(makeGlobe(1.001), 0)).toBe(1.03);
});

const ROOM = { left: 0, top: 0, right: 1440, bottom: 840 };
const HERE = { latitude: 46, longitude: 8 };
const makeWay = (
  gap,
  { distance = 2, point = { x: 700, y: 400 }, flight = null, steepness = 1, nearest = 1.03 },
) =>
  getWayTo(
    {
      ...makeGlobe(distance),
      getTarget: () => flight,
      getNearest: () => nearest,
      getPoint: () => point,
      getSteepness: () => steepness,
    },
    HERE,
    gap,
    ROOM,
  );

test("the globe stays when the next dot stands alone and in good view", () => {
  expect(makeWay(Infinity, {})).toBe(null);
});

test("it turns at the same height to a dot at the edge, on the far side, or while it still flies", () => {
  const same = { ...HERE, distance: 2 };
  expect(makeWay(Infinity, { point: { x: 1430, y: 400 } })).toEqual(same);
  expect(makeWay(Infinity, { steepness: -0.2 })).toEqual(same);
  // In a flight the height is the one of its end, or each press would lead a little higher.
  expect(makeWay(Infinity, { distance: 2.3, flight: { distance: 2 } })).toEqual(same);
});

test("it comes closer only for a dot that touches its neighbor, until they are apart", () => {
  const gap = 0.001;
  const way = makeWay(gap, {});
  expect(gap / getPixel(way.distance)).toBeCloseTo(10);
  expect(makeWay(gap, { distance: way.distance })).toBe(null);
});

test("from above the land it never dives down to a street, but among the streets it comes closer", () => {
  const gapOfOneStreet = 0.00002;
  const onStreets = { nearest: 1.0001 };
  expect(makeWay(gapOfOneStreet, onStreets)).toBe(null);
  const way = makeWay(gapOfOneStreet, { ...onStreets, distance: 1.02 });
  expect(way.distance).toBeLessThan(1.02);
  expect(gapOfOneStreet / getPixel(way.distance)).toBeCloseTo(10);
});

test("for cameras on the same spot it does not come closer: no height parts them", () => {
  expect(makeWay(0, {})).toBe(null);
});
