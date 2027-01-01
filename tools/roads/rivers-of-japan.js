// src/cameras/roads/rivers-of-japan.json: the cameras along the rivers of Japan, of the ministry and of the prefectures, that stand together in its
// "River Disaster Information" (Government of Japan Standard Terms of Use 2.0, that fits CC BY 4.0).
//
// The site asks everybody not to collect from it with tools, and refuses scripts. So nothing here asks it: the list is an open copy, and its
// pictures load only in the browser of a visitor.
// cameras.json: lib/live-camera/river-cameras.json of https://github.com/kimito-link/surechigai-romi.link, from December 2, 2026
// rivers.json: the English names of the rivers, from Wikidata (CC0), the answer of https://query.wikidata.org/sparql?format=json to
//   SELECT ?r ?ja ?en ?c WHERE { ?r wdt:P31/wdt:P279* wd:Q4022; wdt:P17 wd:Q17; rdfs:label ?ja; rdfs:label ?en.
//   FILTER(LANG(?ja)="ja") FILTER(LANG(?en)="en") OPTIONAL { ?r wdt:P625 ?c } }
import { findNearest, toPoints } from "../../src/globe/sphere.js";
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const PICTURE = /^https:\/\/cam\.river\.go\.jp\/cam\/now\/(\w+)\.jpg$/;
const PREFECTURES = {
  北海道: "Hokkaido",
  青森県: "Aomori",
  岩手県: "Iwate",
  宮城県: "Miyagi",
  秋田県: "Akita",
  山形県: "Yamagata",
  福島県: "Fukushima",
  茨城県: "Ibaraki",
  栃木県: "Tochigi",
  群馬県: "Gunma",
  埼玉県: "Saitama",
  千葉県: "Chiba",
  東京都: "Tokyo",
  神奈川県: "Kanagawa",
  新潟県: "Niigata",
  富山県: "Toyama",
  石川県: "Ishikawa",
  福井県: "Fukui",
  山梨県: "Yamanashi",
  長野県: "Nagano",
  岐阜県: "Gifu",
  静岡県: "Shizuoka",
  愛知県: "Aichi",
  三重県: "Mie",
  滋賀県: "Shiga",
  京都府: "Kyoto",
  大阪府: "Osaka",
  兵庫県: "Hyogo",
  奈良県: "Nara",
  和歌山県: "Wakayama",
  鳥取県: "Tottori",
  島根県: "Shimane",
  岡山県: "Okayama",
  広島県: "Hiroshima",
  山口県: "Yamaguchi",
  徳島県: "Tokushima",
  香川県: "Kagawa",
  愛媛県: "Ehime",
  高知県: "Kochi",
  福岡県: "Fukuoka",
  佐賀県: "Saga",
  長崎県: "Nagasaki",
  熊本県: "Kumamoto",
  大分県: "Oita",
  宮崎県: "Miyazaki",
  鹿児島県: "Kagoshima",
  沖縄県: "Okinawa",
};
// The ones that Wikidata does not have, with the most cameras.
const MORE_RIVERS = {
  宇治川: "Uji River",
  阿賀川: "Aga River",
  三篠川: "Misasa River",
  新釧路川: "Shin-Kushiro River",
  男鹿川: "Ojika River",
  豊川放水路: "Toyokawa Floodway",
  斐伊川放水路: "Hii River Floodway",
  大河津分水路: "Ōkōzu Diversion Channel",
  利根運河: "Tone Canal",
  下新川海岸: "Shimoniikawa Coast",
  霞ヶ浦: "Lake Kasumigaura",
  "霞ヶ浦・常陸利根川": "Lake Kasumigaura and Hitachi-Tone River",
};
// The room of a gate, and a playground.
const BAD_VIEWS = /ゲート室|児童公園/;
// What the name of a camera says about its place. The first one that fits counts.
const THINGS = [
  [/ダム/, "at a dam"],
  [/水門/, "at a water gate"],
  [/樋門|樋管/, "at a sluice"],
  [/排水機場|揚水機場|ポンプ場/, "at a pumping station"],
  [/堰/, "at a weir"],
  [/橋/, "at a bridge"],
  [/合流/, "where two rivers meet"],
  [/河口/, "at the mouth"],
  [/観測所/, "at a water gauge"],
];
// "70.4kp", "KP19.8" and "7k200".
const KM = /kp?\s*(\d{1,3}(?:\.\d+)?)|(\d{1,3}(?:\.\d+)?)\s*k/i;
const PARTS = [
  [/上流$/, "Upper "],
  [/中流$/, "Middle "],
  [/下流$/, "Lower "],
];

const toDegrees = (number) => Number(number.toFixed(5));
const toPlainText = (text) => (text ?? "").normalize("NFKC").trim();

// "Tama Gawa" and "Kinu-gawa River" are the Tama and the Kinu River, "Edogawa" the Edogawa River, and "Nigori River  (Fukushima City)" the
// Nigori River.
const toRiverName = (label) =>
  label
    .replace(/\s*\(.*|,.*/, "")
    .replace(/[\s-](?:gawa|kawa)(?: River)?$/i, " River")
    .replace(/(?:gawa|kawa)$/, "$& River")
    .trim();

function readRivers({ results }) {
  const rivers = results.bindings.map(({ ja, en, c }) => {
    const [longitude, latitude] = (c?.value.match(/-?[\d.]+/g) ?? []).map(Number);
    const word = ja.value.replace(/\s*[（(].*/, "");
    return { word, name: toRiverName(en.value), latitude, longitude };
  });
  return Map.groupBy(
    rivers.filter(({ name }) => /^\p{Lu}.* River$/u.test(name)),
    ({ word }) => word,
  );
}

// The English name of a river. Of two with the same signs the nearest one counts, because they can sound different.
function findRiver(rivers, word, spot) {
  const all = rivers.get(word) ?? [];
  if (new Set(all.map(({ name }) => name)).size < 2) {
    return all[0]?.name;
  }
  const withPlace = all.filter(({ latitude }) => latitude !== undefined);
  return withPlace.length === 0
    ? undefined
    : withPlace[findNearest(toPoints(withPlace), spot).index].name;
}

function nameRiver(rivers, { river, prefecture, lat, lng }) {
  const spot = { latitude: lat, longitude: lng };
  const word = toPlainText(river).replace(/\(.*/, "");
  const whole = MORE_RIVERS[word] ?? findRiver(rivers, word, spot);
  if (whole) {
    return whole;
  }
  const [end, part] = PARTS.find(([end]) => end.test(word)) ?? [
    /^旧/,
    word.startsWith("旧") && "Old ",
  ];
  const main = part && findRiver(rivers, word.replace(end, ""), spot);
  if (main) {
    return part + main;
  }
  const kind = /海岸/.test(word) ? "Coast" : /川$|川水系$/.test(word) ? "River" : "Water";
  return `${kind} in ${PREFECTURES[prefecture]}`;
}

function describePlace(name) {
  const text = toPlainText(name);
  const [, before, after] = KM.exec(text) ?? [];
  const bank = /左岸/.test(text) ? "left bank" : /右岸/.test(text) ? "right bank" : null;
  const [, thing] = THINGS.find(([word]) => word.test(text)) ?? [];
  return [before || after ? `km ${Number(before ?? after)}` : null, thing, bank].filter(Boolean);
}

export default {
  async read(folder) {
    const { cameras } = await readList(folder, "cameras.json");
    const rivers = readRivers(await readList(folder, "rivers.json"));
    return cameras.map((camera) => ({ ...camera, riverName: nameRiver(rivers, camera) }));
  },
  pickCameras: (cameras) =>
    cameras.filter(({ imageUrl, name }) => PICTURE.test(imageUrl) && !BAD_VIEWS.test(name)),
  // The offices of the ministry show some of the same cameras on their own sites.
  otherList: ["japan", "hokuriku"],
  toRow({ imageUrl, name, riverName, prefecture, lat, lng }) {
    const [, id] = PICTURE.exec(imageUrl);
    const town = nameTown({ latitude: lat, longitude: lng }) ?? PREFECTURES[prefecture];
    const spot = [riverName, ...describePlace(name)].join(", ");
    return [id, town, spot, toDegrees(lat), toDegrees(lng)];
  },
};
