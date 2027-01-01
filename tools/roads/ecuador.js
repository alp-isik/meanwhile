// src/cameras/roads/ecuador.json: the cameras that watch the volcanoes Cotopaxi, Tungurahua and El Reventador, of the Instituto Geofísico in
// Quito. No license is written.
//
// cotopaxi.html, tungurahua.html, reventador.html: https://www.igepn.edu.ec/cotopaxi-camaras, and so on
//
// Out, seen by day on December 30, 2026: ACHPSH and SRAMON (only a notice), CATALN (an empty file), COPTVST (stood still since September),
// CLLDNS (looks into a farmyard), BOCATM and MRCSCR (valleys that no page gives a place for), and the infrared ones. The pages of Sangay
// and Guagua Pichincha stood still since September too.
import { readText } from "../road-pictures.js";

const PAGES = ["cotopaxi", "tungurahua", "reventador"];
const PICTURE = /\/camaras\/(\w+)_HD\.webp/g;
const COTOPAXI = [-0.683, -78.436];
// A camera whose place is not written stands at the volcano that it looks at. The others are true to about 3 km.
const VIEWS = {
  SNCHLG: ["Cotopaxi", "The volcano from Sincholagua", -0.538, -78.371],
  RUMH_VIS: ["Cotopaxi", "The volcano from Rumiñahui", -0.583, -78.503],
  LASSCM: ["Cotopaxi", "The volcano from Lasso", -0.754, -78.613],
  LMERCD: ["Cotopaxi", "The volcano from La Merced", ...COTOPAXI],
  putz_VIS: ["Cotopaxi", "The volcano from Putzalahua", ...COTOPAXI],
  TAMCAM: ["Cotopaxi", "The volcano from Tambo", ...COTOPAXI],
  BRALTA_VLC: ["Cotopaxi", "The volcano from Barranca Alta", ...COTOPAXI],
  BRALTA_QBD: ["Cotopaxi", "The ravine at Barranca Alta", ...COTOPAXI],
  OVTCAM: ["Tungurahua", "The volcano from the observatory in Guadalupe", -1.35, -78.46],
  BRUN: ["Tungurahua", "The volcano from Runtún", -1.4125, -78.4192],
  PILLTE: ["Tungurahua", "The volcano from Pillate", -1.46, -78.51],
  REBECA_VIS: ["El Reventador", "The volcano from Rebeca", -0.077, -77.656],
};

export default {
  async read(folder) {
    const pages = await Promise.all(PAGES.map((page) => readText(folder, `${page}.html`)));
    const ids = pages.flatMap((page) => [...page.matchAll(PICTURE)].map(([, id]) => id));
    return [...new Set(ids)].filter((id) => id in VIEWS);
  },
  toRow: (id) => [id, ...VIEWS[id]],
};
