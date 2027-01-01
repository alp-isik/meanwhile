// src/cameras/roads/czech-roads.json: the motorway and main road cameras of the Czech road office (ŘSD), for who looks up a town there. No
// license is written, see docs/sources.md.
//
// list.json: the "Camera" lists of https://api.dopravniinfo.cz/RoadData.ashx?road=<road>, one after the other in one list, for the roads
// D0 to D56 and 1 to 71. The map of https://dopravniinfo.gov.cz asks the same.
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const HOUR_MS = 3600 * 1000;
const COUNTRIES = {
  Německo: "Germany",
  Polsko: "Poland",
  Rakousko: "Austria",
  Slovensko: "Slovakia",
  Rakouska: "Austria",
};

const removeAccents = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// The list gives its places in meters on the map grid of the country, S-JTSK / Krovak (EPSG:5514). These are the numbers of its formula in
// the EPSG Guidance Note 7-2, and the names are the ones there.
const toRadians = (degrees) => (degrees * Math.PI) / 180;
const QUARTER = Math.PI / 4;
const AXIS = 6377397.155;
const E = 0.081696831215303;
const CENTER = toRadians(49.5);
const CONE_AXIS = toRadians(30 + 17 / 60 + 17.3031 / 3600);
const PARALLEL = toRadians(78.5);
const ORIGIN = toRadians(24 + 50 / 60);
const A = (AXIS * Math.sqrt(1 - E ** 2)) / (1 - (E * Math.sin(CENTER)) ** 2);
const B = Math.sqrt(1 + (E ** 2 * Math.cos(CENTER) ** 4) / (1 - E ** 2));
const bend = (latitude) => ((1 + E * Math.sin(latitude)) / (1 - E * Math.sin(latitude))) ** (E / 2);
const T0 =
  (Math.tan(QUARTER + Math.asin(Math.sin(CENTER) / B) / 2) * bend(CENTER) ** B) /
  Math.tan(QUARTER + CENTER / 2) ** B;
const R0 = (0.9999 * A) / Math.tan(PARALLEL);
// From the old datum of the grid to WGS 84, good to about 6 m.
const AXIS_WGS = 6378137;
const E2_WGS = 0.00669437999014;
const SHIFT = [589, 76, 480];

// The latitude and longitude of the old datum, in radians.
function readGrid(x, y) {
  const turn = Math.atan2(-x, -y) / Math.sin(PARALLEL);
  const cone =
    2 *
    (Math.atan(
      (R0 / Math.hypot(x, y)) ** (1 / Math.sin(PARALLEL)) * Math.tan(QUARTER + PARALLEL / 2),
    ) -
      QUARTER);
  const u = Math.asin(
    Math.cos(CONE_AXIS) * Math.sin(cone) - Math.sin(CONE_AXIS) * Math.cos(cone) * Math.cos(turn),
  );
  const v = Math.asin((Math.cos(cone) * Math.sin(turn)) / Math.cos(u));
  const start = (Math.tan(u / 2 + QUARTER) / T0) ** (1 / B);
  let latitude = u;
  // Each turn is nearer, and after five it moves by less than a millimeter.
  for (let i = 0; i < 5; i += 1) {
    latitude = 2 * (Math.atan(start * bend(latitude)) - QUARTER);
  }
  return [latitude, ORIGIN - v / B];
}

// The latitude and longitude of WGS 84, in degrees.
export function toDegrees(x, y) {
  const [latitude, longitude] = readGrid(x, y);
  const height = AXIS / Math.sqrt(1 - (E * Math.sin(latitude)) ** 2);
  const east = height * Math.cos(latitude) * Math.cos(longitude) + SHIFT[0];
  const north = height * Math.cos(latitude) * Math.sin(longitude) + SHIFT[1];
  const up = height * (1 - E ** 2) * Math.sin(latitude) + SHIFT[2];
  const flat = Math.hypot(east, north);
  let found = Math.atan2(up, flat * (1 - E2_WGS));
  for (let i = 0; i < 5; i += 1) {
    const curve = AXIS_WGS / Math.sqrt(1 - E2_WGS * Math.sin(found) ** 2);
    found = Math.atan2(up + E2_WGS * curve * Math.sin(found), flat);
  }
  return [found, Math.atan2(north, east)].map((angle) =>
    Number(((angle * 180) / Math.PI).toFixed(4)),
  );
}

// Every camera of the list was looked at by day.
const BAD_VIEWS = new Set([
  // Number plates that can be read, and homes from near.
  "2654",
  "2658",
  "2686",
  "2997",
  "3626",
  "3633",
  "3634",
  // Stripes, a covered lens or a blind one, each time.
  "2008",
  "2582",
  "2919",
  "3099",
  "4041",
  "4737",
  // Colors that measure how wet the asphalt is, and a camera that hangs down.
  "3977",
  "4055",
  "4170",
  "4201",
  "4302",
  // The same picture as 4381.
  "4495",
]);

const readTime = ({ DataStamp }) => (DataStamp ? Date.parse(DataStamp.replace(" ", "T")) : 0);

const ROAD = /^\s*((D\d+)|[I1]{1,3}\/?0?(\d+)\w*)\s+(\d+(?:[.,]\d+)?)/;
function readRoad({ Title }) {
  const [, , motorway, number, km] = ROAD.exec(Title) ?? [];
  return { motorway, number, km: km?.replace(",", ".") };
}

// "D1 282,5 km" is "D1, km 282.5", and "I/35 184,1 km" or "I35 184,1" is "Road 35, km 184.1". A street in Prague keeps its name.
function nameRoad(camera) {
  const { motorway, number, km } = readRoad(camera);
  if (km) {
    return `${motorway ?? `Road ${number}`}, km ${km}`;
  }
  const { Title, RoadNumber } = camera;
  const [, main] = /^(?:I{1,2}\/)?(\d+)/.exec(RoadNumber ?? "") ?? [];
  if (/^\s*[\d.,]+\s*km/.test(Title)) {
    return main ? `Road ${main}` : "Main road";
  }
  return Title.replace(/\s+/g, " ").trim();
}

// Only the ways that are written well: the list also has "PLZEN" and "Plzen" for "Plzeň", and "P" and "tunel vlevo".
const WAYS = new Map(
  [
    ...["Brno", "Praha", "Ostrava", "Cheb", "Sokolov", "Karlovy Vary", "Chomutov", "Trutnov"],
    ...[
      "Olomouc",
      "Mohelnice",
      "Liberec",
      "Mikulov",
      "Otrokovice",
      "Pardubice",
      "Votice",
      "Turnov",
    ],
    ...["Strakonice", "Teplice", "Altenberg", "Opava", "Most", "Lovosice", "Chrudim", "Klatovy"],
    ...[
      "Svitavy",
      "Ostrov",
      "Louny",
      "Hranice",
      "Nymburk",
      "Znojmo",
      "Krnov",
      "Fulnek",
      "Bratislava",
    ],
    ...["Plzeň", "Kroměříž", "Břeclav", "České Budějovice", "Příbram", "Český Těšín", "Jeseník"],
    ...["Uherské Hradiště", "Přelouč", "Šumperk", "Český Brod", "Jablonec", "Jičín", "Jaroměř"],
    ...[
      "Havlíčkův Brod",
      "Jindřichův Hradec",
      "Hradec Králové",
      "Písek",
      "Frýdek-Místek",
      "Třinec",
    ],
    ...["Nový Jičín", "Mladá Boleslav", "Žďárek", "Neratovice", "Tanvald", "Jáchymov"],
  ].map((town) => [removeAccents(town), town]),
);
for (const [way, country] of Object.entries(COUNTRIES)) {
  WAYS.set(removeAccents(way), country);
}
function nameWay({ Viewport }) {
  const way = WAYS.get(removeAccents((Viewport ?? "").trim()));
  return way ? `, towards ${way}` : "";
}

function toRow(camera) {
  const [latitude, longitude] = toDegrees(camera.X, camera.Y);
  return [
    camera.Id,
    nameTown({ latitude, longitude }) ?? "Czechia",
    nameRoad(camera) + nameWay(camera),
    latitude,
    longitude,
  ];
}

// The time of the newest picture says when the list was read. A camera that is down keeps its old time and sends an empty picture.
function pickCameras(cameras) {
  const newest = Math.max(...cameras.map(readTime));
  return cameras.filter(
    (camera) =>
      !camera.Mobile &&
      camera.X &&
      !BAD_VIEWS.has(String(camera.Id)) &&
      newest - readTime(camera) < HOUR_MS,
  );
}

export default { read: (folder) => readList(folder, "list.json"), pickCameras, toRow };
