// src/cameras/roads/pennsylvania.json: road cameras of the Pennsylvania Department of Transportation, for who looks up their own town.
// robots.txt closes its own list, so the first ones are from the open file of american-pictures.js, and add-from-index.js added the others.
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readPicturesOf, toPictureRow } from "./american-pictures.js";

const PICTURE = /^https:\/\/511pa\.com\/map\/Cctv\/(\d+)$/;
// "No live camera feed at this time".
const CARD_WIDTH = 540;

const getId = ({ id }) => id;

export default {
  read: (folder) => readPicturesOf(folder, PICTURE),
  isCard: ({ width }) => width === CARD_WIDTH,
  getId,
  getAddress: (camera) => getRoadPictures("pennsylvania", [getId(camera)]).fullPicture,
  toRow: (camera) => toPictureRow(camera, "Pennsylvania"),
};
