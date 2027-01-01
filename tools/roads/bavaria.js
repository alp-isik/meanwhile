// src/cameras/roads/bavaria.json: the cameras along the federal and state roads of Bavaria, for who looks up their own town.
// list.json: see bavarian-list.js.
import { nameTown } from "../road-rows.js";
import { getAddress, readBavarianList, toPlace, translate } from "./bavarian-list.js";

// "Derzeit kein Bild verfügbar", always the same file.
const CARD_BYTES = 7811;
const START = "bi/jpg/";
const WAYS = {
  Norden: "north",
  Nordosten: "northeast",
  Osten: "east",
  Südosten: "southeast",
  Süden: "south",
  Südwesten: "southwest",
  Westen: "west",
  Nordwesten: "northwest",
};

const getId = ({ url }) => url.slice(START.length).replace(/\.jpg$/, "");

// "Buchloe (Norden)" gives "Buchloe", and "Südosten" gives "southeast".
const nameWay = (direction) => WAYS[direction] ?? translate(direction.replace(/ \([^)]*\)$/, ""));

function toRow(camera) {
  const { latitude, longitude } = toPlace(camera);
  const spot = `${translate(camera.route)}, looking to ${nameWay(camera.direction)}`;
  return [getId(camera), nameTown({ latitude, longitude }), spot, latitude, longitude];
}

export default {
  read: readBavarianList,
  pickCameras: (cameras) => cameras.filter(({ url }) => url.startsWith(START)),
  isNight: true,
  isCard: ({ bytes }) => bytes === CARD_BYTES,
  getId,
  getAddress,
  toRow,
};
