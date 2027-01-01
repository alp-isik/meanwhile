// src/cameras/roads/rhode-island.json: the road cameras in and around Providence, of the Rhode Island Department of Transportation, for
// who looks up their own town.
//
// list.html: https://www.dot.ri.gov/travel/cameras_metro.php, the page of all its cameras. It gives no coordinates.
import { readText } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// The picture, and the words below it.
const CAMERA =
  /src="\.\.\/img\/travel\/camimages\/([^"]+)\.jpg" id="[^"]*" alt="[^"]*"><\/a>([^<]*)/g;
// "95_33.6_S_CAM - Rt 10": the road, its mile and its side.
const ON_ROAD = /^(\d+)_([\d.]+)_/;
const ROAD_NAMES = { 6: "US 6", 10: "Route 10", 95: "I-95", 146: "Route 146", 195: "I-195" };

// Where a mile of each road is: [mile, latitude, longitude]. The exits come from the open list of the state,
// https://services2.arcgis.com/S8zZg9pg23JUEexQ/arcgis/rest/services/Exit_Ramps/FeatureServer/0
const MILES = {
  6: [
    [16.6, 41.8162, -71.4815],
    [18.4, 41.8172, -71.4542],
    [19.6, 41.8163, -71.4425],
    [20.4, 41.8199, -71.4345],
    [21.1, 41.8262, -71.4288],
  ],
  10: [
    [0.4, 41.7862, -71.4268],
    [1.4, 41.7945, -71.4395],
    [2.2, 41.8027, -71.4445],
    [3, 41.8105, -71.4415],
  ],
  95: [
    [33.6, 41.7842, -71.4234],
    [34, 41.7897, -71.4184],
    [35.2, 41.7997, -71.4042],
    [36.2, 41.812, -71.4068],
    [37, 41.8196, -71.4184],
    [37.4, 41.8251, -71.4189],
    [38, 41.8325, -71.4169],
    [38.8, 41.8425, -71.4109],
    [40, 41.8576, -71.4051],
    [40.6, 41.8665, -71.4022],
    [41.8, 41.8734, -71.3842],
    [42.4, 41.88, -71.3777],
    [43, 41.8868, -71.3786],
  ],
  146: [
    [0, 41.8325, -71.4169],
    [1.2, 41.8483, -71.4205],
    [2.8, 41.8695, -71.4305],
    [5.6, 41.9075, -71.4465],
  ],
  195: [
    [0.3, 41.8199, -71.4092],
    [1.3, 41.8187, -71.3937],
    [2, 41.8188, -71.3835],
    [3.3, 41.8118, -71.357],
    [4, 41.811, -71.3445],
  ],
};
// The cameras in the streets of the city.
const STREETS = {
  "Memorial Blvd @ Steeple St": [41.8273, -71.4102],
  "Memorial Blvd @ Francis St": [41.8272, -71.4139],
  "Promenade St @ Dean St": [41.8287, -71.4247],
  "North Main St @ Branch Ave": [41.8488, -71.4068],
};

function placeMile(road, mile) {
  const miles = MILES[road];
  const next = Math.max(
    1,
    miles.findIndex(([end]) => end >= mile),
  );
  const [from, to] = [miles[next - 1], miles[next]];
  const share = (mile - from[0]) / (to[0] - from[0]);
  return [1, 2].map((i) => from[i] + (to[i] - from[i]) * share);
}

const place = (id) => {
  const [, road, mile] = ON_ROAD.exec(id) ?? [];
  return road ? placeMile(road, Number(mile)) : STREETS[id];
};

function nameSpot(id, words) {
  const [, road] = ON_ROAD.exec(id) ?? [];
  const spot = words
    .replace("St.", "Street")
    .replace("MA State Line", "Massachusetts state line")
    .replace("Near Exit", "near exit")
    .replace("After Route", "after Route")
    .replace("Ave.", "Avenue")
    .replace(/ (?:Ave)$/, " Avenue");
  return toPlainWords(road ? `${ROAD_NAMES[road]}, ${spot}` : spot);
}

async function read(folder) {
  const page = await readText(folder, "list.html");
  return [...page.matchAll(CAMERA)].map(([, id, words]) => ({ id, words: words.trim() }));
}

function toRow({ id, words }) {
  const [latitude, longitude] = place(id).map((degrees) => Number(degrees.toFixed(4)));
  return [id, nameTown({ latitude, longitude }), nameSpot(id, words), latitude, longitude];
}

const getId = ({ id }) => id;
const getAddress = ({ id }) =>
  `https://www.dot.ri.gov/img/travel/camimages/${encodeURIComponent(id)}.jpg`;

export default { read, isNight: true, getId, getAddress, toRow };
