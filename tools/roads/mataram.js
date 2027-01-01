// src/cameras/roads/mataram.json: the junctions of Mataram on Lombok, from the transport office of the city.
//
// list.json: the cameras that the script of https://cctv.mataramkota.go.id/ holds, as [{ id, name, lat, lng }]. id: the end of its iframeUrl.
import { makeCity } from "../indonesian-cities.js";
import { readList } from "../road-pictures.js";

const spots = {
  "sp4-sweta-ptz": "Sweta junction and its pillar",
  "sp3-sweta-ptz": "Sweta junction, south",
  "sp3-turide-ptz": "Turide junction",
  "sp4-rembiga-ptz": "Rembiga junction",
  "bundaran-pesawat-ptz": "Airplane Monument roundabout",
  "pelican-udayana-ptz": "Jalan Udayana",
  "sp4-bi-ptz": "Junction at Bank Indonesia",
  "sp4-walikota-ptz": "Junction at the mayor's office",
  "sp4-kamboja-ptz": "Kamboja junction",
  "sp4-amm-median-ptz": "AMM junction",
  "sp4-taman-ptz": "Taman junction",
  "sp4-pagesangan-ptz": "Pagesangan junction",
};

const readCameras = async (folder) =>
  (await readList(folder, "list.json")).map(({ id, lat, lng }) => ({
    id,
    latitude: lat,
    longitude: lng,
  }));

export default makeCity({ name: "mataram", town: "Mataram", readCameras, spots });
