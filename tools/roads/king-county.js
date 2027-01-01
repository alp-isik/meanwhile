// src/cameras/roads/king-county.json: the road cameras of King County around Seattle, for who looks up their own town.
//
// list.json, from the map office of the county:
//   https://services.arcgis.com/Ej0PsM5Aw677QF1W/arcgis/rest/services/TRAFFICCAMERA_POINT_2029/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson&resultRecordCount=1000
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { bySharp, readList } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// "Experiencing Technical Difficulties", of the county and of Sammamish.
const CARDS_BYTES = [12154, 11565];
// Only black.
const BLACK_BRIGHT = 25;

const getId = ({ properties }) => properties.ImageURL.split("id=")[1].trim();

function toRow(camera) {
  const [longitude, latitude] = camera.geometry.coordinates.map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  const spot = toPlainWords(
    camera.properties.Location.replace(/ \([^)]*\)$/, "")
      .replace(/ & /g, " and ")
      .replace(/[A-Z]{3,}/g, (word) => word[0] + word.slice(1).toLowerCase()),
  );
  return [getId(camera), nameTown({ latitude, longitude }), spot, latitude, longitude];
}

export default {
  read: async (folder) =>
    (await readList(folder, "list.json")).features.filter(
      ({ properties: { ImageURL, CurrentStatus } }) =>
        /kingcounty.*id=/.test(ImageURL) && CurrentStatus === "Active",
    ),
  isCard: ({ bytes, bright }) => CARDS_BYTES.includes(bytes) || bright < BLACK_BRIGHT,
  getId,
  getAddress: (camera) => getRoadPictures("king-county", [getId(camera)]).fullPicture,
  compare: bySharp,
  toRow,
};
