// src/cameras/roads/roads-of-estonia.json: the road cameras of Transpordiamet, the transport office of Estonia.
//
// Its open data needs a key, but the list behind its public map does not. list.json: the answer of
// https://tarktee.ee/tarktee/rest/services/tram/road_cameras/MapServer/0/query?where=1%3D1&outFields=*&returnGeometry=true&outSR=4326&f=json
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const DAY_MS = 24 * 3600 * 1000;

// The names that are no place next to a road.
const SPOTS = {
  "Liivi laht": "The Gulf of Livonia",
  "Rohuneeme - Hundi ristmik": "Rohuneeme road, the crossing with Hundi road",
  "Rohuneeme - Sõpruse ristmik": "Rohuneeme road, the crossing with Sõpruse road",
  "Viimsi-Randvere - Rohuneeme ristmik": "Rohuneeme road, the crossing with the road to Randvere",
  "Keila Eha tn": "Eha street",
  "Keila Kesklinn": "The town center",
  "Keila Rõõmu kaubamaja": "The street at the store Rõõmu",
};
const nameSpot = (name) => SPOTS[name] ?? `The road at ${name.trim().replace(/ ?\d$/, "")}`;

const getTime = ({ attributes }) => attributes.image_time;

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  pickCameras(cameras) {
    const newest = Math.max(...cameras.map(getTime));
    return cameras.filter((camera) => newest - getTime(camera) < DAY_MS);
  },
  toRow({ attributes: { image_path: path, site_name: name }, geometry: { x, y } }) {
    const place = { latitude: Number(y.toFixed(4)), longitude: Number(x.toFixed(4)) };
    const town = nameTown(place) ?? name.trim();
    return [path.split("/")[0], town, nameSpot(name), ...Object.values(place)];
  },
};
