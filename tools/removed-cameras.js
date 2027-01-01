// Finds the cameras that left the lists, in the history that git prints.

// A row of a list that a commit took out, such as -["136","Hayden","US-95",47.7515,-116.7917],
const OUT = /^-(\[".*\]),?\r?$/;
const FILE = /^(?:---|\+\+\+) [ab]\/(.*?)\r?$/;

function readRow(text) {
  try {
    return JSON.parse(text);
  } catch {
    // Half a row, of a list that had each camera on several lines.
    return null;
  }
}

// The monthly job says in the text of its commit what it did to each list: "- iowa: 2 that their source took away".
const OF_LIST = /^- ([\w-]+|live videos): (.*?)\r?$/;
const LIVE_VIDEOS = "live videos";
const nameList = (file) =>
  file.endsWith("more-films.json") ? LIVE_VIDEOS : file.replace(/^.*\/|\.json$/g, "");

const getPlace = ([, , spot, latitude, longitude]) => `${spot}|${latitude}|${longitude}`;

// history: "git log -p -U0" from old to new, with "@@@<day>|<why>" and the text of the commit before each one. lists: the rows of today by file.
// Gives { file, row, day, why } for each camera that is in no list now, the last to leave first. One that only moved to another list, or
// has another number now, still stands at its place with its name: it did not leave.
export function listRemoved(history, lists) {
  const today = new Set(
    Object.entries(lists).flatMap(([file, rows]) => rows.map(([id]) => `${file}|${id}`)),
  );
  const places = new Set(Object.values(lists).flatMap((rows) => rows.map(getPlace)));
  const removed = new Map();
  let day = "";
  let why = "";
  let file = "";
  let ofLists = new Map();
  for (const line of history.split("\n")) {
    if (line.startsWith("@@@")) {
      [, day, why] = /^@@@([^|]*)\|(.*?)\r?$/.exec(line);
      ofLists = new Map();
      continue;
    }
    const ofList = OF_LIST.exec(line);
    if (ofList !== null) {
      ofLists.set(ofList[1], ofList[2]);
      continue;
    }
    file = FILE.exec(line)?.[1] ?? file;
    const out = OUT.exec(line);
    const row = out === null ? null : readRow(out[1]);
    if (row === null) {
      continue;
    }
    const key = `${file}|${row[0]}`;
    // First out of the map, so that the last one to leave stands at its end.
    removed.delete(key);
    removed.set(key, { file, row, day, why: ofLists.get(nameList(file)) ?? why });
  }
  return [...removed]
    .filter(([key, { row }]) => !today.has(key) && !places.has(getPlace(row)))
    .map(([, camera]) => camera)
    .reverse();
}
