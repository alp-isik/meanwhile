// src/cameras/roads/toyama.json: the cameras along the roads of Toyama in Japan, of the prefecture (its own terms), for who looks up their
// own town.
//
// camera_master.json: https://www.toyama-douro.toyama.toyama.jp/json/camera_master.json, all cameras with their road and exact degrees
// camera.json: https://www.toyama-douro.toyama.toyama.jp/json/camera.json, the time of the newest picture of each
// addresses.csv: see ../japanese-places.js, for the names in our letters
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readJapanesePlaces } from "../japanese-places.js";
import { readText } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// These districts are not in the address data.
const MORE_PLACES = {
  "073": "Hioki",
  204: "Ogami Bridge",
  224: "Tsukioka",
  281: "Toyama Ohashi Bridge",
  351: "Minamidani",
};
const NATIONAL_ROAD = /^（国）([０-９]+)号/;
const toDigits = (wide) =>
  wide.replace(/[０-９]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) - 0xfee0));

const readJson = async (folder, file) =>
  JSON.parse((await readText(folder, file)).replace(/^\uFEFF/, ""));

export default {
  async read(folder) {
    const [cameras, pictures, findPlace] = await Promise.all([
      readJson(folder, "camera_master.json"),
      readJson(folder, "camera.json"),
      readJapanesePlaces(folder, "富山県"),
    ]);
    return Object.entries(cameras)
      .filter(([key]) => pictures[key])
      .map(([key, { name, rosen, lat, lng }]) => {
        const id = key.replace("camera_", "");
        return {
          id,
          place: MORE_PLACES[id] ?? findPlace(name)?.name,
          road: NATIONAL_ROAD.exec(rosen)?.[1],
          latitude: Number(Number(lat).toFixed(4)),
          longitude: Number(Number(lng).toFixed(4)),
        };
      });
  },
  getId: ({ id }) => id,
  getAddress: ({ id }) => getRoadPictures("toyama", [id]).fullPicture,
  isNight: true,
  toRow({ id, place, road, latitude, longitude }) {
    const way = road ? `National Route ${toDigits(road)}` : "Prefectural road";
    return [
      id,
      nameTown({ latitude, longitude }) ?? "Toyama",
      `${way} at ${place}`,
      latitude,
      longitude,
    ];
  },
};
