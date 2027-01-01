// src/cameras/roads/england.json: the motorways and the large roads of England, from National Highways. The open index Argus names the cameras
// and their places.
//
// The folder holds index.json: its cameras "opencctv_trafficengland" as { name, latitude, longitude }, only the ones that sent a picture of the
// road. The name holds the number of the picture, as in "M6 06192 J13-J12".
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const NAME = /^(.+?) (\d{5}) +(.+)$/;
const JUNCTIONS = /^J([\dA-Z]+)(?: ?- ?J?([\dA-Z]+))?$/;

// The numbers of the cameras in each tunnel, from its first to its last one.
const TUNNELS = [
  ["Hatfield Tunnel", 50623, 50644],
  ["Holmesdale Tunnel", 50715, 50720],
  ["Bell Common Tunnel", 50729, 50734],
  ["Holmesdale Tunnel", 55481, 55483],
];

// "J13-J12" is between two junctions, and "A247-A3100" between two other roads.
function nameStretch(words) {
  const [, first, second] = JUNCTIONS.exec(words) ?? [];
  if (second) {
    return `junction ${first} to ${second}`;
  }
  return first ? `junction ${first}` : words.replace(/ ?- ?/g, " to ");
}

function toRow({ name, latitude, longitude }) {
  const [, road, id, stretch] = NAME.exec(name);
  const town = nameTown({ latitude, longitude }) ?? road;
  const [tunnel] = TUNNELS.find(([, first, last]) => id >= first && id <= last) ?? [];
  const spot = [road, tunnel, nameStretch(stretch.trim())].filter(Boolean).join(", ");
  return [id, town, spot, latitude, longitude];
}

export default { read: (folder) => readList(folder, "index.json"), toRow };
