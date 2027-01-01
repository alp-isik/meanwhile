// src/cameras/roads/yukon.json: the highway cameras of 511 Yukon, for who looks up the far north of Canada. No license is written.
//
// list.json: https://services.arcgis.com/wjcPoefzjpzCgffS/arcgis/rest/services/Yukon511/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson, the open copy of the list of https://511yukon.ca
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// Ice on the lens.
const BAD_VIEWS = ["21", "22"];

const getId = ({ properties }) => String(properties.Id);

function toRow({ geometry, properties }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const place = (properties.Description ?? "").replace(/ - Alaska Hwy km/, ", km").trim();
  const road = properties.Roadway.trim()
    .replace(/\bHwy\b/, "Highway")
    .replace(/^([NS])\. ?/, (all, way) => (way === "N" ? "North " : "South "))
    .replace("/", " and ")
    .replace(/^Robert Campbell$/, "Robert Campbell Highway");
  return [
    getId({ properties }),
    nameTown({ latitude, longitude }) ?? "Yukon",
    ["", "N/A"].includes(place) ? road : `${road}, ${place}`,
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
