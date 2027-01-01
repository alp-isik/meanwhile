// The search over all places and cameras of the app: what a visitor gets for real words.
import { beforeAll, expect, test } from "vitest";
import { loadCameras } from "../src/cameras/cameras.js";
import { FILMS } from "../src/films/films.js";
import { loadMoreFilms } from "../src/films/more-films.js";
import { loadPlaces } from "../src/places/places.js";
import { toCameraEntry, toCountryEntries, toPlaceEntry } from "../src/search/entries.js";
import { findBest, isSureFit } from "../src/search/match.js";
import { OFFERS } from "../src/search/things.js";

const LINES = 7;
const WINTER_NOON = new Date("2026-12-27T12:00:00Z");
const SUMMER_NOON = new Date("2026-07-01T12:00:00Z");
let entries;

beforeAll(async () => {
  const places = await loadPlaces();
  await Promise.all([places.addSmall(), places.addMoreNames(), places.addLandmarks()]);
  const cameras = [...FILMS, ...(await loadCameras()).all, ...(await loadMoreFilms())];
  entries = [
    ...toCountryEntries(places.all),
    ...[...places.all, ...places.landmarks].map(toPlaceEntry),
    ...cameras.map(toCameraEntry),
  ];
});

const find = (text, date = WINTER_NOON) => findBest(entries, text, LINES, date);
const isCamera = ({ camera }) => camera !== undefined;

test.each([
  ["beach", /beach|strand|surf|wave|praia/i],
  ["harbor", /harbor|harbour|port|ship|boat|ferr/i],
  ["volcano", /volc|crater|lava/i],
  ["volcanoes", /volc|crater|lava/i],
  ["castle", /castle|schloss/i],
  ["bridges", /bridge/i],
  ["waterfall", /waterfall/i],
  ["airport", /airport|plane|runway/i],
  ["ski", /ski|slope/i],
  ["northern lights", /northern light/i],
])("%s shows cameras of it first", (text, shows) => {
  const [first, second, third] = find(text);
  for (const entry of [first, second, third]) {
    expect(isCamera(entry)).toBe(true);
    expect(entry.detail).toMatch(shows);
  }
  expect(isSureFit(first, text)).toBe(true);
});

test("a town that only has the word in its name stands behind the cameras", () => {
  const found = find("beach");
  const town = found.findIndex(({ name }) => name === "Beach");
  expect(town).toBeGreaterThan(0);
  expect(found.slice(0, town).every(isCamera)).toBe(true);
});

test("cats shows cats, and no town that looks a bit like the word", () => {
  const found = find("cats");
  expect(found.length).toBeGreaterThan(0);
  for (const { camera } of found) {
    expect(camera?.spot).toMatch(/cats/i);
  }
});

test.each([
  ["long beach", "Long Beach", "California, United States"],
  ["playa", "Playa del Carmen", "Mexico"],
  ["castle rock", "Castle Rock", "United States"],
  ["mt fuji", "Mount Fuji", "Japan"],
  ["mount fuji", "Mount Fuji", "Japan"],
  ["mt everest", "Mount Everest", "Nepal"],
  ["mt blanc", "Mont Blanc", "France"],
  ["the dolomits", "The Dolomites", "Italy"],
  ["kilimanjaro volcano", "Kilimanjaro", "Tanzania"],
  ["st moritz", "St. Moritz", "Switzerland"],
  ["st louis", "St. Louis", "United States"],
  ["saint petersburg", "Saint Petersburg", "Russia"],
  ["lago di como", "Lake Como", "Italy"],
  ["geneva lake", "Lake Geneva", "Switzerland"],
  ["the hague", "The Hague", "Netherlands"],
  ["hague", "The Hague", "Netherlands"],
  ["niagra falls", "Niagara Falls", "Canada"],
  ["barcelone", "Barcelona", "Spain"],
  ["londn", "London", "United Kingdom"],
  ["webcam tokyo", "Tokyo", "Japan"],
])("%s finds the place that people mean", (text, name, detail) => {
  const [first] = find(text);
  expect(first).toMatchObject({ name, detail });
  expect(isSureFit(first, text)).toBe(true);
});

test("a good answer stands without far guesses", () => {
  expect(find("oslo").every(({ name }) => name === "Oslo")).toBe(true);
  expect(find("santorini").map(({ name }) => name)).toEqual(["Santorini"]);
});

test("a thing and a place together show that thing there", () => {
  for (const { detail } of find("beaches in spain")) {
    expect(detail).toMatch(/Spain/);
    expect(detail).toMatch(/beach|playa|surf|wave/i);
  }
  expect(find("volcano hawaii")[0].name).toBe("Kilauea");
  // No camera shows this beach, and the town is only a guess.
  const [omaha] = find("omaha beach");
  expect(isSureFit(omaha, "omaha beach")).toBe(false);
});

test("snow is where it is winter now", () => {
  const getLatitudes = (date) =>
    find("snow", date)
      .filter(isCamera)
      .slice(0, 3)
      .map(({ camera }) => camera.latitude);
  expect(getLatitudes(WINTER_NOON).every((latitude) => latitude > 0)).toBe(true);
  expect(getLatitudes(SUMMER_NOON).every((latitude) => latitude < 0)).toBe(true);
});

test.each(OFFERS)("each word of an empty search has a full list of cameras: %s", (word) => {
  for (const date of [WINTER_NOON, SUMMER_NOON]) {
    expect(find(word, date).filter(isCamera).length).toBeGreaterThanOrEqual(5);
  }
});

test("nonsense finds nothing for sure", () => {
  expect(find("qqqqxxxx")).toEqual([]);
  expect(find("asdf").some((entry) => isSureFit(entry, "asdf"))).toBe(false);
});
