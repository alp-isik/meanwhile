// src/cameras/roads/haute-loire.json: the road cameras of the department Haute-Loire, on the high roads around Le Puy.
// list.json: see french-list.js, from www.inforoute43.fr.
import { nameTown } from "../road-rows.js";
import { readFrenchList } from "./french-list.js";

// "TANLAS/tanlas".
const getId = ({ folder, file }) => `${folder}/${file.replace(/\.jpg$/, "")}`;

// "LES GRANGES RD 40  (Département de la Haute-Loire) altitude 1120 m" gives "Les Granges, RD 40, 1120 m high".
function nameSpot(title) {
  const [, meters] = /alt(?:itude)?\.? ?(\d+) ?m/i.exec(title) ?? [];
  const [, road] = /\bRD ?(\d+)/.exec(title) ?? [];
  const place = title
    .split(/ -? *(?:\(|RD ?\d)/)[0]
    .replace(/\p{Lu}{2,}(?!\p{Ll})/gu, (word) => word[0] + word.slice(1).toLowerCase())
    .replace(/[ -]+$/, "");
  return [place, road && `RD ${road}`, meters && `${meters} m high`].filter(Boolean).join(", ");
}

export default {
  read: readFrenchList,
  isNight: true,
  getId,
  getAddress: (camera) => `https://www.inforoute43.fr/webcams/${getId(camera)}.jpg`,
  toRow: (camera) => {
    const { title, latitude, longitude } = camera;
    return [
      getId(camera),
      nameTown({ latitude, longitude }) ?? nameSpot(title).split(", ")[0],
      nameSpot(title),
      latitude,
      longitude,
    ];
  },
};
