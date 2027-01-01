// src/cameras/roads/magelang.json: the traffic cameras of Magelang, a city between the volcanoes of Java. It writes no license.
//
// list.html: https://cctv.magelangkota.go.id/
import { readText } from "../road-pictures.js";

// The list has only names, no places. These stand at a school, a hospital, a market or a square that OpenStreetMap knows. A crossing that is
// not on the map stands in the middle of the city, which is 7 km long. The others look at riders from close by, or only at asphalt.
const HOSPITAL = [-7.4412, 110.2245];
const SCHOOL = [-7.4688, 110.218];
const HEALTH_CENTER = [-7.463, 110.2255];
const MARKET = [-7.485, 110.224];
const JALAN_PEMUDA = [-7.4805, 110.2195];
const CITY = [-7.47, 110.218];
const SPOTS = {
  2: ["Soerojo Hospital, to the north", ...HOSPITAL],
  42: ["Soerojo Hospital, to the south", ...HOSPITAL],
  70: ["Jalan Ahmad Yani at the Pendowo school, to the east", -7.4469, 110.2236],
  54: ["Junior High School 1, to the north", ...SCHOOL],
  53: ["Junior High School 1, to the south", ...SCHOOL],
  65: ["The junction at the BNI bank", -7.4742, 110.2163],
  41: ["The town square Alun-Alun", -7.4772, 110.2183],
  20: ["Jalan Pemuda at Hotel Sumber Waras, to the north", -7.483, 110.2207],
  51: ["The junction at Christian Vocational School 1", -7.4737, 110.2159],
  60: ["The social office, to the south", -7.476, 110.216],
  26: ["Cacaban junction, to the west", -7.477, 110.212],
  47: ["The health center of Wates, to the north", ...HEALTH_CENTER],
  46: ["The health center of Wates, to the south", ...HEALTH_CENTER],
  11: ["Rejowinangun junction, to the north", ...MARKET],
  12: ["The monument at Rejowinangun junction", ...MARKET],
  50: ["Sumbing junction, to the north", ...JALAN_PEMUDA],
  28: ["Sumbing junction, to the west", ...JALAN_PEMUDA],
  18: ["Sumbing junction, with its zebra crossing", ...JALAN_PEMUDA],
  6: ["Kodim junction, to the north", ...CITY],
  32: ["The old bridge at Kodim junction", ...CITY],
  7: ["CPM junction, to the north", ...CITY],
  37: ["CPM junction, to the east", ...CITY],
  3: ["Safari junction, to the north", ...CITY],
  30: ["Safari junction, to the west", ...CITY],
  4: ["Safari junction, to the south", ...CITY],
  39: ["Kupatan junction", ...CITY],
  21: ["Kupatan junction, to the west", ...CITY],
  76: ["Satpol junction, to the northeast", ...CITY],
  77: ["Satpol junction, to the south", ...CITY],
  94: ["Pantiperry, to the north", ...CITY],
  103: ["Pantiperry, to the south", ...CITY],
  59: ["The education office, to the east", ...CITY],
};

const CAMERA = /"id":(\d+),"name":"[^"]*","hls_link":"([^"]*)"/g;
const VIDEO = /^https:\/\/([\w.]+)\.magelangkota\.go\.id\/memfs\/([\w-]+)\.m3u8$/;

// The page holds its list as text inside HTML.
async function read(folder) {
  const page = (await readText(folder, "list.html"))
    .replaceAll("&quot;", '"')
    .replaceAll("\\/", "/");
  return [...page.matchAll(CAMERA)].map(([, number, link]) => {
    const [, server, name] = VIDEO.exec(link) ?? [];
    return { number, id: `${server}/${name}` };
  });
}

function getAddress({ id }) {
  const [server, name] = id.split("/");
  return `https://${server}.magelangkota.go.id/memfs/${name}.jpg`;
}

export default {
  read,
  pickCameras: (cameras) => cameras.filter(({ number }) => SPOTS[number]),
  getId: ({ id }) => id,
  getAddress,
  toRow({ number, id }) {
    const [spot, latitude, longitude] = SPOTS[number];
    return [id, "Magelang", spot, latitude, longitude];
  },
};
