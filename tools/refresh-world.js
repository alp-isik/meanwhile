// Makes the files about the world again from their newest sources: the borders, the names of the countries and the towns. The job
// "Follow the world" runs it once a month (.github/workflows/refresh.yml).
//
//   node tools/refresh-world.js                    loads the sources (230 MB, into tools/data/) and makes the files
//   node tools/refresh-world.js --saved            takes the sources that are loaded already
//   node tools/refresh-world.js --accept=borders   a change over the limits may come in here, after a look at it
//   node tools/refresh-world.js --report=<file>    also writes there what stayed old, and why
//
// Each set of files stands alone: when its source does not load, its script fails or a guard says no (tools/world-guards.js), it stays as
// it was, and the others go in. src/data/world-checked.json has the day on which each source was last loaded and read.
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";
import { loadFile } from "./load-file.js";
import { loadNaturalEarth } from "./natural-earth.js";
import { SETS } from "./world-sets.js";

const run = promisify(execFile);
const ROOT = new URL("../", import.meta.url);
const CHECKED = "src/data/world-checked.json";
const GEONAMES = "https://download.geonames.org/export/dump/";
const GEONAMES_FILES = [
  "cities1000.zip",
  "alternateNamesV2.zip",
  "admin1CodesASCII.txt",
  "countryInfo.txt",
];
const NATURAL_EARTH_FILES = [
  "ne_10m_admin_0_boundary_lines_land.geojson",
  "ne_50m_admin_0_countries.geojson",
];
const PYTHON = process.platform === "win32" ? "python" : "python3";
const toPath = (name) => fileURLToPath(new URL(name, ROOT));

async function loadGeoNames() {
  const folder = toPath("tools/data/geonames/");
  for (const name of GEONAMES_FILES) {
    await loadFile(`${GEONAMES}${name}`, `${folder}${name}`);
    if (name.endsWith(".zip")) {
      await run(PYTHON, ["-m", "zipfile", "-e", `${folder}${name}`, folder]);
    }
  }
}

async function loadAllOfNaturalEarth() {
  for (const name of NATURAL_EARTH_FILES) {
    await loadNaturalEarth(name);
  }
}

const LOADERS = { "Natural Earth": loadAllOfNaturalEarth, GeoNames: loadGeoNames };

const readFiles = (files) => Promise.all(files.map((file) => fs.readFile(toPath(file), "utf8")));
const writeFiles = (files, texts) =>
  Promise.all(files.map((file, index) => fs.writeFile(toPath(file), texts[index])));

// Gives the reasons why the set stays as it was, or []. An error of the script goes on to the caller.
async function refresh({ script, files, check }, isAccepted) {
  const old = await readFiles(files);
  try {
    await run(process.execPath, [toPath(script)], { cwd: toPath(".") });
    const fresh = await readFiles(files);
    const reasons = check(
      old.map((text) => JSON.parse(text)),
      fresh.map((text) => JSON.parse(text)),
    );
    if (reasons.length === 0 || isAccepted) {
      const changed = files.filter((_, index) => fresh[index] !== old[index]);
      console.log(changed.length > 0 ? `  new: ${changed.join(", ")}` : "  nothing changed");
      return [];
    }
    await writeFiles(files, old);
    return reasons;
  } catch (error) {
    await writeFiles(files, old);
    throw error;
  }
}

const { values } = parseArgs({
  options: {
    saved: { type: "boolean", default: false },
    accept: { type: "string", default: "" },
    report: { type: "string" },
  },
});
const accepted = values.accept.split(",").filter((name) => name !== "");
const unknown = accepted.filter((name) => !(name in SETS));
if (unknown.length > 0) {
  throw new Error(`There is no ${unknown.join(", ")}: only ${Object.keys(SETS).join(", ")}`);
}

const today = new Date().toISOString().slice(0, 10);
const checked = JSON.parse(await fs.readFile(toPath(CHECKED), "utf8"));
const stayed = [];
// The sources that did not load, or that a script could not read.
const down = new Set();
const unread = new Set();

for (const [source, load] of Object.entries(values.saved ? {} : LOADERS)) {
  console.log(`Load ${source}`);
  try {
    await load();
  } catch (error) {
    down.add(source);
    unread.add(source);
    stayed.push(`${source}, last read on ${checked.sources[source]}: ${error.message}`);
  }
}
for (const [name, set] of Object.entries(SETS)) {
  if (down.has(set.source)) {
    continue;
  }
  console.log(`Make ${name}`);
  try {
    const reasons = await refresh(set, accepted.includes(name));
    stayed.push(...reasons.map((reason) => `${name}: ${reason}`));
  } catch (error) {
    unread.add(set.source);
    // Out of the whole text of a script only the line that says what went wrong.
    const [message] = error.stderr?.match(/^\w*Error: .+$/m) ?? [error.message];
    stayed.push(`${name}: ${set.script} failed: ${message}`);
  }
}

checked.lastRun = today;
Object.keys(LOADERS)
  .filter((source) => !values.saved && !unread.has(source))
  .forEach((source) => (checked.sources[source] = today));
await fs.writeFile(toPath(CHECKED), `${JSON.stringify(checked, null, 2)}\n`);
const report = stayed.map((line) => `- ${line}\n`).join("");
console.log(
  stayed.length > 0 ? `These stay as they were:\n${report}` : "All files follow the world.",
);
if (values.report) {
  await fs.writeFile(values.report, report);
}
