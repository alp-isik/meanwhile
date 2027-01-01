// src/cameras/roads/croatia.json: the weather cameras of the Croatian Meteorological and Hydrological Service. Its terms allow each use
// that names the source: https://meteo.hr/o_nama.php?section=naslovnica&param=uvjeti
//
// list.html: https://meteo.hr/podaci.php?section=podaci_vrijeme&param=webkam
import { readText } from "../road-pictures.js";

// The page has no coordinates. The third camera, on Zavižan, sends four small views in one picture and stays out.
const PLACES = {
  split: ["Split", "The old town and the harbor", 43.5085, 16.4445],
  zggric: ["Zagreb", "The roofs of Maksimir", 45.8167, 16.0117],
};

export default {
  async read(folder) {
    const page = await readText(folder, "list.html");
    return [...page.matchAll(/vrijeme\.hr\/(\w+)\.jpg/g)].map(([, id]) => ({ id }));
  },
  pickCameras: (cameras) => cameras.filter(({ id }) => PLACES[id]),
  toRow: ({ id }) => [id, ...PLACES[id]],
};
