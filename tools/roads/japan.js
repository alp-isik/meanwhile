// src/cameras/roads/japan.json: the cameras along the national roads and the large rivers of Japan, from Hokkaido to Kagoshima (Public Data
// License 1.0, the Ministry of Land, Infrastructure, Transport and Tourism of Japan), for who looks up their own town. Niigata is in
// hokuriku.js.
//
// The ones of ../japan-spots.js have a name by hand. For all others a map of all offices has the picture address and the place:
//   https://services.arcgis.com/wlVTGRSYTzAbjjiC/arcgis/rest/services/CCD_Camera_ViewMap/FeatureServer/<layer>/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson&resultRecordCount=2000
// roads.json: layer 1. rivers-1.json: layer 2. rivers-2.json: layer 2 with &resultOffset=2000.
// kyushu.json, for the rivers of Saga and Oita: the same question to
//   https://services8.arcgis.com/Ciq9EPSLaNy0q61o/arcgis/rest/services/Kyushu_LiveCams/FeatureServer/2
//
// The map is some years old, so each camera was loaded by day, and only the ones with a picture of the last hours are in.
import { JAPANESE_OFFICES, getJapanesePictures } from "../../src/cameras/japan/offices.js";
import { JAPAN_SPOTS } from "../japan-spots.js";
import { bySharp, findWorking, readList, readPictures } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const LISTS = ["roads.json", "rivers-1.json", "rivers-2.json", "kyushu.json"];
// "Being adjusted": a notice has the same size for each camera that sends it.
const CARD_BYTES = new Set([
  1830, 11572, 12583, 13314, 18121, 19087, 20551, 29641, 30210, 31549, 37970, 68598,
]);
// Picked out by eye: a notice, a blue or white picture, or one that is too small.
const BAD_VIEWS = new Set([
  "karyuu/150001",
  "kofu/32",
  "koriyama/49_1538r49",
  "numazu/151",
  "numazu/356",
  "numazu/359",
  "sendai/KS-74108-l",
  "shizukawa/abe-makigayahashi",
  "shizukawa/ooi-taiheibashisagan",
  "tajimi/C038N1L",
  "takeo/r_009_cctv1",
  "takeo/r_013_cctv1",
  "takeo/r_038_cctv1",
  "yamagata/05019-3",
]);

// The offices whose map is too old for its places or its names: only their cameras of ../japan-spots.js are in.
const ONLY_BY_HAND = ["hokkaido", "hokkaido-dam", "iwate-river", "iwate-volcano", "mie-river"];

// The offices whose rows have no name of a river, only an address in Japanese.
const RIVERS_OF = {
  fukushima: "Abukuma River system",
  oita: "Rivers of Oita",
  onga: "Onga River system",
};
const NAMES = {
  三陸道: "Sanriku Expressway",
  秋田道: "Akita Expressway",
  富士山: "Mount Fuji",
  砂防: "Mountain streams of the Abe River",
  "名取川・広瀬川": "Natori and Hirose Rivers",
  荒川下流: "Lower Arakawa River",
  岩木川上流: "Upper Iwaki River",
  岩木川下流: "Lower Iwaki River",
  旧北上川: "Old Kitakami River",
  寒河江ダム: "Sagae Dam",
  白川ダム: "Shirakawa Dam",
  長井ダム: "Nagai Dam",
  摺上川ダム: "Surikamigawa Dam",
  三春ダム: "Miharu Dam",
  月山ダム: "Gassan Dam",
  丸山ダム: "Maruyama Dam",
  横山ダム: "Yokoyama Dam",
  小里川ダム: "Origawa Dam",
  美和ダム: "Miwa Dam",
  小渋ダム: "Koshibu Dam",
  蓮ダム: "Hachisu Dam",
  天竜川: "Tenryu River",
  最上川: "Mogami River",
  豊川: "Toyo River",
  矢作川: "Yahagi River",
  庄内川: "Shonai River",
  木曽川: "Kiso River",
  狩野川: "Kano River",
  球磨川: "Kuma River",
  川辺川: "Kawabe River",
  菊川: "Kiku River",
  菊池川: "Kikuchi River",
  阿武隈川: "Abukuma River",
  大井川: "Oi River",
  長良川: "Nagara River",
  安倍川: "Abe River",
  安部川: "Abe River",
  遠賀川: "Onga River",
  北上川: "Kitakami River",
  鳴瀬川: "Naruse River",
  江合川: "Eai River",
  鬼怒川: "Kinu River",
  川内川: "Sendai River",
  白石川: "Shiroishi River",
  赤川: "Aka River",
  吉田川: "Yoshida River",
  多摩川: "Tama River",
  富士川: "Fuji River",
  名取川: "Natori River",
  揖斐川: "Ibi River",
  馬淵川: "Mabechi River",
  馬渕川: "Mabechi River",
  相模川: "Sagami River",
  鶴見川: "Tsurumi River",
  伊自良川: "Ijira River",
  牧田川: "Makita River",
  番匠川: "Bansho River",
  井崎川: "Isaki River",
  久留須川: "Kurusu River",
  根尾川: "Neo River",
  杭瀬川: "Kuise River",
  犀川: "Sai River",
  那珂川: "Naka River",
  小貝川: "Kokai River",
  浅川: "Asa River",
  利根川: "Tone River",
  矢上川: "Yagami River",
  早淵川: "Hayabuchi River",
  鳥山川: "Toriyama River",
  銅山川: "Dozan River",
};

// The town of what lies far from every town of ours: the gorge of the Tenryu River, and the coast at Nezugaseki.
const TOWNS_OF = { hamamatsu: "Hamamatsu", sakata: "Tsuruoka" };

const getAddress = ({ properties }) =>
  (properties.PhotoURL ?? properties.URL ?? "").trim().split("?")[0].replace("http://", "https://");

// "sendai/DR-74112-l" for a camera of one of the offices, and null for all others.
function readId(address) {
  for (const [office, pattern] of Object.entries(JAPANESE_OFFICES)) {
    const [start, end] = pattern.split("*");
    const number = address.slice(start.length, -end.length);
    if (address.startsWith(start) && address.endsWith(end) && !/[/?]/.test(number)) {
      return `${office}/${number}`;
    }
  }
  return null;
}

// The rows of Saga have an address: the river goes by its city.
function nameRiverOfSaga(address) {
  if (/唐津市|伊万里市/.test(address)) {
    return "Matsuura River system";
  }
  return /佐賀市/.test(address) ? "Kase River system" : "Rokkaku River system";
}

// "国道25号" gives "National Route 25", and "天竜川" gives "Tenryu River".
function nameSpot(office, title) {
  const route = /^国道(\d+)号$/.exec(title)?.[1];
  if (route) {
    return `National Route ${route}`;
  }
  return office === "takeo" ? nameRiverOfSaga(title) : (NAMES[title] ?? RIVERS_OF[office]);
}

// The cameras of the map that have no name by hand and show something, the sharpest ones first.
async function readMap(folder) {
  const lists = await Promise.all(LISTS.map((file) => readList(folder, file)));
  const byHand = new Set(JAPAN_SPOTS.map(([id]) => id));
  const found = lists
    .flatMap(({ features }) => features)
    .filter(({ geometry }) => geometry)
    .map((camera) => ({
      id: readId(getAddress(camera)),
      title: (camera.properties.title ?? camera.properties.name ?? "").trim(),
      coordinates: camera.geometry.coordinates,
    }))
    .filter(({ id }) => id && !ONLY_BY_HAND.includes(id.split("/")[0]))
    .filter(({ id }) => !byHand.has(id) && !BAD_VIEWS.has(id));
  // Some stand in two of the lists: the first one names the river.
  const cameras = new Map(found.toReversed().map((camera) => [camera.id, camera]));
  const addresses = [...cameras.keys()].map((id) => [id, getJapanesePictures(id).fullPicture]);
  const pictures = await readPictures(folder, Object.fromEntries(addresses));
  const working = findWorking(pictures, ({ bytes }) => CARD_BYTES.has(bytes));
  return [...working]
    .filter(([id]) => cameras.has(id))
    .map(([id, picture]) => ({ ...cameras.get(id), picture }))
    .toSorted(bySharp);
}

function toMapRow({ id, title, coordinates }) {
  const [longitude, latitude] = coordinates.map((degrees) => Number(degrees.toFixed(4)));
  const [office] = id.split("/");
  const spot = nameSpot(office, title);
  if (!spot) {
    throw new Error(`No name for ${id}: ${title}`);
  }
  const town = nameTown({ latitude, longitude }) ?? TOWNS_OF[office] ?? "Japan";
  return [id, town, spot, latitude, longitude];
}

const toRow = ([id, spot, latitude, longitude, town]) => [
  id,
  town ?? nameTown({ latitude, longitude }) ?? "Japan",
  spot,
  latitude,
  longitude,
];

export default {
  read: async (folder) => [...JAPAN_SPOTS.map(toRow), ...(await readMap(folder)).map(toMapRow)],
  toRow: (row) => row,
};
