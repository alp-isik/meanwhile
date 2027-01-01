// src/cameras/roads/austrian-motorways.json: the cameras of ASFINAG along the motorways of Austria, that the road office of Bavaria
// shows too. list.json: see bavarian-list.js.
import { nameTown } from "../road-rows.js";
import { getAddress, readBavarianList, toPlace, translate } from "./bavarian-list.js";

// The two notices with a traffic cone: out of order, and in use by the office.
const CARD_BYTES = new Set([44634, 42696]);
const START = "asfinag/";
const OF_TYROL = "asfinag/LT_";
const PARKING = { "LKW-Stellplätze": "truck parking", "PKW-Stellplatz": "car parking" };
const NO_WAY = /^(variabel|Einfahrt|Ausfahrt)$/;

const getId = ({ url }) => url.slice(START.length);

function nameView(direction) {
  if (NO_WAY.test(direction)) {
    return [];
  }
  // Some have two ways in one: "Neue WeltKnoten Linz".
  const way = direction.replace(/^Neue Welt/, "").replace(/ ?[/] ?[DI]$/, "");
  return [PARKING[direction] ?? `looking to ${translate(way.replace(/^Auffahrt /, ""))}`];
}

function toRow(camera) {
  const { latitude, longitude } = toPlace(camera);
  const [road] = camera.road.split(" ");
  const parts = [
    road,
    camera.location.replace(",", "."),
    translate(camera.route),
    ...nameView(camera.direction),
  ];
  // High up at the passes no town is near.
  const name = nameTown({ latitude, longitude }) ?? camera.route.split(" ").at(-1);
  return [getId(camera), name, parts.join(", "), latitude, longitude];
}

export default {
  read: readBavarianList,
  pickCameras: (cameras) =>
    cameras.filter(({ url }) => url.startsWith(START) && !url.startsWith(OF_TYROL)),
  isNight: true,
  isCard: ({ bytes }) => CARD_BYTES.has(bytes),
  getId,
  getAddress,
  toRow,
};
