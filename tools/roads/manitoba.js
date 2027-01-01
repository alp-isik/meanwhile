// src/cameras/roads/manitoba.json: the highway cameras of Manitoba 511, for who looks up their own town. No license is written.
//
// list.json: https://services.arcgis.com/wjcPoefzjpzCgffS/arcgis/rest/services/Manitoba_511/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson, the open copy of the list of https://www.manitoba511.ca
import { readList } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// Ice on the lens.
const BAD_VIEWS = ["7", "32"];

// The number of the picture: for a new camera it is not the number in the list.
const getId = ({ properties }) => properties.Url.split("/").pop();

function toRow({ geometry, properties }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const spot = toPlainWords(
    properties.Name.replace(/\b(Hwy|PTH)\b/g, "Highway")
      .replace(/ & Jct /, " at ")
      .replace(/ & /, " at "),
  );
  return [
    getId({ properties }),
    nameTown({ latitude, longitude }) ?? "Manitoba",
    spot,
    latitude,
    longitude,
  ];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  pickCameras: (cameras) => cameras.filter(({ properties }) => properties.Status === "Enabled"),
  isNight: true,
  // "No live camera feed at this time".
  isCard: ({ width }) => width === 540,
  getId,
  getAddress: ({ properties }) => properties.Url,
  pickViews: (cameras) => cameras.filter((camera) => !BAD_VIEWS.includes(getId(camera))),
  toRow,
};
