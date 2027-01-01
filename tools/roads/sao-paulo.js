// src/cameras/roads/sao-paulo.json: the street cameras of CET, the traffic office of the city of São Paulo. No license is written.
//
// cameras.html: https://cameras.cetsp.com.br/View/Cam.aspx, its page of cameras. It names the streets, not the places: PLACES has the
// place of each crossing, to about a kilometer.
import { readText } from "../road-pictures.js";

const CAMERA = /pasta:(\d+),titulo:'([^']*)',subTitulo:'([^']*)'[^}]*ativa:true/g;
const PLACES = {
  23: [-23.5675, -46.6485],
  48: [-23.5265, -46.683],
  68: [-23.514, -46.69],
  78: [-23.5175, -46.683],
  149: [-23.512, -46.748],
  189: [-23.5525, -46.629],
  191: [-23.587, -46.696],
  230: [-23.523, -46.702],
};
const SHORT_WORDS = [
  [/^R /, "Rua "],
  [/^Av /, "Avenida "],
  [/^Pte /, "Ponte "],
];

const getId = ([, id]) => id;
const nameStreet = (text) =>
  SHORT_WORDS.reduce((words, [short, long]) => words.replace(short, long), text);

export default {
  read: async (folder) => [...(await readText(folder, "cameras.html")).matchAll(CAMERA)],
  pickCameras: (cameras) => cameras.filter((camera) => PLACES[getId(camera)]),
  isNight: true,
  getId,
  // The page shows the last pictures of a camera one after the other. Each has its number, and all are a few minutes old at most.
  getAddress: (camera) => `https://cameras.cetsp.com.br/Cams/${getId(camera)}/1.jpg`,
  toRow: ([, id, street, crossing]) => [
    id,
    "São Paulo",
    `${street}, ${nameStreet(crossing)}`,
    ...PLACES[id],
  ],
};
