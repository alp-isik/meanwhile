// Adds cameras of the United States to a list, from Argus, an open index of public cameras (https://github.com/GoSlowPoke168/Argus, MIT).
// It gives the place and the address of a camera, and its owner gives the picture. The rows of the list of today stay.
//
//   node tools/add-from-index.js <list> <folder>
//
// index.json in the folder: the cameras of one owner as { id, name, latitude, longitude }, id with the number of our row. Only the ones
// that answered with a new picture, and no notice. Only for a camera that needs its own:
// town, state (for a place far from every town) and zone.
// In Arizona, Georgia, Idaho and Pennsylvania the index gives the number of the camera, and the picture goes by the one of the view.
// There each camera needs views too: the numbers behind "Cctv/" on the page of the state, /tooltip/Cameras/<id>?lang=en.
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { calmWords, toRowPlace } from "./road-look.js";
import { readList } from "./road-pictures.js";
import { nameTown, pickRows, toPlainWords, writeRows } from "./road-rows.js";

const WORDS = [
  // "Idaho Camera 142": the index has no better name for it.
  [/^[A-Z][a-z]+(?: [A-Z][a-z]+)? Camera (\d+)$/, "Road camera $1"],
  [/&#9;/, ""],
  // A weather station, and who runs a camera.
  [/[\s-]*\bRWIS\b(?: Station)?/i, ""],
  [/ (?:CCTV|MTA)\b.*$/, ""],
  // "95_26.0_S_CAM - Cowesett Rd" of Rhode Island: a road, and what is there.
  [/^(\d+)_[\d.]+_(?:[NSEWM]+_)?CAM[\s-]*/, "Route $1, "],
  [/^Route 6,/, "US 6,"],
  [/^Route (95|195|295),/, "I-$1,"],
  // "93 NS MM 15.5" of New Hampshire: a road, the way it goes, the way that the camera looks, and its mile.
  [/^(89|93|95|293|393) (?=[NSEWM])/, "I-$1 "],
  [/^(\d+) (?=[NSEWM])/, "Route $1 "],
  [/^ST (?=[NSM])/, "Spaulding Turnpike "],
  [/^FEE (?=[NSM])/, "Everett Turnpike "],
  [/ ([NSEWM])[NSEWM]?,? (?:MM )?(\d+(?:\.\d+)?)$/, " $1B, mile $2"],
  [/ MB, /, ", "],
  [/,? ?(?:\bMM|\bMile) (\d+(?:\.\d+)?)/, ", mile $1"],
  [/ mile (\d+(?:\.\d+)?)/, (all, mile) => ` mile ${Math.round(mile)}`],
  [/\bRt ?(?=\d)/i, "Route "],
  [/ PTZ\b/, ""],
  [/ Ic$/, " interchange"],
];
// The names of the states, and the words that calmWords() would take for a name.
const STATES = /\b(Vt|Nh|Me)(?=-\d)/g;

function nameSpot(name) {
  const plain = WORDS.reduce((words, [short, long]) => words.replace(short, long), name.trim());
  return toPlainWords(calmWords(plain))
    .replace(STATES, (state) => state.toUpperCase())
    .replace(/[\s,-]+$/, "");
}

function toRow({ id, views = [id], name, town, state = STATE, zone, latitude, longitude }) {
  const [lat, lng] = toRowPlace(latitude, longitude);
  const nearest = town ?? nameTown({ latitude: lat, longitude: lng }) ?? state;
  return [views[0], nearest, nameSpot(name), lat, lng, ...(zone ? [zone] : [])];
}

const [list, folder] = process.argv.slice(2);
const file = new URL(`../src/cameras/roads/${list}.json`, import.meta.url);
// "roads-of-nevada" gives "Nevada".
const STATE = list
  .replace(/^roads-of-/, "")
  .split("-")
  .map((word) => word[0].toUpperCase() + word.slice(1))
  .join(" ");
const cameras = await readList(folder, "index.json");
const rows = await pickRows(file, cameras.map(toRow), { inTheApp: CAMERAS_OF_THE_WORLD });
await writeRows(file, rows);
console.log(`${list}: ${rows.length} cameras`);
