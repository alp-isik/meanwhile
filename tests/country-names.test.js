// The names of the countries: where each one stands, and from how near it shows.
import { expect, test, vi } from "vitest";
import { COUNTRIES, getCountryShare } from "../src/places/country-names.js";

// About one pixel of a phone, a desktop and a window that shows one country, in degrees.
const PHONE = { degrees: 0.3, side: 390 };
const DESKTOP = { degrees: 0.13, side: 900 };
const NEAR = { degrees: 0.03, side: 900 };
const find = (name) => COUNTRIES.find((country) => country.name === name);
const getShare = (name, { degrees, side }, isShown = false) =>
  getCountryShare(find(name), degrees, side, isShown);

test("each country is there once, on a real point", () => {
  expect(new Set(COUNTRIES.map(({ name }) => name)).size).toBe(COUNTRIES.length);
  expect(COUNTRIES.length).toBeGreaterThan(195);
  for (const { name, latitude, longitude, size } of COUNTRIES) {
    expect(name).toMatch(/\p{L}/u);
    expect(Math.abs(latitude)).toBeLessThanOrEqual(90);
    expect(Math.abs(longitude)).toBeLessThanOrEqual(180);
    expect(size).toBeGreaterThan(0);
  }
});

// The south, north, west and east of the land that everybody means by the name.
test.each([
  ["France", 42, 51, -5, 8],
  ["United States", 30, 48, -120, -75],
  ["Chile", -50, -20, -75, -68],
  ["Norway", 59, 64, 6, 12],
  ["Indonesia", -5, 1, 109, 118],
  ["Thailand", 13, 19, 99, 104],
  ["Vietnam", 18, 21, 104, 106],
])("the name of %s stands in the middle of its land", (name, south, north, west, east) => {
  const { latitude, longitude } = find(name);
  expect(latitude).toBeGreaterThan(south);
  expect(latitude).toBeLessThan(north);
  expect(longitude).toBeGreaterThan(west);
  expect(longitude).toBeLessThan(east);
});

test("the well-known countries show from far, also on a phone, and Thailand before Vietnam", () => {
  for (const name of ["Thailand", "India", "France", "Brazil", "Egypt"]) {
    expect(getShare(name, PHONE)).toBe(1);
    expect(getShare(name, DESKTOP)).toBe(1);
  }
  expect(COUNTRIES.indexOf(find("Thailand"))).toBeLessThan(COUNTRIES.indexOf(find("Vietnam")));
});

test("a small country waits until someone comes near", () => {
  expect(getShare("Slovenia", DESKTOP)).toBe(0);
  expect(getShare("Slovenia", NEAR)).toBe(1);
});

test("the name goes away softly when the country is larger than the window", () => {
  const shares = [0.1, 0.03, 0.02, 0.01].map((degrees) =>
    getShare("China", { degrees, side: 900 }),
  );
  expect(shares[0]).toBe(1);
  expect(shares[1]).toBeGreaterThan(0);
  expect(shares[1]).toBeLessThan(1);
  expect(shares.slice(2)).toEqual([0, 0]);
});

test("a name that shows stays a bit longer on the way out", () => {
  const { zoom } = find("Slovenia");
  const steps = Array.from({ length: 200 }, (_, i) => 0.03 + i * 0.001);
  const isEdge = (degrees) =>
    getShare("Slovenia", { degrees, side: 900 }) === 0 &&
    getShare("Slovenia", { degrees, side: 900 }, true) === 1;
  expect(zoom).toBeGreaterThan(0);
  expect(steps.some(isEdge)).toBe(true);
});

test("a country that is newer than the browser has its name from the list, not its two letters", async () => {
  vi.doMock("../src/search/country-codes.json", () => ({ default: { QX: "Newland" } }));
  const { getCountryName } = await import("../src/search/countries.js");
  expect(getCountryName("QX")).toBe("Newland");
  expect(getCountryName("NO")).toBe("Norway");
});
