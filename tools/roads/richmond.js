// src/cameras/roads/richmond.json: the traffic cameras of the City of Richmond in British Columbia, next to the airport of Vancouver.
//
// OpenStreetMap has their places and addresses (the tag contact:webcam, ODbL). The folder holds index.json: { id, latitude, longitude },
// id as in the address of the picture: "vdd_no._5_cambie_wb".
import { toRowPlace } from "../road-look.js";
import { readList } from "../road-pictures.js";

const ROADS = {
  bridgeport: "Bridgeport Road",
  cambie: "Cambie Road",
  jacombs: "Jacombs Road",
  no_5: "No. 5 Road",
  sweden: "Sweden Way",
  viking: "Viking Way",
};
const WAYS = { nb: "northbound", sb: "southbound", eb: "eastbound", wb: "westbound" };

function toRow({ id, latitude, longitude }) {
  const [, side, main, way] = /^vdd_(.+)_([a-z]+)_([nsew]b)$/.exec(id.replace("no._5", "no_5"));
  const spot = `${ROADS[side]} at ${ROADS[main]}, ${WAYS[way]}`;
  return [id, "Richmond", spot, ...toRowPlace(latitude, longitude)];
}

export default { read: (folder) => readList(folder, "index.json"), toRow };
