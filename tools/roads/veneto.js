// src/cameras/roads/veneto.json: mountains, vineyards and canals of Veneto, the cameras of its environment agency ARPAV
// (CC BY 4.0: https://www.arpa.veneto.it/note-legali).
//
// list.json: https://api.arpa.veneto.it/REST/v1/meteo_webcam_list, the list of the map on
// https://www.arpa.veneto.it/dati-ambientali/dati-in-diretta/radar/webcam
import { readList } from "../road-pictures.js";

// The list holds hundreds of cameras of other owners too, and those have no place here. The others of the agency are out: they look at
// a plain field or a wall, or through a wet lens.
const PLACES = {
  bassanodelgrappa: ["Bassano del Grappa", "The canal and the orchards below the hills"],
  conegliano: ["Conegliano", "The town below the vineyards"],
  longarone: ["Longarone", "The mountains of the Piave valley"],
  stefanodicadore: ["Santo Stefano di Cadore", "The village and the river Piave in the Dolomites"],
  teolo: ["Teolo", "The Euganean Hills, behind the weather station"],
  tribano: ["Tribano", "The bend of a canal"],
  valledicadore: ["Valle di Cadore", "The village below the Dolomites"],
};

const getId = ({ link }) => /\/data-bollettini\/meteo\/webcam\/(\w+)\.jpg$/.exec(link)?.[1];

export default {
  read: async (folder) => (await readList(folder, "list.json")).data,
  pickCameras: (cameras) => cameras.filter((camera) => PLACES[getId(camera)]),
  getId,
  getAddress: ({ link }) => link,
  toRow(camera) {
    const id = getId(camera);
    return [id, ...PLACES[id], camera.lat, camera.lon];
  },
};
