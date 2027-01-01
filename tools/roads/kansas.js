// src/cameras/roads/kansas.json: the road cameras of the Kansas Department of Transportation, for who looks up their own town. The ones
// of Kansas City in the same list belong to KC Scout and have a list of their own, kc-scout.js.
//
// list.json: https://kstg.carsprogram.org/cameras_v1/api/cameras, the list of the map on https://www.kandrive.gov
import { readList } from "../road-pictures.js";
import { nameTown, readTown, toPlainWords } from "../road-rows.js";

// The pictures of the state.
const PICTURES = "https://kscam.carsprogram.org/";
// The picture of a camera that is down.
const CARD = /unavailable\.png$/i;
// A lens that sees nothing.
const BAD_VIEWS = ["KDOT_540005_IMAGE001.JPG"];

const WAYS = { N: "northbound", E: "eastbound", S: "southbound", W: "westbound" };
const SIDES = { N: "north", E: "east", S: "south", W: "west" };
const WORDS = [
  [/^DMS_| ?\([^)]*\)| \/ Garden City$/g, ""],
  [
    /^(.*) MP (\d+) ?$/,
    (all, place, mile) => (/\d/.test(place) ? all : `Kansas Turnpike, mile ${mile}, ${place}`),
  ],
  [/\bK(\d+)\b/g, "K-$1"],
  [/\bUS- (?=\d)/g, "US-"],
  [/ Hwy (?=[NESW] @)/, " "],
  [/ ([NESW]) (?=@|before|past)/i, (all, way) => ` ${WAYS[way]} `],
  [/@ +at /i, "@ "],
  [/@ +(?=before|past|after|[NESW] of|(north|east|south|west) of)/i, ""],
  [/\b([NESW])\.? of ?/gi, (all, side) => `${SIDES[side.toUpperCase()]} of `],
  [/\b([NESW])O (?=[A-Z])/g, (all, side) => `${SIDES[side]} of `],
  // "W. Jct. K-4/K-23, West" is the western one of two, and it looks to the west.
  [/Jct\. (.*), (\w+)$/, (all, roads, way) => `Jct. ${roads}, looking ${way.toLowerCase()}`],
  [/\b([NESW])\. Jct\. ?/g, (all, side) => `${SIDES[side]} junction of `],
  [/^Jct\. /, "Junction of "],
  [/ Jct\. *$/, " junction"],
  [/ ?- ?Jct\. ?/, ", junction of "],
  [/,? M[MP] ([\d.]+)/, (all, mile) => `, mile ${Math.round(mile)}`],
  [/ & /g, " and "],
  // The names of a street in capitals: "SHAWNEE MISSION PKY".
  [
    /\b(?!KTA)[A-Z]{3,}\b|\b(?:AT|OF|ST|RD|DR|FE)\b/g,
    (word) => word[0] + word.slice(1).toLowerCase(),
  ],
  [/(\d)(ST|ND|RD|TH|St|Nd|Rd|Th)\b/g, (all, digit, end) => digit + end.toLowerCase()],
  [
    / (At|Of|Before|Past|After|And|(North|East|South|West)(?= [Oo]f))(?= )/g,
    (word) => word.toLowerCase(),
  ],
  [/ ?- (?=at\b)/, " "],
  [/ ?- ?(?=(WB )?Bridge)/, ", "],
  [/^(\S+\d) (?=Meade|Pratt|Edson)/, "$1, "],
  [/ (@|at) (?=(north|east|south|west) of )/, " "],
];

// "K-15 & MARKET ST." gives "K-15 and Market St".
function nameSpot(text) {
  const plain = WORDS.reduce((name, [word, long]) => name.replace(word, long), text.trim());
  return toPlainWords(plain)
    .replace(/ (?=(at|before|past|after|(north|east|south|west) of) )/i, ", ")
    .replace(/,+/g, ",")
    .replace(/[,.]$/, "")
    .replace(/^[a-z]/, (letter) => letter.toUpperCase());
}

const getId = ({ address }) => address.replace(PICTURES, "");

const nameTownOf = ({ town, ...spot }) => town?.replace(/ exit$/, "") ?? nameTown(spot);

function toRow(camera) {
  const { name, latitude, longitude } = camera;
  return [getId(camera), nameTownOf(camera), nameSpot(name), latitude, longitude];
}

export default {
  async read(folder) {
    const cameras = await readList(folder, "list.json");
    return cameras.flatMap(({ name, location, views }) =>
      views.map(({ url, videoPreviewUrl }) => ({
        name,
        town: readTown(location.cityReference),
        // A video has its last picture. The video itself has a key that ends after 5 minutes.
        address: videoPreviewUrl || url,
        latitude: Number(location.latitude.toFixed(4)),
        longitude: Number(location.longitude.toFixed(4)),
      })),
    );
  },
  pickCameras: (cameras) =>
    cameras.filter((camera) => camera.address.startsWith(PICTURES) && !CARD.test(camera.address)),
  getId,
  getAddress: ({ address }) => address,
  pickViews: (cameras) => cameras.filter((camera) => !BAD_VIEWS.includes(getId(camera))),
  toRow,
};
