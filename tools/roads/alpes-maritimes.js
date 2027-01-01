// src/cameras/roads/alpes-maritimes.json: the road cameras of the department behind Nice and Cannes, up to the Col de Tende.
// list.json: see french-list.js, from www.inforoutes06.fr.
import { nameTown } from "../road-rows.js";
import { readFrenchList } from "./french-list.js";

// They stand still since weeks or months, and only the date in the picture tells it. The server gives them the time of today.
const OLD = new Set([
  "CAM006",
  "CAM007",
  "CAM045",
  "CAM081",
  "CAM082",
  "CAM083",
  "CAM097",
  "CAM199",
  "CAM218",
  "CAM220",
]);

const getId = ({ folder }) => folder;

// "CAM204 - RD 6185 - PCG - Tournamy vers Grasse" gives "RD 6185, PCG, Tournamy looking to Grasse". PCG is the road to Grasse.
const nameSpot = (title) =>
  title
    .replace(/^CAM\d+ ?[-–]? ?/, "")
    .replace(/\bR?([DM]) ?(\d+[a-z]*)(?: ?[-–] ?| ?$|(?=-))/, "R$1 $2, ")
    .replace(/\bP[CG][CG] ?- ?/, "Pénétrante Cannes-Grasse, ")
    .replace(/ - | – /g, ", ")
    .replace(/\bGir\b\.? ?/g, "Giratoire ")
    .replace(/\bCarr\. ?/g, "Carrefour ")
    .replace(/ vers /g, ", looking to ")
    .replace(/(, )+/g, ", ")
    .replace(/, $/, "");

export default {
  read: readFrenchList,
  isNight: true,
  pickViews: (cameras) => cameras.filter((camera) => !OLD.has(getId(camera))),
  getId,
  getAddress: ({ folder }) => `https://www.inforoutes06.fr/webcam/${folder}/snap1.jpg`,
  toRow: (camera) => {
    const { title, latitude, longitude } = camera;
    return [
      getId(camera),
      nameTown({ latitude, longitude }) ?? nameSpot(title).split(", ").at(-1),
      nameSpot(title),
      latitude,
      longitude,
    ];
  },
};
