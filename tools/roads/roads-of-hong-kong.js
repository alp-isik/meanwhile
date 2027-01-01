// src/cameras/roads/roads-of-hong-kong.json: the traffic cameras of Hong Kong. A picture is new every minute or two, and has its time in it. The gray
// parts cover the homes by the road: the office paints them. Out by name: primary schools, playgrounds and pools next to the road.
//
// list.csv: https://static.data.gov.hk/td/traffic-snapshot-images/code/Traffic_Camera_Locations_En.csv of
// https://data.gov.hk/en-data/dataset/hk-td-tis_2-traffic-snapshot-images. It is no plain text: UTF-16, with tabs.
import fs from "node:fs/promises";
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { findBadName } from "../leads/lead-list.js";
import { nameTown } from "../road-rows.js";

// The notice "No Service".
const CARD_BYTES = 8054;
// "Tai Po Road near Sha Tin Racecourse - Northbound (3) [AID09121]", and two words that the list spells wrong.
const CODE = /\s*\[[\w-]+\]\s*$/;
const DIRECTION = /\s*-\s*(N|S|E|W)[a-z]+bound\b\s*(?:\((\d)\))?$/;
const DIRECTIONS = { N: "northbound", S: "southbound", E: "eastbound", W: "westbound" };
const toDegrees = (words) => Number(Number(words).toFixed(5));

function nameSpot(description) {
  const words = description.replace(CODE, "").trim();
  const [end, letter, view] = DIRECTION.exec(words) ?? [];
  if (!end) {
    return words;
  }
  return `${words.slice(0, -end.length)}, ${DIRECTIONS[letter]}${view ? `, view ${view}` : ""}`;
}

async function read(folder) {
  const [head, ...lines] = (await fs.readFile(`${folder}/list.csv`, "utf16le"))
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split("\t"));
  const column = (line, name) => line[head.indexOf(name)];
  return lines.map((line) => ({
    id: column(line, "key"),
    spot: nameSpot(column(line, "description")),
    latitude: toDegrees(column(line, "latitude")),
    longitude: toDegrees(column(line, "longitude")),
  }));
}

export default {
  read,
  pickCameras: (cameras) => cameras.filter(({ spot }) => findBadName(spot) === null),
  getId: ({ id }) => id,
  getAddress: ({ id }) => getRoadPictures("roads-of-hong-kong", [id]).fullPicture,
  isCard: ({ bytes }) => bytes === CARD_BYTES,
  isNight: true,
  toRow: ({ id, spot, latitude, longitude }) => [
    id,
    nameTown({ latitude, longitude }) ?? "Hong Kong",
    spot,
    latitude,
    longitude,
  ],
};
