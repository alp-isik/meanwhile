// src/cameras/roads/andorra.json: the road cameras of the government of Andorra, from the border of Spain to that of France.
//
// list.json: https://app.mobilitat.ad/api/v1/cameras, the list behind https://www.mobilitat.ad
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const getAddress = ({ url_gif: address }) => address.replace(/\?.*$/, "");
const getId = (camera) => /([^/]+)\.gif$/.exec(getAddress(camera))[1];

// "CG2 / PK 32+052 (Pas de la Casa Sud) / 2.089 metres" gives "CG2, km 32.1, Pas de la Casa Sud".
const nameSpot = (title) =>
  title
    .replace(/ ?\/? ?[\d.]+ metres$/, "")
    .replace(/ ?\/? ?pk (\d+) ?\+ ?(\d+)/i, (_, km, meters) => {
      return `, km ${Number(`${km}.${meters}`).toFixed(1)}`;
    })
    .replace(/ ?\((.+)\)$/, ", $1");

function toRow(camera) {
  const [latitude, longitude] = [camera.lat, camera.lng].map((degrees) =>
    Number(Number(degrees).toFixed(5)),
  );
  const town = nameTown({ latitude, longitude });
  return [getId(camera), town, nameSpot(camera.title.trim()), latitude, longitude];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).result,
  isNight: true,
  getId,
  getAddress,
  toRow,
};
