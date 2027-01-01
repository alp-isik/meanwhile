// src/cameras/roads/ireland.json: the road cameras of Transport Infrastructure Ireland, for who looks up their own town. No license is
// written, see docs/decisions.md.
//
// list.json: the answer to a POST of the question of the map on https://traffic.tii.ie to https://traffic.tii.ie/api/graphql: its query
//   MapFeatures with the layer "normalCameras" and a box around Ireland, at zoom 13, where no cameras are joined
import { readList } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

const PICTURES = "https://irecam.carsprogram.org/";
// Two cameras of Northern Ireland. Their office has terms of its own.
const NOT_IN_IRELAND = /^(A28 Markethill|Foyle Bridge)$/;
// "In operational use".
const CARD_WIDTH = 1024;
// A lens that sees only purple noise.
const BAD_VIEWS = ["Kapsch/time_logo_cctv-424.jpg"];

const isStation = (id) => id.startsWith("Vaisala/");
const WAYS = { N: "northbound", E: "eastbound", S: "southbound", W: "westbound" };

async function read(folder) {
  const [{ data }] = await readList(folder, "list.json");
  return data.mapFeaturesQuery.mapFeatures.flatMap(({ title, bbox, views }) =>
    views.map(({ url }) => ({
      id: url.replace(PICTURES, "").replace(/\?.*$/, ""),
      title: title.trim(),
      longitude: Number(bbox[0].toFixed(4)),
      latitude: Number(bbox[1].toFixed(4)),
    })),
  );
}

// "M50(S) – 0.4Km Before J10 (Ballymount)" gives "M50 southbound, 0.4 km before junction 10 (Ballymount)".
const nameSpot = (title) =>
  toPlainWords(
    title
      .replace(/ - \d+ \(\d+\)$/, "")
      .replace(/\b([MN]\d+) ?\(([NESW])\)/g, (_, road, way) => `${road} ${WAYS[way]}`)
      .replace(
        /^([MN]\d+(?: \w+bound)?)\s*(?:[–-]\s*)?(?=(at|before|after|on|off|\d|J\d)\b|\d)/i,
        "$1, ",
      )
      .replace(/(\d) ?km ?/gi, "$1 km ")
      .replace(/(\d)m\b/g, "$1 m")
      .replace(/\b(At|Before|After|Off Slip|On Slip From|BEFORE)\b/g, (words) =>
        words.toLowerCase(),
      )
      .replace(/\bJ(\d+) ?/g, "junction $1 ")
      .replace("(BRAY)", "(Bray)")
      .replace("(LIFFEY VALLEY)", "(Liffey Valley)")
      .replace("Lexlip", "Leixlip")
      .replace(/\s+[–-]\s+(\w+)(?: side)?$/i, ", $1 side"),
  );

// A weather station has the name of its place, some with more words: "Portlaoise Bypass", "N21 Feales Bridge".
const MORE_WORDS =
  / (Bypass|Relief Road|Link Road|Interchange|Master|NE|Tunnel South)$|^West |^[NR]\d+ /g;

function toRow({ id, title, latitude, longitude }) {
  const place = title.replace(MORE_WORDS, "");
  const [name, spot] = isStation(id)
    ? [place, place === title ? "Road weather station" : `Road weather station, ${title}`]
    : [nameTown({ latitude, longitude }), nameSpot(title)];
  return [id, name, spot, latitude, longitude];
}

export default {
  read,
  pickCameras: (cameras) => cameras.filter(({ title }) => !NOT_IN_IRELAND.test(title)),
  isNight: true,
  isCard: ({ width }) => width === CARD_WIDTH,
  pickViews: (cameras) => cameras.filter(({ id }) => !BAD_VIEWS.includes(id)),
  getId: ({ id }) => id,
  getAddress: ({ id }) => PICTURES + id,
  toRow,
};
