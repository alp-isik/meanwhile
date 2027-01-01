// Counts all lists and writes src/cameras/counts.json, so the app says the true number before the lists load, and the same number in
// README.md:
//
//   node tools/count-lists.js
//
// Run it when a list has changed. tests/counts.test.js tells when it was forgotten.
import fs from "node:fs/promises";
import { openApp } from "./app-modules.js";

const OUT = new URL("../src/cameras/counts.json", import.meta.url);
const README = new URL("../README.md", import.meta.url);

const app = await openApp();
const { countLists } = await app.ssrLoadModule("/tools/lists.js");
const counts = await countLists();
await app.close();
await fs.writeFile(OUT, `${JSON.stringify(counts, null, 2)}\n`);
const readme = await fs.readFile(README, "utf8");
await fs.writeFile(
  README,
  readme.replace(/[\d,]+(?= open cameras)/, counts.all.toLocaleString("en")),
);
console.log(counts);
