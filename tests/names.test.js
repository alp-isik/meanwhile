// Which names of places show on the globe.
import { expect, test } from "vitest";
import { chooseNames } from "../src/places/choose-names.js";

const spot = (index, x, y, width = 60) => ({ index, x, y, width });

test("two names never touch: the less important one waits", () => {
  const spots = [spot(0, 100, 100), spot(1, 130, 105), spot(2, 100, 130)];
  expect(chooseNames(spots, 10, []).map(({ index }) => index)).toEqual([0, 2]);
});

test("there are no more names than asked for", () => {
  const spots = [spot(0, 0, 0), spot(1, 200, 0), spot(2, 400, 0)];
  expect(chooseNames(spots, 2, [])).toHaveLength(2);
});

test("no name lies on the words of the page", () => {
  const words = { left: 0, right: 300, top: 80, bottom: 200 };
  expect(chooseNames([spot(0, 250, 100), spot(1, 400, 100)], 5, [words])).toEqual([
    spot(1, 400, 100),
  ]);
});

test("the name of a country stands around its point, the name of a city beside it", () => {
  const country = { ...spot(0, 200, 100, 80), isCountry: true };
  const under = spot(1, 190, 105);
  const beside = spot(2, 260, 105);
  expect(chooseNames([country, under, beside], 5, [])).toEqual([country, beside]);
});

test("from far two cities stand apart, also when their names have room", () => {
  const spots = [spot(0, 100, 100), spot(1, 100, 150), spot(2, 100, 260)];
  expect(chooseNames(spots, 5, [], 120)).toEqual([spots[0], spots[2]]);
});

test("a new name needs a bit more room than one that shows already", () => {
  const first = spot(0, 100, 100);
  const near = { ...spot(1, 100, 122), isShown: false };
  expect(chooseNames([first, near], 5, [])).toEqual([first]);
  expect(chooseNames([first, { ...near, isShown: true }], 5, [])).toHaveLength(2);
});
