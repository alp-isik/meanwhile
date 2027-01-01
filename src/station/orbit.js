// Where the space station is, worked out from its orbit data. The orbit is almost a circle that slowly turns around the Earth, because
// the Earth is a bit wider at the equator, and the air up there makes the station a bit faster each day. Nothing more is needed: for a
// few days it is right to some ten km (tests/orbit.test.js).
import { getStarTurn } from "../globe/sky/sun.js";
import { DEGREES, toHalfTurn } from "../globe/sphere.js";

const TURN = 2 * Math.PI;
const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_S = DAY_MS / 1000;
// The Earth: its pull in km³/s², its radius at the equator in km, how much wider it is there (J2), and the same as a flat ball (WGS 84).
const PULL = 398600.4418;
const EQUATOR_KM = 6378.137;
const J2 = 1.08262668e-3;
const FLATNESS = 0.00669438;

const NUMBERS = ["turnsPerDay", "faster", "roundness"];
const ANGLES = ["tilt", "crossing", "lowest", "station"];

// file: station.json, with the time and the angles in degrees. Gives null when a number is missing.
//   turnsPerDay, faster: half of what the turns per day grow in a day. roundness: 0 is a circle.
//   crossing, lowest, station: the angles at that time, where the orbit crosses the equator, its lowest point, and the station counted
//   from there.
export function readOrbit(file) {
  const atMs = Date.parse(file?.at);
  if (![atMs, ...[...NUMBERS, ...ANGLES].map((name) => file?.[name])].every(Number.isFinite)) {
    return null;
  }
  const numbers = NUMBERS.map((name) => [name, file[name]]);
  const angles = ANGLES.map((name) => [name, file[name] * DEGREES]);
  return { atMs, ...Object.fromEntries([...numbers, ...angles]) };
}

// Where the station stands among the stars, seen from the middle of the Earth, in radians: how far north, and how far east.
export function findStationInSky(orbit, date) {
  const { turnsPerDay, faster, roundness, tilt } = orbit;
  const days = (date.getTime() - orbit.atMs) / DAY_MS;

  // How fast the orbit itself turns, in radians a day.
  const speed = turnsPerDay * TURN;
  const radiusKm = Math.cbrt(PULL / (speed / DAY_S) ** 2);
  const pace = 1.5 * J2 * (EQUATOR_KM / radiusKm) ** 2 * speed;
  const crossing = orbit.crossing - pace * Math.cos(tilt) * days;
  const lowest = orbit.lowest + pace * (2 - 2.5 * Math.sin(tilt) ** 2) * days;

  const even = orbit.station + speed * days + faster * TURN * days ** 2;
  // An orbit that is no circle is faster at its lowest point.
  const angle = lowest + even + 2 * roundness * Math.sin(even);

  const north = Math.asin(Math.sin(tilt) * Math.sin(angle));
  const east = crossing + Math.atan2(Math.cos(tilt) * Math.sin(angle), Math.cos(angle));
  return { north, east };
}

// The place on the ground under the station.
export function findStationPlace(orbit, date) {
  const { north, east } = findStationInSky(orbit, date);
  return {
    // Maps count the latitude on the flat ball.
    latitude: Math.atan(Math.tan(north) / (1 - FLATNESS)) / DEGREES,
    longitude: toHalfTurn(east / DEGREES - getStarTurn(date)),
  };
}

// The places under the way that it just flew, the newest first: so many, over so many degrees of its orbit.
export function findStationWay(orbit, date, degrees, count) {
  const stepMs = ((degrees / 360) * DAY_MS) / orbit.turnsPerDay / (count - 1);
  return Array.from({ length: count }, (_, i) =>
    findStationPlace(orbit, new Date(date.getTime() - i * stepMs)),
  );
}
