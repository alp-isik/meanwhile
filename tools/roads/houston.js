// src/cameras/roads/houston.json: the road cameras of Houston TranStar, the traffic center of the region, for who looks up their own
// street.
//
// list.json: https://traffic.houstontranstar.org/data/layers/cctvSnapshots_json.js, the list of the map on
// https://traffic.houstontranstar.org
// old-list.json: https://services3.arcgis.com/QygK14F9LaIPTN5K/arcgis/rest/services/Transtar_Camera_Loc/FeatureServer/0/query?where=1%3D1&
//   outFields=*&f=json, only the attributes of its features: an open copy of 2016, with cameras that work but that the map left out
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { bySharp, readList } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// "10 EAST @ SAN JACINTO (E)" gives "10 East at San Jacinto".
const nameSpot = (location) =>
  toPlainWords(
    location
      .replace(/ \((?:[NESW]|[NS][EW])\)$/, "")
      .replace(/_$/, "")
      .replace(/\bHTR\b/, "Hardy Toll Road")
      .replace(/[A-Z]{3,}/g, (word) => word[0] + word.slice(1).toLowerCase()),
  );

// Only noise on 2026-12-27, no signal from the camera.
const NOISE =
  "143 158 159 208 290 445 708 923 1007 1026 1047 1202 1308 1417 1601 1914 1925 2429 2711".split(
    " ",
  );
// A pole, branches or a dirty lens right in front.
const BAD_VIEWS = new Set([...NOISE, "1445", "1469", "8022"]);

// Of the old list: the cameras whose road is known, by the words in their pictures on 2026-12-27.
const OF_OLD_LIST = new Set(
  (
    "132 210 211 222 243 247 265 311 338 339 344 345 638 646 707 710 713 717 1020 1112 1125 1156 1158 1167 1180 1187 1312 1416 1425 " +
    "1508 1806 1808 2111 2112 2256 2324 2326 2327 2328 2352 2373 3522 4020 4027 4031 4036"
  ).split(" "),
);
// Some numbers got a camera at another road since then: the words in its picture are the ones of this other line.
const MOVED = {
  132: "130",
  311: "307",
  338: "331",
  339: "332",
  344: "337",
  345: "338",
  638: "636",
  646: "644",
  1020: "1019",
  1416: "1403",
  1425: "1411",
  3522: "3513",
};

const getId = ({ id }) => id;

async function readOldList(folder) {
  const lines = await readList(folder, "old-list.json");
  const byId = new Map(lines.map((line) => [String(line.CAMERA_ID), line]));
  return [...OF_OLD_LIST].map((id) => {
    const { LOCATION, LATITUDE, LONGITUDE } = byId.get(MOVED[id] ?? id);
    return { id, location: LOCATION, lat: LATITUDE, lng: LONGITUDE };
  });
}

function toRow({ id, location, lat, lng }) {
  const [latitude, longitude] = [lat, lng].map((degrees) => Number(Number(degrees).toFixed(4)));
  return [
    id,
    nameTown({ latitude, longitude }) ?? "Texas",
    nameSpot(location),
    latitude,
    longitude,
  ];
}

export default {
  // A camera with the number 0 has no picture.
  read: async (folder) => [
    ...(await readList(folder, "list.json")).cameras.filter(({ id }) => id !== "0"),
    ...(await readOldList(folder)),
  ],
  pickCameras: (cameras) => cameras.filter((camera) => !BAD_VIEWS.has(getId(camera))),
  getId,
  getAddress: (camera) => getRoadPictures("houston", [getId(camera)]).fullPicture,
  compare: bySharp,
  toRow,
};
