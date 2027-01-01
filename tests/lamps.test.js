// The plan of the lamps in the deep sea, and that random and the tour follow it.
import { expect, test } from "vitest";
import { areLampsOn, sayWhyNoVideo } from "../src/cameras/lamps.js";
import { createRound } from "../src/cameras/round.js";
import { CAMERAS_OF_THE_PACIFIC } from "../src/cameras/world/pacific.js";
import { isBlack } from "../src/data/empty-picture.js";

const SPRING = CAMERAS_OF_THE_PACIFIC.find(({ id }) => id === "axial-seamount");
const { lamps } = SPRING;
const at = (time) => new Date(`2026-${time}:00Z`);

test.each([
  ["12-27T00:14", false],
  ["12-27T00:15", true],
  ["12-27T00:28", true],
  ["12-27T00:29", false],
  ["12-27T01:20", false],
  ["07-15T21:20", true],
  ["12-10T13:45", true],
  ["12-03T23:59", true],
  ["12-04T01:00", false],
])("at %s UTC the lamps are on: %s", (time, isOn) => {
  expect(areLampsOn(lamps, at(time))).toBe(isOn);
});

test.each([
  ["12-27T00:50", "2 h 25 min."],
  ["12-27T02:14", "1 h 1 min."],
  ["12-27T02:15", "1 h."],
  ["12-27T03:14", "1 min."],
  ["12-31T22:00", "2 h."],
])("at %s UTC the words count to the next light: %s", (time, wait) => {
  expect(sayWhyNoVideo(lamps, at(time), true)).toBe(`Dark now. Light in ${wait}`);
});

test("while the lamps should be on, the words promise no time", () => {
  expect(sayWhyNoVideo(lamps, at("12-27T00:16"), true)).toContain("should come soon");
  expect(sayWhyNoVideo(lamps, at("12-27T00:16"), false)).toContain("does not play now");
});

test("random and the tour go there only while the lamps are on", () => {
  const round = createRound([SPRING], () => true);
  expect(round.getNextGood(at("12-27T00:50"))).toBeNull();
  expect(round.getNextGood(at("12-27T00:20"))).toBe(SPRING);
  expect(round.isStillNext(SPRING, null, at("12-27T00:40"))).toBe(false);
});

test("a black picture is dark, and one lit stone is enough to be light", () => {
  const pixels = new Uint8ClampedArray(128 * 72 * 4);
  expect(isBlack(pixels)).toBe(true);
  pixels.fill(90, (36 * 128 + 64) * 4, (36 * 128 + 65) * 4);
  expect(isBlack(pixels)).toBe(false);
});
