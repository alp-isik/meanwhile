// Compares our list of a source with what the source says now, and with what it said the last time. Without the last time nobody can tell a
// name or a place that a person set from one that is old.
//
// said: { id: mark }. The mark holds three short prints: of the spot, the place and the video that the source gave. A "-" before it: the camera
// was not in the list the last time. A camera of the source that is not in our list stands there too: a person left it out.
import { createHash } from "node:crypto";
import { findNearest, toPoints } from "../../src/globe/sphere.js";

// More than this part of a list gone or changed at once: then the source has a new form or a bad day.
export const MOST_AT_ONCE = 0.2;
// The first time the source must name at least this part of ours, or it sent half a list: what a person left out of the other half would
// come in as new a month later.
const LEAST_THE_FIRST_TIME = 0.6;
// A camera that moves so far has another town.
const NEW_TOWN_KM = 3;
const GONE = "-";
const PRINT = 5;

const print = (value) =>
  createHash("sha1").update(JSON.stringify(value)).digest("hex").slice(0, PRINT);
const toPrints = ([, , spot, latitude, longitude, video = null]) => [
  print(spot),
  print([latitude, longitude]),
  print(video),
];
export const toMark = (row) => toPrints(row).join("");
const toPlace = ([, , , latitude, longitude]) => ({ latitude, longitude });
const getKm = (a, b) => findNearest(toPoints([toPlace(a)]), toPlace(b)).km;

// Our row with what is new at the source. A part that is not as the source gave it the last time was set by a person, and stays.
function takeNews(ours, theirs, mark) {
  const own = toPrints(ours);
  const now = toPrints(theirs);
  const last = own.map((_, i) => mark.slice(i * PRINT, (i + 1) * PRINT));
  const isNews = (i) => now[i] !== last[i] && own[i] === last[i];
  const [, name, spot, latitude, longitude, ...more] = ours;
  const [id, theirName, theirSpot, theirLatitude, theirLongitude, ...theirMore] = theirs;
  const hasMoved = isNews(1);
  return [
    id,
    hasMoved && getKm(ours, theirs) > NEW_TOWN_KM ? theirName : name,
    isNews(0) ? theirSpot : spot,
    ...(hasMoved ? [theirLatitude, theirLongitude] : [latitude, longitude]),
    // Some lists get their videos from another tool, so a source without one says nothing.
    ...(isNews(2) && theirMore.length > 0 ? theirMore : more),
  ];
}

// ours, theirs: rows. said: null the first time. named: the ids of all cameras that the source names. One that rests is in it and not in
// theirs: it stays, and the daily check hides it. Gives:
//   isTooMuch: the list must stay as it is, and so must said.
//   changed: our rows with news. missing: our ids that the source does not name now. gone: the ones of them that leave.
//   fresh: rows that nobody has seen before. said: for the next time, without fresh.
export function mergeList(ours, theirs, said, named = new Set()) {
  const marks = Object.fromEntries(theirs.map((row) => [row[0], toMark(row)]));
  if (said === null) {
    const missing = ours.map(([id]) => id).filter((id) => !(id in marks));
    const isTooMuch = ours.length - missing.length < ours.length * LEAST_THE_FIRST_TIME;
    return { isTooMuch, changed: [], gone: [], fresh: [], missing, said: marks };
  }
  const ourRows = new Map(ours.map((row) => [row[0], row]));
  const isKnown = ({ 0: id }) => id in said || ourRows.has(id);
  const changed = theirs
    .filter(([id]) => id in said && ourRows.has(id))
    .map((row) => [
      ourRows.get(row[0]),
      takeNews(ourRows.get(row[0]), row, said[row[0]].replace(GONE, "")),
    ])
    .filter(([before, after]) => JSON.stringify(before) !== JSON.stringify(after))
    .map(([, after]) => after);
  // One bad day of a source takes nothing away: a camera leaves when it is not there two times in a row.
  const away = Object.keys(said).filter((id) => !(id in marks));
  const resting = away.filter((id) => named.has(id));
  const missing = away.filter((id) => !named.has(id));
  const missingOfOurs = missing.filter((id) => ourRows.has(id));
  const gone = missingOfOurs.filter((id) => said[id].startsWith(GONE));
  const followed = ours.filter(([id]) => id in said).length;
  // One that a person left out stays known for good, also when the source drops it for a while.
  const waiting = missing
    .filter((id) => !gone.includes(id))
    .map((id) => [id, GONE + said[id].replace(GONE, "")]);
  return {
    isTooMuch:
      theirs.length === 0 || changed.length + missingOfOurs.length > followed * MOST_AT_ONCE,
    changed,
    gone,
    missing: missingOfOurs,
    fresh: theirs.filter((row) => !isKnown(row)),
    said: {
      ...Object.fromEntries(theirs.filter(isKnown).map(([id]) => [id, marks[id]])),
      ...Object.fromEntries(waiting),
      ...Object.fromEntries(resting.map((id) => [id, said[id].replace(GONE, "")])),
    },
  };
}
