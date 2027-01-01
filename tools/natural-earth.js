// Reads a map of Natural Earth (public domain) as its list of countries or lines. The first run loads it into tools/data/natural-earth/,
// and tools/refresh-world.js loads it again.
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { loadFile } from "./load-file.js";

const getAddress = (name) =>
  `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/HEAD/geojson/${name}`;
const getSaved = (name) => fileURLToPath(new URL(`data/natural-earth/${name}`, import.meta.url));

export const loadNaturalEarth = (name) => loadFile(getAddress(name), getSaved(name));

export async function readNaturalEarth(name) {
  const saved = getSaved(name);
  const isSaved = await fs.access(saved).then(
    () => true,
    () => false,
  );
  if (!isSaved) {
    await loadNaturalEarth(name);
  }
  return JSON.parse(await fs.readFile(saved, "utf8")).features;
}
