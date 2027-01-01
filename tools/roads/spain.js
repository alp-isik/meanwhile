// src/cameras/roads/spain.json: the road cameras of Spain (Dirección General de Tráfico, CC BY), for who looks up their own town. The
// Basque Country and Catalonia have their own road offices, and are not in it.
//
// list.xml: https://nap.dgt.es/datex2/v3/dgt/DevicePublication/camaras_datex2_v37.xml
import { bySharp, readText } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// A grey card, and a black one with "No video".
const CARD_WIDTHS = [639, 587];
// Every camera of the list was looked at by day.
const BAD_VIEWS = new Set([
  // They stand still, some since months. Only the date in the picture tells it.
  "167598",
  "162889",
  "1339",
  // A dirty or covered lens.
  "164260",
  "164262",
  // A part of the picture is stripes or grey, each time.
  "1084",
  "1085",
  "168101",
  "175019",
]);

const readValue = (entry, name) => new RegExp(`<\\w+:${name}>([^<]+)<`).exec(entry)?.[1].trim();

const getId = (entry) => /^ [^>]*\bid="(\d+)"/.exec(entry)[1];

function toRow(entry) {
  const [latitude, longitude] = ["latitude", "longitude"].map((name) =>
    Number(Number(readValue(entry, name)).toFixed(4)),
  );
  const road = readValue(entry, "roadName");
  const km = Math.round(Number(readValue(entry, "kilometerPoint")));
  return [
    getId(entry),
    nameTown({ latitude, longitude }) ?? road,
    `${road}, km ${km}`,
    latitude,
    longitude,
  ];
}

export default {
  read: async (folder) =>
    (await readText(folder, "list.xml"))
      .split("<ns2:device")
      .filter((entry) => entry.includes("deviceUrl>")),
  getId,
  getAddress: (entry) => readValue(entry, "deviceUrl"),
  isCard: ({ width }) => CARD_WIDTHS.includes(width),
  pickViews: (cameras) => cameras.filter((entry) => !BAD_VIEWS.has(getId(entry))),
  compare: bySharp,
  toRow,
  // The city has its own list, and some cameras stand in both.
  otherList: "malaga",
};
