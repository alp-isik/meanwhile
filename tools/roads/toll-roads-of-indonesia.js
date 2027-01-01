// src/cameras/roads/toll-roads-of-indonesia.json: the live videos of the toll roads of Indonesia, on Sumatra and Java.
//
// The toll road authority BPJT has the list of all companies, with places, inside its page https://bpjt.pu.go.id/cctv/. The folder holds
// index.json: the ones of that list that play, as { id, name, latitude, longitude, town }, each looked at by day.
// id: the server and the name of its stream, see src/cameras/roads/sources/asia.js.
//
// The places of the list were checked with the lines of the roads in OpenStreetMap: a kilometer of a road lies as far along its line as its
// number says. A dozen did not, such as km 57 and km 73 of the road to Dumai on one point: they stand where their number is on the line.
// Some places in the list have latitude and longitude the wrong way round, or no decimal point. The name and the kilometer in the picture count.
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const toRow = ({ id, name, latitude, longitude, town }) => [
  id,
  town ?? nameTown({ latitude, longitude }) ?? "Indonesia",
  name,
  latitude,
  longitude,
];

export default { read: (folder) => readList(folder, "index.json"), toRow };
