// src/cameras/roads/niigata.json: the cameras along the rivers and the roads of Niigata in Japan, of the prefecture, its towns and the
// expressways (the terms of the prefecture), for who looks up their own town.
//
// list.html: https://www.live-cam.pref.niigata.jp/, a map with the cameras of many owners. The ones with a number of six digits belong to
//   the state, and stand in hokuriku.json.
// addresses.csv: see ../japanese-places.js
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readJapanesePlaces } from "../japanese-places.js";
import { readText } from "../road-pictures.js";
import { findNearest, toPoints } from "../../src/globe/sphere.js";
import { nameTown } from "../road-rows.js";

const CAMERA_ON_MAP =
  /class='ad\/([^']*)' href='camera\/pc\/([^']+)' title='([^']*)'><img[^>]*top:([\d.]+)px;left:([\d.]+)px/g;
const OF_THE_STATE = /^\d{6}\./;
const OF_A_RIVER = /^(now_|224|gimyou|umikawa)/;
// A notice instead of a picture, two whose picture stands still, two broken lenses and a playground.
const OUT = new Set([
  "now_291.jpg",
  "now_331.jpg",
  "now_332.jpg",
  "hirokami.jpg",
  "yunotani.jpg",
  "kariyata.jpg",
]);

// A camera with no address: its place on the drawn map, about 1 km from the truth (the same map as in hokuriku.js).
const toDegrees = (left, top) => ({
  latitude: Number((2.1394e-5 * left - 2.09436e-3 * top + 38.584295).toFixed(4)),
  longitude: Number((2.65776e-3 * left + 6.29e-6 * top + 137.583048).toFixed(4)),
});

// Longer names first: "黒川流末川" is not "黒川". A river whose name I could not read for sure has no name here.
const RIVERS = {
  派川新井郷川分水路: "Niigo River diversion",
  大通川放水路: "Odori River channel",
  稲葉川放水路: "Inaba River channel",
  黒川流末川: "Kuro River",
  小阿賀野川: "Koagano River",
  阿賀野川: "Agano River",
  足柄沢川: "Ashigarasawa River",
  中ノ口川: "Nakanokuchi River",
  正善寺川: "Shozenji River",
  五十嵐川: "Ikarashi River",
  刈谷田川: "Kariyata River",
  西之沢川: "Nishinosawa River",
  十二沢川: "Junisawa River",
  布施谷川: "Fuseya River",
  表沢川: "Omotesawa River",
  帆柱川: "Hobashira River",
  田麦川: "Tamugi River",
  三国川: "Saguri River",
  落堀川: "Ochibori River",
  中条川: "Nakajo River",
  安野川: "Anno River",
  加治川: "Kaji River",
  坂井川: "Sakai River",
  鯖石川: "Sabaishi River",
  別山川: "Betsuyama River",
  矢代川: "Yashiro River",
  渋江川: "Shibue River",
  魚野川: "Uono River",
  貝喰川: "Kaibami River",
  栖吉川: "Suyoshi River",
  浄土川: "Jodo River",
  猿橋川: "Sarubashi River",
  渋海川: "Shibumi River",
  稲葉川: "Inaba River",
  加茂川: "Kamo River",
  保倉川: "Hokura River",
  柿崎川: "Kakizaki River",
  島田川: "Shimada River",
  羽茂川: "Hamochi River",
  滝谷川: "Takiya River",
  能代川: "Noshiro River",
  下条川: "Gejo River",
  佐梨川: "Sanashi River",
  西又川: "Nishimata River",
  破間川: "Aburuma River",
  能生川: "No River",
  田海川: "Toumi River",
  常浪川: "Tokonami River",
  早出川: "Haide River",
  柴橋川: "Shibahashi River",
  中田川: "Nakata River",
  胎内川: "Tainai River",
  大荒川: "Oara River",
  三面川: "Miomote River",
  高根川: "Takane River",
  儀明川: "Gimyo River",
  仙見川: "Senmi River",
  信濃川: "Shinano River",
  中津川: "Nakatsu River",
  大野川: "Ono River",
  太田川: "Ota River",
  黒川: "Kuro River",
  田川: "Ta River",
  新川: "Shin River",
  海川: "Umi River",
  姫川: "Hime River",
  荒川: "Ara River",
  関川: "Seki River",
  鵜川: "U River",
};
const EXPRESSWAYS = {
  上信越: "Joshin-etsu Expressway",
  関越道: "Kan-etsu Expressway",
  北陸道: "Hokuriku Expressway",
  磐越道: "Ban-etsu Expressway",
  日本海東北道: "Nihonkai-Tohoku Expressway",
};
// The cameras whose words name no address.
const SPOTS = {
  "kangawa.jpg": "National Route 345 at Kangawa",
  "kariwa.jpg": "Prefectural road at Kariwa",
  "himizo.jpg": "National Route 291 at Himizo",
  "uwaseki.jpg": "National Route 353 at Uwaseki",
  "kuwagarazawa.jpg": "Prefectural road at Kuwagarazawa",
  "inakura.jpg": "National Route 252 at Inakura",
  "nakasenda.jpg": "National Route 252 at Nakasenda",
  "SnapshotJPEG.jpg": "National Route 253 at Hakka",
  "nishinoura.jpg": "The road below the railway",
  "cam_banetu_yasuda-ic.jpg": "Ban-etsu Expressway at Yasuda",
  "cam_banetu_mikawa-ic.jpg": "Ban-etsu Expressway at Mikawa",
  "cam_banetu_tugawa-ic.jpg": "Ban-etsu Expressway at Tsugawa",
  "cam_nitou_seirousibata-ic.jpg": "Nihonkai-Tohoku Expressway at Seiro-Shibata",
  "cam_nitou_tainai-bs.jpg": "Nihonkai-Tohoku Expressway at Tainai",
  "NNG01.jpg": "Hokuriku Expressway at Kurosaki",
  "cam_kanetu_hakkaibashi.jpg": "Kan-etsu Expressway at Hakkai Bridge",
  "cam_kanetu_horinouti-pa.jpg": "Kan-etsu Expressway at Horinouchi",
  "NNO02.jpg": "Hokuriku Expressway at the Kariyata River",
  "NNO01.jpg": "Hokuriku Expressway at Kamigata",
  "NNO03.jpg": "Kan-etsu Expressway at Koshiji",
  "cam_hokuriku_oogata-pa.jpg": "Hokuriku Expressway at Ogata",
  "NJE01.jpg": "Hokuriku Expressway at Oyashirazu, over the sea",
  "now_283.jpg": "Nishimata River at Horinouchi",
  "now_236.jpg": "Odori River channel, the weir",
  "now_235.jpg": "Odori River channel, the water gate",
  "now_239.jpg": "Ikarashi River, the basin for its floods",
  "now_238.jpg": "Ikarashi River, the basin for its floods",
  "senmigawa.jpg": "Senmi River at Senmigawa Bridge",
  "shinchitose.jpg": "Noshiro River at Shin-Chitose Bridge",
  "ohkawa.jpg": "Haide River at Okawa Bridge",
  "gobuichi.jpg": "The river at Gobuichi",
  "G41B11101.jpg": "The road at Kamisugoro",
  "bijinn-view.jpg": "Bijinbayashi, the beech forest",
  "matsunoyama.jpg": "Matsunoyama from the tower of Kyororo",
  "akadomari.jpg": "The harbor of Akadomari",
  "manowan.jpg": "Mano Bay",
  "negai.jpg": "The coast of Onogame and Futatsugame",
  "muikamachieki.jpg": "Muikamachi and Mount Sakado",
  "spur.jpg": "The Uonuma basin from the Ishiuchi Maruyama ski area",
  "licam_50.jpg": "Ishiuchi Maruyama ski area",
  "irihirose.jpg": "Irihirose from its hall",
  "sumon.jpg": "Sumon from the town office",
  "hirokami.jpg": "Hirokami from the town office",
  "yunotani.jpg": "Yunotani from its hall",
  "horinouchi.jpg": "Horinouchi from the town office",
  "kariyata.jpg": "Kariyata River from Patio Niigata",
  "umi.jpg": "Kashiwazaki Marina and the sea",
  "ikarashi.jpg": "Ikarashi River at Tajima",
  "yagigahana.jpg": "The cliff of Yagigahana",
  "tochiocamera.jpg": "Nishitani River at Tochio",
  "teradomari.jpg": "The harbor of Teradomari",
  "yasuzuka.jpg": "Cupid Valley ski area",
  "tokimesse.jpg": "The city from Toki Messe",
};

// The districts without a name in our letters in the address data.
const READINGS = {
  青野: "Aono",
  浦柄: "Uragara",
  弥彦: "Yahiko",
  本道: "Hondo",
  東条: "Tojo",
  塩殿: "Shiodono",
  芦ケ崎: "Ashigasaki",
  岩沢: "Iwasawa",
  山本: "Yamamoto",
  土樽: "Tsuchitaru",
  湯沢: "Yuzawa",
  杉野沢: "Suginosawa",
  二俣: "Futamata",
  坂口新田: "Sakaguchi Shinden",
  窪松原: "Kubomatsubara",
  安江: "Yasue",
  中田: "Nakada",
  加納: "Kano",
  上条: "Jojo",
  飛田新田: "Hida Shinden",
  今井町: "Imaimachi",
  上新田: "Kamishinden",
  下船渡: "Shimofunato",
  坂田: "Sakata",
  石沢: "Ishizawa",
  藤新田: "Fuji Shinden",
  滝谷新田: "Takiya Shinden",
  下条: "Gejo",
  黒水: "Kuromizu",
  天神林: "Tenjinbayashi",
  桂: "Katsura",
  田海: "Toumi",
  大沢: "Osawa",
  小滝: "Kotaki",
  関山: "Sekiyama",
};

const WRONG_PLACE_KM = 8;
const getKm = (from, to) => findNearest(toPoints([from]), to).km;

const toDigits = (wide) =>
  wide.replace(/[０-９]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) - 0xfee0));

function nameWay(file, words) {
  if (OF_A_RIVER.test(file)) {
    return RIVERS[Object.keys(RIVERS).find((name) => words.includes(name))] ?? "The river";
  }
  const expressway = Object.keys(EXPRESSWAYS).find((name) => words.includes(name));
  const road = /国道([0-9０-９]+)号/.exec(words)?.[1];
  if (expressway) {
    return EXPRESSWAYS[expressway];
  }
  if (road) {
    return `National Route ${toDigits(road)}`;
  }
  return "Prefectural road";
}

export default {
  async read(folder) {
    const [list, findPlace] = await Promise.all([
      readText(folder, "list.html"),
      readJapanesePlaces(folder, "新潟県"),
    ]);
    return [...list.matchAll(CAMERA_ON_MAP)]
      .filter(([, , file]) => !OF_THE_STATE.test(file) && !OUT.has(file))
      .map(([, details, file, title, top, left]) => {
        const [, , place = "", about = ""] = details.split(",");
        const words = `${title} ${place} ${about}`;
        const onMap = toDegrees(Number(left), Number(top));
        // The map is right to 1 km or so: an address far from it is another place with the same name.
        const found = [about, place, title]
          .map(findPlace)
          .find((one) => one && getKm(one, onMap) < WRONG_PLACE_KM);
        const { latitude, longitude } = found ?? onMap;
        const name = found && (found.name ?? READINGS[found.district]);
        const way = nameWay(file, words);
        return {
          file,
          spot: SPOTS[file] ?? (name ? `${way} at ${name}` : way),
          latitude,
          longitude,
        };
      });
  },
  getId: ({ file }) => file,
  getAddress: ({ file }) => getRoadPictures("niigata", [file]).fullPicture,
  isNight: true,
  toRow: ({ file, spot, latitude, longitude }) => [
    file,
    nameTown({ latitude, longitude }) ?? "Niigata",
    spot,
    latitude,
    longitude,
  ],
};
