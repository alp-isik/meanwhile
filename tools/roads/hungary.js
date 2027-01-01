// src/cameras/roads/hungary.json: the road cameras of Útinform, the road information of Hungary, for who looks up their own town.
//
// list.json: https://www.utinform.hu/api/public/webcam/all, the list behind the map of https://www.utinform.hu
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const WORDS = [
  [/ felé(?!\p{L})/gu, ""],
  [/ ?(\d+)(?:-es|\.) ?sz\.? ?(?:fő)?út(?!\p{L})/gu, " Road $1"],
  [/^Országhatár$|^Határátkelő$/, "the border"],
  [/^Jobb oldal/, "the right side"],
  [/^Bal oldal/, "the left side"],
  [/^Körforgalom/, "the roundabout"],
  [/^Autópálya$/, "the motorway"],
  [/^[Vv]árosközpont$/, "the town center"],
  [/^vasúti aluljáró$/, "the railway underpass"],
  [/^Bécs$/, "Vienna"],
];
// The common words of the views in English. The names stay as they are.
const translate = (view) =>
  WORDS.reduce((words, [hungarian, english]) => words.replace(hungarian, english), view).trim();

const DAY_MS = 24 * 3600 * 1000;

const getId = ({ cameraPlaceId, cameraNum }) => `${cameraPlaceId}_${cameraNum}`;

async function read(folder) {
  const { features } = await readList(folder, "list.json");
  return features.flatMap(({ properties, geometry }) =>
    properties.webcams.map((camera) => ({ ...camera, place: properties, geometry })),
  );
}

// The ones with a picture of the last day before the newest one of the list.
function pickCameras(cameras) {
  const newest = Math.max(...cameras.map(({ lastImage }) => lastImage ?? 0));
  return cameras.filter(({ published, lastImage }) => published && newest - lastImage < DAY_MS);
}

function toRow(camera) {
  const [longitude, latitude] = camera.geometry.coordinates;
  const { roadNumber, sectionKm, sectionM } = camera.place;
  const road = roadNumber.startsWith("M") ? roadNumber : `Road ${roadNumber}`;
  const km = (sectionKm + sectionM / 1000).toFixed(1);
  const spot = `${road}, km ${km}, looking to ${translate(camera.cameraView)}`;
  return [getId(camera), nameTown({ latitude, longitude }), spot, latitude, longitude];
}

export default {
  read,
  pickCameras,
  isNight: true,
  getId,
  getAddress: (camera) => `https://cdnuiwebcams.utinform.hu/webcamimages/${getId(camera)}.jpg`,
  toRow,
};
