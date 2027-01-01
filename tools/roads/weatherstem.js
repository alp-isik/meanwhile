// src/cameras/roads/weatherstem.json: the weather stations of WeatherSTEM on universities, stadiums, fire stations and piers, most in Florida.
//
// index.json: its cameras in the open index Argus (https://github.com/GoSlowPoke168/Argus, MIT), as { id, name, latitude, longitude }, with
// the number of our row. Only the ones that answered with a picture of that hour. Out: the grounds of schools and sports fields of children.
import { toRowPlace } from "../road-look.js";
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";
import { findZone } from "../webcam-zone.js";

// The counties with the time of Chicago whose nearest big town has the time of New York. The north of Gulf County in Florida too.
const CENTRAL = /^(adair|bay|jackson|lee-al|montgomery-al|okaloosa|walton|washington)\//;
const isCentral = (id, latitude) =>
  CENTRAL.test(id) || (id.startsWith("gulf/") && latitude > 29.95);

const WORDS = [
  // Every station has one that looks at the clouds over the land.
  [/ - Cloud Camera$/, ""],
  // Who runs the station: the severe weather network of Florida.
  [/\bFSWN /g, ""],
  [/^(\w+) County EM /, "$1 County, "],
  [/ Camera\b/, ""],
  [/\b(\w+) (Facing|View)$/, "$1"],
  [/\bFi$/, "Field"],
  [/ ?@ ?/g, " at "],
  [/^good/, "Good"],
  [/_/g, " "],
];

// "Lake Blue Ridge - Lake View" says the place twice, "Neptune Beach - Neptune Beach Northeast" too.
function nameSpot(name) {
  const [place, ...views] = WORDS.reduce((words, [short, long]) => words.replace(short, long), name)
    .replace(/\s+/g, " ")
    .trim()
    .split(" - ");
  const view = views.join(" - ").replace(`${place} `, "").trim();
  return view === "" || view === place ? place : `${place} - ${view}`;
}

function toRow({ id, name, ...place }) {
  const [latitude, longitude] = toRowPlace(place.latitude, place.longitude);
  const spot = nameSpot(name);
  const town = nameTown({ latitude, longitude }) ?? spot.split(" - ")[0];
  const zone = isCentral(id, latitude) ? "America/Chicago" : findZone({ latitude, longitude });
  return [id, town, spot, latitude, longitude, zone];
}

export default { read: (folder) => readList(folder, "index.json"), toRow };
