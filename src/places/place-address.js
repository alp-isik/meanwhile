// The address of a searched place: "timbuktu@16.77,-3.01", and "country-ml" for a whole country. The numbers find the place, so an old
// link still works when a name in our list changes. Its name only makes the link readable, and tells two places on one spot apart.
import { toCountryEntries, toPlaceEntry } from "../search/entries.js";
import { fold } from "../search/match.js";

const PLACE = /^([a-z0-9-]*)@(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/;
const COUNTRY = /^country-([a-z]{2})$/;

const toWord = (name) => fold(name).replace(/[^a-z0-9]+/g, "-");

export const isPlaceAddress = (address) => PLACE.test(address) || COUNTRY.test(address);

// entry: one of a place or a country (../search/entries.js).
export function getPlaceAddress({ place, isCountry }) {
  return isCountry
    ? `country-${place.country.toLowerCase()}`
    : `${toWord(place.name)}@${place.latitude},${place.longitude}`;
}

// places: the most important first. Gives the entry of the place, or null when none of them has this address.
export function findPlaceEntry(address, places) {
  const country = COUNTRY.exec(address)?.[1].toUpperCase();
  if (country !== undefined) {
    return toCountryEntries(places).find(({ place }) => place.country === country) ?? null;
  }
  const [, name, latitude, longitude] = PLACE.exec(address) ?? [];
  const here = places.filter(
    (place) => place.latitude === Number(latitude) && place.longitude === Number(longitude),
  );
  const place = here.find((one) => toWord(one.name) === name) ?? here[0];
  return place === undefined ? null : toPlaceEntry(place);
}
