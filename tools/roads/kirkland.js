// src/cameras/roads/kirkland.json: the junctions of Kirkland next to Seattle, for who looks up their own town. The list says "all rights
// reserved".
//
// list.json: https://services2.arcgis.com/loGMwowmR0OPlOQb/arcgis/rest/services/TRN_TrafficCams_10032022/FeatureServer/0/query?where=1=1&outFields=*&outSR=4326&f=json
//   The cameras of the state in it are in washington.json, and the ones of Bellevue and Redmond are not from this city.
import { readList } from "../road-pictures.js";

const OWNER = "CoK";
const SHORT_WORDS = [
  [/N\.E\./g, "NE"],
  [/\bAve\b\.?/g, "Avenue"],
  [/\bSt\b\.?/g, "Street"],
  [/\bBlvd\b\.?/g, "Boulevard"],
  [/\bRd\b/g, "Road"],
  [/\bDr\b/g, "Drive"],
  [/\bPl\b/g, "Place"],
  [/ (&|and) /g, " at "],
  [/\s+/g, " "],
];
const nameSpot = (text) =>
  SHORT_WORDS.reduce((words, [short, plain]) => words.replace(short, plain), text).trim();

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  pickCameras: (cameras) => cameras.filter(({ attributes }) => attributes.OWNER === OWNER),
  toRow: ({ attributes, geometry }) => [
    attributes.IMAGE_.split("/").at(-1).replace(".jpg", ""),
    "Kirkland",
    nameSpot(attributes.LOCATION),
    Number(geometry.y.toFixed(4)),
    Number(geometry.x.toFixed(4)),
  ],
};
