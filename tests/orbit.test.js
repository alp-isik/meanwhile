// The orbit of the space station, made from the public track of NASA (each 20 minutes of it, ISS.OEM_J2K_EPH.txt of 2026-12-18), against
// its places in another service: Horizons of NASA/JPL, the point of the Earth under the station (-125544, planetodetic), each 431 minutes
// over a week. It was asked on 2026-12-26: https://ssd.jpl.nasa.gov/horizons/
import fs from "node:fs";
import { expect, test } from "vitest";
import { findNearest, toPoints } from "../src/globe/sphere.js";
import { findStationPlace, readOrbit } from "../src/station/orbit.js";
import { fitOrbit, readTrack } from "../tools/orbit-fit.js";

const read = (name) => fs.readFileSync(new URL(`./saved-answers/${name}`, import.meta.url), "utf8");
const TRACK = read("station-track.txt");
const PLACES = JSON.parse(read("station-places.json"));
const START = new Date("2026-12-26T15:00:00Z");
const FILE = fitOrbit(readTrack(TRACK), START);

test("the station is where NASA says, within 50 km for a week", () => {
  const orbit = readOrbit(FILE);
  expect(PLACES).toHaveLength(24);
  for (const { at, ...place } of PLACES) {
    const { km } = findNearest(toPoints([place]), findStationPlace(orbit, new Date(at)));
    expect(km, at).toBeLessThan(50);
  }
});

test("the orbit stands in the file with its numbers, as they are for the space station", () => {
  expect(Date.parse(FILE.at) - START).toBeLessThan(60 * 60 * 1000);
  expect(FILE.turnsPerDay).toBeCloseTo(15.5, 2);
  expect(FILE.tilt).toBeCloseTo(51.6, 1);
  expect(FILE.roundness).toBeLessThan(0.002);
});

test("a track that is over, empty or broken gives no orbit", () => {
  const late = new Date("2027-01-02T00:00:00Z");
  expect(() => fitOrbit(readTrack(TRACK), late)).toThrow("points from now on");
  expect(() => fitOrbit(readTrack("<html>no</html>"), START)).toThrow("points from now on");
  const track = readTrack(TRACK).map((point, i) =>
    i === 200 ? { ...point, place: [1, 2, 3] } : point,
  );
  expect(() => fitOrbit(track, START)).toThrow("km off");
});

test("a file without its numbers is no orbit", () => {
  expect(readOrbit(FILE)).not.toBe(null);
  expect(readOrbit(null)).toBe(null);
  expect(readOrbit({})).toBe(null);
  expect(readOrbit({ ...FILE, tilt: null })).toBe(null);
  expect(readOrbit({ ...FILE, at: "soon" })).toBe(null);
});
