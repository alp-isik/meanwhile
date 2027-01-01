// src/cameras/roads/louisiana.json: the traffic cameras of the Louisiana road office, for who looks up their own town. The ones around
// Baton Rouge have a list of their own.
//
// list.json, from the state's office of homeland security, with the picture address of each one:
//   https://services1.arcgis.com/fXHQyq63u0UsTeSM/arcgis/rest/services/DOTD_Traffic_Cameras/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson&resultRecordCount=2000
// The list is from 2019. The numbers did not change: 107 of its 110 cameras around Baton Rouge stand within 500 metres of the same number in
// the list of that city from 2026.
import batonRouge from "../../src/cameras/roads/baton-rouge.json" with { type: "json" };
import { bySharp, readList } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// "Image currently unavailable" is as wide as a real picture, and always has the same size. The other notice is 540 wide.
const CARD_BYTES = 45270;
// A black or green picture, only noise, or the same picture as "95.C1--1".
const BAD_VIEWS = new Set([
  "162--1",
  "258--1",
  "259--1",
  "286--1",
  "311--1",
  "332--1",
  "95.C2--1",
  "95.C3--1",
  "95.C4--1",
]);

const WORDS = [
  [/\bMM (?=\d)/, "mile "],
  [/\bBC Spillway at\b/, "Bonnet Carré Spillway,"],
  [/\bBC Spillway(?= mile)/, "Bonnet Carré Spillway,"],
  [/\bMiss River Brdg\b\.?/, "Mississippi River Bridge"],
  [/\bBrdg\b/, "Bridge"],
  [/\bCCC\b/, "Crescent City Connection"],
  [/\bXWY\b/, "Expressway"],
  [/\bIntercoastal\b/, "Intracoastal"],
  [/\bO Neal\b/, "O'Neal"],
  [/\bLEE\b/, "Lee"],
  [/\b(LA|US)-?(?=\d)/g, "$1 "],
  [/(?<=\d)\(/, " ("],
  [/ \(\s*(\w[^)]*)\)/, " ($1)"],
  [/ at (?=[NESW] of )/, " "],
  // The sign that a camera stands on, and the number of a camera.
  [/ DMS$| #\d$/, ""],
];

// "https://ITSStreamingBR2.dotd.la.gov/public/shr-cam-030.streams/playlist.m3u8" gives "BR2/shr-cam-030".
const VIDEO =
  /^https:\/\/ITSStreaming(\w+)\.dotd\.la\.gov\/public\/([^/]+)\.streams\/playlist\.m3u8$/;
export const getLouisianaVideo = ({ properties }) =>
  VIDEO.exec(properties.VideoUrl)?.slice(1).join("/") ?? null;

const getAddress = ({ properties }) => properties.Url;
export const getLouisianaId = (camera) => getAddress(camera).split("/").pop();
const ofBatonRouge = new Set(batonRouge.map(([id]) => id));

export const nameSpotOfLouisiana = (name) =>
  toPlainWords(WORDS.reduce((words, [short, plain]) => words.replace(short, plain), name));

function toRow(camera) {
  const [longitude, latitude] = camera.geometry.coordinates.map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  const town = nameTown({ latitude, longitude }) ?? "Louisiana";
  return [
    getLouisianaId(camera),
    town,
    nameSpotOfLouisiana(camera.properties.Name),
    latitude,
    longitude,
  ];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  pickCameras: (cameras) =>
    cameras.filter(
      (camera) =>
        !ofBatonRouge.has(getLouisianaId(camera)) && !BAD_VIEWS.has(getLouisianaId(camera)),
    ),
  isNight: true,
  isCard: ({ bytes, width }) => width === 540 || bytes === CARD_BYTES,
  getId: getLouisianaId,
  getAddress,
  getVideo: getLouisianaVideo,
  compare: bySharp,
  toRow,
};
