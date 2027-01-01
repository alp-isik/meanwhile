// src/cameras/roads/weather-stations-of-sweden.json: the weather stations at the roads of Sweden, each with a camera, from Skåne to Riksgränsen.
//
// Its own list needs a key, so index.json is made from two open copies, as { id, name, road, latitude, longitude }: the numbers, the names and
// the roads of the stations (https://github.com/bugmana/rcm-d0020e, JavaBackend/temp_stations.txt), and the names and places of the cameras in
// the open index Argus. The number of a station is in the address of its picture: 2407 gives RoadConditionCamera_VViS_2407_K1.
// index.json holds only the ones that answered with a picture of today.
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// Sweden gives these numbers to its European roads only.
const EUROPEAN_ROADS = new Set(["4", "6", "10", "12", "14", "16", "18", "20", "22", "45", "65"]);
const nameRoad = (road) => (EUROPEAN_ROADS.has(road) ? `E${road}` : `road ${road}`);

// Towns on the other side of the border, nearer than the next one in Sweden.
const TOWNS_ABROAD = new Set(["Halden", "Kolari", "Muonio", "Pello", "Ylitornio"]);

// "Svappavaara 2", "Solberg2", "Armsjön ny" (new) and "Mattmar K" are how the office tells its stations apart.
const SPELLING = {
  "Gbg-backen, övre": "Göteborgsbacken, övre",
  Skulebeget: "Skuleberget",
  Övertårneå: "Övertorneå",
};
const cleanName = (name) => SPELLING[name] ?? name.replace(/ ?\d$| (?:ny|[Kk])$/, "");

function toRow({ id, name, road, latitude, longitude }) {
  const place = {
    latitude: Number(latitude.toFixed(4)),
    longitude: Number(longitude.toFixed(4)),
  };
  const spot = cleanName(name);
  const town = nameTown(place);
  // Far from a town the station gives its name.
  const title = town === null || TOWNS_ABROAD.has(town) ? spot : town;
  return [id, title, `${nameRoad(road)}, ${spot}`, ...Object.values(place)];
}

export default { read: (folder) => readList(folder, "index.json"), toRow };
