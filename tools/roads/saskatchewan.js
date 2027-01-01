// src/cameras/roads/saskatchewan.json: the road cameras of the Highway Hotline of Saskatchewan, and the airfields of its north.
//
// list.json, the copy of its list that Esri Canada renews:
//   https://services.arcgis.com/wjcPoefzjpzCgffS/arcgis/rest/services/Saskatchewan_Highway_Hotline/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson
import { readList } from "../road-pictures.js";

// "No live camera feed at this time".
const CARD_WIDTH = 540;

const AIRPORT = / Airport$/;

const getAddress = ({ properties }) => properties.Url;
const getId = (camera) => getAddress(camera).split("/").pop();

// "Hwy 16 @ Clavet" is the highway 16 at Clavet, and the airports of the north have a view of the field, not of a road.
function toRow(camera) {
  const [longitude, latitude] = camera.geometry.coordinates.map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  const words = camera.properties.Name.trim();
  const [road, place = words] = words.split(/ ?@ ?/);
  const town = place.replace(AIRPORT, "");
  const spot = AIRPORT.test(place) ? "The airport" : road.replace(/^H(igh)?wa?y /, "Highway ");
  return [getId(camera), town, spot, latitude, longitude];
}

export default {
  read: async (folder) =>
    (await readList(folder, "list.json")).features.filter(
      ({ properties }) => properties.Status === "Enabled",
    ),
  isCard: ({ width }) => width === CARD_WIDTH,
  getId,
  getAddress,
  toRow,
};
