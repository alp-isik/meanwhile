// src/cameras/roads/luxembourg.json: the cameras of the motorways of Luxembourg (CC0).
//
// list.kml: https://www.cita.lu/kml/cameras.kml, of https://data.public.lu/fr/datasets/cita-cameras-autoroute/
import { readText } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// "Cette caméra est momentanément indisponible".
const CARD_WIDTH = 159;
// A dirty lens: dead leaves in front of the first one, and a smear over a third of the other.
const BAD_VIEWS = new Set(["14", "13071"]);
const PLACEMARK =
  /<Placemark id="camera_(\d+)">\s*<name>(A\d+) - .*?<coordinates>([\d.]+),([\d.]+)/gs;

const getId = ([, id]) => id;

function toRow([, id, road, east, north]) {
  const [latitude, longitude] = [north, east].map((degrees) => Number(Number(degrees).toFixed(4)));
  return [id, nameTown({ latitude, longitude }), `Motorway ${road}`, latitude, longitude];
}

export default {
  read: async (folder) => [...(await readText(folder, "list.kml")).matchAll(PLACEMARK)],
  getId,
  getAddress: ([, id]) => `https://www.cita.lu/info_trafic/cameras/images/cccam_${id}.jpg`,
  isCard: ({ width }) => width === CARD_WIDTH,
  isNight: true,
  pickViews: (cameras) => cameras.filter((camera) => !BAD_VIEWS.has(getId(camera))),
  toRow,
};
