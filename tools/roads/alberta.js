// src/cameras/roads/alberta.json: the road cameras of 511 Alberta, for who looks up their own town. Its terms allow non-commercial use.
//
// list.json: https://services.arcgis.com/wjcPoefzjpzCgffS/arcgis/rest/services/Alberta511/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson, the open copy of the list of https://511.alberta.ca
import { readList } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// The squares and car parks of Banff show people from near.
const NO_ROADS = /Banff Train Station|Banff Ave|Parking Lot/i;
const WAYS = {
  N: "north",
  NE: "northeast",
  E: "east",
  SE: "southeast",
  S: "south",
  SW: "southwest",
  W: "west",
  NW: "northwest",
};
const WAY = new RegExp(`^(${[...Object.keys(WAYS), ...Object.values(WAYS)].join("|")})$`, "i");

// "SE" and "Southeast" give "looking southeast". Many texts hold something else, such as the number of the camera.
function nameWay(text) {
  const way = WAY.exec(text?.trim() ?? "")?.[1];
  return way && `looking ${WAYS[way.toUpperCase()] ?? way.toLowerCase()}`;
}

// "AB-ITS_RTC-027_013:06_km:52.520_BRIGHTVIEW" gives "Highway 13, Brightview".
function nameRoad(location) {
  const [, road, place] = /^AB-ITS_RTC-\d+_0*(\d+\w?):.*_([A-Z ]+)$/.exec(location) ?? [];
  if (road) {
    return `Highway ${road}, ${place[0]}${place.slice(1).toLowerCase()}`;
  }
  return toPlainWords(
    location
      .replace(/^ESS_AB_201-\d+ STONEYTR /, "Stoney Trail, ")
      .replace(/^TCH /, "Trans-Canada Highway, ")
      .replace(/\bHwy\b/g, "Highway")
      .replace(/^(Highway \d+\w?): /, "$1, ")
      .replace(/\.$/, ""),
  );
}

const getId = ({ properties }) => String(properties.Id);

function toRow({ geometry, properties }) {
  const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const spot = [nameRoad(properties.Location), nameWay(properties.Description)];
  return [
    getId({ properties }),
    nameTown({ latitude, longitude }) ?? "Alberta",
    spot.filter(Boolean).join(", "),
    latitude,
    longitude,
  ];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  pickCameras: (cameras) =>
    cameras.filter(
      ({ properties }) => properties.Status === "Enabled" && !NO_ROADS.test(properties.Location),
    ),
  isNight: true,
  // "No live camera feed at this time".
  isCard: ({ width }) => width === 540,
  getId,
  getAddress: ({ properties }) => properties.Url,
  toRow,
  // The city of Calgary has a list of its own, with the same cameras under other numbers.
  otherList: "calgary",
};
