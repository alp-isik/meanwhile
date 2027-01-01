// If the sun comes up at a place now, checked against sunrise and sunset times that an almanac gives.
import { describe, expect, test } from "vitest";
import { getWayToSunrise } from "../src/globe/sky/sunrise.js";

const LONDON = { latitude: 51.5, longitude: -0.13 };
const NEW_YORK = { latitude: 40.71, longitude: -74.01 };
const SYDNEY = { latitude: -33.87, longitude: 151.21 };
const TROMSO = { latitude: 69.65, longitude: 18.96 };
const at = (time, place) => getWayToSunrise(new Date(time), place);

describe("the sun comes up", () => {
  test.each([
    ["London at midsummer, 04:43 there", "2026-06-21T03:43:00Z", LONDON],
    ["London at midwinter, 08:04 there", "2026-12-21T08:04:00Z", LONDON],
    ["New York at midsummer, 05:25 there", "2026-06-21T09:25:00Z", NEW_YORK],
    ["New York at midwinter, 07:17 there", "2026-12-21T12:17:00Z", NEW_YORK],
    // The day before in UTC.
    ["Sydney at midsummer, 05:41 there", "2026-12-20T18:41:00Z", SYDNEY],
  ])("in %s", (_, time, place) => {
    expect(at(time, place)).toBeLessThan(0.4);
  });

  test("not in the evening, when the sun stands as low", () => {
    expect(at("2026-06-21T20:21:00Z", LONDON)).toBeNull();
    expect(at("2026-12-21T15:53:00Z", LONDON)).toBeNull();
    expect(at("2026-12-21T09:05:00Z", SYDNEY)).toBeNull();
  });

  test("not in the night and not at noon", () => {
    expect(at("2026-06-21T01:00:00Z", LONDON)).toBeNull();
    expect(at("2026-06-21T12:00:00Z", LONDON)).toBeNull();
  });

  test("not in the far north, where it never sets in June and never rises in December", () => {
    for (let hour = 0; hour < 24; hour++) {
      const time = `T${String(hour).padStart(2, "0")}:00:00Z`;
      expect(at(`2026-06-21${time}`, TROMSO)).toBeNull();
      expect(at(`2026-12-21${time}`, TROMSO)).toBeNull();
    }
  });
});
