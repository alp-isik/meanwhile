// src/cameras/roads/peru.json: the cameras that watch the volcanoes of Peru, of the Instituto Geofísico del Perú. No license is written.
//
// volcanoes.json: { data: [...] } with the answer of https://cenvul.igp.gob.pe/api/volcanos/21 for each number of
//   https://cenvul.igp.gob.pe/api/volcanos/status, the lists behind the map of https://cenvul.igp.gob.pe
import { readList } from "../road-pictures.js";

const PICTURE = /\/ltImages\/(\w+)\.jpg/;
// The place of the camera, where its pictures tell it. The others stand at the volcano that they look at.
const PLACES = {
  Chachani: [-16.4253, -71.5848],
  Coropuna: [-15.7893, -72.6731],
  Sabancaya03: [-15.6715, -71.8597],
  Sabancaya05: [-15.7447, -71.8524],
  Sarasara: [-15.3048, -73.3617],
  Ticsani: [-16.8235, -70.6329],
  Ubinas04: [-16.3683, -71.2838],
  Yucamane: [-17.3058, -70.2417],
};
const SIDES = {
  Norte: "north",
  Noreste: "northeast",
  Noroeste: "northwest",
  Este: "east",
  Sur: "south",
  Sureste: "southeast",
  Suroeste: "southwest",
  Oeste: "west",
};

// The links to the pictures stand at many depths of an answer.
function findCameras(part) {
  if (part === null || typeof part !== "object") {
    return [];
  }
  const own = PICTURE.test(part.link) ? [part] : [];
  return [...own, ...Object.values(part).flatMap(findCameras)];
}

// "Sector Suroeste" gives "The volcano from the southwest".
function nameSpot(title) {
  const side = SIDES[title.replace("Sector ", "")];
  return side ? `The volcano from the ${side}` : title;
}

export default {
  read: async (folder) =>
    (await readList(folder, "volcanoes.json")).data.flatMap(({ attributes }) =>
      findCameras(attributes).map(({ title, link }) => {
        const [, id] = PICTURE.exec(link);
        const [latitude, longitude] = PLACES[id] ?? [attributes.latitud, attributes.longitud];
        return { id, name: attributes.name, title, latitude, longitude };
      }),
    ),
  isNight: true,
  getId: ({ id }) => id,
  getAddress: ({ id }) => `https://ide.igp.gob.pe/ltImages/${id}.jpg`,
  toRow: ({ id, name, title, latitude, longitude }) => [
    id,
    name,
    nameSpot(title),
    latitude,
    longitude,
  ],
};
