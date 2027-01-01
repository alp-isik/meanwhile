// The lines between the countries: what the files hold, and what the graphics card gets. Without a graphics card.
import fs from "node:fs";
import { expect, test } from "vitest";
import { toNumbers } from "../src/globe/earth/borders.js";
import { EARTH_KM, findNearest, toPlace } from "../src/globe/sphere.js";

const NUMBERS = 4;
const readFile = (name) =>
  JSON.parse(fs.readFileSync(new URL(`../public/globe/${name}.json`, import.meta.url), "utf8"));
const far = readFile("borders-far");
const near = readFile("borders-near");

// Each point as { place, along }.
function readPoints(numbers) {
  return Array.from({ length: numbers.length / NUMBERS }, (_, i) => {
    const [x, y, z, along] = numbers.slice(i * NUMBERS, (i + 1) * NUMBERS);
    return { place: toPlace([x, y, z]), along };
  });
}

// How far the nearest point of a border is from a place.
async function getKm(file, latitude, longitude) {
  const numbers = await toNumbers(file);
  const points = numbers.filter((_, i) => i % NUMBERS < 3);
  return findNearest(points, { latitude, longitude }).km;
}

test("a line has its points in order, with a point outside at both ends", async () => {
  const points = readPoints(
    await toNumbers({ parts: 10, agreed: [[100, 450, 5, 0, 0, -5]], disputed: [] }),
  );
  const places = points.map(({ place }) => [place.latitude, place.longitude]);
  [
    [45, 10],
    [45, 10],
    [45, 10.5],
    [44.5, 10.5],
    [44.5, 10.5],
  ].forEach(([latitude, longitude], i) => {
    expect(places[i][0]).toBeCloseTo(latitude, 4);
    expect(places[i][1]).toBeCloseTo(longitude, 4);
  });
  expect([points[0].along, points[4].along]).toEqual([-1, -1]);
  // Half a degree along the parallel at 45 is 39.3 km, and half a degree to the south 55.6 km.
  expect(points[2].along * EARTH_KM).toBeCloseTo(39.3, 0);
  expect(points[3].along * EARTH_KM).toBeCloseTo(94.9, 0);
});

test("a long straight border follows its parallel", async () => {
  // From the Lake of the Woods to the Pacific, along 49 degrees north.
  const points = readPoints(
    await toNumbers({ parts: 1, agreed: [[-123, 49, 28, 0]], disputed: [] }),
  );
  expect(points).toHaveLength(31);
  points.forEach(({ place }) => expect(place.latitude).toBeCloseTo(49, 4));
});

test("only a disputed border is marked for its dashes", async () => {
  const line = [0, 0, 1, 0];
  const isDashed = async (file) =>
    readPoints(await toNumbers(file)).some(({ along }) => along >= 10);
  expect(await isDashed({ parts: 1, agreed: [line], disputed: [] })).toBe(false);
  expect(await isDashed({ parts: 1, agreed: [], disputed: [line] })).toBe(true);
});

// Places on a border, from an atlas.
test.each([
  ["the bridge between Laredo and Nuevo Laredo", 27.5, -99.507],
  ["the bridge over the Rhine between Strasbourg and Kehl", 48.573, 7.802],
  ["Mont Blanc", 45.833, 6.865],
  ["the corner of Norway, Sweden and Finland", 69.06, 20.549],
  ["the Friendship Bridge between Thailand and Laos", 17.878, 102.716],
  ["the Victoria Falls Bridge", -17.928, 25.857],
])("a border goes through %s", async (_, latitude, longitude) => {
  expect(await getKm(near, latitude, longitude)).toBeLessThan(6);
});

test("no line lies along a coast, at sea or on an island with one country", async () => {
  expect(await getKm(near, 38.7, -9.4)).toBeGreaterThan(150);
  expect(await getKm(near, 64.1, -21.9)).toBeGreaterThan(1000);
  expect(await getKm(near, -25.3, 131)).toBeGreaterThan(500);
});

test("the coarse file is small, for the start", () => {
  expect(JSON.stringify(far).length).toBeLessThan(60_000);
  expect(far.disputed.length).toBeGreaterThan(20);
});
