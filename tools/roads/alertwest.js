// src/cameras/roads/alertwest.json: the cameras that watch for wildfires from the mountains of Nevada, Oregon, Hawaii, Idaho, Montana and
// the states around them (ALERTWest, with the University of Nevada and the University of Oregon).
//
// Its site refuses scripts, so nothing here asks it: nobody looked at all of them, and they show only in the browser of a visitor.
// cameras.json: https://services3.arcgis.com/5etjlm0QVvrQZzsY/arcgis/rest/services/ALERTWest_Cameras/FeatureServer/0/query
// oregon.json: https://services.arcgis.com/uUvqNMGPm7axC2dD/arcgis/rest/services/AlertWest_Oregon/FeatureServer/0/query
//   both with ?where=1%3D1&outFields=*&outSR=4326&f=geojson
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";
import { findZone } from "../webcam-zone.js";

const LONG = [
  [/\bMtn\b/g, "Mountain"],
  [/\bMtns\b/g, "Mountains"],
  [/\bMt\b/g, "Mount"],
  [/\bPk\b/g, "Peak"],
  [/\bRd\b/g, "Road"],
  [/\bHwy\b/g, "Highway"],
  [/^H 2\b/, "Highway H-2"],
  [/ (?:NV|OR|ID|MT|MW|Mini)(?= \d$|$)/g, ""],
  [/ Mini(?= \d$|$)/g, ""],
  [/ NV Big George Ventures$/, ""],
  // "KailuaKona", but not "McDonald".
  [/(?<=[a-z])(?<!\bMc)(?=[A-Z])/g, " "],
];
// Small streets between homes, a home for the elderly, pictures of heat, and two that have only a number.
const LEFT_OUT = / (?:St|Pl|Dr|Ave|Lp)$|^La'i Rd$|Manor|Thermal|^\d+L$/;

// "Slide Mtn NV 2" gives "Slide Mountain, camera 2".
const nameSpot = (name) =>
  LONG.reduce((text, [short, word]) => text.replace(short, word), name)
    .replace(/(?<=\D) (\d)$/, ", camera $1")
    .trim();

const readOwnList = ({ geometry, properties }) => ({
  id: properties.Hostname,
  name: properties.CameraName,
  coordinates: geometry.coordinates,
});
const readOregon = ({ geometry, properties }) => ({
  id: new URL(properties.cam_img).searchParams.get("name"),
  name: properties.cam_name.replaceAll("_", " "),
  coordinates: geometry.coordinates,
});

export default {
  async read(folder) {
    const own = (await readList(folder, "cameras.json")).features.map(readOwnList);
    const known = new Set(own.map(({ id }) => id.toLowerCase()));
    const oregon = (await readList(folder, "oregon.json")).features.map(readOregon);
    return [...own, ...oregon.filter(({ id }) => !known.has(id.toLowerCase()))];
  },
  pickCameras: (cameras) => cameras.filter(({ name }) => !LEFT_OUT.test(name.trim())),
  toRow({ id, name, coordinates }) {
    const [longitude, latitude] = coordinates.map((degrees) => Number(degrees.toFixed(4)));
    const spot = nameSpot(name.trim());
    const town = nameTown({ latitude, longitude }) ?? spot.replace(/, camera \d$/, "");
    return [id, town, spot, latitude, longitude, findZone({ latitude, longitude })];
  },
};
