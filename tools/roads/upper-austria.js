// src/cameras/roads/upper-austria.json: the cameras along the state roads of Upper Austria ("Quelle: Land Oberösterreich", free to use
// again with this source), for who looks up their own town or pass.
//
// list.json: https://utility.arcgis.com/usrsvcs/servers/596e2315fad741a7b83c81f58c1fdb88/rest/services/AON/aon_Layer/MapServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson, the list behind the map of https://www.land-oberoesterreich.gv.at/webcam.htm
// states.json: { "73/KAM1": "ok" }, the "camstate" header of https://webcam.ooe.gv.at/a/73/KAM1, for the cameras 1 to 4 of each station.
import { readList } from "../road-pictures.js";

const CAMERAS = [1, 2, 3, 4];
const BAD_VIEWS = new Set([
  // A lens that sees nothing.
  "38/KAM1",
  "42/KAM1",
  "58/KAM1",
  "59/KAM1",
  // They stand still since autumn, though their "camstate" is "ok". Only the date in the picture tells it.
  "11/KAM1",
  "31/KAM1",
  "43/KAM2",
  "50/KAM3",
  // The garden of a home.
  "503/KAM2",
]);

function toRow({ id, camera, properties, geometry }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const { STATIONSNAME, STRASSE, KM, KAM1_BLICKRICHTUNG } = properties;
  // "Linz, Westbahnbrücke/Bahnhof" has the town first. Two begin with the kind of their camera.
  const [town, ...part] = STATIONSNAME.replace(/^(AMS|Video) /, "")
    .split(",")
    .map((words) => words.trim());
  // The list tells only where the first camera looks.
  const view =
    camera === 1 && KAM1_BLICKRICHTUNG
      ? `looking to ${KAM1_BLICKRICHTUNG.trim()}`
      : `view ${camera}`;
  const road = `${STRASSE.trim()}, km ${Number(KM.replace(",", ".")).toFixed(1)}`;
  return [id, town, [road, ...part, view].join(", "), latitude, longitude];
}

export default {
  read: async (folder) => {
    const [{ features }, states] = await Promise.all([
      readList(folder, "list.json"),
      readList(folder, "states.json"),
    ]);
    return features
      .flatMap(({ properties, geometry }) =>
        CAMERAS.map((camera) => {
          const station = properties.STATIONSADRESSE;
          return { id: `${station}/KAM${camera}`, station, camera, properties, geometry };
        }),
      )
      .filter(({ id }) => states[id] === "ok");
  },
  pickCameras: (cameras) => cameras.filter(({ id }) => !BAD_VIEWS.has(id)),
  toRow,
};
