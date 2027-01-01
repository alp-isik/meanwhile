// src/cameras/roads/czechia.json: the weather cameras of the Czech Hydrometeorological Institute, on mountains, towns and airfields, for
// who looks up their own town (CC BY 4.0).
//
// list.json: https://produkty.chmi.cz/webkamery/input_data/webcams.json, the list of https://produkty.chmi.cz/webkamery/
import { readList } from "../road-pictures.js";

// "Webcam is temporarily out of order".
const CARD_BYTES = 175_539;
// Their pictures have the logo of another owner, or none.
const OTHER_OWNERS = new Set([
  "frydlant",
  "horska_kvilda",
  "kasperk",
  "kdyne",
  "kopisty",
  "libinprach",
  "pecpodsnezkou",
  "snezka",
  "svatobor",
  "teplice",
  "teplice2",
  "valmez",
  "velkechvojno",
  "volary",
]);

// A black picture, and views of a garden, of roofs close by, or with black boxes in them.
const NO_VIEW = new Set(["labskabouda", "vlasim", "ivanovice", "smolnice", "hojsova_straz"]);

const WAYS = { S: "north", V: "east", J: "south", Z: "west" };

// "JV" gives "southeast", "J-JZ" and "JJV" the first of their ways: "south". "otočný" is a camera that turns.
function nameWay(smer) {
  if (!/^[SVJZ-]+$/.test(smer)) {
    return "turning";
  }
  const [first, second] = smer.split("-")[0];
  const isBetween = second && second !== first && /[SJ]/.test(first);
  return `looking ${WAYS[first]}${isBetween ? WAYS[second] : ""}`;
}

// "Rožmitál p. Třem." is short for "pod Třemšínem".
const nameTown = (name) => name.replace("p. Třem.", "pod Třemšínem").replace(/^Radar /, "");

const toRow = ({ name, file, lat, lon, smer, vyska }) => [
  file,
  nameTown(name),
  `Weather camera at ${vyska} m, ${nameWay(smer)}`,
  Number(Number(lat).toFixed(4)),
  Number(Number(lon).toFixed(4)),
];

export default {
  read: (folder) => readList(folder, "list.json"),
  pickCameras: (cameras) =>
    cameras.filter(({ file }) => !OTHER_OWNERS.has(file) && !NO_VIEW.has(file)),
  // The look was at night.
  isNight: true,
  isCard: ({ bytes }) => bytes === CARD_BYTES,
  getId: ({ file }) => file,
  getAddress: ({ file }) => `https://produkty.chmi.cz/webkamery/input_data/kam/${file}.jpg`,
  toRow,
};
