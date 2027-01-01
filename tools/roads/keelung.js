// src/cameras/roads/keelung.json: the traffic cameras of Keelung, the harbor city in the north of Taiwan (Open Government Data License,
// version 1.0).
//
// list.csv: https://www.klcg.gov.tw/wSite/public/Attachment/016/f1728008895657.csv of https://data.gov.tw/en/datasets/59458
import { readText } from "../road-pictures.js";

// The list has its streets only in Chinese. A camera with no words here stays out: it did not answer.
const SPOTS = {
  "9cc4ca1c": "Jijin 1st Road, off Freeway 3",
  "41b0eff2": "Zhongzheng Road at Xiangfeng Street",
  e39b2843: "Yuanyuan Road, Nuannuan interchange",
  facd4662: "Dongxin Road at Chongfa Street",
  bf14f2af: "Mingde 1st Road at Guangming Road",
  "70cf7bac": "Xiao 2nd Road at Zhong 4th Road",
  "55c38316": "Zhongzheng Road at Xin 1st Road",
  "6972615b": "Zhengxin Road at Xin 1st Road",
  "582d9c95": "Beining Road at Xiangfeng Street",
  a1951422: "Zhongshan 1st Road, west side of the harbor",
  fe7f8d20: "Zhongzheng Road at Yi 1st Road",
  f29f13e0: "Ren 2nd Road at Ai 3rd Road",
  "1c8ebc07": "Zhong 1st Road at Xiao 2nd Road",
  a4fbca47: "Jijin 1st Road at Jijin 2nd Road",
  "79735f24": "Jijin 2nd Road, Dawulun",
  afc440ef: "Jijin 1st Road, Jijin interchange",
  "6613ea0b": "Jijin 3rd Road",
  f40905ec: "Zhongshan 2nd Road, west harbor",
  cce885d5: "Highway 62A at Donghai Street",
  d732959c: "Shijian Road at Dunan Street",
  "4e6b2984": "Zhongshan 1st Road at Zhong 1st Road",
  48603956: "Ren 1st Road at Ai 3rd Road",
  "1098d034": "Zhongzheng Road at Zhengbin Road",
  "01d5a434": "Gangxi Street at the north railway station",
  a6897937: "Zhongshan 1st Road at Gangxi Street",
  "05c7e2d9": "Ren 2nd Road at Ai 6th Road",
  "5dc09fe8": "Xin 2nd Road at Yi 4th Road",
  ed3956e0: "Maijin Road at Chang Gung Hospital",
  "86dd979f": "Highway 62A at Xiaodong Road, to the east",
  e34dd3c2: "Highway 62A at Xiaodong Road, to the west",
  e396f4c8: "Shenxi Road at Xiaodong Road",
  "108ffee4": "Anyi Road at Xiding Road",
  "6c944104": "Dean Road at Fuxing Road",
  "47668ccf": "Zhongzheng Road at Beining Road",
  "15c4860f": "Maijin Road at Leli 3rd Road",
  cc6b56ab: "Zhengbin Road",
  "7a0cfa17": "Dean Road, off the interchange",
  "2509bb1d": "Tiaohe Street at Shen'aokeng Road",
  c78e20a2: "Beining Road at Tiaohe Street",
  "98a31378": "Fuxing Road at Zhonghe Road",
  "24c20536": "Dunan Road at Qianxiang Bridge",
  "64253e5c": "Beining Road at Xiangfeng Street, camera 2",
  d2fd095d: "Zhongzheng Road at Xiangfeng Street, camera 2",
  "8edd00b1": "Zhongzheng Road at Zhengbin Road, to the west",
  "779d5831": "Zhongzheng Road at Zhengbin Road, to the east",
  "31fb51dc": "Highway 62A at Xiaodong Road, south side",
  b97b5980: "Highway 62A at Xiaodong Road, north side",
  "2df67f02": "Shen'aokeng Road at Xiaodong Road, to the east",
  "8ec8cebd": "Shen'aokeng Road at Xiaodong Road, to the west",
  b872ad93: "Shen'aokeng Road at Xiaodong Road, to the northwest",
  d6dee07c: "Zhongzheng Road at Beining Road and Xiangfeng Street",
  "123f54a1": "Shen'aokeng Road at Shenxi Road",
};

// The newer cameras, that the list does not have yet: https://www.twipcam.com/ names them, with their streets and places.
const NEWER = [
  ["c9a99974", "Anle Road at Maijin Road", 25.1201, 121.7225],
  ["7add3ec8", "Jijin 1st Road at Lane 208", 25.1419, 121.7097],
  ["b5c9cfa1", "Maijin Road at Bade Road", 25.1144, 121.7287],
  ["98f747e4", "Wenming Road at Wenhua Road", 25.1544, 121.7324],
  ["479eb795", "Dean Road, ramp of the interchange", 25.1502, 121.7251],
  ["13c398d2", "Yuanyuan Road at Nuanjiang Bridge", 25.1026, 121.7403],
  ["8ac41eaa", "Yuanyuan Road at Lane 152", 25.0983, 121.7487],
  ["2dd73593", "Baifu Bridge, Bailiu Street at Dunan Street", 25.0848, 121.6938],
  ["24b2e625", "Ai 3rd Road at Ren 5th Road", 25.1269, 121.7417],
  ["10afbef6", "Zhong 1st Road at Xiao 4th Road, the harbor", 25.1313, 121.7403],
  ["0ff6abfc", "Shenxi Road at Shenmei Street", 25.1351, 121.7828],
  ["4654972b", "Anle Road at Anhe 1st Street", 25.1214, 121.724],
  ["81e2f04c", "Zhonghe Road, on-ramp of the interchange", 25.1456, 121.7212],
  ["4b0d8d8c", "Zhonghe Road, off-ramp of the interchange", 25.1446, 121.7223],
  ["2663d548", "Dongshi Street at Dongding Road", 25.0946, 121.739],
];

// Each line of the list as { id, latitude, longitude }.
async function read(folder) {
  const [head, ...lines] = (await readText(folder, "list.csv"))
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(","));
  const column = (line, name) => line[head.indexOf(name)];
  const inTheList = lines.map((line) => ({
    id: column(line, "VideoStreamURL").split("/").at(-1),
    latitude: Number(Number(column(line, "PositionLat")).toFixed(4)),
    longitude: Number(Number(column(line, "PositionLon")).toFixed(4)),
  }));
  const newer = NEWER.map(([id, spot, latitude, longitude]) => ({ id, spot, latitude, longitude }));
  return [...inTheList, ...newer];
}

export default {
  read,
  pickCameras: (cameras) => cameras.filter(({ id, spot }) => spot ?? SPOTS[id]),
  toRow: ({ id, spot = SPOTS[id], latitude, longitude }) => [
    id,
    "Keelung",
    spot,
    latitude,
    longitude,
  ],
};
