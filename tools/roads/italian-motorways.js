// src/cameras/roads/italian-motorways.json: the motorways of Autostrade per l'Italia, from Milan and Genoa to Naples and Bari.
//
// The server of the pictures refuses its robots.txt to scripts, so nothing here asks it: the pictures show only in the browser of a
// visitor. The names, the places and the addresses come from Argus, an open index of public cameras
// (https://github.com/GoSlowPoke168/Argus, MIT).
//
// The folder holds index.json: its cameras "opencctv_autostrade" as { address, name, latitude, longitude }.
import { toRowPlace } from "../road-look.js";
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const ADDRESS = /^https:\/\/video\.autostrade\.it\/video-frames\/([\w/-]+)\.jpg$/;
// "A10 km. 20,0 Arenzano itinere est" and "A56 km. 15+900 TC 18 Capodimonte": the road, the kilometer, and what is there.
const NAME = /^([ADR]\d+|VAR)(?:\/\w+)? *km\.? *(\d+)(?:[,.+]\d+)?(.*)$/i;
// In a technical room, or in the narrow passage next to a tunnel.
const HIDDEN = /cunicolo|cabina|gabbia/i;
const ROADS = {
  VAR: "A1 Variante di Valico",
  D8: "Branch A8/A26",
  D14: "A14 branch to Ravenna",
  D18: "A1 branch Roma Nord",
  D19: "A1 branch Roma Sud",
};
// The nearest town of our places lies over the border, or too far for a name.
const TOWNS = [
  { road: /^A5\b/, name: "Courmayeur", north: 45.77 },
  { road: /^A23\b/, name: "Tarvisio", north: 46.504 },
  { road: /^A23\b/, name: "Pontebba", north: 46.44 },
];
const WAYS = { nord: "northbound", sud: "southbound", est: "eastbound", ovest: "westbound" };

// The short words of the office. A number of a sign, a mast or a camera says nothing about the view.
const WORDS = [
  [/\([^)]*(?:Va|BENZO)\)?/gi, ""],
  [/_/g, " "],
  [
    /\bgall\. ?(.+?) esterna (nord|sud)/gi,
    (all, tunnel, side) => ` Outside the tunnel ${tunnel}${way(all, side)}`,
  ],
  // "Gallarate" is a town.
  [/\b(?:imbocco|ingresso|entrata)\b/gi, "entrance"],
  [/\buscita\b/gi, "exit"],
  [/\b[ds]x\b/gi, ""],
  [/\bsottopasso\b/gi, "underpass"],
  [/\b(?:gall(?:eria|\.|(?=\s))|G\.(?= ?(?!Est)[A-Z]))(?: ?artificiale)?/g, " tunnel "],
  [/\b(?:gall(?:eria|\.|(?=\s)))(?: ?artificiale)?/gi, " tunnel "],
  [/\bPe Nord\b/g, "Pescara Nord"],
  [/\bGe (?=Est|Ovest)/g, "Genova "],
  [/^ *(nord|sud) (?=[\p{L}.]+ \p{L})/iu, ""],
  [
    /\b(?:HD|Benzo|shelter|su palo|Telecamera|Radar|bis|dome|edificio \d|cassoni rifiuti|PN)\b/gi,
    "",
  ],
  [/\b(?:PMV|TC|SH|TLC|CE)(?: ?(?:nr?\. ?)?\d+)?\b/gi, ""],
  [
    /\b(?:itinere|intinere|itin\.?|iti\.?|it\.?|dir\.?|direzione)[ .]*(nord|sud|est|ovest)\b/gi,
    way,
  ],
  [/\b(?:accel|decel?)\w*\.? ?(nord|sud|est|ovest)\b/gi, way],
  [/\b(?:itinere|itin\.|iti\.)/gi, ""],
  [/\b(?:svincol[oi]|svinc\.|sv\.)/gi, "exit"],
  [/\((?:stazione|staz)\)|\bstazione\b|\bSt\. (?=Pisa)/gi, "toll gate "],
  [/\b(?:barriera|barr\.)/gi, "toll gate"],
  [/\b(?:A\.d\.S\.?|AdS)/gi, "service area"],
  [/\b(?:A\.d\.P\.?|AdP|parcheggio)/gi, "parking area"],
  [/\b(?:viadotto|viad\.?|v\.tto) ?(?:t\.)?/gi, "viaduct "],
  [/\b(?:allacciamento con|allacciamento|allacc\.|all\.|interc\.)/gi, "junction "],
  [/\bdiramaz(?:ione|\.)/gi, "branch"],
  [/\bbivio\b/gi, "junction"],
  [/\bcomplanare\b/gi, "side road"],
  [/\bpiazzol[ae]( di sosta)?\b/gi, "lay-by"],
];

function way(all, side) {
  return `, ${WAYS[side.toLowerCase()]},`;
}

const calmName = (words) =>
  words.replace(/\p{Lu}{4,}/gu, (word) => word[0] + word.slice(1).toLowerCase());

function nameSpot(name) {
  const [, code, km, rest] = NAME.exec(name);
  const road = code.toUpperCase().replace(/^([ADR])0/, "$1");
  const place = WORDS.reduce((words, [short, long]) => words.replace(short, long), rest);
  const parts = calmName(place)
    .split(",")
    .map((part) => part.replace(/\s+/g, " ").replace(/^[\s.-]+|[\s-]+$/g, ""))
    .filter((part) => /\p{L}{2}|\d/u.test(part))
    .map((part) =>
      part.replace(
        /^(?=toll|service|parking|side|lay|exit|junction|viaduct|tunnel|entrance|underpass)./,
        (first) => first.toUpperCase(),
      ),
    );
  return [`${ROADS[road] ?? road}, km ${Number(km)}`, ...new Set(parts)].join(", ");
}

function toRow({ address, name, latitude, longitude }) {
  const [lat, lng] = toRowPlace(latitude, longitude);
  const own = TOWNS.find(({ road, north }) => road.test(name) && lat >= north)?.name;
  const town = own ?? nameTown({ latitude: lat, longitude: lng });
  return [ADDRESS.exec(address)[1], town, nameSpot(name), lat, lng];
}

export default {
  read: (folder) => readList(folder, "index.json"),
  pickCameras: (cameras) => cameras.filter(({ name }) => NAME.test(name) && !HIDDEN.test(name)),
  otherList: ["brenner", "venetian-motorways"],
  toRow,
};
