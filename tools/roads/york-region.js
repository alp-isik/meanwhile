// src/cameras/roads/york-region.json: the traffic cameras of York Region, north of Toronto (its Open Data Licence), for who looks up
// their own town.
//
// list.json: https://ww8.yorkmaps.ca/arcgis/rest/services/OpenData/Traffic/MapServer/0/query?where=1%3D1&outFields=*&outSR=4326&f=geojson
import { readList } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// "Image Unavailable" is as wide as a real picture, and always has the same size.
const CARD_BYTES = 20955;
// A pole right in front.
const BAD_VIEWS = ["35"];

const getId = ({ properties }) => /\/loc([\w-]+)\.jpg$/.exec(properties.photo)[1];

function toRow({ geometry, properties }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  return [
    getId({ properties }),
    nameTown({ latitude, longitude }) ?? "York Region",
    toPlainWords(properties.cameralocation),
    latitude,
    longitude,
  ];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  pickCameras: (cameras) =>
    cameras.filter(
      ({ geometry, properties }) => geometry && /\/loc[\w-]+\.jpg$/.test(properties.photo),
    ),
  isNight: true,
  isCard: ({ bytes }) => bytes === CARD_BYTES,
  getId,
  getAddress: ({ properties }) => properties.photo,
  pickViews: (cameras) => cameras.filter((camera) => !BAD_VIEWS.includes(getId(camera))),
  toRow,
  // Ontario shows some of the same crossings on its highways.
  otherList: "ontario",
};
