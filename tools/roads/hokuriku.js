// src/cameras/roads/hokuriku.json: the cameras along the national roads and the rivers of Niigata and Nagano (Public Data License 1.0,
// Hokuriku Regional Development Bureau of Japan), for who looks up their own town.
//
// niigata.html: https://www.live-cam.pref.niigata.jp/, a map with the cameras of many owners. Only the ones of the bureau have a number of
//   six digits, and their pictures stand on its own site too.
// chikuma.html, saigawa.html: https://www.hrr.mlit.go.jp/chikuma/livecamera/chikuma.html and saigawa.html, the maps of the Chikuma River
//   and the Sai River
import { readFile } from "node:fs/promises";
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { nameTown } from "../road-rows.js";

// The lists have no degrees, only the place of each camera on a drawn map. These turn the pixels of a map into degrees: what one pixel to the
// right, one pixel down, and the corner of the map stand for. Fitted on villages with a known place, and about 1 km from the truth.
const MAPS = {
  niigata: {
    latitude: [2.1394e-5, -2.09436e-3, 38.584295],
    longitude: [2.65776e-3, 6.29e-6, 137.583048],
  },
  chikuma: {
    latitude: [6.5445e-6, -5.144234e-4, 36.94712],
    longitude: [6.399529e-4, -1.2526e-5, 138.028169],
  },
  saigawa: {
    latitude: [1.210121e-4, -2.58247e-4, 36.389904],
    longitude: [4.050718e-4, 2.33964e-5, 137.711026],
  },
};
// The map of the Chikuma River is not true to scale in its south, and one road camera stands at the wrong place.
const PLACES = {
  741035: [36.396, 138.245],
  741036: [36.382, 138.274],
  741037: [36.36, 138.28],
  741038: [36.249, 138.477],
  724005: [38.287, 139.529],
};
const CAMERA_ON_MAP =
  /class='ad\/([^']*)' href='camera\/pc\/(\d{6})\.jpg' title='([^']*)'><img[^>]*top:([\d.]+)px;left:([\d.]+)px/g;
const PICTURE_OF_RIVER = /bosai\/img\/(\d+)\.jpg" name="(\w+)"/gi;
const SPOT_OF_RIVER = /coords="(\d+),(\d+),\d+"[^>]*showHideLayers\('(\w+)'/gi;

// What a camera of the road says: "国道１７号 湯沢町三俣(198.2キロポスト)付近の映像です。"
const ROAD = /国道([\d０-９]+)号/;
const EXPRESSWAY = "日東道";
const KM = /[（(](\d+)(?:[.+\d]*)\s*(?:KP|キロ|ｷﾛ)/i;
// Only the number of the road is missing there.
const MORE_ROADS = {
  7: [721001, 721002, 721003, 721004, 721005, 724001, 724002, 724003, 724004],
  8: [
    721101, 721102, 721103, 721107, 721108, 732307, 732317, 732325, 735073, 735107, 735120, 735134,
    735148, 932001, 932002, 932003, 932004,
  ],
  17: [932005, 932006, 932007, 932008, 932009],
  18: [735161, 735171, 735183, 735186],
  49: [721201, 721202, 721203, 721204],
  113: [721301, 721302],
  116: [721401, 721409, 721410],
};
// The map says nothing about it, and draws it 15 km too far south. The picture says where it stands.
const SPOTS = { 724005: "National Route 7 at Sarusawa" };
const ROAD_OF = new Map(
  Object.entries(MORE_ROADS).flatMap(([road, ids]) => ids.map((id) => [String(id), road])),
);

// "Under repair", always the same file.
const CARD_BYTES = 18193;

const RIVERS = {
  726106: "Agano River at Matsuhama Bridge",
  726108: "Agano River at Yokogumo Bridge",
  726119: "Agano River at Honjo",
  726204: "Agano River at Kanaya",
  726205: "Agano River at Zengan",
  726206: "Agano River at Maoroshi",
  727001: "Shinano River at Aramachi",
  727002: "Sekiya Diversion Channel at Higashi-Sekiya",
  727003: "Shinano River at Amikawara, looking to the water gate",
  727004: "Shinano River at Yamada",
  727005: "Shinano River at Zenkyu",
  727006: "Shinano River at Sakaya",
  727007: "Shinano River at Daishu",
  727008: "Shinano River at Akashibu",
  727010: "Shinano River, the Yasuragi bank",
  727011: "Shinano River at Bandai Bridge",
  727012: "Kobari Beach",
  727013: "Ikarashi Beach",
  727015: "The coast by the Marinepia aquarium",
  727016: "Shinano River at Shimoyamada",
  727019: "Shinano River at Ogo Bridge",
  727020: "Toyano Lagoon, the pumping station",
  727022: "Toyano Lagoon from Kobarigi",
  727029: "Shinano River at Ozaki",
  727032: "Shinano River at Homyo-shinden",
  727033: "Shinano River at Yanagiba-shinden",
  727034: "Shinano River at Shimosugoro",
  727035: "Shinano River at Kosudo Bridge",
  727036: "Shinano River at Shoze Bridge",
  727037: "Shinano River, where the Ikarashi River joins it",
  727038: "Shinano River at Yokota",
  727039: "Shinano River at Kosudo Bridge, left bank",
  727040: "Shinano River at Usui Bridge",
  727041: "Shinano River at Mansei Bridge",
  727050: "Nakanokuchi River at Shirone Bridge",
  727051: "Shinano River at Dokin",
  727052: "Shinano River at Heisei Bridge",
  727053: "Nakanokuchi River, below the water gate",
  731102: "Okozu Diversion Channel near the sea, right bank",
  731103: "Okozu Diversion Channel near the sea, left bank",
  731106: "Okozu Diversion Channel, below the movable weir",
  731108: "Shinano River at Okozu",
  731109: "Shinano River, below the Okozu weir",
  731201: "Shinano River at Yoita Bridge",
  731203: "Shinano River at Suidocho",
  731204: "Shinano River from the river office",
  731302: "Shinano River at Gohen",
  731305: "Shinano River, the Myoken weir",
  731307: "Shinano River at Motomachi",
  731309: "Shinano River at Kamikatakai",
  731311: "Shinano River, where the Uono River joins it",
  731401: "Shinano River at Kawai",
  731404: "Shinano River at Tsumari Bridge",
  731405: "Shinano River at Tokamachi Bridge",
  731407: "Shinano River at Miyanaka Bridge",
  731502: "Uono River at Horinouchi",
  731504: "Uono River at Yokkamachi",
  731505: "Uono River at Urasa Bridge",
  731506: "Uono River at Yamato Bridge",
  731507: "Uono River at Hakkai Bridge",
  731508: "Uono River at Uonogawa Bridge",
  731510: "Uono River, where the Aburuma River joins it",
  731512: "Uono River at Yairo Bridge",
  731513: "Uono River, where the Mizunashi River joins it",
  741001: "Chikuma River at the Imai River",
  741002: "Chikuma River at Kashio Bridge",
  741003: "Chikuma River at the Hiroi River",
  741004: "Chikuma River at Nanohana Park",
  741005: "Chikuma River at Chuo Bridge",
  741006: "Chikuma River at Tsunakiri Bridge",
  741007: "Chikuma River at Komaki Bridge",
  741008: "Chikuma River at Kasakura",
  741009: "Chikuma River at Kaesa",
  741010: "Chikuma River at Kamiimai Bridge",
  741011: "Chikuma River at Kuribayashi",
  741012: "Chikuma River at Tategahana",
  741013: "Chikuma River at Obuse Bridge",
  741014: "Chikuma River at Naganuma",
  741015: "Chikuma River at Murayama",
  741016: "Chikuma River at Yashima",
  741017: "Chikuma River at Ochiai Bridge",
  741018: "Sai River at Nagano Bridge",
  741019: "Sai River at Tanbajima Bridge",
  741020: "Sai River at Koichi Bridge",
  741021: "Chikuma River at Sekizaki Bridge",
  741022: "Chikuma River at Ojimada",
  741023: "Chikuma River at Komori",
  741024: "Chikuma River at Shinonoi Bridge",
  741025: "Chikuma River at Shiozaki",
  741026: "Chikuma River at Awasa Bridge",
  741027: "Chikuma River at Kuiseke",
  741028: "Over the valley from Obasute",
  741029: "Chikuma River at Heiwa Bridge",
  741030: "Chikuma River at Kamuriki Bridge",
  741031: "Chikuma River at Wakamiya",
  741032: "Chikuma River at Kogai Bridge",
  741033: "Chikuma River at Sakaki Bridge",
  741034: "Chikuma River at Nezumi Bridge",
  741035: "Chikuma River at Ueda Bridge",
  741036: "Chikuma River at Kokubu",
  741037: "Chikuma River at Ikuta",
  741038: "Over the town of Saku",
  741039: "Sai River at Rikugo",
  741040: "Sai River at Kido Bridge",
  741041: "Sai River at Tazawa Bridge",
  741042: "Sai River at Shimoda",
  741043: "Sai River at Shimauchi",
  741044: "Azusa River at Shimojima Bridge",
  741045: "Azusa River at Akamatsu",
  741046: "Sai River below Gorin Bridge",
  741047: "Sai River above Koichi Bridge",
  743029: "Sai River, where the Takase River joins it",
};

const toFour = (degrees) => Number(degrees.toFixed(4));

function getPlace(id, map, x, y) {
  const [latitude, longitude] =
    PLACES[id] ??
    [map.latitude, map.longitude].map(([right, down, corner]) => right * x + down * y + corner);
  return { latitude: toFour(latitude), longitude: toFour(longitude) };
}

function nameRoad(id, title, text) {
  const km = KM.exec(title)?.[1] ?? KM.exec(text)?.[1];
  const number = ROAD.exec(text)?.[1].normalize("NFKC") ?? ROAD_OF.get(id);
  const road = text.includes(EXPRESSWAY)
    ? "Nihonkai-Tohoku Expressway"
    : number && `National Route ${number}`;
  return road && (km ? `${road}, km ${km}` : road);
}

async function readNiigata(folder) {
  const page = await readFile(`${folder}/niigata.html`, "utf8");
  return [...page.matchAll(CAMERA_ON_MAP)].map(([, words, id, , y, x]) => {
    const [, , title, text] = words.split(",");
    return {
      id,
      spot: RIVERS[id] ?? SPOTS[id] ?? nameRoad(id, title, `${title} ${text}`),
      ...getPlace(id, MAPS.niigata, x, y),
    };
  });
}

async function readRiver(folder, name) {
  const page = new TextDecoder("shift_jis").decode(await readFile(`${folder}/${name}.html`));
  const spots = new Map(
    [...page.matchAll(SPOT_OF_RIVER)].map(([, x, y, picture]) => [picture, { x, y }]),
  );
  return [...page.matchAll(PICTURE_OF_RIVER)]
    .filter(([, , picture]) => spots.has(picture))
    .map(([, id, picture]) => {
      const { x, y } = spots.get(picture);
      return { id, spot: RIVERS[id], ...getPlace(id, MAPS[name], x, y) };
    });
}

export default {
  read: async (folder) =>
    (
      await Promise.all([
        readNiigata(folder),
        readRiver(folder, "chikuma"),
        readRiver(folder, "saigawa"),
      ])
    ).flat(),
  pickCameras: (cameras) => cameras.filter(({ spot }) => spot),
  getId: ({ id }) => id,
  getAddress: ({ id }) => getRoadPictures("hokuriku", [id]).fullPicture,
  isCard: ({ bytes }) => bytes === CARD_BYTES,
  toRow: ({ id, spot, latitude, longitude }) => [
    id,
    nameTown({ latitude, longitude }) ?? "Niigata",
    spot,
    latitude,
    longitude,
  ],
};
