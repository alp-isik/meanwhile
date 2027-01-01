// The address of each place of the world leads back to it.
import { expect, test } from "vitest";
import bigColumns from "../src/places/big-places.json";
import { findPlaceEntry, getPlaceAddress, isPlaceAddress } from "../src/places/place-address.js";
import { readPlaces } from "../src/places/places.js";

const places = readPlaces(bigColumns);

test("each big place has an address that a link can hold, and it leads back there", () => {
  for (const place of places.filter((_, i) => i % 10 === 0)) {
    const address = getPlaceAddress({ place });
    expect(address).toMatch(/^[a-z0-9-]*@[-.\d]+,[-.\d]+$/);
    expect(isPlaceAddress(address)).toBe(true);
    expect(findPlaceEntry(address, places).place).toBe(place);
  }
});

test("a country has one too, and the address of a camera is none of a place", () => {
  const mali = findPlaceEntry("country-ml", places);
  expect(mali).toMatchObject({ name: "Mali", isCountry: true, spot: "Bamako" });
  expect(getPlaceAddress(mali)).toBe("country-ml");
  expect(["rovaniemi-napapiiri", "live-dfVK7ld38Ys", "windy-7", ""].some(isPlaceAddress)).toBe(
    false,
  );
});
