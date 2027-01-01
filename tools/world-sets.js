// The files about the world, in sets: the source, the script and the guard of each one. tools/refresh-world.js makes them, and
// tools/keep-good-files.js puts one back when a test fails with it.
import {
  checkBorders,
  checkCodes,
  checkCountries,
  checkMoreNames,
  checkPlaces,
} from "./world-guards.js";

// The files of a set belong together, so they go in or stay together. check gets the old and the new ones, in this order.
// The codes come first: the names of the countries read them.
export const SETS = {
  codes: {
    source: "GeoNames",
    script: "tools/build-country-codes.js",
    files: ["src/search/country-codes.json"],
    check: ([old], [fresh]) => checkCodes(old, fresh),
  },
  borders: {
    source: "Natural Earth",
    script: "tools/build-borders.js",
    files: ["public/globe/borders-far.json", "public/globe/borders-near.json"],
    check: (old, fresh) => old.flatMap((file, index) => checkBorders(file, fresh[index])),
  },
  countries: {
    source: "Natural Earth",
    script: "tools/build-country-names.js",
    files: ["src/places/countries.json"],
    check: ([old], [fresh]) => checkCountries(old, fresh),
  },
  places: {
    source: "GeoNames",
    script: "tools/build-places.js",
    // The third one has the numbers of the places in the other two.
    files: [
      "src/places/big-places.json",
      "src/places/small-places.json",
      "src/places/more-names.json",
    ],
    check: ([oldBig, oldSmall, oldMore], [big, small, more]) => [
      ...checkPlaces(oldBig, big),
      ...checkPlaces(oldSmall, small),
      ...checkMoreNames(oldMore, more, big.names.length + small.names.length),
    ],
  },
};
