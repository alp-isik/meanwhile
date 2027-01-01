// Makes src/places/countries.json: where the name of each country stands on the globe, and from how near it shows. The source is
// Natural Earth (public domain): the countries of its map 1:50m. tools/refresh-world.js runs it once a month.
//
//   node tools/build-country-names.js
//
// A row is [name, latitude, longitude, zoom, size]. zoom: from this zoom on the name has its turn, as in a web map, where each step makes
// the Earth twice as large. size: the side of a square as large as its land, in degrees.
import fs from "node:fs/promises";
import { getCountryName } from "../src/search/countries.js";
import { readNaturalEarth } from "./natural-earth.js";

const NAME = "ne_50m_admin_0_countries.geojson";
const OUT = new URL("../src/places/countries.json", import.meta.url);

// A country has the name of the search. These are shorter on a map. They go by the long name: a country with a new name shows that one.
const NAMES = {
  "Congo - Kinshasa": "DR Congo",
  "Congo - Brazzaville": "Congo",
  "Hong Kong SAR China": "Hong Kong",
  "Myanmar (Burma)": "Myanmar",
  "Macao SAR China": "Macao",
  "Palestinian Territories": "Palestine",
  "N. Cyprus": "Northern Cyprus",
};
// Natural Earth has a good point for each name. These stand in the sea there, or far from the middle: [latitude, longitude].
// A point counts only while it lies in its country.
const POINTS = {
  GQ: [1.6, 10.5],
  CH: [46.8, 8.2],
  // Rome keeps its own room, and France stands beside it.
  IT: [43, 12.6],
  ID: [-1.5, 113.8],
  NZ: [-42.4, 172.4],
  RU: [62, 92],
  VN: [19.2, 105],
};
// No countries: a glacier, and two reefs and islands that have the letters of Australia.
const LEFT_OUT = ["Siachen Glacier", "Indian Ocean Ter.", "Ashmore and Cartier Is."];
// Of two countries that Natural Earth shows from the same zoom, the one with more people comes first.
const PEOPLE_WEIGHT = 0.4;
// Thailand: many people look for it, and on a phone only one name has room there, so it comes before Vietnam. The Vatican: its name
// would hide Rome until both have room.
const ZOOMS = { TH: 1.1, VA: 9.5 };
// A tiny land waits, so San Marino and Monaco do not crowd Italy. size: in degrees.
const TINY = { wait: 1, size: 0.3 };
// A small land that belongs to another country waits longer. Greenland is no small one.
const DEPENDENCY = { wait: 1, size: 5 };
// Land so far from the name, in degrees, does not count for the size: Guyana for France, Alaska for the United States.
const FAR_LAND = 35;

const getCode = ({ ISO_A2_EH }) => (ISO_A2_EH === "-99" ? null : ISO_A2_EH);

// In square degrees, as large as at the equator.
function getArea(ring) {
  const wide = Math.cos((ring[0][1] * Math.PI) / 180);
  const twice = ring
    .slice(1)
    .reduce((sum, [x, y], i) => sum + (ring[i][0] * y - x * ring[i][1]) * wide, 0);
  return Math.abs(twice) / 2;
}

function getSize({ type, coordinates }, [latitude, longitude]) {
  const rings = type === "Polygon" ? [coordinates[0]] : coordinates.map(([ring]) => ring);
  const near = rings.filter(
    ([[x, y]]) => Math.abs(y - latitude) < FAR_LAND && Math.abs(x - longitude) < FAR_LAND * 2,
  );
  return Math.sqrt(near.reduce((sum, ring) => sum + getArea(ring), 0));
}

// Asks how many sides of the land a line to the east crosses: an odd number is inside.
function isInRing([latitude, longitude], ring) {
  const crossed = ring.slice(1).filter(([x, y], i) => {
    const [fromX, fromY] = ring[i];
    const isBeside = y > latitude !== fromY > latitude;
    return isBeside && longitude < fromX + ((latitude - fromY) / (y - fromY)) * (x - fromX);
  });
  return crossed.length % 2 === 1;
}

function isInLand(point, { type, coordinates }) {
  const parts = type === "Polygon" ? [coordinates] : coordinates;
  return parts.some(([ring]) => isInRing(point, ring));
}

function getPoint(code, geometry, naturalEarth) {
  const byHand = POINTS[code];
  return byHand && isInLand(byHand, geometry) ? byHand : naturalEarth;
}

function getName(code, shortName) {
  const name = code === null ? shortName : getCountryName(code);
  // Nobody knows the letters of a very new country yet.
  const known = name === code ? shortName : name;
  return NAMES[known] ?? known;
}

function toRow({ properties, geometry }) {
  const { NAME: shortName, LABEL_X, LABEL_Y, MIN_LABEL, POP_EST, ADMIN, SOVEREIGNT } = properties;
  const code = getCode(properties);
  const point = getPoint(code, geometry, [LABEL_Y, LABEL_X]);
  const millions = POP_EST / 1e6;
  const size = getSize(geometry, point);
  const wait =
    (ADMIN !== SOVEREIGNT && size < DEPENDENCY.size ? DEPENDENCY.wait : 0) +
    (size < TINY.size ? TINY.wait : 0);
  const zoom = ZOOMS[code] ?? MIN_LABEL - PEOPLE_WEIGHT * Math.log10(1 + millions) + wait;
  return [
    getName(code, shortName),
    ...point.map((degrees) => Number(degrees.toFixed(1))),
    Number(zoom.toFixed(2)),
    Number(Math.max(0.1, size).toFixed(1)),
  ];
}

const rows = (await readNaturalEarth(NAME))
  .filter(({ properties }) => !LEFT_OUT.includes(properties.NAME))
  .map(toRow)
  .sort((a, b) => a[3] - b[3]);
const text = `[\n${rows.map((row) => JSON.stringify(row)).join(",\n")}\n]\n`;
await fs.writeFile(OUT, text);
console.log(`${rows.length} names, ${Math.round(text.length / 1000)} KB`);
