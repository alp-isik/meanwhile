// src/cameras/roads/london.json: the traffic cameras of Transport for London (its licence for transport data, from version 2.0 of the Open
// Government Licence).
//
// list.json: https://api.tfl.gov.uk/Place/Type/JamCam
import { bySharp, readList } from "../road-pictures.js";

// Looked at by day: into a home or a yard, and a lens that sees nothing.
const BAD_VIEWS = new Set(["00001.03703", "00001.03660", "00001.04245", "00002.00110"]);

const getId = ({ id }) => id.replace("JamCams_", "");
const getProperty = ({ additionalProperties }, name) =>
  additionalProperties.find(({ key }) => key === name)?.value;
const isLoud = (name) => /[A-Z]{4}/.test(name) && !/[a-z]/.test(name);
// "Old Kent Rd/Glengall Rd" gives "Old Kent Rd / Glengall Rd", but the way "E/B" stays, "Tunnel House (Fixed)" loses its end, and
// "DURSLEY ROAD" gives "Dursley Road".
const nameSpot = (name) =>
  (isLoud(name) ? name.toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase()) : name)
    .replace(/\s*\(fixed\)/i, "")
    .replace(/(?<!\b[NSEW])\s*\/\s*/g, " / ")
    .replace(/\s+/g, " ")
    .trim();
const toRow = (camera) => [
  getId(camera),
  "London",
  nameSpot(camera.commonName),
  Number(camera.lat.toFixed(4)),
  Number(camera.lon.toFixed(4)),
];

export default {
  read: (folder) => readList(folder, "list.json"),
  // The others send a grey card: "Camera offline".
  pickCameras: (cameras) => cameras.filter((camera) => getProperty(camera, "available") === "true"),
  pickViews: (cameras) => cameras.filter((camera) => !BAD_VIEWS.has(getId(camera))),
  getId,
  getAddress: (camera) => getProperty(camera, "imageUrl"),
  compare: bySharp,
  toRow,
};
