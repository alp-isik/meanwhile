// src/cameras/roads/national-roads-of-japan.json: the cameras along the national roads of Japan, from Hokkaido to Okinawa, that stand
// together in the "Road Information Provision System" of the ministry, for who looks up their own town.
//
// 81.html to 90.html: https://www.road-info-prvs.mlit.go.jp/roadinfo/pc/pcImage_81_1.html, one page for each part of the country. The list
//   of its cameras stands in the page, with the road, the exact degrees and the last three pictures of each.
import { findNearest, toPoints } from "../../src/globe/sphere.js";
import { readText } from "../road-pictures.js";
import { nameTown, readPlacesOf } from "../road-rows.js";

const PARTS = [81, 82, 83, 84, 85, 86, 87, 88, 89, 90];
// A camera, with its pictures as the only braces inside.
const CAMERA = /\{"doro_gazo_joho_kanri_id"(?:[^{}]|\{[^{}]*\})*\}/g;
const NATIONAL_ROAD = /^国道(\d+)号/;
const EXPRESSWAYS = {
  東北中央自動車道: "Tohoku-Chuo Expressway",
  北近畿豊岡自動車道: "Kita-Kinki-Toyooka Expressway",
  京奈和自動車道: "Keinawa Expressway",
  伊豆縦貫自動車道: "Izu-Jukan Expressway",
  松江自動車道: "Matsue Expressway",
  山陰道: "San-in Expressway",
  尾道自動車道: "Onomichi Expressway",
  三陸沿岸道路: "Sanriku Coastal Road",
  東九州自動車道: "Higashi-Kyushu Expressway",
  津軽自動車道: "Tsugaru Expressway",
  九州中央自動車道: "Kyushu-Chuo Expressway",
  日本海東北自動車道: "Nihonkai-Tohoku Expressway",
  秋田自動車道: "Akita Expressway",
  西広島バイパス: "Nishi-Hiroshima Bypass",
  東広島呉自動車道: "Higashihiroshima-Kure Expressway",
  鳥取自動車道: "Tottori Expressway",
  上北自動車道: "Kamikita Expressway",
  釜石自動車道: "Kamaishi Expressway",
  南九州自動車道: "Minami-Kyushu Expressway",
  中部横断自動車道: "Chubu-Odan Expressway",
  中九州横断道路: "Naka-Kyushu Odan Road",
  有明海沿岸道路: "Ariake Sea Coastal Road",
  能越自動車道: "Noetsu Expressway",
  西九州自動車道: "Nishi-Kyushu Expressway",
  名阪国道: "Meihan National Highway",
};
// "Toyosato, Hidaka Town, Saru County, Hokkaido Prefecture". Many cameras have only their road there.
const DISTRICT = /^([A-Z][a-z]+), .+ Prefecture$/;
// "20261228052000/s_82C00753.jpg" is the small picture of 82C00753.jpg. Others end in ".jpeg".
const FILE = /s_(\w+\.jpe?g)$/;
const WORKS = 1;
// The list says that they work, but they send a notice, an old picture by day, a broken one or one over 1.5 MB. A few more show a
// building right in front, or a post over most of the view.
const OUT = new Set(
  `
    811170011B 82C00123 82C00548 82C00644 82C00645 82C00679 82C00980 82C01219 82C01579 82C01700 82C01780 82C01783 82C01785 82C02187 82C02483 83C02005
    84C01761 85C01756 85C01762 85C01765 85C01771 85C01772 85C01774 85C01777 85C01836 85C01952 85C01958 85C02047 85C02055 85C02058 85C02062 85C02078
    85C02084 85C02283 85C02491 85C02864 85C02883 85C02889 85C02946 85C02948 85C03231 85C03640 85C03641 85C03718 85C03863 85C04278 85C04372 85C04412
    85C04481 85C04735 85C04736 85C04738 85C04742 85C04749 85C04763 85C04885 85C04932 85C05288 85C05421 85C05795 86C00414 86C03572 87C02440 87C02453
    87C02863 87C02891 87C03970 89C00166 89C00170 89C00171 89C00214 89C00216 89C00224 89C00226 89C00228 89C00230 89C00231 89C00243 89C00244 89C00245
    89C00246 89C00247 89C00250 89C00252 89C00260 89C00261 89C00262 89C00263 89C00264 89C00419 89C00441 89C00451 89C00579 89C00829 89C00847 89C00852
    89C00853 89C00854 89C00855 89C00870 89C00872 89C00898 89C00899 89C00957 89C00959 89C00960 89C00965 89C00967 89C00972 89C00975 89C00976 89C00982
    89C00996 89C01000 89C01002 89C01060 89C01066 89C01067 89C01080 89C01097 89C01102 89C01132 89C01164 89C01612 89C01622 89C01685 89C01788 89C01793
    89C01803 89C01812 89C01813 89C01881 89C01952 89C01991 89C02094 89C02111 89C02123 89C02127 89C02131 89C02141 89C02144 89C02145 89C02146 89C02158
    89C02159 89C02230 89C02233 89C02238 89C02239 89C02241 89C02243 89C02320 89C02352 89C02408 89C02553 89C02566 89C02625 89C02647 89C02661 89C02675
  `
    .trim()
    .split(/\s+/),
);
// Many of these cameras are in from the sites of the offices.
const OF_THE_OFFICES = ["japan", "hokuriku", "niigata", "toyama", "ishikawa", "fukui"];
const SAME_CAMERA_KM = 0.1;

const toPlainLetters = (text) => text.normalize("NFKC");
const toDegrees = (text) => Number(Number(text).toFixed(4));
const isWorking = ({ fileList }) => fileList.some(({ kiki_jotai_cd }) => kiki_jotai_cd === WORKS);

function nameWay(road) {
  const [, number] = NATIONAL_ROAD.exec(road) ?? [];
  return number ? `National Route ${number}` : EXPRESSWAYS[road.replace(/^E\d+A?/, "")];
}

export default {
  async read(folder) {
    const pages = await Promise.all(PARTS.map((part) => readText(folder, `${part}.html`)));
    const lists = OF_THE_OFFICES.map((name) =>
      readPlacesOf(new URL(`../../src/cameras/roads/${name}.json`, import.meta.url)),
    );
    const others = toPoints((await Promise.all(lists)).flat());
    return pages
      .flatMap((page) => page.match(CAMERA).map((camera) => JSON.parse(camera)))
      .filter((camera) => !OUT.has(camera.doro_gazo_joho_kanri_id) && isWorking(camera))
      .map((camera) => ({
        id: FILE.exec(camera.fileList[0].file)[1],
        way: nameWay(toPlainLetters(camera.teikyo_rosen_mei)),
        district: DISTRICT.exec(camera.shozaichi_en)?.[1],
        latitude: toDegrees(camera.gis_point[1]),
        longitude: toDegrees(camera.gis_point[0]),
      }))
      .filter((camera) => findNearest(others, camera).km > SAME_CAMERA_KM);
  },
  toRow: ({ id, way, district, latitude, longitude }) => [
    id,
    nameTown({ latitude, longitude }) ?? "Japan",
    district ? `${way} at ${district}` : way,
    latitude,
    longitude,
  ],
};
