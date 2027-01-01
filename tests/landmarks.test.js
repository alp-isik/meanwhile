// The well-known islands, regions, mountains, lakes and parks: where each one lies, and how the search finds it.
import { expect, test } from "vitest";
import { CAMERAS_OF_FINLAND } from "../src/cameras/finland/finland.js";
import { findNearest, toPoints } from "../src/globe/sphere.js";
import bigColumns from "../src/places/big-places.json";
import { LANDMARKS } from "../src/places/landmarks.js";
import moreColumns from "../src/places/more-names.json";
import { findPlaceEntry, getPlaceAddress } from "../src/places/place-address.js";
import { createPlaces, readPlaces, withoutThe } from "../src/places/places.js";
import smallColumns from "../src/places/small-places.json";
import { toCameraEntry, toCountryEntries, toPlaceEntry } from "../src/search/entries.js";
import { findBest, fold } from "../src/search/match.js";
import { describeWayToTown } from "../src/search/way-to-town.js";

const places = createPlaces(
  readPlaces(bigColumns),
  async () => readPlaces(smallColumns),
  async () => moreColumns,
  async () => LANDMARKS,
);
await places.addSmall();
await places.addMoreNames();
await places.addLandmarks();
const entries = [
  ...toCountryEntries(places.all),
  ...[...places.all, ...places.landmarks].map(toPlaceEntry),
  ...CAMERAS_OF_FINLAND.map(toCameraEntry),
];
const findFirst = (text) => {
  const [first] = findBest(entries, text, 1);
  return first === undefined ? null : `${first.name}, ${first.detail}`;
};

test.each(["Rocky Mountains", "The Rocky Mountains"])(
  "a landmark with the word for a thing comes before the cameras of it: %s",
  (text) => {
    const camera = { id: "banff", name: "Banff", spot: "The Rocky Mountains, Canada" };
    const [first] = findBest([...entries, toCameraEntry(camera)], text, 1);
    expect(`${first.name}, ${first.detail}`).toBe("The Rocky Mountains, United States");
  },
);

test.each([
  ["santorini", "Santorini, Greece"],
  ["Lofoten", "Lofoten, Norway"],
  ["bali", "Bali, Indonesia"],
  ["Majorca", "Mallorca, Spain"],
  ["toskana", "Tuscany, Italy"],
  ["patagonia", "Patagonia, Argentina"],
  ["dolomites", "The Dolomites, Italy"],
  ["the dolomites", "The Dolomites, Italy"],
  ["Dolomitten", "The Dolomites, Italy"],
  ["yosemite", "Yosemite, United States"],
  ["lago di como", "Lake Como, Italy"],
  ["kapadokya", "Cappadocia, Türkiye"],
  ["boğaziçi", "The Bosphorus, Türkiye"],
  ["uludag", "Uludağ, Türkiye"],
  ["highlands", "The Scottish Highlands, United Kingdom"],
  ["spitsbergen", "Spitsbergen, Svalbard & Jan Mayen"],
  ["hawaii", "Hawaii, United States"],
  ["madeira", "Madeira, Portugal"],
  ["azoren", "The Azores, Portugal"],
  ["everest", "Mount Everest, Nepal"],
  ["gardasee", "Lake Garda, Italy"],
  ["cotopaxi", "Cotopaxi, Ecuador"],
  ["reventador", "El Reventador, Ecuador"],
  ["troodos", "The Troodos Mountains, Cyprus"],
  ["oukaimeden", "Oukaïmeden, Morocco"],
  ["wolf creek", "Wolf Creek, United States"],
  ["jackson hole", "Jackson Hole, United States"],
  ["port clyde", "Port Clyde, United States"],
  ["marshall point", "Port Clyde, United States"],
])("%s finds %s", (text, first) => {
  expect(findFirst(text)).toBe(first);
});

test.each([
  ["niagara falls", "Niagara Falls, Canada"],
  ["corfu", "Corfu, Greece"],
  ["svalbard", "Svalbard & Jan Mayen, Country"],
  ["the netherlands", "Netherlands, Country"],
  ["the bahamas", "Bahamas, Country"],
  ["the united states", "United States, Country"],
  ["the uk", "United Kingdom, Country"],
  ["the hague", "The Hague, Netherlands"],
  ["holland", "Netherlands, Country"],
  ["holland michigan", "Holland, United States"],
  ["venice", "Venice, Italy"],
  ["jackson", "Jackson, Mississippi, United States"],
])("a town or a country with the name itself stays the first one: %s", (text, first) => {
  expect(findFirst(text)).toBe(first);
});

// Nearer to a town over a border than to one of its own, or on another clock than it.
const AT_A_BORDER = [
  "Plitvice Lakes",
  "Kilimanjaro",
  "Tierra del Fuego",
  "Iguazu Falls",
  "Aconcagua",
  "Torres del Paine",
  "the Grand Canyon",
];

test("each one has the country and the clock of the nearest town", () => {
  const wrong = LANDMARKS.filter((landmark) => {
    const { country, zone } = places.findNearest(landmark).place;
    const isRight = country === landmark.country && zone === landmark.zone;
    return !isRight && !AT_A_BORDER.includes(landmark.name);
  });
  expect(wrong.map(({ name }) => name)).toEqual([]);
});

test("each clock is one of its country, and none lies far out in the sea", () => {
  const zones = new Set(places.all.map(({ zone, country }) => `${zone} ${country}`));
  expect(LANDMARKS.filter(({ zone, country }) => !zones.has(`${zone} ${country}`))).toEqual([]);
  // The farthest from a town is the Namib Desert.
  expect(Math.max(...LANDMARKS.map((one) => places.findNearest(one).km))).toBeLessThan(250);
});

test("no name stands there two times, and none is that of a town at the same spot", () => {
  const getNames = ({ name, secondNames = [] }) =>
    new Set([withoutThe(name), ...secondNames].map(fold));
  const all = LANDMARKS.flatMap((landmark) => [...getNames(landmark)]);
  expect(all.filter((name, index) => all.indexOf(name) !== index)).toEqual([]);
  const towns = Map.groupBy(places.all, ({ name }) => fold(name));
  const doubled = LANDMARKS.filter((landmark) => {
    const twins = [...getNames(landmark)].flatMap((name) => towns.get(name) ?? []);
    return twins.length > 0 && findNearest(toPoints(twins), landmark).km < landmark.reachKm;
  });
  expect(doubled.map(({ name }) => name)).toEqual([]);
});

test("the address of each one leads back to it, and to no town", () => {
  const towns = new Set(places.all.map(({ latitude, longitude }) => `${latitude},${longitude}`));
  for (const place of LANDMARKS) {
    const address = getPlaceAddress(toPlaceEntry(place));
    expect(findPlaceEntry(address, LANDMARKS).place).toBe(place);
    expect(towns.has(address.split("@")[1]), place.name).toBe(false);
  }
});

test("a camera in a landmark says nothing about the way, and one outside of it how far it is", () => {
  const santorini = LANDMARKS.find(({ name }) => name === "Santorini");
  const at = (km) => ({ name: "Oia", latitude: santorini.latitude + km / 111.2, longitude: 25.43 });
  expect(describeWayToTown(santorini, at(7))).toBe("");
  expect(describeWayToTown(santorini, at(18))).toBe("Nearest to Santorini, 18 km");
});

test("when the landmarks do not come, a later try can work", async () => {
  const answers = [Promise.reject(new Error("no line")), Promise.resolve(LANDMARKS)];
  const later = createPlaces([], null, null, () => answers.shift());
  expect(await later.addLandmarks()).toBe(false);
  expect(later.landmarks).toEqual([]);
  expect(await later.addLandmarks()).toBe(true);
  expect(later.landmarks).toBe(LANDMARKS);
});
