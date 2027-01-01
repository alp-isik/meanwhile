// src/cameras/roads/croatian-roads.json: the motorways of Croatia, its borders, ferries and bridges.
//
// list.json: a line for each camera in the groups of https://www.hak.hr/info/kamere/, such as /info/kamere/grupa/A1 and /grupa/TP:
// { id, group, kind, name }. The map of the car club knows the places too, but its data asks for a token.
import { readList } from "../road-pictures.js";
import { CROATIAN_PLACES } from "./croatian-places.js";

// The letters that stand next to a camera.
const KINDS = {
  AC: "motorway",
  CV: "junction",
  GP: "border crossing",
  LK: "harbor",
  MJ: "street",
  MT: "bridge",
  NC: "toll plaza",
  OD: "rest area",
  PZ: "business park",
  SG: "border",
  TL: "ferry harbor",
  TP: "ferry pier",
  TU: "tunnel entrance",
  VT: "viaduct",
};
// Such as "A1", next to the borders and ferries that have no road in the list.
const ROAD = /^[AD]\d+$/;

const findPlace = ({ group, name }) => CROATIAN_PLACES[`${group} ${name}`] ?? CROATIAN_PLACES[name];

// "Pelješki most (0 m)" gives ["Pelješki most", "0 m"], and "Zagreb - Avenija Dubrovnik" its street. The cameras of the car club of Bosnia and Herzegovina have its name there.
const splitName = (name) => /^([^(]+?)(?: (?:- |\()([^()]+)\)?)?$/.exec(name).slice(1);
const isOfBosnia = (note) => note?.endsWith("BIHAMK");

function nameSpot({ group, kind }, note) {
  const spot = isOfBosnia(note)
    ? `${KINDS[kind]}, from the car club BIHAMK`
    : KINDS[kind] + (note ? ` (${note})` : "");
  return ROAD.test(group) ? `${group}, ${spot}` : spot[0].toUpperCase() + spot.slice(1);
}

function toRow(camera) {
  const [name, note] = splitName(camera.name);
  return [`${camera.id}`, name, nameSpot(camera, note), ...findPlace(camera)];
}

export default {
  read: (folder) => readList(folder, "list.json"),
  // Three on the roads of the state have no known place.
  pickCameras: (cameras) => cameras.filter(findPlace),
  isNight: true,
  getId: ({ id }) => `${id}`,
  getAddress: ({ id }) => `https://www.hak.hr/info/kamere/${id}.jpg`,
  toRow,
};
