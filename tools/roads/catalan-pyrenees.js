// src/cameras/roads/catalan-pyrenees.json: the cameras of the ski mountains of the railway of Catalonia, FGC (CC BY 4.0).
//
// list.json: https://dadesobertes.fgc.cat/api/explore/v2.1/catalog/datasets/webcams-actives-tim/exports/json
import { readList } from "../road-pictures.js";

const PICTURE = /^https:\/\/media\.turismefgc\.cat\/([\w/-]+)\.jpg$/;
// The rest of the list belongs to others (TV3, Roundshot), looks at children who play, or stands still.
const SPOTS = {
  "lamolina/comella": "the slopes of Comella",
  "lamolina/plcomercial": "the slope Pista Llarga",
  "lamolina/telecabinasup": "the Cadí mountains from the cable car",
  "lamolina/torrent": "the slopes of Torrent Negre",
  "portaine/port-aine-hd": "the snow at 2,000 m",
  "espot/espot-esqui-hd": "the snow at 2,000 m",
};
// The list has a place in Madrid for it. This is the one of the 360 degree camera beside it.
const PLACES = { "lamolina/torrent": { lat: 42.321, lon: 1.9414 } };

export default {
  read: async (folder) =>
    (await readList(folder, "list.json"))
      .map((camera) => ({ ...camera, id: PICTURE.exec(camera.url)?.[1] }))
      .filter(({ id }) => id in SPOTS),
  toRow: ({ id, name_bu: mountain, coordenadas }) => {
    const { lat, lon } = PLACES[id] ?? coordenadas;
    return [id, mountain, SPOTS[id], Number(lat.toFixed(4)), Number(lon.toFixed(4))];
  },
};
