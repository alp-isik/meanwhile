// Checks all live videos and cameras, prints what it found, and gives the new down.json, or the last one without what works again, when
// the new one cannot be right.
import fs from "node:fs/promises";
import { EMPTY, hidesTooMuch, isSourceOut, keepLastDown, makeDownList } from "./down-list.js";
import { isOpen } from "./open-hours.js";
import { lookAtPictures } from "./picture-state.js";
import { printSourcesOut } from "./source-warnings.js";
import { findDeadFilms, printDeadFilms } from "./youtube-state.js";

const MOST_EXAMPLES = 4;

// Without a file, or when nothing useful is in it, it starts empty.
export async function readLast(file) {
  try {
    const {
      checkedAt,
      hidden,
      failing,
      sourcesOut = {},
      moved,
    } = JSON.parse(await fs.readFile(file, "utf8"));
    return Array.isArray(hidden) && failing
      ? { checkedAt, hidden, failing, sourcesOut, ...(moved && { moved }) }
      : EMPTY;
  } catch {
    return EMPTY;
  }
}

// The new ids of the streams that came back. One of the days before still counts, as long as its film is dead: a day later YouTube may not
// say any more whose the old video was.
function keepMoved(moved, last, dead) {
  const deadIds = new Set(dead.map(({ film }) => film.youtube));
  const ofBefore = Object.entries(last.moved ?? {}).filter(([old]) => deadIds.has(old));
  return { ...Object.fromEntries(ofBefore), ...moved };
}

async function checkFilms(films, last, endsAt) {
  const source = { name: "YouTube", ids: films.map(({ id }) => id), hidesAtOnce: true };
  // Without a good key dead videos stay on the globe, so it is a warning on the page of the job.
  if (!process.env.YOUTUBE_KEY) {
    console.log("::warning::No YOUTUBE_KEY: the live videos keep their last state.");
    return { ...source, problems: new Map(), moved: last.moved ?? {} };
  }
  try {
    const dead = await findDeadFilms(films);
    const problems = new Map(films.map(({ id }) => [id, null]));
    for (const { film, problem } of dead) {
      problems.set(film.id, problem);
    }
    const moved = keepMoved(await printDeadFilms(dead, films, endsAt), last, dead);
    return { ...source, problems, moved };
  } catch (error) {
    console.log(`::warning::The live videos keep their last state. ${error.message}`);
    return { ...source, problems: new Map(), moved: last.moved ?? {} };
  }
}

// So many of a list, spread over all of it.
const takeSome = (list, most) =>
  list.length <= most
    ? list
    : Array.from({ length: most }, (_, i) => list[Math.floor((i * list.length) / most)]);

async function checkPictures(cameras, now, { mostOfSource, endsAt, copyTimes }) {
  const sources = [...Map.groupBy(cameras, ({ source }) => source.name)];
  const open = new Set(cameras.filter((camera) => isOpen(camera, now)));
  const asked = sources.flatMap(([, group]) =>
    takeSome(
      group.filter((camera) => open.has(camera)),
      mostOfSource,
    ),
  );
  const problems = await lookAtPictures(asked, endsAt, copyTimes);
  if (Date.now() >= endsAt) {
    // GitHub shows a line that starts like this on the page of the job.
    console.log(
      `::warning::The time was over with ${problems.size} of ${asked.length} cameras judged. The others keep their last state.`,
    );
  }
  return sources.map(([name, group]) => {
    const ids = group.map(({ id }) => id);
    const known = ids.filter((id) => problems.has(id)).map((id) => [id, problems.get(id)]);
    const isClosed = !group.some((camera) => open.has(camera));
    return { name, ids, problems: new Map(known), hidesAtOnce: false, isClosed };
  });
}

function printSource({ name, problems, isClosed }) {
  if (isClosed) {
    console.log(`${name}: not asked outside its hours. All keep their last state`);
    return;
  }
  const failing = [...problems].filter(([, problem]) => problem !== null);
  if (failing.length === 0) {
    return;
  }
  const end = isSourceOut(problems) ? ". Too many: all keep their last state" : "";
  console.log(`${name}: ${failing.length} of ${problems.size} fail${end}`);
  for (const [problem, group] of Map.groupBy(failing, ([, problem]) => problem)) {
    const examples = group.slice(0, MOST_EXAMPLES).map(([id]) => id);
    console.log(`  ${group.length} ${problem}: ${examples.join(", ")}`);
  }
}

// lists: { pictures, films }. mostOfSource: ask only so many cameras of each source. endsAt: from this time on, in milliseconds, no new
// question goes out. copyTimes: the times of the pictures that we copy ourselves.
export async function checkCameras(
  { pictures, films },
  last,
  now,
  { mostOfSource = Infinity, endsAt = Infinity, copyTimes = null } = {},
) {
  // A camera with a saved picture shows that one between its videos, so it always shows something.
  const cameras = pictures.filter(
    ({ still, isClosedToTools }) => still === undefined && !isClosedToTools,
  );
  const [ofFilms, ofPictures] = await Promise.all([
    checkFilms(films, last, endsAt),
    checkPictures(cameras, now, { mostOfSource, endsAt, copyTimes }),
  ]);
  const sources = [ofFilms, ...ofPictures];
  sources.forEach(printSource);
  const { moved } = ofFilms;
  const down = {
    ...makeDownList(sources, last, now),
    ...(Object.keys(moved).length > 0 && { moved }),
  };
  printSourcesOut(sources, down);
  if (hidesTooMuch(down, last, films, cameras)) {
    const kept = { ...keepLastDown(down, last), ...(down.moved && { moved: down.moved }) };
    // GitHub shows a line that starts like this on the page of the job.
    console.log(
      `::warning::The check would hide ${down.hidden.length}: that is too much, so it hides nothing new. ${kept.hidden.length} stay hidden, ${last.hidden.length - kept.hidden.length} show again.`,
    );
    return kept;
  }
  console.log(
    `${Object.keys(down.failing).length} fail, ${down.hidden.length} of ${films.length + cameras.length} are hidden.`,
  );
  return down;
}
