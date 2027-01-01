// src/cameras/roads/roads-of-montana.json: the weather stations on the roads of Montana, for who looks up their own town.
//
// list.json: https://mt.cdn.iteris-atis.com/geojson/icons/metadata/icons.rwis.geojson, a layer of the map on https://www.511mt.net
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readList } from "../road-pictures.js";

const getId = ({ id }) => id;

// "North Elev 2015" looks north, and "MT-16 MP 29.5" is the road with its mile.
function nameSpot({ description, station }) {
  const road = station.description
    .trim()
    .replace(/^JCT /, "Junction ")
    .replace(/ *\bMP ([\d.]+)/, (all, mile) => `, mile ${Math.round(mile)}`);
  const side = /^(?:North|South)?(?:east|west)?/i.exec(description.trim())[0].toLowerCase();
  return side ? `${road}, looking ${side}` : road;
}

function toRow(camera) {
  const [longitude, latitude] = camera.spot.map((degrees) => Number(degrees.toFixed(4)));
  const place = camera.station.name.replace(/^US2 @/, "").trim();
  return [camera.id, place, nameSpot(camera), latitude, longitude];
}

export default {
  read: async (folder) =>
    (await readList(folder, "list.json")).features.flatMap(({ geometry, properties }) =>
      (properties.cameras ?? []).map((camera) => ({
        ...camera,
        station: properties,
        spot: geometry.coordinates,
      })),
    ),
  // The camera of the roadway looks down at the asphalt.
  pickCameras: (cameras) => cameras.filter(({ description }) => !/^road/i.test(description)),
  getId,
  getAddress: (camera) => getRoadPictures("roads-of-montana", [getId(camera)]).fullPicture,
  toRow,
};
