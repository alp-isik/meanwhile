// src/cameras/roads/tenerife.json: the road cameras of the Cabildo de Tenerife (CC0), for who looks up their own town.
//
// list.html: https://cic.tenerife.es/web3/listado_camaras_def.html, the menu of its page of cameras
//
// The menu names the exit of each camera, not its place. PLACES has the place of each exit, to about a kilometer: the nearest counting
// station of the same road (https://datos.tenerife.es, "Estaciones de aforo", CC BY), or the point between two of them.
import fs from "node:fs/promises";
import { nameTown } from "../road-rows.js";

// The words in the menu, the words in the app, and the place.
const PLACES = [
  [/Túnel 3M/, "Tres de Mayo tunnel", 28.4598, -16.2533],
  [/Salida 3M/, "Tres de Mayo", 28.4585, -16.259],
  [/Somosierra/, "Somosierra", 28.4529, -16.274],
  [/Residencia/, "Residencia", 28.4472, -16.2858],
  [/Taco\b/, "Taco", 28.4497, -16.2965],
  [/Majuelos/, "Los Majuelos", 28.456, -16.3005],
  [/Chumberas|TF-5 a TF-2/, "Las Chumberas", 28.4615, -16.3035],
  [/Guajara/, "Guajara", 28.467, -16.304],
  [/5\.14 Vía Ronda/, "Vía de Ronda", 28.4745, -16.3105],
  [/Lora Tamayo/, "Lora Tamayo", 28.478, -16.3145],
  [/Anchieta/, "Padre Anchieta", 28.4814, -16.3188],
  [/San Benito/, "San Benito", 28.486, -16.327],
  [/Rodeos/, "Los Rodeos", 28.4898, -16.3347],
  [/Portezuelo/, "El Portezuelo", 28.491, -16.356],
  [/Naranjeros/, "Los Naranjeros", 28.488, -16.383],
  [/Tacoronte/, "Tacoronte", 28.48, -16.407],
  [/Sauzal/, "El Sauzal", 28.4735, -16.4275],
  [/Matanza/, "La Matanza", 28.4648, -16.4384],
  [/Santa Úrsula/, "Santa Úrsula", 28.4275, -16.49],
  [/La Quinta/, "La Quinta", 28.4165, -16.5035],
  [/Puerto Cruz/, "Puerto de la Cruz", 28.4075, -16.513],
  [/Enlace Orotava/, "La Orotava", 28.4011, -16.5191],
  [/Bomberos Orotava/, "La Orotava, fire station", 28.399, -16.526],
  [/Cuesta la Villa/, "La Villa", 28.3975, -16.533],
  [/Los Realejos/, "Los Realejos", 28.3926, -16.5753],
  [/Buen Paso/, "Buen Paso", 28.381, -16.6821],
  [/El Tanque/, "El Tanque", 28.3606, -16.7673],
  [/San Matías/, "San Matías", 28.434, -16.304],
  [/2\.[34] Bco\. Hondo/, "Barranco Grande", 28.4375, -16.3055],
  [/Tincer/, "Tíncer", 28.4415, -16.307],
  [/Leroy/, "Leroy Merlin", 28.4469, -16.3083],
  [/Recinto Ferial/, "the fairground", 28.456, -16.256],
  [/Enlace TF-1/, "at TF-1", 28.4483, -16.2736],
  [/María del Mar/, "Santa María del Mar", 28.4254, -16.3045],
  [/Radazul/, "Radazul", 28.4109, -16.3234],
  [/Tabaiba/, "Tabaiba", 28.4036, -16.3328],
  [/1\.14 Bco\. Hondo/, "Barranco Hondo", 28.3964, -16.3423],
  [/Caletillas/, "Las Caletillas", 28.38, -16.362],
  [/Pta\. Larga/, "Punta Larga", 28.369, -16.368],
  [/Candelaria/, "Candelaria", 28.355, -16.373],
  [/Pol\. Güimar/, "the industrial park of Güímar", 28.329, -16.379],
  [/Pto\. Güimar/, "Puerto de Güímar", 28.3097, -16.3831],
  [/Fasnia/, "Fasnia", 28.228, -16.426],
  [/San Isidro/, "San Isidro", 28.0713, -16.5526],
  [/Aerop\. Sur/, "the south airport", 28.0639, -16.5721],
  [/Parque Reina/, "Parque de la Reina", 28.057, -16.651],
  [/Guaza/, "Guaza", 28.0567, -16.6744],
  [/Fañabé/, "Fañabé", 28.099, -16.727],
  [/Adeje/, "Adeje", 28.1107, -16.7341],
  [/13\.\d .*Ronda/, "Vía de Ronda", 28.476, -16.3074],
  [/VL-.*Norte/, "Vía Litoral tunnel, north end", 28.4695, -16.2445],
  [/VL-.*Sur/, "Vía Litoral tunnel, south end", 28.4672, -16.2463],
  [/^BI-/, "Bicho tunnel", 28.2784, -16.8088],
  [/^LA-/, "La Vega tunnel", 28.3677, -16.731],
  [/Garachico/, "Guincho tunnel, towards Garachico", 28.3729, -16.7454],
  [/Icod/, "Guincho tunnel, towards Icod", 28.3729, -16.7454],
];

const PART = /<h4>([\s\S]*?)<\/h4>|cam_web_(\d+)_(\d+)_def\.html"[^>]*>([\s\S]*?)<\/a>/g;
const MARKS = { acute: "\u0301", tilde: "\u0303", uml: "\u0308" };
const readLetters = (text) =>
  text
    .replace(/&(\w)(acute|tilde|uml);/g, (all, letter, mark) =>
      (letter + MARKS[mark]).normalize("NFC"),
    )
    .replace(/\s+/g, " ")
    .trim();

// A title such as "TF-5 Autopista Norte", and below it its cameras.
async function read(folder) {
  const page = new TextDecoder("latin1").decode(await fs.readFile(`${folder}/list.html`));
  const cameras = [];
  let title;
  for (const [, heading, area, number, words] of page.matchAll(PART)) {
    if (heading) {
      title = readLetters(heading);
    } else {
      cameras.push({ id: `${area}-${number}`, title, words: readLetters(words) });
    }
  }
  // Three tunnels have no known place.
  return cameras.filter(({ words: text }) => PLACES.some(([exit]) => exit.test(text)));
}

// The cameras of an exit differ only by their number, so the number stays: "TF-5, Taco, camera 5.8".
function toRow({ id, title, words }) {
  const [, spot, latitude, longitude] = PLACES.find(([exit]) => exit.test(words));
  const [road] = /^TF-\d+/.exec(title) ?? [];
  const [, number] = /^TV ?(\d+\.\d+)/.exec(words) ?? [];
  return [
    id,
    nameTown({ latitude, longitude }) ?? "Tenerife",
    [road, spot, number && `camera ${number}`].filter(Boolean).join(", "),
    latitude,
    longitude,
  ];
}

export default {
  read,
  isNight: true,
  // "No Video".
  isCard: ({ width }) => width === 360,
  getId: ({ id }) => id,
  getAddress: ({ id }) => `https://cic.tenerife.es/e-Traffic3/data/camara-${id}.jpg`,
  toRow,
};
