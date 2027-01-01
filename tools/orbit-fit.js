// Finds the numbers of our own orbit formula (src/station/orbit.js) that fit best to where NASA says that the space station will be.
import { DEGREES } from "../src/globe/sphere.js";
import { findStationInSky } from "../src/station/orbit.js";

const TURN = 2 * Math.PI;
const DAY_MS = 24 * 60 * 60 * 1000;
const CENTURY_MS = 36525 * DAY_MS;
const PULL = 398600.4418;
const EARTH_KM = 6371;
// The file counts from the stars of the year 2000. Since then the axis of the Earth turned a little: so much in 100 years, in radians.
const YEAR_2000_MS = Date.UTC(2000, 0, 1, 12);
const TURNED_EAST = (4612.4 / 3600) * DEGREES;
const TURNED_NORTH = (2004.3 / 3600) * DEGREES;
// First one day, so the count of the turns is right before the far days pull on it.
const FIT_DAYS = [1, 3, 7];
const ROUNDS = 8;
const FEWEST = 100;
// With a larger error than this, the file or the fit is wrong.
const MOST_KM = 100;

function toToday([x, y, z], atMs) {
  const centuries = (atMs - YEAR_2000_MS) / CENTURY_MS;
  const [east, north] = [TURNED_EAST * centuries, TURNED_NORTH * centuries];
  return [x - east * y - north * z, y + east * x, z + north * x];
}

// text: the file of NASA, one line for a time with x, y, z in km and the speeds in km/s.
export function readTrack(text) {
  return text
    .split(/\r?\n/)
    .filter((line) => /^\d{4}-\d\d-\d\dT/.test(line))
    .map((line) => {
      const [at, ...numbers] = line.trim().split(/\s+/);
      const atMs = Date.parse(`${at}Z`);
      const [x, y, z, ...speed] = numbers.map(Number);
      return { atMs, place: toToday([x, y, z], atMs), speed: toToday(speed, atMs) };
    })
    .filter(({ atMs, place, speed }) => [atMs, ...place, ...speed].every(Number.isFinite));
}

const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];

// A circle through the first point is near enough to start from. The fit works with the angle from the equator, and with the roundness
// as two parts: the lowest point of an almost round orbit is no good number to search for.
function guess({ place, speed }) {
  const [x, y, z] = place;
  const axis = cross(place, speed);
  const crossing = Math.atan2(axis[0], -axis[1]);
  const tilt = Math.acos(axis[2] / Math.hypot(...axis));
  const along = Math.atan2(z / Math.sin(tilt), x * Math.cos(crossing) + y * Math.sin(crossing));
  const radius = 1 / (2 / Math.hypot(x, y, z) - Math.hypot(...speed) ** 2 / PULL);
  const turnsPerDay = (Math.sqrt(PULL / radius ** 3) * DAY_MS) / 1000 / TURN;
  return [turnsPerDay, 0, 0, 0, tilt, crossing, along];
}

function toOrbit(atMs, [turnsPerDay, faster, partX, partY, tilt, crossing, along]) {
  const lowest = Math.atan2(partY, partX);
  const roundness = Math.hypot(partX, partY);
  return { atMs, turnsPerDay, faster, roundness, tilt, crossing, lowest, station: along - lowest };
}

// How far the orbit is from each point of the track, as x, y and z on a ball of size 1.
function getErrors(orbit, track) {
  return track.flatMap(({ atMs, place }) => {
    const { north, east } = findStationInSky(orbit, new Date(atMs));
    const found = [
      Math.cos(north) * Math.cos(east),
      Math.cos(north) * Math.sin(east),
      Math.sin(north),
    ];
    const far = Math.hypot(...place);
    return found.map((part, i) => part - place[i] / far);
  });
}

// Solves rows * x = values, by taking one unknown after the other out of the rows.
function solve(rows, values) {
  const all = rows.map((row, i) => [...row, values[i]]);
  for (let i = 0; i < all.length; i++) {
    const best = all.slice(i).reduce((a, b) => (Math.abs(b[i]) > Math.abs(a[i]) ? b : a));
    all.splice(all.indexOf(best), 1);
    all.splice(i, 0, best);
    for (const row of all) {
      if (row !== best) {
        const share = row[i] / best[i];
        row.forEach((number, k) => (row[k] = number - share * best[k]));
      }
    }
  }
  return all.map((row, i) => row.at(-1) / row[i]);
}

// One step of the method of least squares (Gauss-Newton).
function improve(numbers, atMs, track) {
  const errors = getErrors(toOrbit(atMs, numbers), track);
  const STEP = 1e-6;
  const slopes = numbers.map((_, i) => {
    const next = numbers.with(i, numbers[i] + STEP);
    return getErrors(toOrbit(atMs, next), track).map((error, k) => (error - errors[k]) / STEP);
  });
  const multiply = (a, b) => a.reduce((sum, number, i) => sum + number * b[i], 0);
  const change = solve(
    slopes.map((a) => slopes.map((b) => multiply(a, b))),
    slopes.map((a) => multiply(a, errors)),
  );
  return numbers.map((number, i) => number - change[i]);
}

const round = (number, digits) => Number(number.toFixed(digits));
const toDegrees = (angle) => round((((angle / DEGREES) % 360) + 360) % 360, 4);

// Gives what stands in station.json: the orbit that is right for the week after date. Throws when the track does not reach so far.
export function fitOrbit(track, date) {
  const coming = track.filter(({ atMs }) => atMs >= date.getTime());
  const near = coming.filter(({ atMs }) => atMs < date.getTime() + FIT_DAYS.at(-1) * DAY_MS);
  if (near.length < FEWEST) {
    throw new Error(`The track of the station has only ${near.length} points from now on.`);
  }
  const [{ atMs }] = near;
  let numbers = guess(near[0]);
  for (const days of FIT_DAYS) {
    const part = near.filter((point) => point.atMs < atMs + days * DAY_MS);
    for (let i = 0; i < ROUNDS; i++) {
      numbers = improve(numbers, atMs, part);
    }
  }
  const orbit = toOrbit(atMs, numbers);
  const worstKm = Math.max(...getErrors(orbit, near).map(Math.abs)) * EARTH_KM;
  if (!(worstKm < MOST_KM)) {
    throw new Error(`The orbit is ${Math.round(worstKm)} km off.`);
  }
  return {
    at: new Date(atMs).toISOString(),
    turnsPerDay: round(orbit.turnsPerDay, 7),
    faster: round(orbit.faster, 8),
    roundness: round(orbit.roundness, 7),
    tilt: toDegrees(orbit.tilt),
    crossing: toDegrees(orbit.crossing),
    lowest: toDegrees(orbit.lowest),
    station: toDegrees(orbit.station),
  };
}
