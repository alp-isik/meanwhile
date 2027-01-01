// Makes src/search/country-codes.json: the name of each country by its two letters, for a browser that is older than the country. The
// source is GeoNames (CC BY 4.0): countryInfo.txt of https://download.geonames.org/export/dump/ in tools/data/geonames/.
//
//   node tools/build-country-codes.js
import fs from "node:fs/promises";

const SOURCE = new URL("data/geonames/countryInfo.txt", import.meta.url);
const OUT = new URL("../src/search/country-codes.json", import.meta.url);
const NAME_COLUMN = 4;

const names = (await fs.readFile(SOURCE, "utf8"))
  .split("\n")
  .filter((line) => line !== "" && !line.startsWith("#"))
  .map((line) => line.split("\t"))
  .map((cells) => [cells[0], cells[NAME_COLUMN]])
  .sort(([a], [b]) => (a < b ? -1 : 1));
await fs.writeFile(OUT, `${JSON.stringify(Object.fromEntries(names), null, 2)}\n`);
console.log(`${names.length} countries`);
