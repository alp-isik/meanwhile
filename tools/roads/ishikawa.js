// src/cameras/roads/ishikawa.json: the cameras along the roads of Ishikawa in Japan, of the prefecture (its own terms), for who looks up
// their own town.
//
// cameras.json: https://douro.pref.ishikawa.lg.jp/api/getCameraMaster, all cameras with their road and exact degrees
// pictures-now.json: https://douro.pref.ishikawa.lg.jp/api/getCamera, the time of the newest picture of each
// The server is slow, and gives a picture in a few seconds: ask for one at a time.
// addresses.csv: see ../japanese-places.js
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readJapanesePlaces } from "../japanese-places.js";
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const NOTO_ROAD = "のと里山海道";
const NATIONAL_ROAD = /^国道(\d+)号/;
// The cameras whose words name no district of the address data.
const PLACES = {
  2: "Yonaizumi",
  5: "Hama-Aikawa",
  6: "Takematsu",
  7: "Mikawa",
  8: "Gokaichi",
  9: "Gokaichi",
  10: "Nakashinbo",
  11: "Nakashinbo",
  13: "Sugo",
  14: "Sakumi",
  16: "Matsunashi",
  17: "Kawakita Bridge",
  23: "Kamimugiguchi",
  25: "Komatsu Airport",
  26: "Tatsunokuchi Bridge",
  28: "Yamanaka Onsen",
  29: "Sakaedani",
  35: "Tome",
  37: "Mugigaura",
  38: "Kanmachi",
  39: "Machino",
  41: "Ushitsu",
  44: "Fukatani",
  65: "Tani Pass",
  71: "Mount Iozen",
  92: "Kariyasu",
  129: "Minami-Morimoto",
  136: "Hane",
  139: "Onebu",
  140: "Uchinada",
  144: "Yanaida",
  154: "Chidoridai",
  173: "Chirihama",
  189: "Chidoridai",
  190: "Uchinada, by the sea",
  192: "Shio",
  198: "Kaminakayama Bridge",
  199: "Shirahodai",
  204: "Takayama Bridge, sea side",
  205: "Takayama Bridge, mountain side",
  208: "Kawakita Nomi Bridge",
  212: "Monzen",
  213: "Otani Pass",
  214: "Konogi",
  217: "Kawashima",
  221: "Wakura Onsen station",
  224: "Onebu",
};

// "Under repair" and "No video", always the same files.
const CARD_BYTES = new Set([55189, 6078]);
// A lens that sees nothing.
const OUT = new Set(["8"]);

const toDegrees = (number) => Number(number.toFixed(4));
const getDay = (time) => time.slice(0, 8);

function nameWay(route) {
  if (route === NOTO_ROAD) {
    return "Noto Satoyama Kaido";
  }
  const [, number] = NATIONAL_ROAD.exec(route) ?? [];
  return number ? `National Route ${number}` : "Prefectural road";
}

export default {
  async read(folder) {
    const [cameras, pictures, findPlace] = await Promise.all([
      readList(folder, "cameras.json"),
      readList(folder, "pictures-now.json"),
      readJapanesePlaces(folder, "石川県"),
    ]);
    const days = new Map(pictures.vals.map(({ id, ts }) => [id, getDay(ts)]));
    const today = [...days.values()].toSorted().at(-1);
    return cameras.vals
      .filter(({ id }) => days.get(id) === today && !OUT.has(String(id)))
      .map(({ id, route, pointName, area, latitude, longitude }) => ({
        id: String(id),
        way: nameWay(route),
        place: PLACES[id] ?? (findPlace(pointName) ?? findPlace(area + pointName))?.name,
        latitude: toDegrees(latitude),
        longitude: toDegrees(longitude),
      }));
  },
  getId: ({ id }) => id,
  getAddress: ({ id }) => getRoadPictures("ishikawa", [id]).fullPicture,
  isCard: ({ bytes }) => CARD_BYTES.has(bytes),
  isNight: true,
  toRow: ({ id, way, place, latitude, longitude }) => [
    id,
    nameTown({ latitude, longitude }) ?? "Ishikawa",
    place ? `${way} at ${place}` : way,
    latitude,
    longitude,
  ],
};
