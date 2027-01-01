// Brings the lists of cameras up to date from their open sources, for the job that runs once a month:
//
//   node tools/refresh-lists.js [--only=iowa,norway] [--down=address of down.json]
//
// Georgia wants a key: node --env-file=.env tools/refresh-lists.js --only=georgia
//
// 1. Each source in refresh/open-lists.js gets one question for its list. A camera with a new address, place or road gets it, one that is
//    away for the second month leaves, and a new one comes in when tools/check-leads.js says "in". What a person wrote stays.
// 2. A camera that was dead for months (down.json of the site) leaves its list.
// 3. A live video that came back with a new id on the same channel gets it.
//
// Then run count-lists.js and the tests. It prints what it did. With MESSAGE_FILE in the environment it also writes that there as the message of
// the commit: show-removed-cameras.js shows it as the reason. check-leads.js needs Python with Pillow, and without it no new camera comes in.
// src/cameras/said/ holds what each source said the last time, so commit it too: without it each run is the first one, and changes nothing.
// The app does not load it.
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";
import { getRoadPictures, listRoadCountries, toRoadAddress } from "../src/cameras/roads/roads.js";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { CLOSED, makeAsker } from "./leads/ask-hosts.js";
import { loadFiles, readIds, readRows } from "./refresh/load-list.js";
import { DEAD_DAYS, DEAD_VIDEO_DAYS, findLongDead } from "./refresh/long-dead.js";
import { mergeList, toMark } from "./refresh/merge-list.js";
import { getFilmAddress, moveInCode, moveRows } from "./refresh/moved-films.js";
import { OPEN_LISTS } from "./refresh/open-lists.js";
import { pickRows, readPlacesOf, writeRows } from "./road-rows.js";

const DOWN = "https://alp-isik.github.io/meanwhile/down.json";
const ROADS = new URL("../src/cameras/roads/", import.meta.url);
const SAID = new URL("../src/cameras/said/", import.meta.url);
const FILMS = new URL("../src/films/", import.meta.url);
const MORE_FILMS = new URL("more-films.json", FILMS);
const PAUSE_MS = 1000;
// The two parts that wait for others. The job stops this script after 30 minutes.
const LISTS_MS = 7 * 60 * 1000;
const CHECK_MS = 18 * 60 * 1000;
// So many new cameras of one source in a month. The others wait for the next one.
const MOST_NEW = 150;
// About a meter: a new place may not lie outside the box of its list, or the app never loads the list for it.
const INSIDE_KM = 0.001;

const readJson = async (file) => JSON.parse(await fs.readFile(file, "utf8"));
const readSaid = (name) => readJson(new URL(`${name}.json`, SAID)).catch(() => null);
const getList = (name) => new URL(`${name}.json`, ROADS);
const isInBox = (name, [, , , latitude, longitude]) =>
  listRoadCountries({ latitude, longitude }, INSIDE_KM).includes(name);

async function writeSaid(name, said) {
  const lines = Object.entries(said)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([id, mark]) => `${JSON.stringify(id)}: ${JSON.stringify(mark)}`);
  await fs.mkdir(SAID, { recursive: true });
  await fs.writeFile(new URL(`${name}.json`, SAID), `{\n  ${lines.join(",\n  ")}\n}\n`);
}

const listCounts = (counts) =>
  counts
    .filter(([number]) => number > 0)
    .map(([number, words]) => `${number} ${words}`)
    .join(", ");

// Loads the list of one source and compares it: { name, source, ours, merged }, or { name, problem }.
async function askSource(name, asker, folder) {
  const { files } = OPEN_LISTS[name];
  try {
    const ours = await readJson(getList(name));
    if (getRoadPictures(name, ours[0]).isClosedToTools) {
      return { name, problem: "its source asks tools to stay away" };
    }
    const { default: source } = await import(new URL(`roads/${name}.js`, import.meta.url));
    await loadFiles(asker, files, `${folder}/${name}`);
    const theirs = await readRows(source, `${folder}/${name}`);
    const named = await readIds(source, `${folder}/${name}`);
    const merged = mergeList(ours, theirs, await readSaid(name), named);
    return { name, source, ours, theirs, merged };
  } catch (error) {
    return { name, problem: error.message };
  }
}

const withTimeout = (work, ms, late) =>
  Promise.race([work, new Promise((resolve) => setTimeout(() => resolve(late), ms).unref())]);

// Asks check-leads.js about the new cameras of all sources in one go. Gives the ids of the good ones, as "iowa 12".
async function checkNew(asked, folder) {
  const leads = asked.flatMap(({ name, merged }) =>
    OPEN_LISTS[name].takesNew && !merged.isTooMuch
      ? merged.fresh
          .filter((row) => isInBox(name, row))
          .slice(0, MOST_NEW)
          .map((row) => {
            const { fullPicture, video, isClosedToTools } = getRoadPictures(name, row);
            const [id, , spot, latitude, longitude] = row;
            const kind = fullPicture ? "image" : "m3u8";
            const lead = {
              id: `${name} ${id}`,
              source: name,
              name: spot,
              latitude,
              longitude,
              kind,
            };
            return isClosedToTools ? null : { ...lead, address: fullPicture ?? video };
          })
          .filter(Boolean)
      : [],
  );
  if (leads.length === 0) {
    return { good: new Set(), asked: 0 };
  }
  await fs.writeFile(`${folder}/leads.json`, JSON.stringify(leads));
  const script = fileURLToPath(new URL("check-leads.js", import.meta.url));
  try {
    await promisify(execFile)(
      process.execPath,
      [script, `${folder}/leads.json`, `${folder}/leads`],
      { timeout: CHECK_MS, maxBuffer: 1e8 },
    );
    const verdicts = await readJson(`${folder}/leads/verdicts.json`);
    const good = verdicts.filter(({ verdict }) => verdict === "in").map(({ id }) => id);
    return { good: new Set(good), asked: leads.length };
  } catch (error) {
    // GitHub shows a line that starts like this on the page of the job.
    console.log(
      `::warning::No new camera comes in, because their check failed: ${error.message.slice(0, 300)}`,
    );
    return { good: new Set(), asked: leads.length };
  }
}

// Writes the list of one source, and gives what it did in a few words, or null when nothing changed.
async function refreshSource({ name, source, ours, merged }, good) {
  const { said } = merged;
  const gone = new Set(merged.gone);
  const changed = merged.changed.filter((row) => isInBox(name, row));
  const isGood = ([id]) => good.has(`${name} ${id}`);
  const fresh = merged.fresh.filter(isGood);
  const marks = Object.fromEntries(fresh.map((row) => [row[0], toMark(row)]));
  await writeSaid(name, { ...said, ...marks });
  if (changed.length + gone.size + fresh.length === 0) {
    return null;
  }
  const news = new Map(changed.map((row) => [row[0], row]));
  const rows = ours.filter(([id]) => !gone.has(id)).map((row) => news.get(row[0]) ?? row);
  await writeRows(getList(name), rows);
  let added = 0;
  if (fresh.length > 0) {
    const others = [source.otherList ?? []].flat();
    const all = await pickRows(getList(name), fresh, {
      inTheApp: source.inTheApp ?? CAMERAS_OF_THE_WORLD,
      otherList: (await Promise.all(others.map((one) => readPlacesOf(getList(one))))).flat(),
    });
    await writeRows(getList(name), all);
    added = all.length - rows.length;
  }
  return `${name}: ${listCounts([
    [added, "new"],
    [changed.length, "with a new place, road or address"],
    [gone.size, "that their source took away"],
  ])}`;
}

function printSource({ name, problem, ours, theirs, merged }, isFirst) {
  if (problem) {
    // A server that closes itself to tools is no news.
    const start = problem.endsWith(CLOSED) ? "" : "::warning::";
    console.log(`${start}${name} keeps its old list: ${problem}`);
    return;
  }
  const { isTooMuch, changed, missing, gone, fresh } = merged;
  const counts = `${changed.length} changed, ${missing.length} not there (${gone.length} for the second time), ${fresh.length} new`;
  if (isTooMuch) {
    console.log(
      `::warning::${name} keeps its old list of ${ours.length}: the source has ${theirs.length}, ${counts}. That is too much at once.`,
    );
    return;
  }
  if (isFirst) {
    const ids = new Set(theirs.map(([id]) => id));
    const both = ours.filter(([id]) => ids.has(id)).length;
    console.log(
      `${name}: the first time, so nothing changes. ${both} of our ${ours.length} are in the list of the source, and ${theirs.length - both} more that stay out.`,
    );
    return;
  }
  console.log(`${name}: ${ours.length} cameras, ${counts}`);
}

async function refreshSources(names, folder) {
  const asker = makeAsker({ pauseMs: PAUSE_MS });
  const late = (name) => ({ name, problem: "its source took too long" });
  const asked = await Promise.all(
    names.map((name) => withTimeout(askSource(name, asker, folder), LISTS_MS, late(name))),
  );
  for (const one of asked) {
    printSource(one, (await readSaid(one.name)) === null);
  }
  const usable = asked.filter(({ problem, merged }) => !problem && !merged.isTooMuch);
  const { good, asked: tried } = await checkNew(usable, folder);
  if (tried > 0) {
    console.log(`${good.size} of ${tried} new cameras passed the check.`);
  }
  const lines = [];
  for (const one of usable) {
    lines.push(await refreshSource(one, good));
  }
  return lines.filter(Boolean);
}

const askDown = async (address) => {
  try {
    const answer = await fetch(address, { signal: AbortSignal.timeout(20000) });
    const down = await answer.json();
    return Array.isArray(down.hidden) && down.failing ? down : null;
  } catch {
    return null;
  }
};

// kept: the lists where too many would go at once.
function printKept(kept, days) {
  for (const name of kept) {
    console.log(
      `::warning::Too many of ${name} are dead for ${days} days, so they stay in the list.`,
    );
  }
}
const sayDead = (name, { length }, days) =>
  `${name}: ${length} that showed nothing for ${days} days`;

async function removeDeadRoads(down, now) {
  const files = (await fs.readdir(ROADS)).filter((file) => file.endsWith(".json"));
  const roads = await Promise.all(
    files.map(async (file) => {
      const name = path.basename(file, ".json");
      const rows = await readJson(new URL(file, ROADS));
      return { name, rows, ids: rows.map(([id]) => toRoadAddress(name, id)) };
    }),
  );
  const lists = Object.fromEntries(roads.map(({ name, ids }) => [name, ids]));
  const { leaving, kept } = findLongDead(down, lists, now);
  printKept(kept, DEAD_DAYS);
  for (const { name, rows, ids } of roads.filter(({ name }) => leaving[name])) {
    const dead = new Set(leaving[name]);
    await writeRows(
      getList(name),
      rows.filter((_, i) => !dead.has(ids[i])),
    );
    // Forgotten, so it can come in as a new one when it works again.
    const said = await readSaid(name);
    if (said) {
      rows.filter((_, i) => dead.has(ids[i])).forEach(([id]) => delete said[id]);
      await writeSaid(name, said);
    }
  }
  return Object.entries(leaving).map(([name, ids]) => sayDead(name, ids, DEAD_DAYS));
}

async function removeDeadFilms(down, now) {
  const rows = await readJson(MORE_FILMS);
  const ids = rows.map(getFilmAddress);
  const name = "live videos";
  // One that just got its new id is dead only in the last check.
  const isBack = new Set(Object.values(down.moved ?? {}));
  const old = ids.filter((_, i) => !isBack.has(rows[i][0]));
  const { leaving, kept } = findLongDead(down, { [name]: old }, now, DEAD_VIDEO_DAYS);
  printKept(kept, DEAD_VIDEO_DAYS);
  if (!leaving[name]) {
    return [];
  }
  const dead = new Set(leaving[name]);
  await writeRows(
    MORE_FILMS,
    rows.filter((_, i) => !dead.has(ids[i])),
  );
  return [sayDead(name, leaving[name], DEAD_VIDEO_DAYS)];
}

async function moveFilms(moved) {
  const rows = await readJson(MORE_FILMS);
  const newRows = moveRows(rows, moved);
  let changed = newRows.filter((row, i) => row !== rows[i]).length;
  if (changed > 0) {
    await writeRows(MORE_FILMS, newRows);
  }
  for (const file of (await fs.readdir(FILMS)).filter((name) => name.endsWith(".js"))) {
    const code = await fs.readFile(new URL(file, FILMS), "utf8");
    const newCode = moveInCode(code, moved);
    if (newCode !== code) {
      await fs.writeFile(new URL(file, FILMS), newCode);
      changed += 1;
    }
  }
  return changed > 0 ? [`live videos: ${changed} came back at a new address`] : [];
}

const { values } = parseArgs({
  options: { only: { type: "string" }, down: { type: "string", default: DOWN } },
});
const names = Object.keys(OPEN_LISTS).filter(
  (name) => values.only === undefined || values.only.split(",").includes(name),
);
const folder = await fs.mkdtemp(path.join(os.tmpdir(), "lists-"));
const lines = await refreshSources(names, folder);
const down = await askDown(values.down);
if (down === null) {
  console.log("::warning::No answer for down.json, so no dead camera leaves.");
} else {
  const now = Date.now();
  lines.push(...(await moveFilms(down.moved ?? {})));
  lines.push(...(await removeDeadRoads(down, now)));
  lines.push(...(await removeDeadFilms(down, now)));
}
const message = [
  "Bring the lists of cameras up to date",
  "",
  ...(lines.length > 0 ? lines.map((line) => `- ${line}`) : ["No camera changed."]),
].join("\n");
console.log(`\n${message}`);
if (process.env.MESSAGE_FILE) {
  await fs.writeFile(process.env.MESSAGE_FILE, `${message}\n`);
}
// A late source may still wait for its answer.
process.exit(0);
