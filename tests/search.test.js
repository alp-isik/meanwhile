// The search: what comes first for what someone types.
import { expect, test } from "vitest";
import { CAMERAS_OF_FINLAND } from "../src/cameras/finland/finland.js";
import bigColumns from "../src/places/big-places.json";
import smallColumns from "../src/places/small-places.json";
import countryRows from "../src/places/countries.json";
import moreColumns from "../src/places/more-names.json";
import { createPlaces, readPlaces } from "../src/places/places.js";
import {
  renewEntry,
  toCameraEntry,
  toCountryEntries,
  toPlaceEntry,
} from "../src/search/entries.js";
import { findBest, fold, isSureFit } from "../src/search/match.js";
import { STATION } from "../src/station/station.js";

const world = createPlaces(
  readPlaces(bigColumns),
  async () => readPlaces(smallColumns),
  async () => moreColumns,
);
await world.addSmall();
await world.addMoreNames();
const places = world.all;
const entries = [
  ...toCountryEntries(places),
  ...places.map(toPlaceEntry),
  ...CAMERAS_OF_FINLAND.map(toCameraEntry),
];
const findFirst = (text) => {
  const [first] = findBest(entries, text, 1);
  return first === undefined ? null : `${first.name}, ${first.detail}`;
};

test.each([
  ["rize turkey", "Rize, The square, Türkiye"],
  ["rize türkiye", "Rize, The square, Türkiye"],
  ["cruz bay us virgin islands", "Cruz Bay, The harbor, U.S. Virgin Islands"],
  ["cruz bay usvi", "Cruz Bay, The harbor, U.S. Virgin Islands"],
  ["znojmo czech republic", "Znojmo, The market, Czechia"],
  ["ciudad juarez", "Ciudad Juárez, The bridge, Mexico"],
])("a live video is found by the other name of its country: %s", (text, found) => {
  const videos = [
    { name: "Rize", spot: "The square, Türkiye" },
    { name: "Cruz Bay", spot: "The harbor, U.S. Virgin Islands" },
    { name: "Znojmo", spot: "The market, Czechia" },
    { name: "Ciudad Juárez", spot: "The bridge, Mexico" },
  ].map((video) => toCameraEntry({ ...video, youtube: "a" }));
  expect(findBest(videos, text, 5).map(({ camera }) => `${camera.name}, ${camera.spot}`)).toEqual([
    found,
  ]);
});

test("accents and other letters do not matter", () => {
  expect(fold("Tromsø")).toBe("tromso");
  expect(fold("Xi’an")).toBe("xian");
  expect(fold("  İzmir ")).toBe("izmir");
  expect(fold("Aix-en-Provence")).toBe("aix en provence");
});

test.each([
  ["oslo", "Oslo, Norway"],
  ["tromso", "Tromsø, Norway"],
  ["Zurich", "Zürich, Switzerland"],
  ["sao pau", "São Paulo, Brazil"],
  ["new york", "New York City, United States"],
  ["paris", "Paris, France"],
  ["paris united states", "Paris, Texas, United States"],
  ["paris tennessee", "Paris, Tennessee, United States"],
  ["bergen nor", "Bergen, Norway"],
  ["norway", "Norway, Country"],
  ["japa", "Japan, Country"],
  ["turkey", "Türkiye, Country"],
  ["usa", "United States, Country"],
  ["holland", "Netherlands, Country"],
  // The names of GeoNames with the word for "city" behind them still find it.
  ["fukui-shi", "Fukui, Japan"],
  ["Cheongju-si", "Cheongju, South Korea"],
  ["wakayama", "Wakayama, Japan"],
])("%s finds %s", (text, first) => {
  expect(findFirst(text)).toBe(first);
});

test.each([
  ["Cologne", "Köln, Germany"],
  ["Göteborg", "Gothenburg, Sweden"],
  ["København", "Copenhagen, Denmark"],
  ["Firenze", "Florence, Italy"],
  ["Bombay", "Mumbai, India"],
  ["bombay india", "Mumbai, India"],
  ["Kiev", "Kyiv, Ukraine"],
  ["München", "Munich, Germany"],
  ["Praha", "Prague, Czechia"],
  ["Calcutta", "Kolkata, India"],
  ["Saigon", "Ho Chi Minh City, Vietnam"],
  ["Ulaanbaatar", "Ulan Bator, Mongolia"],
  ["Peking", "Beijing, China"],
  ["Milano", "Milan, Italy"],
  ["Moskva", "Moscow, Russia"],
  ["Colonge", "Köln, Germany"],
])("a second name finds the place: %s finds %s", (text, first) => {
  expect(findFirst(text)).toBe(first);
});

const findNames = (text) => findBest(entries, text, 7).map(({ name }) => name);

test("the start of a name finds the big places whose line starts so", () => {
  const san = findNames("san");
  expect(san).toEqual(expect.arrayContaining(["San Diego", "San Francisco"]));
  expect(san).not.toContain("Bogotá");
  const lon = findNames("lon");
  expect(lon[0]).toBe("London");
  expect(lon).toContain("Long Beach");
  expect(lon).not.toContain("Hanoi");
  expect(findNames("del")).not.toContain("Iztapalapa");
});

test("a second name that is half typed comes after the big places whose line starts so", () => {
  const kie = findNames("kie");
  expect(kie[0]).toBe("Kiel");
  expect(kie).toContain("Kyiv");
  expect(findFirst("kiev")).toBe("Kyiv, Ukraine");
});

test.each([
  ["bomb", "Mumbai, India"],
  ["saig", "Ho Chi Minh City, Vietnam"],
  ["constantino", "Istanbul, Türkiye"],
  ["münch", "Munich, Germany"],
])(
  "a half typed second name comes first when no big place starts so: %s finds %s",
  (text, first) => {
    expect(findFirst(text)).toBe(first);
  },
);

test.each([
  ["nyc", "New York City, United States"],
  ["la", "Los Angeles, United States"],
  ["SF", "San Francisco, United States"],
  ["uk", "United Kingdom, Country"],
])("a short form finds its place: %s finds %s", (text, first) => {
  expect(findFirst(text)).toBe(first);
});

test.each([
  ["bergan", "Bergen, Norway"],
  ["new yrok", "New York City, United States"],
])("a town one typing mistake away stands first and is sure: %s finds %s", (text, first) => {
  expect(findFirst(text)).toBe(first);
  expect(isSureFit(findBest(entries, text, 1)[0], text)).toBe(true);
});

test("places with the same name in one country say their state, and only these", () => {
  const paris = findBest(entries, "paris", 7).filter(({ name }) => name === "Paris");
  expect(paris[0].detail).toBe("France");
  const others = paris.slice(1).map(({ detail }) => detail);
  expect(others).toContain("Texas, United States");
  expect(new Set(others).size).toBe(others.length);
  expect(findFirst("chicago")).toBe("Chicago, United States");
});

test("the second names can come after the entry of their place", () => {
  const place = { name: "Köln", country: "DE", thousands: 1000 };
  const early = toPlaceEntry(place);
  place.secondNames = ["Cologne"];
  const [country] = toCountryEntries([place]);
  expect(findBest([renewEntry(early)], "cologne", 1)).toHaveLength(1);
  expect(renewEntry(country)).toBe(country);
});

test.each([
  ["olso", "Oslo, Norway"],
  ["helsnki", "Helsinki, Finland"],
  ["reykjavk", "Reykjavík, Iceland"],
  ["bracelona", "Barcelona, Spain"],
  ["amsterdan", "Amsterdam, Netherlands"],
  ["autralia", "Australia, Country"],
])("a typing mistake is forgiven: %s finds %s", (text, first) => {
  expect(findFirst(text)).toBe(first);
});

test("a camera is found by its town, and by its spot", () => {
  const names = findBest(entries, "rovaniemi", 7).map(({ camera }) => camera?.id);
  expect(names[0]).toBeUndefined();
  expect(names).toContain("rovaniemi-napapiiri");
  expect(findBest(entries, "napapiiri", 1)[0].camera.id).toBe("rovaniemi-napapiiri");
});

test.each(["space station", "ISS", "nasa", "international space"])(
  "%s finds the station",
  (text) => {
    const [first] = findBest([...entries, toCameraEntry(STATION)], text, 7);
    expect(first.name).toBe("International Space Station");
    expect(`${first.kind}: ${first.detail}`).toBe("Live video: Flying 420 km above us");
  },
);

test("a country has the clock of its capital, and its name fits in a sentence", () => {
  const [{ place, spot }] = findBest(entries, "united states", 1);
  expect(place).toMatchObject({ name: "the United States", zone: "America/New_York" });
  expect(spot).toBe("Washington");
});

test("a name with the exact word leaves no room for a guess, however big its city is", () => {
  const ruka = { id: "ruka", name: "Kuusamo", spot: "Ruka, road 5" };
  const names = findBest([...entries, toCameraEntry(ruka)], "ruka", 7).map(({ name }) => name);
  expect(names[0]).toBe("Kuusamo");
  // With a good answer no guess shows.
  expect(names).not.toContain("Bucharest");
});

test("a word that many towns have keeps two lines for cameras, and the best towns stay on top", () => {
  const cameras = ["Sydney", "Tromsø", "Seattle"].map((name) =>
    toCameraEntry({ id: name, name, spot: "The park" }),
  );
  const found = findBest([...entries, ...cameras], "park", 7);
  expect(found.map(({ camera }) => camera?.id)).toEqual([
    ...Array(5).fill(undefined),
    "Sydney",
    "Tromsø",
  ]);
  expect(found.slice(0, 5)).toEqual(findBest(entries, "park", 5));
  // "par" is the start of many names, and no word of its own.
  const started = findBest([...entries, ...cameras], "par", 7);
  expect(started.every(({ camera }) => camera === undefined)).toBe(true);
});

test("nothing typed, or nothing like it, finds nothing", () => {
  expect(findBest(entries, "  ", 7)).toEqual([]);
  expect(findBest(entries, "qqqqxxxx", 7)).toEqual([]);
  expect(findBest(entries, "<b>", 7).length).toBeLessThanOrEqual(7);
});

test("a name that begins with a small word begins large in its line, and is found by it", () => {
  const eibsee = { id: "eibsee", name: "the Eibsee", spot: "A lake under the Zugspitze" };
  const [entry] = findBest([toCameraEntry(eibsee)], "the eibsee", 1);
  expect(entry.name).toBe("The Eibsee");
});

test("a small town with its whole name typed is in the list, and first when the marks on its letters are typed too", () => {
  const listNames = (text) => findBest(entries, text, 7).map(({ name }) => name);
  expect(findFirst("Ås")).toBe("Ås, Norway");
  expect(findFirst("åre")).toBe("Åre, Sweden");
  expect(findFirst("ås norway")).toBe("Ås, Norway");
  expect(findFirst("Åre Sweden")).toBe("Åre, Sweden");
  expect(listNames("rena")).toContain("Rena");
  expect(listNames("as")).toHaveLength(7);
  expect(findFirst("paris texas")).toBe("Paris, Texas, United States");
  expect(findFirst("paris")).toBe("Paris, France");
});

// A country of the search stands on one of its towns. These have none in the list, or no letters of their own there.
const NOT_IN_SEARCH = ["Antarctica", "Somaliland", "Northern Cyprus", "Heard & McDonald Islands"];
test.each(countryRows.map(([name]) => name))(
  "the name of a country on the globe is found as a country: %s",
  (name) => {
    const isFound = findBest(entries, name, 3).some(({ isCountry }) => isCountry);
    expect(isFound).toBe(!NOT_IN_SEARCH.includes(name));
  },
);
