// src/cameras/roads/delaware.json: the road cameras of the Delaware Department of Transportation, for who looks up their own town. They
// are only live videos: the source has no pictures.
//
// list.json: https://tmc.deldot.gov/json/videocamera.json, the cameras on the map of https://deldot.gov/map/
// videos.json: which ones are live. The first run writes addresses.json, and says how to make it.
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { findNearest, toPoints } from "../../src/globe/sphere.js";
import { readList, readLiveVideos } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// The south has small towns that our list of places does not have. In the north the list knows the nearest one.
const NORTH = 39.35;
const SOUTHERN_TOWNS = [
  { name: "Bethany Beach", latitude: 38.54, longitude: -75.055 },
  { name: "Bridgeville", latitude: 38.743, longitude: -75.604 },
  { name: "Camden", latitude: 39.113, longitude: -75.542 },
  { name: "Dagsboro", latitude: 38.549, longitude: -75.246 },
  { name: "Delmar", latitude: 38.456, longitude: -75.577 },
  { name: "Dewey Beach", latitude: 38.693, longitude: -75.075 },
  { name: "Dover", latitude: 39.158, longitude: -75.524 },
  { name: "Felton", latitude: 39.009, longitude: -75.578 },
  { name: "Fenwick Island", latitude: 38.462, longitude: -75.051 },
  { name: "Frederica", latitude: 39.009, longitude: -75.466 },
  { name: "Georgetown", latitude: 38.69, longitude: -75.385 },
  { name: "Greenwood", latitude: 38.807, longitude: -75.592 },
  { name: "Harrington", latitude: 38.924, longitude: -75.578 },
  { name: "Laurel", latitude: 38.557, longitude: -75.571 },
  { name: "Lewes", latitude: 38.775, longitude: -75.139 },
  { name: "Milford", latitude: 38.913, longitude: -75.428 },
  { name: "Millsboro", latitude: 38.592, longitude: -75.291 },
  { name: "Milton", latitude: 38.778, longitude: -75.31 },
  { name: "Ocean View", latitude: 38.545, longitude: -75.089 },
  { name: "Rehoboth Beach", latitude: 38.721, longitude: -75.076 },
  { name: "Seaford", latitude: 38.641, longitude: -75.611 },
  { name: "Selbyville", latitude: 38.46, longitude: -75.221 },
  { name: "Smyrna", latitude: 39.3, longitude: -75.605 },
];
const southernPoints = toPoints(SOUTHERN_TOWNS);

const nameTownOf = (spot) =>
  spot.latitude > NORTH
    ? nameTown(spot)
    : SOUTHERN_TOWNS[findNearest(southernPoints, spot).index].name;

// A place to rest is no road, and nobody knows where a camera on wheels stands.
const NO_ROADS = /REST STOP|PORTABLE/i;

// What the titles write for the office itself, and titles that are cut off at the end.
const WORDS = [
  [/ \([NS] REHOBOTH @ (NO|SO)$/, ""],
  [/ \((?:NORTH OFF|ENT|N|DEWEY BEACH|TRAIL|CITY OF WILM|DEL PARK ENT\.|K335|RD 18|ROAD 22)\)/, ""],
  [/ \/ WAS$/, ""],
  [/\/(?:JOHNS|E REDD)$/, ""],
  [/(?<=GILLS NECK)$/, " RD"],
  [/ @ TRANSIT$/, ""],
  [/ @ CHRISTIANA RET$/, ""],
  [/ S\. ENT$/, " SOUTH ENTRANCE"],
  [/IRIB SOUTH PYLON TOP/, "INDIAN RIVER INLET BRIDGE"],
  [/INDIAN RIVER BRIDGE INLET/, "INDIAN RIVER INLET BRIDGE"],
  [/@ AT /, "@ "],
  [/@ PRIOR TO /, "BEFORE "],
  [/@ (?=(?:NORTH|SOUTH|N) OF )/, ""],
  [/\bN\.? OF\b/, "NORTH OF"],
  [/\b(I|US|DE|SR) (?=\d)/g, "$1-"],
  [/\bRD (?=\d)/g, "ROAD "],
  [/\bOBP\b/, "OLD BALTIMORE PIKE"],
  [/\bMD (?=AVE|LINE)/, "MARYLAND "],
  [/\bBUS\.? /, "BUSINESS "],
  [/\bBRI?$/, "BRIDGE"],
  [/\bRMP\b/, "RAMP"],
  [/\b(ON|OFF)[ -]RAMP/, "$1-RAMP"],
  [/\bDR\./, "DR"],
];
const LOUD = /^(I|US|DE|SR|NB|SB|EB|WB|NE|NW|SE|SW|CSX|HS|DSP|HQ|MLK)$/;
const QUIET = /^(at|of|to|and|the|from|with|before|on|off|ramps?|interchange|split|exit)$/i;

// "US 13 @ TOWER HILL RD" gives "US-13 at Tower Hill Rd".
function nameSpot(title) {
  const plain = WORDS.reduce((words, [word, better]) => words.replace(word, better), title);
  const spot = toPlainWords(
    plain.replace(/[A-Za-z]{2,}/g, (word) => {
      if (LOUD.test(word)) {
        return word;
      }
      return QUIET.test(word) ? word.toLowerCase() : word[0] + word.slice(1).toLowerCase();
    }),
  )
    .replace(/(?:North|South)(?= of\b)/g, (word) => word.toLowerCase())
    .replace(/(?<=\d)(?:TH|ST|ND|RD)\b/gi, (end) => end.toLowerCase());
  return spot[0].toUpperCase() + spot.slice(1);
}

async function read(folder) {
  const { videoCameras } = await readList(folder, "list.json");
  const cameras = videoCameras.filter(
    ({ enabled, status, title }) => enabled && status === "Active" && !NO_ROADS.test(title),
  );
  const live = await readLiveVideos(
    folder,
    Object.fromEntries(cameras.map(({ id }) => [id, getRoadPictures("delaware", [id]).video])),
  );
  return cameras.filter(({ id }) => live[id]);
}

function toRow({ id, title, lat, lon }) {
  const [latitude, longitude] = [lat, lon].map((degrees) => Number(degrees.toFixed(4)));
  return [id, nameTownOf({ latitude, longitude }), nameSpot(title.trim()), latitude, longitude];
}

export default { read, toRow };
