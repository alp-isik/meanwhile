// The plain live videos: each row is right, and none is there twice.
import { beforeAll, expect, test } from "vitest";
import { createCameras, loadCameras } from "../src/cameras/cameras.js";
import { findCamerasHere } from "../src/cameras/cameras-here.js";
import { getHappening } from "../src/cameras/happenings.js";
import { FILMS } from "../src/films/films.js";
import { loadMoreFilms, looksLikeMoreFilm } from "../src/films/more-films.js";
import { fold } from "../src/search/match.js";
import { getGaps } from "../src/globe/dots/dot-gaps.js";
import { findNearest, toPoints } from "../src/globe/sphere.js";
import bigPlaces from "../src/places/big-places.json";
import smallPlaces from "../src/places/small-places.json";
import { readPlaces } from "../src/places/places.js";

let films;
beforeAll(async () => {
  films = await loadMoreFilms();
});

test("each one has a place, a time zone, words and its channel", () => {
  for (const film of films) {
    const { id, name, spot, latitude, longitude, zone, source } = film;
    expect(looksLikeMoreFilm(id)).toBe(true);
    expect([name, spot, source.name].every((text) => text.trim().length > 0)).toBe(true);
    expect(`${name} ${spot}`).not.toMatch(/&#?\w+;|live webcam/i);
    expect(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180).toBe(true);
    expect(() => new Intl.DateTimeFormat("en", { timeZone: zone })).not.toThrow();
  }
});

// A camera stands there all year, day and night.
test("no name says the weather or the hour of the day that it was found", async () => {
  const passing =
    /\b(in (the )?snow|snow on|snowy|frozen|icy|at (night|dawn|dusk|sunset|sunrise))\b/i;
  const { all } = await loadCameras();
  const spots = [...all, ...FILMS, ...films].map(({ spot }) => spot);
  expect(spots.filter((spot) => passing.test(spot))).toEqual([]);
});

// How far the clock is from UTC in winter and in summer. Two names can stand for the same clock: Europe/Oslo and Europe/Berlin.
const readClock = (zone) =>
  ["2026-01-15", "2026-07-15"]
    .map((day) =>
      new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "longOffset" }).format(
        new Date(`${day}T12:00Z`),
      ),
    )
    .join();

test("each one has the clock of the town where it stands", () => {
  // Further away the next town can lie behind the border.
  const townKm = 20;
  const places = [...readPlaces(bigPlaces), ...readPlaces(smallPlaces)];
  const points = toPoints(places);
  const wrong = [...FILMS, ...films].filter((film) => {
    const { index, km } = findNearest(points, film);
    const { zone } = places[index];
    return km < townKm && film.zone !== zone && readClock(film.zone) !== readClock(zone);
  });
  expect(wrong.map(({ id, name, zone }) => ({ id, name, zone }))).toEqual([]);
});

test("a town and a country have one name in all lines", () => {
  const all = [...FILMS, ...films];
  const townKm = 50;
  const byName = Map.groupBy(all, ({ name }) => fold(name));
  const twoNames = [...byName.values()].filter((group) =>
    group.some((film) => {
      const others = group.filter(({ name }) => name !== film.name);
      return others.length > 0 && findNearest(toPoints(others), film).km < townKm;
    }),
  );
  expect(twoNames.map((group) => group.map(({ name }) => name))).toEqual([]);
  expect(
    all.filter(({ spot }) => /, (Turkey|US Virgin Islands|Czech Republic)$/.test(spot)),
  ).toEqual([]);
});

test("none counts as a view, and only the chosen ones where something happens show in the dark", () => {
  expect(films.some(({ isGood }) => isGood)).toBe(false);
  const lit = films.filter(({ isGoodAtNight }) => isGoodAtNight);
  expect(lit.length).toBeGreaterThan(0);
  expect(lit.every(({ id }) => getHappening(id) !== null)).toBe(true);
});

test("no video is there twice, and at most 6 share a dot", async () => {
  const best = new Set(FILMS.map(({ youtube }) => youtube));
  expect(films.filter(({ youtube }) => best.has(youtube))).toEqual([]);
  expect(new Set(films.map(({ id }) => id)).size).toBe(films.length);
  const all = createCameras([...FILMS, ...films]);
  const gaps = getGaps(all.points, new Array(all.all.length).fill(0));
  const lists = [{ cameras: all, dots: { getGap: (index) => gaps[index] } }];
  const most = Math.max(...films.map((film) => findCamerasHere(lists, film).length));
  expect(most).toBeGreaterThan(1);
  expect(most).toBeLessThanOrEqual(6);
  const { findByAddress } = await loadCameras();
  expect(films.filter(({ id }) => findByAddress(id) !== null)).toEqual([]);
});
