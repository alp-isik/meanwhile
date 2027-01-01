// The names of the countries. The browser knows them by their two letters, here stands only what it cannot say.
import NAMES_BY_CODE from "./country-codes.json" with { type: "json" };

// What people also type for them.
const OTHER_NAMES = {
  AE: ["UAE", "Emirates"],
  CD: ["DRC", "DR Congo", "Congo Kinshasa"],
  CI: ["Ivory Coast"],
  CZ: ["Czech Republic"],
  GB: ["UK", "Great Britain", "England", "Scotland", "Wales"],
  MM: ["Burma"],
  NL: ["Holland"],
  PS: ["Palestine"],
  TR: ["Turkey"],
  US: ["USA", "America"],
  VI: ["US Virgin Islands", "USVI"],
};
// The countries that people write in two ways, by the name in the lines of the live videos.
const TWO_NAMES = { Czechia: "CZ", Türkiye: "TR", "U.S. Virgin Islands": "VI" };
// "Meanwhile in the Netherlands."
const WITH_THE = "AE BS CD CF CG CK DO FK FO GB GM IM KM KY MH MP MV NL PH SB SC TC US VG VI".split(
  " ",
);

const names = new Intl.DisplayNames(["en"], { type: "region" });

// A browser that is older than a country gives back its two letters.
export function getCountryName(country) {
  const name = names.of(country);
  return name === country ? (NAMES_BY_CODE[country] ?? country) : name;
}
export const getOtherNames = (country) => OTHER_NAMES[country] ?? [];
// The line of a live video ends with its country: "Rize Square Park, Türkiye". Gives what people also type for it. Not for the United
// Kingdom: "Scotland" would find London.
export const getOtherNamesOf = (spot) => getOtherNames(TWO_NAMES[spot.split(", ").at(-1)]);
export const nameInText = (country) =>
  WITH_THE.includes(country) ? `the ${getCountryName(country)}` : getCountryName(country);

// The country of a camera, "" as long as nobody knows it. places: from loadPlaces(), or null. The nearest town of its time zone says
// it: near a border the nearest of all may lie on the other side. One zone can hold two countries, such as Thailand and the north of
// Vietnam, and a far island has a zone without a town.
export function describeCountryOf(camera, places) {
  if (camera.zone.startsWith("Antarctica/")) {
    return "Antarctica";
  }
  if (camera.isInSpace) {
    return "In space";
  }
  if (places === null) {
    return "";
  }
  const isInZone = ({ zone }) => zone === camera.zone;
  const { place } = places.findNearest(camera, places.all.some(isInZone) ? isInZone : undefined);
  return getCountryName(place.country);
}
