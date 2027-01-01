// The country that a camera shows in the saved list.
import { expect, test } from "vitest";
import { describeCountryOf } from "../src/search/countries.js";
import bigColumns from "../src/places/big-places.json";
import { createPlaces, readPlaces } from "../src/places/places.js";

const places = createPlaces(readPlaces(bigColumns));

test.each([
  ["Thailand", 13.7185, 100.5153, "Asia/Bangkok"],
  ["Vietnam", 21.03, 105.85, "Asia/Bangkok"],
  // Halden: Sweden begins 5 km away.
  ["Norway", 59.12, 11.39, "Europe/Oslo"],
  ["Antarctica", -77.85, 166.67, "Antarctica/McMurdo"],
])("a camera in %s says so", (country, latitude, longitude, zone) => {
  expect(describeCountryOf({ latitude, longitude, zone }, places)).toBe(country);
});

test("nobody knows the country before the towns are here", () => {
  expect(describeCountryOf({ latitude: 59, longitude: 11, zone: "Europe/Oslo" }, null)).toBe("");
});
