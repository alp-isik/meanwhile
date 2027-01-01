// src/cameras/roads/wales.json: the motorways and the large roads of Wales, from Traffic Wales. The open index Argus names the cameras, but its
// places are not real. So the place of a camera is the one of its junction in OpenStreetMap (highway=motorway_junction, by its number or its
// name), or the middle of the two junctions that its name says. That can be a kilometer or two off.
//
// The folder holds index.json: its cameras "opencctv_trafficwales" as { id, name, latitude, longitude }, only the ones that sent a picture of the
// road and whose junction is known. id: the name of the picture, such as "a470_8350".
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const SHORT_WORDS = [
  [/\bR\/bout\b/gi, "roundabout"],
  [/\bE\/B\b/g, "eastbound"],
  [/\bW\/B\b/g, "westbound"],
  [/\boff-?slip\b/gi, "exit"],
  [/\bon-?slip\b/gi, "entry"],
  [/ ?\((Eastbound|Westbound|Northbound|Southbound)\)$/, ", $1"],
  [/(?<=.)\b(East|West|North|South)bound\b/g, (word) => word.toLowerCase()],
];

// "Southbound" alone says no road, but the name of its picture does.
function nameSpot(id, name) {
  const words = SHORT_WORDS.reduce((text, [short, plain]) => text.replace(short, plain), name);
  const road = /^a\d+/.exec(id)?.[0].toUpperCase();
  return road && !words.includes(road) ? `${road}, ${words}` : words.replace(/^(A\d+) - /, "$1, ");
}

function toRow({ id, name, latitude, longitude }) {
  const spot = nameSpot(id, name);
  return [id, nameTown({ latitude, longitude }) ?? spot, spot, latitude, longitude];
}

export default { read: (folder) => readList(folder, "index.json"), toRow };
