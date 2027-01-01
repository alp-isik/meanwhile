// src/cameras/roads/taiwan.json: the cameras along the provincial roads of Taiwan (Open Government Data License, version 1.0), for who
// looks up their own town. Some cameras send a card with a cross, or nothing: they stay out.
//
// list.xml: https://cctv-maintain.thb.gov.tw/opendataCCTVs.xml, the CCTV part of https://data.gov.tw/en/datasets/29817
import { readText } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// "https://cctv-ss02.thb.gov.tw:443/T62-9K+020/snapshot": the number of the server and the camera.
const PICTURE = /^https:\/\/cctv-ss(\d+)\.thb\.gov\.tw(?::443)?\/([^/]+)\/snapshot$/;
const CARD_WIDTH = 1024;
// "台62甲線" is a side road of the road 62. The signs in English write it 62A.
const SIDE_ROADS = { 甲: "A", 乙: "B", 丙: "C", 丁: "D", 戊: "E", 己: "F", 庚: "G" };
const PROVINCIAL = /^台(\d+)([甲乙丙丁戊己庚])?線/;
const FREEWAY = /^國道(\d+)號/;

const readField = (camera, name) =>
  (new RegExp(`<${name}>([^<]*)</${name}>`).exec(camera)?.[1] ?? "").trim();

// A street in a town has its own name in the list. The camera still has the number of its road: "T1D-6K+900".
function nameRoad(name, id) {
  const [, number, side] = PROVINCIAL.exec(name) ?? [];
  if (number) {
    return `Highway ${number}${SIDE_ROADS[side] ?? ""}`;
  }
  const freeway = FREEWAY.exec(name)?.[1];
  const inId = /^T(\d+[A-G]?)-/.exec(id)?.[1];
  return freeway ? `Freeway ${freeway}` : inId ? `Highway ${inId}` : null;
}

function toCamera(text) {
  const [, server, id] = PICTURE.exec(readField(text, "VideoImageURL")) ?? [];
  const road = id && nameRoad(readField(text, "RoadName"), id);
  const km = Number.parseInt(readField(text, "LocationMile"), 10);
  const [latitude, longitude] = ["PositionLat", "PositionLon"].map((name) =>
    Number(Number(readField(text, name)).toFixed(4)),
  );
  return { id: `${server}/${id}`, road, km, latitude, longitude };
}

// In the mountains, far from each town, the road is the name of the place.
function toRow({ id, road, km, latitude, longitude }) {
  const town = nameTown({ latitude, longitude });
  const [name, spot] = town ? [town, `${road}, km ${km}`] : [`Taiwan, ${road}`, `km ${km}`];
  return [id, name, spot, latitude, longitude];
}

export default {
  read: async (folder) =>
    (await readText(folder, "list.xml")).split("<CCTV>").slice(1).map(toCamera),
  pickCameras: (cameras) => cameras.filter(({ road, km }) => road && Number.isFinite(km)),
  getId: ({ id }) => id,
  getAddress({ id }) {
    const [server, name] = id.split("/");
    return `https://cctv-ss${server}.thb.gov.tw/${name}/snapshot`;
  },
  isCard: ({ width }) => width === CARD_WIDTH,
  toRow,
};
