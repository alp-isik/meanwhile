// What the search can find: the countries, the places and the cameras. An entry is:
//   name, detail: the two texts of its line. kind: of a camera, the word before its detail. camera, or place with spot: where it goes, and the line under its name.
//   key, secondKeys, moreKey, allKeys, weight: for match.js.
import { KIND_WORDS, getExpectedKind } from "../cameras/camera-kind.js";
import { nameAlone, withoutThe } from "../places/places.js";
import { getCountryName, getOtherNames, getOtherNamesOf, nameInText } from "./countries.js";
import { fold, joinKeys, toKey } from "./match.js";

// A country stands above its cities, and a camera under a town of its name.
const COUNTRY_WEIGHT = 4.5;
const CAMERA_WEIGHT = 0.4;
// The space station, as a town of 300,000 people: "ISS" and "NASA" find it before the small towns that start so.
const STATION_WEIGHT = 2.5;
// Santorini, as a city of a million people: "bali" finds the island before the towns of that name.
const LANDMARK_WEIGHT = 3;

// Short forms that people type, and that the list of names does not have.
const SHORT_NAMES = {
  "New York City, US": ["NYC", "New York"],
  "Los Angeles, US": ["LA"],
  "San Francisco, US": ["SF"],
  "Holland, US": ["Holland Michigan"],
};

// 1 more for each ten times as many people.
const weighPeople = (thousands) => Math.log10(thousands + 1);

// { name, key } of each country, worked out one time for all its places.
const countries = new Map();

function getCountry(country) {
  if (!countries.has(country)) {
    const name = getCountryName(country);
    countries.set(country, { name, key: fold([name, ...getOtherNames(country)].join(" ")) });
  }
  return countries.get(country);
}

// "The Dolomites" are found by "dolomites" and by "the dolomites", and so are the Netherlands.
const getArticle = (name) => (/^the /i.test(name) ? "the" : "");

export function toPlaceEntry(place) {
  const { name: country, key: countryKey } = getCountry(place.country);
  const { name, state } = place;
  const shortNames = SHORT_NAMES[`${name}, ${place.country}`];
  // "hague" finds The Hague.
  const secondNames = [
    ...(shortNames ?? []),
    ...(place.secondNames ?? []),
    ...(name.startsWith("The ") ? [name.slice("The ".length)] : []),
  ];
  // "Texas, United States" tells one Paris from the other.
  const region = state === undefined ? country : `${state}, ${country}`;
  const more = [getArticle(name), fold(state ?? ""), countryKey];
  return {
    name: nameAlone(place),
    detail: region,
    place,
    spot: region,
    ...joinKeys({
      key: toKey(withoutThe(name)),
      secondKeys: secondNames.length === 0 ? undefined : secondNames.map(toKey),
      moreKey: more.join(" ").trim(),
    }),
    weight: place.isLandmark ? LANDMARK_WEIGHT : weighPeople(place.thousands),
  };
}

// The same entry, with the second names and the state of its place when these came after it.
export function renewEntry(entry) {
  const { place, isCountry } = entry;
  const hasMore = place?.secondNames !== undefined || place?.state !== undefined;
  return hasMore && !isCountry ? toPlaceEntry(place) : entry;
}

const getKindName = (camera) => KIND_WORDS[getExpectedKind(camera)].name;

export function toCameraEntry(camera) {
  return {
    name: nameAlone(camera),
    // The kind of now, as on the label of its dot: without a network no video is live.
    get kind() {
      return getKindName(camera);
    },
    detail: camera.spot,
    camera,
    ...joinKeys({
      key: toKey(withoutThe(camera.name)),
      secondKeys: camera.otherNames?.map(toKey),
      moreKey: toKey(
        [camera.spot, ...getOtherNamesOf(camera.spot), getKindName(camera), "camera"].join(" "),
      ),
    }),
    weight: camera.isInSpace ? STATION_WEIGHT : CAMERA_WEIGHT,
  };
}

// A country has the clock and the weather of its capital. Without a capital, its biggest place stands for it.
// places: the most important first.
export function toCountryEntries(places) {
  const main = new Map();
  for (const place of places) {
    if (!main.has(place.country) || (place.isCapital && !main.get(place.country).isCapital)) {
      main.set(place.country, place);
    }
  }
  return [...main].map(([country, place]) => {
    const name = getCountryName(country);
    const inText = nameInText(country);
    return {
      name,
      detail: "Country",
      place: { ...place, name: inText },
      spot: place.name,
      isCountry: true,
      ...joinKeys({
        key: toKey(name),
        secondKeys: getOtherNames(country).map(toKey),
        moreKey: getArticle(inText),
      }),
      weight: COUNTRY_WEIGHT,
    };
  });
}
