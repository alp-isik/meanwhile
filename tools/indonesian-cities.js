// What the lists of the cities of Indonesia share: tools/roads/semarang.js, banjarmasin.js, mataram.js, tasikmalaya.js and java.js. The cameras are only live
// videos. videos.json says which ones play: the first run writes addresses.json, and says how to make it.
import { getRoadPictures } from "../src/cameras/roads/roads.js";
import { readLiveVideos } from "./road-pictures.js";

const toDegrees = (words) => Number(Number(words).toFixed(5));

// name: the name of its list. readCameras(folder): its cameras as { id, latitude, longitude }. spots: { id: its street in English }, or { id: [town, street] } for a
// source of many towns. A camera with no words there stays out: it did not play, or shows the same as another one.
export function makeCity({ name, town, readCameras, spots }) {
  return {
    async read(folder) {
      const cameras = await readCameras(folder);
      const addresses = cameras.map(({ id }) => [id, getRoadPictures(name, [id]).video]);
      const live = await readLiveVideos(folder, Object.fromEntries(addresses));
      return cameras.filter(({ id }) => live[id] && spots[id]);
    },
    toRow({ id, latitude, longitude }) {
      const [place, spot] = town ? [town, spots[id]] : spots[id];
      return [id, place, spot, toDegrees(latitude), toDegrees(longitude)];
    },
  };
}
