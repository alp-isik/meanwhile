// src/cameras/roads/iowa.json: the road cameras of the Iowa Department of Transportation (CC0), for who looks up their own town.
//
// list.json: https://services.arcgis.com/8lRhdTsQyJpO52F1/arcgis/rest/services/Traffic_Cameras_View/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson&resultRecordCount=2000
import { bySharp, readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const PICTURES = "https://atmsqf.iowadot.gov/snapshots/public/";
// "https://video.iowadot.gov/hls/ames/amtv02lb/playlist.m3u8" gives "ames/amtv02lb".
const VIDEO = /^https:\/\/video\.iowadot\.gov\/hls\/(\w+\/[^/]+)\/playlist\.m3u8$/;
// The camera at mile 17 sends the video of mile 20.
const WRONG_VIDEO = "councilbluffs/80tv018lb";

// Four small pictures in one.
const QUAD = /quad|-Q$|\(\w+Q\)$|qhd\.jpe?g$/i;

// "https://atmsqf.iowadot.gov/SNAPSHOTS/PUBLIC/Metro/80tv106hd.jpeg" gives "metro/80tv106hd.jpeg". The server takes both.
const readName = (address) => {
  const [folder, file] = address.split("/").slice(-2);
  return `${folder.toLowerCase()}/${file}`;
};

const getId = ({ properties }) => readName(properties.ImageURL);

// The towns on the other side of a river are in another state, and the camera stands on this side.
const OVER_THE_RIVER = {
  Bellevue: "Council Bluffs",
  Blair: "Missouri Valley",
  Milan: "Davenport",
  Moline: "Bettendorf",
  Omaha: "Council Bluffs",
  Plattsmouth: "Pacific Junction",
  "Rock Island": "Davenport",
  Silvis: "Le Claire",
  "South Sioux City": "Sioux City",
};
// The small towns along a road that our list of places does not have, by the mile of their exit.
const EXITS = {
  "I-35": { 133: "Ellsworth", 144: "Williams" },
  "I-80": {
    23: "Neola",
    76: "Adair",
    83: "Casey",
    88: "Menlo",
    93: "Stuart",
    100: "Dexter",
    197: "Brooklyn",
    205: "Victor",
    211: "Ladora",
    216: "Marengo",
    220: "Williamsburg",
    225: "Amana",
  },
  "IA 9": { 0: "Lansing" },
  "US 59": { 0: "Holstein" },
};

// A weather station has its town in its text: "RWIS - US 18 MM 85 @ Spencer".
function nameTownOf({ Desc_: text, Route: route, FUNCTION: kind }, spot) {
  // "Rest Area: I-80 EB MM 80 near Adair".
  const named = /^(?:Rest Area|Parking Only): .* near (.+)$/.exec(text)?.[1];
  if (named) {
    return named.replace(/\bLk$/, "Lake");
  }
  const station =
    kind === "RWIS" &&
    /@ (?:.*\/)?(.*?)(?: ?(?:US|I|MM)[ -]?\d+)?(?: ?\(mini\)| DMS.*|: .*| - \d)?$/.exec(text);
  if (station) {
    return station[1];
  }
  const town = nameTown(spot);
  if (town !== null) {
    return OVER_THE_RIVER[town] ?? town;
  }
  const mile = Number(/MM ([\d.]+)/.exec(text)?.[1] ?? 0);
  const exits = Object.entries(EXITS[route] ?? {});
  if (exits.length === 0) {
    return "Iowa";
  }
  const [first, ...others] = exits.map(([exit, name]) => ({ name, miles: Math.abs(exit - mile) }));
  return others.reduce((nearest, exit) => (exit.miles < nearest.miles ? exit : nearest), first)
    .name;
}

// "S of US 275" is a place too.
const WORDS = [
  [/^([NSEW]) of /, (all, way) => `${{ N: "north", S: "south", E: "east", W: "west" }[way]} of `],
  [/\bCo Rd\b/, "county road"],
  [/ (DMS|2)$/, ""],
  [/\bNB\b/, "northbound"],
  [/\bEB\b/, "eastbound"],
  [/\bSB\b/, "southbound"],
  [/\bWB\b/, "westbound"],
];

// What one of the views of a weather station or a rest area looks at. "R58: US 218 SB Bridge" on US 218 gives "southbound bridge", and
// "RA80EB80 - Entry" gives "entry".
function nameView({ ImageName: name, FUNCTION: kind, Route: road }) {
  if (kind === "Rest Area") {
    return [
      "rest area",
      / - ([\w ]+)$/
        .exec(name)?.[1]
        .replace(/ ?\d+$/, "")
        .toLowerCase(),
    ];
  }
  if (kind !== "RWIS" || !/^R\d+: /.test(name)) {
    return [];
  }
  const view = WORDS.reduce(
    (words, [word, plain]) => words.replace(word, plain),
    name.replace(/^R\d+: /, "").replace(`${road} `, ""),
  );
  return [
    view === road
      ? ""
      : view
          .replace(/\b[A-Z][a-z]+/g, (word) => word.toLowerCase())
          .replace(/ zoom$/, ", from near"),
  ];
}

// "DM - I-235 @ MM 10.8 (E 21st St)" gives "I-235, mile 11, E 21st St". "SC - Gordon Dr @ Court St (42)" gives "Gordon Dr at Court St".
function nameSpot(properties) {
  const { Desc_: text, Route: route, FUNCTION: kind, linear_reference: reference } = properties;
  // "R44: I-80 EB" has its mile only in a field of its own.
  const mile =
    /MM ([\d.]+)/.exec(text)?.[1] ?? (/^R\d+: /.test(text) && kind === "RWIS" && reference);
  if (!mile) {
    return text
      .replace(/^\w+ - /, "")
      .replace(/ \(.*$| - .*$/, "")
      .replace("@", "at");
  }
  const near = /\(([^)]*[a-z][^)]*)\)/.exec(text)?.[1] ?? "";
  const street = WORDS.reduce(
    (name, [word, plain]) => name.replace(word, plain),
    /mini|IWZ|TV|^\w+Q$/i.test(near) ? "" : near.replace(/ - .*$/, ""),
  );
  // "DM - I-35 @ MM 99.7" has the road too, for the one that has none of its own.
  const road = route === "Unknown" ? /- (.*?) @/.exec(text)[1] : route;
  const views = QUAD.test(text) ? ["four views in one"] : nameView(properties);
  return [road, `mile ${Math.round(mile)}`, street, ...views].filter(Boolean).join(", ");
}

function toRow({ geometry, properties }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const town = nameTownOf(properties, { latitude, longitude });
  return [getId({ properties }), town, nameSpot(properties), latitude, longitude];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  getId,
  getAddress: (camera) => PICTURES + getId(camera),
  getVideo({ properties }) {
    const video = VIDEO.exec(properties.VideoURL)?.[1] ?? null;
    return video === WRONG_VIDEO ? null : video;
  },
  compare: bySharp,
  toRow,
};
