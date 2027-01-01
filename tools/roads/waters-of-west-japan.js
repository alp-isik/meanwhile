// src/cameras/roads/waters-of-west-japan.json: the river cameras of Kyoto Prefecture and of the city of Fukuoka in Japan that are not in
// rivers-of-japan.json (each has its own terms), for who looks up their own town.
//
// kyoto.js: https://chisuibousai.pref.kyoto.jp/sp/js/camera.js, the name and the exact degrees of each camera
// fukuoka.html: https://bousai.city.fukuoka.lg.jp/, a map with the name, the address and the exact degrees of each camera
import fs from "node:fs/promises";
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readText } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const KYOTO_CAMERA = /"(\d+)":\{"name":"[^"]*","lat":"([\d.]+)","lng":"([\d.]+)"/g;
const FUKUOKA_CAMERA =
  /fukuoka\.lg\.jp\/(\w+)\/moboImage\.jpg' width='160'>.*?coordinates":\[([\d.]+), *([\d.]+)\]/gs;

// What each camera sees, in our letters. A camera without a line here is out: a notice since 2010 (kyoto/41, 43, 52 and 75), a broken
// picture (kyoto/79), and the seven of Fukuoka that rivers-of-japan has too.
const VIEWS = {
  "kyoto/1": "Kamo River at Toba Bridge",
  "kyoto/2": "Kamo River at Sanjo Bridge",
  "kyoto/3": "Noda River",
  "kyoto/4": "Ote River at Kyoguchi Bridge",
  "kyoto/10": "Susutani River",
  "kyoto/11": "Katsura River at Hozu Bridge",
  "kyoto/12": "Isazu River",
  "kyoto/13": "Obata River at Ochiai Bridge",
  "kyoto/14": "Kamo River at Demachi Bridge",
  "kyoto/15": "Yamashina River",
  "kyoto/16": "Tenjin River",
  "kyoto/17": "Koizumi River",
  "kyoto/18": "Furu River",
  "kyoto/19": "Otani River at Yawata",
  "kyoto/20": "Fugenji River",
  "kyoto/21": "Yamada River",
  "kyoto/22": "Iseki River",
  "kyoto/23": "Wazuka River",
  "kyoto/24": "Sonobe River",
  "kyoto/25": "Takaya River",
  "kyoto/26": "Tawara River at Tonoda",
  "kyoto/27": "Sai River at Mononobe Bridge",
  "kyoto/28": "Yata River at Ankokuji",
  "kyoto/29": "Shiraku River",
  "kyoto/30": "Haze River",
  "kyoto/31": "Waku River",
  "kyoto/32": "Kobo River",
  "kyoto/33": "Takeno River at Miyake Bridge",
  "kyoto/34": "Fukuda River at Amino Bridge",
  "kyoto/35": "Sano River at Tamura Bridge",
  "kyoto/36": "Kawakamidani River",
  "kyoto/37": "Katsura River at the mouth of the Yuge River",
  "kyoto/38": "Tama River at Ide",
  "kyoto/39": "Tawara River",
  "kyoto/40": "Boga River",
  "kyoto/42": "Yohoro River",
  "kyoto/44": "Takano River",
  "kyoto/45": "Maki River",
  "kyoto/46": "Tsutsu River",
  "kyoto/47": "U River",
  "kyoto/48": "Takano River at the mouth of the Iwakura River",
  "kyoto/49": "Nishi-Takase River",
  "kyoto/50": "Shirasuna River",
  "kyoto/51": "Yamashirodani River",
  "kyoto/53": "Toshitani River",
  "kyoto/54": "Sogatani River at Amarube",
  "kyoto/55": "Inukai River",
  "kyoto/56": "Miya River at the mouth of the Kumohara River",
  "kyoto/57": "Kumidani River",
  "kyoto/58": "Konishi River",
  "kyoto/61": "Midajiro River",
  "kyoto/62": "Hasegawa River",
  "kyoto/63": "Aodani River",
  "kyoto/64": "Minamitani River",
  "kyoto/65": "Shibukawa River",
  "kyoto/66": "Umasaka River",
  "kyoto/67": "Amatsukami River",
  "kyoto/68": "Tehara River",
  "kyoto/69": "Boga River at Kodo",
  "kyoto/70": "Tenjin River",
  "kyoto/71": "Fudo River",
  "kyoto/72": "Naruko River",
  "kyoto/73": "Shinkawa River",
  "kyoto/74": "Nanatani River",
  "kyoto/76": "Yoneda River",
  "kyoto/77": "Manai River",
  "kyoto/78": "Kobo River at Kamiaraga Bridge",
  "kyoto/80": "Katsura River at Yamamoto",
  "kyoto/82": "Yura River, the lake of Ono Dam",
  "fukuoka/c001": "River at Futamatase Bridge",
  "fukuoka/c002": "River at Inari Bridge",
  "fukuoka/c003": "River at Harada Bridge",
  "fukuoka/c004": "River at Naka",
  "fukuoka/c005": "River at Watauchi Bridge",
  "fukuoka/c006": "River at Toko Bridge",
  "fukuoka/c007": "Naka River at Naka Bridge",
  "fukuoka/c010": "River at Ohara Bridge",
  "fukuoka/c011": "River at Taromaru Bridge",
  "fukuoka/c013": "River at Tashima Bridge",
  "fukuoka/c014": "River at Hashimoto Bridge",
  "fukuoka/c015": "Tatara River at Tatara Bridge",
  "fukuoka/c016": "River at Tsuya-honmachi Bridge",
  "fukuoka/c017": "River at Kusagae",
  "fukuoka/c018": "Hii River",
  "fukuoka/c019": "River at Hakata Bridge",
  "fukuoka/c021": "River at Ishigama",
};

const toDegrees = (number) => Number(Number(number).toFixed(4));

export default {
  async read(folder) {
    const kyoto = new TextDecoder("shift_jis").decode(await fs.readFile(`${folder}/kyoto.js`));
    const fukuoka = await readText(folder, "fukuoka.html");
    return [
      ...[...kyoto.matchAll(KYOTO_CAMERA)].map(([, number, latitude, longitude]) => ({
        id: `kyoto/${number}`,
        latitude: toDegrees(latitude),
        longitude: toDegrees(longitude),
      })),
      ...[...fukuoka.matchAll(FUKUOKA_CAMERA)].map(([, number, longitude, latitude]) => ({
        id: `fukuoka/${number}`,
        latitude: toDegrees(latitude),
        longitude: toDegrees(longitude),
      })),
    ];
  },
  pickCameras: (cameras) => cameras.filter(({ id }) => VIEWS[id]),
  getId: ({ id }) => id,
  getAddress: ({ id }) => getRoadPictures("waters-of-west-japan", [id]).fullPicture,
  isNight: true,
  toRow: ({ id, latitude, longitude }) => [
    id,
    nameTown({ latitude, longitude }) ?? "Japan",
    VIEWS[id],
    latitude,
    longitude,
  ],
};
