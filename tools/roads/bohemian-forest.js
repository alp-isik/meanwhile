// src/cameras/roads/bohemian-forest.json: villages, hills and lookout towers of the Bohemian Forest, Šumava in Czech. No roads.
//
// list.json:   https://webcam.sumava.eu/webcam.json, the list behind https://webcam.sumava.eu
// places.json: https://webcam.sumava.eu/earthplace.json, where they stand
import { readList } from "../road-pictures.js";

const WAYS = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
const nameWay = (degrees) => WAYS[Math.round(degrees / 45) % WAYS.length];

async function readCameras(folder) {
  const { webcam: cameras } = await readList(folder, "list.json");
  const { earthplace: places } = await readList(folder, "places.json");
  const byId = new Map(places.map((place) => [place.id, place]));
  return cameras.map((camera) => ({ ...camera, place: byId.get(camera.placeId) }));
}

// "Gut Feuerschwendt (D)" gives "Gut Feuerschwendt".
const dropCountry = (name) => name.replace(/ \([A-Z]+\)$/, "");

export default {
  read: readCameras,
  // One that never sent a picture has the time 0.
  pickCameras: (cameras) => cameras.filter(({ lastSnapshotSec }) => lastSnapshotSec > 0),
  isNight: true,
  getId: ({ dir }) => dir,
  getAddress: ({ dir }) => `https://camdata.sumava.eu/${dir}/1024/last.jpg`,
  toRow: ({ dir, azimut, place: { name, elevation, latitude, longitude } }) => [
    dir,
    dropCountry(name),
    `Bohemian Forest, ${elevation.toLocaleString("en")} m, looking ${nameWay(azimut)}`,
    Number(latitude.toFixed(5)),
    Number(longitude.toFixed(5)),
  ],
};
