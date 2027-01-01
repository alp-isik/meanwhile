// src/cameras/roads/south-tyrol.json: the mountains and valleys of South Tyrol, from the masts of its public broadcaster RAS. No roads.
//
// list.json: a line for each page of https://www.ras.bz.it/de/webcams/, { name, latitude, longitude, cameras: ["ant/cam1"] }. The place
// stands in the map of the page.
import { readList } from "../road-pictures.js";

// It shows only a blur, by day too. A picture that is blank at night says nothing: at Kronplatz and Tolpeit that is fog, and by day they
// have some of the best views. Each camera has a picture of every ten minutes of the day, such as ant/cam1/ant-cam1-1200.webp.
const BLURRED = "alm/cam2";

function readViews(places) {
  return places.flatMap(({ cameras, ...place }) =>
    cameras.map((id, index) => ({ ...place, id, number: cameras.length > 1 ? index + 1 : null })),
  );
}

export default {
  read: async (folder) => readViews(await readList(folder, "list.json")),
  isNight: true,
  pickViews: (cameras) => cameras.filter(({ id }) => id !== BLURRED),
  getId: ({ id }) => id,
  getAddress: ({ id }) => `https://www.ras.bz.it/fileadmin/Webcams/sorted/${id}/latest.webp`,
  toRow: ({ id, name, number, latitude, longitude }) => [
    id,
    name,
    number ? `South Tyrol, view ${number}` : "South Tyrol",
    latitude,
    longitude,
  ],
};
