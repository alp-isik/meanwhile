// The guards of the files that follow the world: what may come in by itself, and what has to stay out. The world here is a small one.
import { expect, test } from "vitest";
import {
  checkBorders,
  checkCodes,
  checkCountries,
  checkMoreNames,
  checkPlaces,
} from "../tools/world-guards.js";

const count = (many, make) => Array.from({ length: many }, (_, index) => make(index));
const SHAPE = ["the file has another shape"];

// 100 borders of 6 degrees each, one above the other, and 4 disputed ones.
const toLine = (row, column) => [column * 100, row * 100 - 4900, 200, 0, 200, 0, 200, 0];
const BORDERS = {
  parts: 100,
  agreed: count(100, (row) => toLine(row, 0)),
  disputed: count(4, (row) => toLine(row, 20)),
};

test("the same borders come in, also with a point less on a line", () => {
  expect(checkBorders(BORDERS, BORDERS)).toEqual([]);
  const agreed = BORDERS.agreed.map(([x, y]) => [x, y, 600, 0]);
  expect(checkBorders(BORDERS, { ...BORDERS, agreed })).toEqual([]);
});

test("a country that splits brings a new border, and a dispute that ends takes one away", () => {
  const split = { ...BORDERS, agreed: [...BORDERS.agreed, toLine(3, 40)] };
  expect(checkBorders(BORDERS, split)).toEqual([]);
  const peace = {
    ...BORDERS,
    agreed: [...BORDERS.agreed, BORDERS.disputed[0]],
    disputed: BORDERS.disputed.slice(1),
  };
  expect(checkBorders(BORDERS, peace)).toEqual([]);
});

test("half of the borders, borders that all moved, and only disputed ones stay out", () => {
  const half = { ...BORDERS, agreed: BORDERS.agreed.slice(50) };
  expect(checkBorders(BORDERS, half)[0]).toContain("agreed borders that are gone: 50.0%");
  const moved = { ...BORDERS, agreed: BORDERS.agreed.map(([x, y, ...way]) => [x, y + 50, ...way]) };
  expect(checkBorders(BORDERS, moved)).toHaveLength(2);
  const mixed = { parts: 100, agreed: [], disputed: [...BORDERS.agreed, ...BORDERS.disputed] };
  expect(checkBorders(BORDERS, mixed)).not.toEqual([]);
});

test("a file of borders with another shape stays out", () => {
  expect(checkBorders(BORDERS, { ...BORDERS, parts: 1000 })).toEqual(SHAPE);
  expect(checkBorders(BORDERS, { parts: 100, agreed: BORDERS.agreed })).toEqual(SHAPE);
  expect(checkBorders(BORDERS, { ...BORDERS, disputed: [[1, 2, null, 4]] })).toEqual(SHAPE);
});

const COUNTRIES = count(100, (index) => [`Land ${index}`, index - 50, index, 3, 5]);

test("a country with a new name and a new country come in", () => {
  const [, ...others] = COUNTRIES;
  expect(checkCountries(COUNTRIES, [["Newland", -50, 0, 3, 5], ...others])).toEqual([]);
  expect(checkCountries(COUNTRIES, [...COUNTRIES, ["Newland", 10, 10, 3, 5]])).toEqual([]);
});

test("a list of countries with many gone, moved or broken stays out", () => {
  expect(checkCountries(COUNTRIES, COUNTRIES.slice(10))[0]).toContain("10.0%");
  const turned = COUNTRIES.map(([name, latitude, longitude, ...rest]) => [
    name,
    longitude / 2,
    latitude,
    ...rest,
  ]);
  expect(checkCountries(COUNTRIES, turned)).toHaveLength(2);
  expect(checkCountries(COUNTRIES, [])).not.toEqual([]);
  expect(checkCountries(COUNTRIES, [["", 0, 0, 3, 5]])).toEqual(SHAPE);
});

// 400 places in 40 countries, each with one capital.
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const toCode = (index) => `${LETTERS[Math.floor(index / 26)]}${LETTERS[index % 26]}`;
const PLACES = {
  regions: count(40, (index) => [`Europe/${toCode(index)}`, toCode(index)]),
  names: count(400, (index) => `Town ${index}`),
  latitudes: count(400, (index) => (index % 160) - 80),
  longitudes: count(400, (index) => (index % 360) - 180),
  regionNumbers: count(400, (index) => index % 40),
  thousands: count(400, (index) => 1000 - index),
  capitals: count(40, (index) => index),
};
const change = (key, index, value) => ({ ...PLACES, [key]: PLACES[key].with(index, value) });
const cut = (length) => ({
  ...PLACES,
  names: PLACES.names.slice(0, length),
  latitudes: PLACES.latitudes.slice(0, length),
  longitudes: PLACES.longitudes.slice(0, length),
  regionNumbers: PLACES.regionNumbers.slice(0, length),
  thousands: PLACES.thousands.slice(0, length),
});

test("a new capital, a new name of a city and a new country with its towns come in", () => {
  expect(checkPlaces(PLACES, PLACES)).toEqual([]);
  expect(checkPlaces(PLACES, change("capitals", 0, 40))).toEqual([]);
  expect(checkPlaces(PLACES, change("names", 0, "Astana"))).toEqual([]);
  const regions = PLACES.regions.with(0, ["Europe/New", "ZZ"]);
  expect(checkPlaces(PLACES, { ...PLACES, regions })).toEqual([]);
});

test("half of the places, and columns that do not fit together, stay out", () => {
  expect(checkPlaces(PLACES, cut(200))[0]).toContain("places that are gone: 50.0%");
  expect(checkPlaces(PLACES, { ...cut(200), names: PLACES.names })).toEqual(SHAPE);
  expect(checkPlaces(PLACES, change("latitudes", 3, 95))).toEqual(SHAPE);
  expect(checkPlaces(PLACES, change("regionNumbers", 3, 40))).toEqual(SHAPE);
  expect(checkPlaces(PLACES, change("regions", 3, ["", "NO"]))).toEqual(SHAPE);
});

test("other names for many of the largest cities stay out, though they are few of all places", () => {
  const names = PLACES.names.map((name, index) => (index % 20 === 0 && index < 150 ? "X" : name));
  expect(checkPlaces(PLACES, { ...PLACES, names }).join()).toContain("largest places");
});

const MORE = {
  named: count(50, (index) => index),
  secondNames: count(50, (index) => [`Second ${index}`]),
  states: count(20, (index) => `State ${index}`),
  alike: count(60, (index) => index + 100),
  stateNumbers: count(60, (index) => index % 20),
};

test("the second names have to fit the places", () => {
  expect(checkMoreNames(MORE, MORE, 400)).toEqual([]);
  expect(checkMoreNames(MORE, MORE, 120)).toEqual(SHAPE);
  const half = {
    ...MORE,
    named: MORE.named.slice(25),
    secondNames: MORE.secondNames.slice(25),
  };
  expect(checkMoreNames(MORE, half, 400)[0]).toContain("50.0%");
});

const CODES = Object.fromEntries(count(40, (index) => [toCode(index), `Land ${index}`]));

test("a new code of a country comes in, and a list without most of them stays out", () => {
  expect(checkCodes(CODES, { ...CODES, ZZ: "Newland" })).toEqual([]);
  expect(checkCodes(CODES, { AA: "Land 0" })[0]).toContain("gone");
  expect(checkCodes(CODES, { ...CODES, "#ISO": "ISO3" })).toEqual(SHAPE);
});
