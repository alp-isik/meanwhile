// src/cameras/roads/ottawa.json: the traffic cameras of the City of Ottawa, for who looks up their own street. The ones of Ontario on its
// highways (type "MTO") are out: on December 28, 2026, their pictures were of December 24, or a notice.
//
// list.json: https://traffic.ottawa.ca/beta/camera_list, the list of the map on https://traffic.ottawa.ca. A camera has an id and
//   a number, and the address of its picture takes the number.
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { bySharp, readList } from "../road-pictures.js";
import { toPlainWords } from "../road-rows.js";

// "Camera Video Unavailable".
const CARD_WIDTH = 704;

const getId = ({ number }) => String(number);

const nameSpot = (words) => toPlainWords(words.replace(/ & /g, " and ").replace(" / (", " ("));

export default {
  read: (folder) => readList(folder, "list.json"),
  pickCameras: (cameras) =>
    cameras.filter(({ type, description }) => type === "CITY" && !/school/i.test(description)),
  isCard: ({ width }) => width === CARD_WIDTH,
  getId,
  getAddress: (camera) => getRoadPictures("ottawa", [getId(camera)]).fullPicture,
  compare: bySharp,
  toRow: (camera) => [
    getId(camera),
    "Ottawa",
    nameSpot(camera.description),
    Number(camera.latitude.toFixed(4)),
    Number(camera.longitude.toFixed(4)),
  ],
};
