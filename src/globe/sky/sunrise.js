// If the sun comes up at a place right now: it stands near the horizon, and it climbs.
import { toHalfTurn } from "../sphere.js";
import { getSunHeight, getSunPoint } from "./sun.js";

// The sun at sunrise, in degrees: its upper edge touches the horizon, and the air lifts it a little.
const SUNRISE = -0.833;
// From the first color of the sky to the last long shadows.
const FIRST_COLOR = -4;
const LAST_GOLD = 8;

// How far the sun is from the moment of sunrise there, in degrees, or null when no sun comes up now.
export function getWayToSunrise(date, place) {
  const sun = getSunPoint(date);
  const height = getSunHeight(date, place);
  // Where the sun stands more to the east, it is morning.
  const isMorning = toHalfTurn(sun.longitude - place.longitude) > 0;
  // In the far north and south there are days on which it never comes up, or never goes down.
  const lowest = Math.abs(place.latitude + sun.latitude) - 90;
  const highest = 90 - Math.abs(place.latitude - sun.latitude);
  const comesUpToday = lowest < SUNRISE && highest > SUNRISE;
  if (!isMorning || !comesUpToday || height < FIRST_COLOR || height > LAST_GOLD) {
    return null;
  }
  return Math.abs(height - SUNRISE);
}
