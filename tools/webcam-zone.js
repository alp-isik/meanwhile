// The time zone of the nearest town, for a list that spans many of them.
import fs from "node:fs/promises";
import { findNearest, toPoints } from "../src/globe/sphere.js";
import { readPlaces } from "../src/places/places.js";

const file = new URL("../src/places/big-places.json", import.meta.url);
const towns = readPlaces(JSON.parse(await fs.readFile(file, "utf8")));
const points = toPoints(towns);

export const findZone = (spot) => towns[findNearest(points, spot).index].zone;
