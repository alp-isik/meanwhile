// Gives a road and a crossing to the cameras of the United States that say only "Road camera 353".
//
//   node tools/name-bare-cameras.js <list> <folder>
//
// names.json in the folder: the cameras of open lists on ArcGIS as { address, name, lat, lng }. A camera with the same address gives its
// name and its place.
// A trap of the index that the bare ones came from: its number is often the one of the camera, and the address /map/Cctv/<number> wants
// the one of the view. So a new row of Arizona, Georgia, Idaho, Louisiana or Pennsylvania may stand on the place of another camera: see
// "How they got their right place" in docs/decisions.md first.
// Only in the states of PLACES_ARE_RIGHT the place gives a name too: of a listed camera on the same spot, or else from roads.json, the
// roads around it as Overpass gives them (https://overpass-api.de, "out tags geom", OpenStreetMap contributors, ODbL). Ask for all
// cameras of a list in one question: way(around:300,<lat>,<lng>)[highway~"^(motorway|trunk|primary|secondary|tertiary)$"] and
// way(around:120,<lat>,<lng>)[highway~"^(unclassified|residential)$"]. A second question looks further, for the ones with no crossing:
// 900 meters for the roads, and 4 km for node[highway=motorway_junction][ref], the exits.
import fs from "node:fs/promises";
import { findNearest, toPoints } from "../src/globe/sphere.js";
import { getRoadPictures } from "../src/cameras/roads/roads.js";
import { calmWords, toRowPlace } from "./road-look.js";
import { readList } from "./road-pictures.js";
import { nameTown, toPlainWords, writeRows } from "./road-rows.js";
import { nameSpotOfGeorgia } from "./roads/georgia.js";
import { nameSpotOfLouisiana } from "./roads/louisiana.js";

const BARE = /^Road camera(?: \d+)?$/;
// Compared with the words in the pictures of each list. Connecticut writes no words, but its views fit.
const PLACES_ARE_RIGHT = ["connecticut", "florida", "pennsylvania", "roads-of-nevada"];
// The newest numbers of Florida are the ones of the view. Four of them were seen by eye and fit.
const LAST_RIGHT_IN_FLORIDA = 5450;
// The lists name the same camera within a few meters.
const SAME_SPOT_KM = 0.06;
// A camera hangs over its road or stands next to it.
const ON_THE_ROAD_KM = 0.06;
const CROSSING_KM = { at: 0.12, near: 0.9 };
const EXIT_KM = 4;
const KM_PER_DEGREE = 111.2;
const CLASSES = ["motorway", "trunk", "primary", "secondary", "tertiary"];

// How the lists of each state write a road of the state.
const STATE_ROADS = {
  connecticut: "Route ",
  louisiana: "LA ",
  pennsylvania: "PA-",
};
const SIDES = { N: "north", E: "east", S: "south", W: "west" };
const COMMON_WORDS = [
  [/ MP? ?[\d.]+(?:, \w\w)?$/, ""],
  [/^IR-?/, "I-"],
  [/\b(I|US|SR|SH) ?-?(?=\d)/g, "$1-"],
  [/ ?\b([NESW])\/O\.? /g, (all, side) => ` ${SIDES[side]} of `],
  [/,? (?:at )?MM ?(\d+(?:\.\d+)?)/, (all, mile) => `, mile ${Math.round(mile)}`],
];
const WORDS_OF = {
  arizona: [
    [/^SB-40 @/, "Business I-40 @"],
    [/^I-101/, "SR-101"],
    [/ @Near /, " near "],
    [/ ?POE$/, " Port of Entry"],
    [/ @(N|E|S|W|West) of /, (all, side) => ` ${SIDES[side[0]]} of `],
    [/@ Upr /, "/ Upper "],
    [/\bIR ?112/, "Indian Route 112"],
    [/\bLp\b/, "Loop"],
    [/\bBuff\b/, "Buffalo"],
    [/\.$/, ""],
  ],
  connecticut: [
    // "CAM 9 Manchester I-84 WB Exit 59 - ...", and the town after the road: "CAM 191 I-691 WB Meriden W/O Exit 3 ...".
    [/^CAM \d+ .*?(?=\b(?:I-|US 7|CT 15|RTE?[ -]))/i, ""],
    [/^(I-691 [EW]B|RTE \d+ [NSEW]B) [A-Z][a-z]+ /, "$1 "],
    [/\b(?:CT|RTE?|Rte|Rt)\b\.?[ -](?=\d)/g, "Route "],
    [/ MEDIAN\b/, ""],
    [/([NSEW]B) - (?=I-)/, "$1 at "],
    [/([NSEW]B) (?:at |@ ?)?X(\d+)/, "$1 at Exit $2"],
    [/\bX(?=\d)/g, "Exit "],
    [/(Exit \d+[A-Z]?)[NS]B\b/, "$1"],
    [/([NSEW]B) (?=Exit)/, "$1 at "],
    [/Exits? ?(?=\d)/g, "Exit "],
    [/^(I-\d+) (?=Exit)/, "$1 at "],
    [/ - (?:At )?(?:& )?/, ", "],
    [/, (?=[NESW]\/O)/, " - "],
    [/ OP$| UP(?=\))/, ""],
    [/\bBr\.\)/, "Bridge)"],
    [/\bPt\./, "Point"],
    [/\bIs\./, "Island"],
    [/\b(Mytle)\b/, "Myrtle"],
    [/\b(Ave|Rd|St|Dr|Ter|Tpke|Tpk|Hwy|Pkwy|Ln|N|E|W|S)\./g, "$1"],
    [/ - /, ", "],
  ],
  florida: [
    [/^\d{4}[NS]_75_Alligator_Alley_M0?(\d+)$/, "I-75, Alligator Alley, mile $1"],
    [/^\d{4}([NS])_75_([NS])\/O_(.*)_M\d+$/, "I-75 $1B $2/O $3"],
    [/^Pasco County /, ""],
    [/ HIC [\d.]+/, ""],
    [/, CCTV \d+$/, ""],
    [/^(SR-\d+) ([EW]) at/, "$1 $2B at"],
    [/ at MM/, " MM"],
    [/_/g, " "],
  ],
  "roads-of-nevada": [
    [/ (?:EL ?\d[\d.]*|LA[\d.]+)$/, ""],
    [/ 80 Foot Pole MM285$/, ", mile 285"],
    [/^SR140 1000 Springs HU /, "SR-140, Thousand Springs "],
    [/^(IR-80) (MM \d+) /, "$1 $2, "],
  ],
};

const replaceAll = (words, text) =>
  words.reduce((spot, [short, plain]) => spot.replace(short, plain), text);

function cleanName(list, name) {
  if (list === "georgia") {
    return nameSpotOfGeorgia(name)
      .replace("Mlk", "MLK")
      .replace(/ Hs$/, " High School")
      .replace("Fulton)", "Fulton");
  }
  if (isOfLouisiana(list)) {
    return nameSpotOfLouisiana(name);
  }
  const own = replaceAll(WORDS_OF[list], name.replace(/\s+/g, " ").trim());
  return toPlainWords(calmWords(replaceAll(COMMON_WORDS, own)))
    .replace(/(?: at)? ?,/g, ",")
    .replace(/[ ,-]+$/, "");
}

const getStateRoad = (list, number) => (STATE_ROADS[list] ?? "SR-") + number;
const isOfLouisiana = (list) => list === "louisiana";

// The road of a way in the words of the list: "I 81" gives "I-81", and "PA 39" with the name "Linglestown Road" the name.
function nameRoad({ highway, ref = "", name }, list) {
  if (name === "Bruce Woodbury Beltway") {
    return "I-215";
  }
  const refs = ref.split(";").map((one) => one.trim());
  const big = refs.find((one) => /^(?:I|US) \d+[A-Z]?$/.test(one));
  if (big !== undefined) {
    return isOfLouisiana(list) ? big.replace("I ", "I-") : big.replace(" ", "-");
  }
  const ofState = /^(?:PA|AZ|GA|FL|ID|NV|CT|LA|SR|SH) (\d{1,3}[A-Z]?)$/;
  const small = refs.find((one) => ofState.test(one));
  // "State Route 26" and "Highway 395" are such roads too.
  const number = /^(?:\w+ )?(?:State Route|Highway) (\d+)$/.exec(name)?.[1];
  const road = small ? getStateRoad(list, ofState.exec(small)[1]) : undefined;
  if (number !== undefined) {
    return road ?? getStateRoad(list, number);
  }
  return ["motorway", "trunk"].includes(highway) ? (road ?? name) : (name ?? road);
}

// Kilometers east and north of the camera, for a piece of a town.
const toFlat = ({ latitude, longitude }) => {
  const wide = KM_PER_DEGREE * Math.cos((latitude * Math.PI) / 180);
  return ({ lat, lon }) => [(lon - longitude) * wide, (lat - latitude) * KM_PER_DEGREE];
};
const getPieces = (line) => line.slice(1).map((end, i) => [line[i], end]);

function getKmTo([[ax, ay], [bx, by]]) {
  const [dx, dy] = [bx - ax, by - ay];
  const along = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(ax + along * dx, ay + along * dy);
}

// How far the camera is from where two pieces of road cross, Infinity when they do not.
function getKmToCrossing([[ax, ay], [bx, by]], [[cx, cy], [dx, dy]]) {
  const [rx, ry, sx, sy] = [bx - ax, by - ay, dx - cx, dy - cy];
  const turn = rx * sy - ry * sx;
  const t = ((cx - ax) * sy - (cy - ay) * sx) / turn;
  const u = ((cx - ax) * ry - (cy - ay) * rx) / turn;
  const isCrossing = turn !== 0 && t >= 0 && t <= 1 && u >= 0 && u <= 1;
  return isCrossing ? Math.hypot(ax + t * rx, ay + t * ry) : Infinity;
}

// "North Eagle Road" goes on as "South Eagle Road".
const getBareName = (road) =>
  road.replace(/^(?:North|East|South|West) | (?:North|East|South|West)$/g, "");

const getRank = ({ highway }) => CLASSES.indexOf(highway) + 1 || CLASSES.length + 1;

// "I-81 at Linglestown Road", from the largest road under the camera and the nearest one that crosses it. Null far from every road.
function nameFromRoads(elements, camera, list) {
  const flat = toFlat(camera);
  const isNear = ({ type, bounds }) =>
    type === "way" &&
    bounds.minlat < camera.latitude + 0.01 &&
    bounds.maxlat > camera.latitude - 0.01 &&
    bounds.minlon < camera.longitude + 0.013 &&
    bounds.maxlon > camera.longitude - 0.013;
  const roads = elements
    .filter(isNear)
    .map(({ tags, geometry }) => {
      const pieces = getPieces(geometry.map(flat));
      const km = Math.min(...pieces.map(getKmTo));
      return { road: nameRoad(tags, list), rank: getRank(tags), pieces, km };
    })
    .filter(({ road }) => road !== undefined);
  const here = roads.filter(({ km }) => km < ON_THE_ROAD_KM);
  const [main] = here.length
    ? here.toSorted((a, b) => a.rank - b.rank || a.km - b.km)
    : roads.filter(({ km }) => km < CROSSING_KM.at * 2).toSorted((a, b) => a.km - b.km);
  if (main === undefined) {
    return null;
  }
  const own = roads
    .filter(({ road }) => road === main.road)
    .flatMap(({ pieces }) => pieces)
    .filter((piece) => getKmTo(piece) < CROSSING_KM.near);
  const crossings = roads
    .filter(({ road }) => getBareName(road) !== getBareName(main.road))
    .map(({ road, pieces }) => {
      const kms = pieces.map((one) => Math.min(...own.map((two) => getKmToCrossing(one, two))));
      return { road, km: Math.min(...kms) };
    })
    .toSorted((a, b) => a.km - b.km);
  const [crossing] = crossings;
  if (crossing === undefined || crossing.km > CROSSING_KM.near) {
    // With a second motorway around, nobody knows whose exit it is.
    const isAlone = roads.every(({ road, rank }) => rank > 1 || road === main.road);
    const [exit] = elements
      .filter(({ type }) => type === "node" && main.rank === 1 && isAlone)
      .map((node) => ({ ref: node.tags.ref, km: Math.hypot(...flat(node)) }))
      .toSorted((a, b) => a.km - b.km);
    return exit?.km < EXIT_KM ? `${main.road} near Exit ${exit.ref.split(";")[0]}` : main.road;
  }
  return `${main.road} ${crossing.km > CROSSING_KM.at ? "near" : "at"} ${crossing.road}`;
}

const [list, folder] = process.argv.slice(2);
const file = new URL(`../src/cameras/roads/${list}.json`, import.meta.url);
const rows = JSON.parse(await fs.readFile(file, "utf8"));
// "https://www.az511.com/map/Cctv/830" and "https://az511.com/map/Cctv/830" are the same.
const toKey = (address) =>
  address.replace(/^https?:\/\/(?:www\.)?/, "").replace("az511.gov", "az511.com");
const names = (await readList(folder, "names.json")).map(({ address, name, lat, lng }) => ({
  address: toKey(address),
  name,
  latitude: Number(lat),
  longitude: Number(lng),
}));
const byAddress = new Map(names.map((camera) => [camera.address, camera]));
const points = toPoints(names);
const { elements } = await readList(folder, "roads.json");
// Far from every town the state gives the name.
const STATE = list[0].toUpperCase() + list.slice(1);
const counts = { "by its address": 0, "by its spot": 0, "from the map": 0, "no name": 0 };

function nameFromPlace(id, camera) {
  const isNewInFlorida = list === "florida" && Number(id) > LAST_RIGHT_IN_FLORIDA;
  if (!PLACES_ARE_RIGHT.includes(list) || isNewInFlorida) {
    return { how: "no name" };
  }
  const { index, km } = findNearest(points, camera);
  if (km < SAME_SPOT_KM) {
    return { how: "by its spot", name: cleanName(list, names[index].name) };
  }
  const name = nameFromRoads(elements, camera, list);
  return name === null ? { how: "no name" } : { how: "from the map", name };
}

const named = rows.map((row) => {
  const [id, town, spot, latitude, longitude, ...more] = row;
  if (!BARE.test(spot)) {
    return row;
  }
  const same = byAddress.get(toKey(getRoadPictures(list, [id]).fullPicture));
  if (same !== undefined) {
    counts["by its address"] += 1;
    const [lat, lng] = toRowPlace(same.latitude, same.longitude);
    return [
      id,
      nameTown({ latitude: lat, longitude: lng }) ?? STATE,
      cleanName(list, same.name),
      lat,
      lng,
      ...more,
    ];
  }
  const { how, name } = nameFromPlace(id, { latitude, longitude });
  counts[how] += 1;
  return [id, town, name ?? spot, latitude, longitude, ...more];
});
await writeRows(file, named);
console.log(`${list}:`, counts);
