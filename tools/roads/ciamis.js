// src/cameras/roads/ciamis.json: the junctions of Ciamis on Java, from the traffic control of the regency.
//
// page.html: https://atcs.ciamiskab.go.id/ holds the list of its cameras, with names and no degrees.
import { makeCity } from "../indonesian-cities.js";
import { readText } from "../road-pictures.js";

const CAMERAS_OF_PAGE = /streams\/(\w+)\.m3u8"[\s\S]*?<h\d[^>]*>\s*([^<]*?)\s*</g;

// The junctions with their names on OpenStreetMap. Pusaka is the one between Ramona and Graha on the same street.
const JUNCTIONS = {
  Lokasana: [-7.3275, 108.346],
  Tonjong: [-7.326, 108.347],
  Ramona: [-7.327, 108.354],
  Pusaka: [-7.3265, 108.357],
  Graha: [-7.326, 108.359],
  Kodim: [-7.326, 108.368],
  "Pasar Ciamis": [-7.332, 108.359],
  "Rumah Sakit": [-7.334, 108.359],
  Cirahong: [-7.334, 108.321],
  Pahlawan: [-7.323, 108.313],
};
const ENGLISH = {
  "Pasar Ciamis": "Junction at the market",
  "Rumah Sakit": "Junction at the hospital",
  "Alun Alun": "the town square",
  Stasiun: "the station",
  Tasik: "Tasikmalaya",
};
const NAME = /^(?:Simpang|SP\.) (.*?)(?: Arah (.*))?$/;

function nameSpot(name) {
  const [, junction, way] = NAME.exec(name);
  const spot = ENGLISH[junction] ?? `${junction} junction`;
  // "Alun alun" and "Alun Alun".
  const goal = way?.replace("alun", "Alun");
  return goal ? `${spot}, to ${ENGLISH[goal] ?? goal}` : spot;
}

const spots = {};

async function readCameras(folder) {
  const cameras = [...(await readText(folder, "page.html")).matchAll(CAMERAS_OF_PAGE)];
  return cameras.map(([, id, name]) => {
    const [latitude, longitude] = JUNCTIONS[NAME.exec(name)[1]];
    spots[id] = nameSpot(name);
    return { id, latitude, longitude };
  });
}

export default makeCity({ name: "ciamis", town: "Ciamis", readCameras, spots });
