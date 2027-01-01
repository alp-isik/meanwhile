// src/cameras/roads/videos-of-east-europe.json: the live videos of the coast and the lakes of Poland, of the towns of Romania and of the borders of North Macedonia.
// The folder holds index.json, see camera-index.js.
import source from "./camera-index.js";

// The index puts these cameras of DIGI in the middle of their county, up to 35 km from the town that they show. Here they stand in the
// middle of that town.
const TOWNS = {
  "digi/botosani_desktop": { latitude: 47.74, longitude: 26.66 },
  "digi/braila_desktop": { latitude: 45.27, longitude: 27.97 },
  "digi/satu_mare_desktop": { latitude: 47.8, longitude: 22.86 },
  "digi/suceava_desktop": { latitude: 47.63, longitude: 26.25 },
  "digi/targu_mures_desktop": { latitude: 46.54, longitude: 24.56 },
  "digi/vaslui_desktop": { latitude: 46.63, longitude: 27.73 },
};

export default {
  ...source,
  toRow: (camera) => source.toRow({ ...camera, ...TOWNS[camera.id] }),
};
