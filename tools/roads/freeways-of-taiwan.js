// src/cameras/roads/freeways-of-taiwan.json: the cameras of the freeways in the middle of Taiwan (Open Government Data License, version 1.0). Their
// server answers from outside of Taiwan. The servers of the north and the south, and the list of the office, do not: those cameras stay out.
//
// cameras.json: { id: { name, latitude, longitude } }, the data of https://data.gov.tw/en/datasets/37665, from the copies of 2022 and 2024 in
// https://github.com/ginachou0515/CCTV1.1to2.0. A camera without a place there stands between its neighbors, by its kilometer. id: the server and
// the number of the camera there, such as "c/184". name: its number in the data, such as "nfbCCTV-N1-N-129.3-M", with the road, the direction and
// the kilometer. Each picture has the same three in it, and its time: every row was compared with its picture.
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const DIRECTIONS = { N: "northbound", S: "southbound", E: "eastbound", W: "westbound" };
// The letter of the road says what it is: "N" for a freeway, "T" for an expressway with the number of a highway.
const ROADS = { N: "Freeway", T: "Highway" };
const NAME = /CCTV-([NT])(\w+)-([NSEW])-(?:.*-)?([\d.]+)(?:-\w+)?$/;
// The number belongs to a camera on another road now.
const MOVED = ["c/53", "c/618"];
const toDegrees = (number) => Number(number.toFixed(5));

function toCamera([id, { name, latitude, longitude }]) {
  const [, kind, number, direction, km] = NAME.exec(name) ?? [];
  const road = kind && `${ROADS[kind]} ${number}`;
  return { id, road, direction: DIRECTIONS[direction], km: Math.floor(km), latitude, longitude };
}

function toRow({ id, road, direction, km, latitude, longitude }) {
  const town = nameTown({ latitude, longitude }) ?? "Taiwan";
  const spot = `${road}, km ${km}, ${direction}`;
  return [id, town, spot, toDegrees(latitude), toDegrees(longitude)];
}

export default {
  read: async (folder) => Object.entries(await readList(folder, "cameras.json")).map(toCamera),
  pickCameras: (cameras) => cameras.filter(({ road }) => road),
  getId: ({ id }) => id,
  getAddress: ({ id }) => getRoadPictures("freeways-of-taiwan", [id]).fullPicture,
  // Every picture has its time in it, and shows lamps and lanes at night too.
  isNight: true,
  pickViews: (cameras) => cameras.filter(({ id }) => !MOVED.includes(id)),
  toRow,
};
