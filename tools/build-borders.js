// Makes the borders of the countries on the globe: public/globe/borders-far.json for the entire Earth, and borders-near.json, which
// the app loads when someone comes near. The source is Natural Earth (public domain): the borders on land of its map 1:10m.
// tools/refresh-world.js runs it once a month.
//
//   node tools/build-borders.js
//
// Each file has two lists of lines, "agreed" and "disputed". A line is [longitude, latitude, east, north, east, north, ...]: its first
// point, and the way from each point to the next one, all in parts of a degree ("parts" says how many).
import fs from "node:fs/promises";
import { readNaturalEarth } from "./natural-earth.js";

const NAME = "ne_10m_admin_0_boundary_lines_land.geojson";
const OUT = new URL("../public/globe/", import.meta.url);
// away: a point goes when the line without it stays so near, in degrees.
const FILES = {
  "borders-far.json": { away: 0.04, parts: 100 },
  "borders-near.json": { away: 0.0015, parts: 1000 },
};
const AGREED = "International boundary (verify)";
// The edges of a base or a buffer zone. They part no countries.
const NO_BORDER = ["Lease limit", "Overlay limit"];
// Where a border leaves the land, it goes on over the sea.
const SEA = "Water Indicator";

// The source cuts a border into many short lines. Where the ends of two of them meet, and no third one, they become one line.
function joinLines(lines) {
  const byEnd = new Map();
  const add = (line) =>
    [line[0], line.at(-1)].forEach((end) => {
      const key = String(end);
      byEnd.set(key, [...(byEnd.get(key) ?? []), line]);
    });
  lines.forEach(add);
  const joined = new Set(lines);
  for (const key of byEnd.keys()) {
    const [one, other, third] = byEnd.get(key);
    if (other === undefined || third !== undefined || one === other) {
      continue;
    }
    const start = String(one.at(-1)) === key ? one : one.toReversed();
    const end = String(other[0]) === key ? other : other.toReversed();
    const line = [...start, ...end.slice(1)];
    [one, other].forEach((old) => joined.delete(old));
    joined.add(line);
    // The far ends of both belong to the new line now.
    for (const [far, old] of [
      [line[0], one],
      [line.at(-1), other],
    ]) {
      byEnd.set(
        String(far),
        byEnd.get(String(far)).map((each) => (each === old ? line : each)),
      );
    }
    byEnd.delete(key);
  }
  return [...joined];
}

// How far a point lies from the straight line between two others, in degrees of latitude.
function getWay([x, y], [fromX, fromY], [toX, toY]) {
  const wide = Math.cos((y * Math.PI) / 180);
  const [alongX, alongY] = [(toX - fromX) * wide, toY - fromY];
  const [awayX, awayY] = [(x - fromX) * wide, y - fromY];
  const length = alongX ** 2 + alongY ** 2;
  const share = length === 0 ? 0 : (awayX * alongX + awayY * alongY) / length;
  const near = Math.min(1, Math.max(0, share));
  return Math.hypot(awayX - near * alongX, awayY - near * alongY);
}

// Leaves out each point that the line does not need (Douglas-Peucker).
function simplify(line, away) {
  const [first, last] = [line[0], line.at(-1)];
  let farthest = 0;
  let index = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const way = getWay(line[i], first, last);
    if (way > farthest) {
      farthest = way;
      index = i;
    }
  }
  if (farthest <= away) {
    return [first, last];
  }
  return [
    ...simplify(line.slice(0, index + 1), away).slice(0, -1),
    ...simplify(line.slice(index), away),
  ];
}

function toSteps(line, parts) {
  const points = line.map((point) => point.map((degrees) => Math.round(degrees * parts)));
  const steps = points
    .slice(1)
    .map(([x, y], i) => [x - points[i][0], y - points[i][1]])
    .filter(([east, north]) => east !== 0 || north !== 0);
  return [...points[0], ...steps.flat()];
}

const borders = (await readNaturalEarth(NAME)).filter(
  ({ properties: { FEATURECLA, TYPE } }) => !NO_BORDER.includes(FEATURECLA) && TYPE !== SEA,
);
const getLines = (isAgreed) =>
  joinLines(
    borders
      .filter(({ properties }) => (properties.FEATURECLA === AGREED) === isAgreed)
      .flatMap(({ geometry: { type, coordinates } }) =>
        type === "LineString" ? [coordinates] : coordinates,
      ),
  );
const [agreed, disputed] = [getLines(true), getLines(false)];

for (const [name, { away, parts }] of Object.entries(FILES)) {
  const write = (lines) =>
    lines
      .map((line) => toSteps(simplify(line, away), parts))
      // A line shorter than one part has no steps.
      .filter((line) => line.length > 2);
  const file = { parts, agreed: write(agreed), disputed: write(disputed) };
  const text = `${JSON.stringify(file)}\n`;
  await fs.writeFile(new URL(name, OUT), text);
  const points = [...file.agreed, ...file.disputed].flat().length / 2;
  console.log(`${name}: ${points} points, ${Math.round(text.length / 1000)} KB`);
}
