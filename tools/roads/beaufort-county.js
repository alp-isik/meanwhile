// src/cameras/roads/beaufort-county.json: the traffic cameras of Beaufort County in South Carolina, with the bridges to Hilton Head
// Island, for who looks up the sea islands there. No license is written.
//
// list.json: https://services.arcgis.com/mbPLXL6SDfBjrAmS/arcgis/rest/services/traffic_cameras/FeatureServer/0/query
//   ?where=1%3D1&outFields=cameraDesc,imageURL,Lat,Lon,public_,display&f=json, the list behind the map of
//   https://apps.beaufortcountysc.gov/traffic-cameras/
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readList } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// Their pictures are from August and September.
const DEAD_CAMERAS = ["jpeg54", "jpeg76"];

const getId = ({ attributes }) => attributes.imageURL.replace(/\.jpg$/, "");

function toRow({ attributes }) {
  const [latitude, longitude] = [attributes.Lat, attributes.Lon].map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  const spot = attributes.cameraDesc
    .replace(/ ?\/ ?/, " at ")
    .replace(/\bHwy\b/g, "Highway")
    .replace(/\bGtwy\b/, "Gateway")
    .replace(/\bCir\b/, "Circle");
  return [
    getId({ attributes }),
    // The one camera without a town near it stands in the next county.
    nameTown({ latitude, longitude })?.replace(/^Hilton Head$/, "Hilton Head Island") ?? "Hampton",
    toPlainWords(spot),
    latitude,
    longitude,
  ];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  pickCameras: (cameras) =>
    cameras.filter(({ attributes }) => attributes.public_ === 1 && attributes.display === 1),
  isNight: true,
  getId,
  pickViews: (cameras) => cameras.filter((camera) => !DEAD_CAMERAS.includes(getId(camera))),
  getAddress: (camera) => getRoadPictures("beaufort-county", [getId(camera)]).fullPicture,
  toRow,
};
