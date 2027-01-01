// src/cameras/roads/missouri.json: the road cameras of the Missouri Department of Transportation, for who looks up their own town. They
// are only live videos: the source has no pictures.
//
// list.json: https://traveler.modot.org/timconfig/feed/desktop/StreamingCams2.json, the cameras on the map of https://traveler.modot.org
// live.json: which ones have a new part a minute later, { address: true }, see findLive() in ../live-playlists.js.
import { readList } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// Kansas City asks for a key: its server refuses (403).
const LOCKED = "https://traveler.modot.org/";
// "https://6ae605e8ad364.streamlock.net/live/141_@_Carman.stream/playlist.m3u8" gives "6ae605e8ad364/141_@_Carman".
const VIDEO = /^https:\/\/(\w+)\.streamlock\.net\/live\/(.+)\.stream\/playlist\.m3u8$/;
const OZARKS = /^https:\/\/s2\.(ozarks)trafficoneview\.com\/rtplive\/(\w+)\/playlist\.m3u8$/;

const getId = ({ html }) => (VIDEO.exec(html) ?? OZARKS.exec(html)).slice(1).join("/");

// "BATTLEFIELD AND FREMONT" gives "Battlefield and Fremont", and "44_EO_Antire_Rd" gives "44 east of Antire Rd".
function nameSpot(location) {
  const words = location
    .replaceAll("_", " ")
    .replace(/\b([NESW])\/?O\b/gi, (all, side) => `${side.toUpperCase()} of`)
    .replace(/\b([nesw]) of\b/gi, (all, side) => `${side.toUpperCase()} of`)
    .replace(/\bw o\b/g, "W of")
    .replace(/\bMM (?=\d)/g, "mile ")
    .replace(/[A-Z]{3,}/g, (word) =>
      /^(AND|WEST|EAST|NORTH|SOUTH)$/.test(word) && word === "AND"
        ? "and"
        : word[0] + word.slice(1).toLowerCase(),
    )
    .replace(/ [NS][EW]Q\b| CCTV\b| Cctv\b/g, "")
    .replace(/\bRD\b/g, "Rd")
    .replace(/ AT /g, " at ")
    .replace(/ OF /g, " of ");
  return toPlainWords(words);
}

function toRow(camera) {
  const [latitude, longitude] = [camera.y, camera.x].map((degrees) => Number(degrees.toFixed(4)));
  const town = nameTown({ latitude, longitude }) ?? "Missouri";
  return [getId(camera), town, nameSpot(camera.location), latitude, longitude];
}

async function read(folder) {
  const live = await readList(folder, "live.json");
  return (await readList(folder, "list.json")).filter(
    ({ html }) => !html.startsWith(LOCKED) && live[html],
  );
}

export default { read, toRow };
