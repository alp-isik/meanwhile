// src/cameras/roads/guatemala.json: the cameras that watch the volcanoes Fuego and Santiaguito, of INSIVUMEH, the office of Guatemala for
// volcanoes and weather. No license is written.
//
// vulcam.html: https://geo.insivumeh.gob.gt/vulcam, its page of cameras. Each one stands at the volcano that it looks at.
import { readText } from "../road-pictures.js";

const CAMERA =
  /volcano-title">([^<]*)<\/p>\s*<h2>([^<]*)<\/h2>[\s\S]*?<img [^>]*src="https:\/\/geo\.insivumeh\.gob\.gt\/(\w+)/g;
const VOLCANOES = {
  "Volcán de Fuego": [14.4747, -90.8806],
  "Volcán Santiaguito": [14.739, -91.568],
};
const SPOTS = {
  "Flanco Suroeste": "The volcano from the southwest",
  "Flanco Sureste": "The volcano from the southeast",
  "Barranca Ceniza": "The ravine Barranca Ceniza",
  "San Marcos Palajunoj": "The volcano from San Marcos Palajunoj",
};

const getId = ([, , , id]) => id;

export default {
  read: async (folder) => [...(await readText(folder, "vulcam.html")).matchAll(CAMERA)],
  isNight: true,
  getId,
  getAddress: (camera) => `https://geo.insivumeh.gob.gt/${getId(camera)}`,
  toRow: ([, volcano, side, id]) => [id, volcano, SPOTS[side], ...VOLCANOES[volcano]],
};
