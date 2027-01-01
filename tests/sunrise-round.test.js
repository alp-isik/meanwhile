// The round of the sunrise tour: only places where the sun comes up now, the ones that look toward it first, and never one place twice in
// a row. The list of these views names only cameras that exist, each one once.
import { expect, test } from "vitest";
import { loadCameras } from "../src/cameras/cameras.js";
import { createSunriseRound } from "../src/cameras/sunrise-round.js";
import { LITTLE_SKY, MUCH_SKY, TOWARD_SUNRISE } from "../src/cameras/sunrise-views.js";
import { FILMS } from "../src/films/films.js";
import { loadMoreFilms } from "../src/films/more-films.js";

// At this moment the sun comes up on the equator near the longitude 90 west (an equinox, noon in Greenwich).
const NOW = new Date("2026-03-20T12:07:00Z");
let number = 0;
const make = (name, longitude, more = {}) => ({
  id: `camera-${(number += 1)}`,
  name,
  latitude: 0,
  longitude,
  source: { name: `source of ${name}` },
  isGood: true,
  ...more,
});
const makeMany = (count, name, more) =>
  Array.from({ length: count }, (_, i) => make(`${name} ${i}`, -89 + i / 10, more));
const go = (round, stops) => Array.from({ length: stops }, () => round.getNextGood(NOW));

test("no place in the evening, at noon or in the night comes", () => {
  const all = [...makeMany(3, "dawn"), make("evening", 90), make("noon", 0), make("night", 180)];
  const names = go(
    createSunriseRound(() => all),
    30,
  ).map(({ name }) => name);
  expect(new Set(names)).toEqual(new Set(["dawn 0", "dawn 1", "dawn 2"]));
});

test("all have a turn before one comes again, and no place comes twice in a row", () => {
  const all = [...makeMany(9, "dawn"), make("dawn 0", -89), make("dawn 0", -89)];
  const round = createSunriseRound(() => all);
  const stops = go(round, 60);
  expect(new Set(stops.slice(0, 9).map(({ id }) => id)).size).toBe(9);
  stops.slice(1).forEach(({ name }, i) => expect(name).not.toBe(stops[i].name));
});

test("a plain camera comes only while there are few good views", () => {
  const plain = makeMany(5, "plain", { isGood: false });
  const isPlain = ({ isGood }) => !isGood;
  const manyGood = [...makeMany(8, "good"), ...plain];
  const many = createSunriseRound(() => manyGood);
  const fewGood = [...makeMany(3, "good"), ...plain];
  const few = createSunriseRound(() => fewGood);
  expect(go(many, 40).some(isPlain)).toBe(false);
  expect(go(few, 40).some(isPlain)).toBe(true);
});

test("the only place stays, and none is none", () => {
  const only = make("dawn", -89);
  expect(
    go(
      createSunriseRound(() => [only]),
      3,
    ),
  ).toEqual([only, only, only]);
  expect(createSunriseRound(() => [only]).hasAny(NOW)).toBe(true);
  expect(createSunriseRound(() => [make("noon", 0)]).hasAny(NOW)).toBe(false);
});

test("the deep sea and the space station see no sunrise", () => {
  const all = [make("sea", -89, { isUnderSea: true }), make("station", -89, { isInSpace: true })];
  expect(createSunriseRound(() => all).hasAny(NOW)).toBe(false);
});

test("one that waited until the sun was up is not the next one any more", () => {
  const camera = make("dawn", -89);
  const round = createSunriseRound(() => [camera]);
  expect(round.isStillNext(camera, null, NOW)).toBe(true);
  expect(round.isStillNext(camera, camera, NOW)).toBe(false);
  expect(round.isStillNext(camera, null, new Date("2026-03-20T14:00:00Z"))).toBe(false);
});

test("one that looks toward the sunrise comes first, then much sky, then one that nobody looked at", () => {
  const [toward] = TOWARD_SUNRISE;
  const [muchSky] = MUCH_SKY;
  const all = [
    make("not looked at", -89),
    make("much sky", -89, { id: muchSky }),
    make("toward", -85, { id: toward }),
  ];
  const names = go(
    createSunriseRound(() => all),
    3,
  ).map(({ name }) => name);
  expect(names).toEqual(["toward", "much sky", "not looked at"]);
});

test("a low winter sun at noon is no sunrise", () => {
  const lensk = { ...make("Lensk", 114.92), latitude: 60.71 };
  const round = createSunriseRound(() => [lensk]);
  expect(round.hasAny(new Date("2026-12-27T01:00:00Z"))).toBe(true);
  expect(round.hasAny(new Date("2026-12-27T04:10:00Z"))).toBe(false);
});

test("one with little sky never comes, also when it is the only one", () => {
  const [littleSky] = LITTLE_SKY;
  const ground = make("ground", -89, { id: littleSky });
  const all = [ground, make("dawn", -89)];
  const stops = go(
    createSunriseRound(() => all),
    5,
  );
  expect(stops).not.toContain(ground);
  expect(createSunriseRound(() => [ground]).hasAny(NOW)).toBe(false);
});

test("each camera in the lists of views exists, and stands in one of them only", async () => {
  const cameras = [...FILMS, ...(await loadCameras()).all, ...(await loadMoreFilms())];
  const ids = new Set(cameras.map(({ id }) => id));
  const listed = [...TOWARD_SUNRISE, ...MUCH_SKY, ...LITTLE_SKY];
  expect(listed.filter((id) => !ids.has(id))).toEqual([]);
  expect(new Set(listed).size).toBe(listed.length);
});
