// src/cameras/roads/fukui.json: the cameras along the roads of Fukui in Japan, of the prefecture, its towns, the state and the expressways
// (the terms of the prefecture), for who looks up their own town.
//
// cameras.json: https://www.hozen.pref.fukui.lg.jp/hozen/yuki/assets/jsons/cameras.json, all cameras with their road, their exact degrees
//   and the time of the newest picture
// addresses.csv: see ../japanese-places.js
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readJapanesePlaces } from "../japanese-places.js";
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const EXPRESSWAYS = {
  北陸自動車道路: "Hokuriku Expressway",
  舞鶴若狭自動車道路: "Maizuru-Wakasa Expressway",
};
const NATIONAL_ROAD = /^国道(\d+)号/;
const FILE = /^assets\/images\/camera\/(\w+)\.jpg$/;

// "No information now", always the same file.
const CARD_BYTES = 12892;
// Other notices, and a picture of 2024.
const OUT = new Set(["356", "462", "504"]);

const toDegrees = (number) => Number(number.toFixed(4));
const getDay = ({ data }) => (data.updatedAt ?? "").slice(0, 8);

function nameWay(route) {
  const [, number] = NATIONAL_ROAD.exec(route) ?? [];
  return EXPRESSWAYS[route] ?? (number ? `National Route ${number}` : "Prefectural road");
}

export default {
  async read(folder) {
    const [cameras, findPlace] = await Promise.all([
      readList(folder, "cameras.json"),
      readJapanesePlaces(folder, "福井県"),
    ]);
    const today = cameras.map(getDay).toSorted().at(-1);
    return cameras
      .filter((camera) => getDay(camera) === today && FILE.test(camera.data.image))
      .map(({ name, address, route, map, data }) => {
        const [{ lat, lng }] = map.icons;
        const [, id] = FILE.exec(data.image);
        const place = findPlace(address + name)?.name;
        const way = nameWay(route?.name);
        return {
          id,
          spot: place ? `${way} at ${place}` : way,
          latitude: toDegrees(lat),
          longitude: toDegrees(lng),
        };
      })
      .filter(({ id }) => !OUT.has(id));
  },
  getId: ({ id }) => id,
  getAddress: ({ id }) => getRoadPictures("fukui", [id]).fullPicture,
  isCard: ({ bytes }) => bytes === CARD_BYTES,
  isNight: true,
  // The state's own cameras stand in the list of Japan too, with larger pictures.
  otherList: "japan",
  toRow: ({ id, spot, latitude, longitude }) => [
    id,
    nameTown({ latitude, longitude }) ?? "Fukui",
    spot,
    latitude,
    longitude,
  ],
};
