// src/cameras/roads/prefectures-of-japan.json: the cameras along the roads of ten more prefectures of Japan, and the waters of Hyogo, many of them for the snow in the
// mountains (each prefecture has its own terms), for who looks up their own town.
//
// tottori.json: https://tori-bousai.jp/arcgis/yukinavi2.geojson, exact degrees, and the time of the newest picture
// shimane.json5: https://www.roadi.pref.shimane.jp/data/point.json5, exact degrees
// shiga.json: https://www.shiga-douro.jp/api/datastore/map-data, exact degrees
// ehime_maps.json: https://www.pref.ehime.jp/dkanri/json/ehime_maps.json, exact degrees
// hiroshima.html: https://www.roadnavi.pref.hiroshima.lg.jp/camera_list.php, the address of each camera
// hiroshima.json: https://services8.arcgis.com/7WU6MyYwq0ewt100/arcgis/rest/services/dobox_camera/FeatureServer/0/query?where=1%3D1&outFields=*&f=json,
//   the open list of all cameras of Hiroshima, with exact degrees. Its cameras of the harbors and of the town of Saka come from there too.
// fukushima1.html to fukushima12.html, in UTF-8: https://absv1.f-road.info/ca/camList1.php?AID=1, the town and the name of each camera
// gunma1.html to gunma5.html: https://www.kendobousai-gunma.jp/photo/area1.html to area5.html, exact degrees in the link of each camera
// tochigi.html: https://www.kendo.pref.tochigi.lg.jp/roadcctv/m/menu.html, the town and the name of each camera
// izu-e.html, izu-s.html, snowlive.html and fujilive.html: https://izu-e.pref.shizuoka.jp/ and the three other sites of Shizuoka
// saga.json: { "sa-010": "県道多久牛津線(古賀宿交差点付近)" }, the words in each picture of https://www.sagacat.or.jp/roadinfo/camimage/map/map.html
// hyogo.html: https://hyogo.kasenkanshi.info/, exact degrees. The most of its cameras are in rivers-of-japan already.
// addresses.csv: see ../japanese-places.js. Fukushima, Tochigi, Shizuoka and Saga give no degrees, so there a camera stands in the
//   middle of its district, up to a few km off, or where ../places-of-japanese-roads.js says. One with no sure place is out.
import fs from "node:fs/promises";
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { getClockPictures } from "../../src/data/clock-picture.js";
import { readJapanesePlaces } from "../japanese-places.js";
import { PLACES_OF_JAPANESE_ROADS } from "../places-of-japanese-roads.js";
import { readList, readText } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const NATIONAL_ROAD = /(?:国道|\(国\))(\d+)号/;
const PARTS_OF_FUKUSHIMA = 12;
// Notices, two ways under a railway with people on foot right below, a view with only a blur or leaves, two underpasses whose picture is
// of April, and a lens that is dirty or scratched all over.
const OUT = new Set([
  "tottori/266",
  "shiga/30",
  "shiga/34",
  "shiga/232",
  "shimane/0311",
  "shizuoka/izu-s/shimoda/04_ena/ena",
  "shizuoka/izu-s/shimoda/13_oose/oose",
  "gunma/112",
  "gunma/125",
  "gunma/131",
  "gunma/213",
  "gunma/313",
  "gunma/314",
  "gunma/405",
  "gunma/407",
  "fukushima/067",
  "fukushima/102",
  "fukushima/107",
  "fukushima/2381",
  "fukushima/2681",
]);

// A field of a camera of Shimane: "route:'国道431号'" or "lat:35.37".
const SHIMANE_CAMERA = /\{point_id:.*?\}/g;
const readField = (text, name) => new RegExp(`\\b${name}:'?([^',}]*)`).exec(text)?.[1];
const SHIMANE_WORKS = "0";
const HIROSHIMA_CAMERA =
  /rosenname">(.*?)<BR\/>.*?snow_pic\/(\d+)\.jpg.*?titen">(.*?)<\/td>.*?time">(\d{4}\/\d\d\/\d\d)/gs;
const HIROSHIMA_PICTURE = /snow_pic\/(\d+)\.jpg/;
const HIROSHIMA_WATER = /StillListMobile\?.*&c=(\w+)/;
// The cameras of the water of Hiroshima. Five harbors send no picture (HK1005, HK1010, HK1012, HK1013, HK1016), and ST01006 stands still.
const WATERS_OF_HIROSHIMA = {
  HK1001: "The harbor of Otake",
  HK1002: "The harbor of Hiroshima at Ujina",
  HK1004: "The harbor of Aga",
  HK1006: "The harbor of Mitarai",
  HK1007: "The harbor of Takehara",
  HK1008: "The harbor of Kinoe",
  HK1009: "The harbor of Itozaki",
  HK1011: "The harbor of Habu on Innoshima",
  HK1014: "The harbor of Kawajiri",
  HK1015: "The beach of Itsukushima on Miyajima",
  ST01001: "The river at Mukaida Bridge",
  ST01002: "Myojin River in Saka",
  ST01003: "Mizushiri River in Saka",
  ST01004: "The stream at Mizushiri",
  ST01005: "Tenchi River at Koyaura",
};
const FUKUSHIMA_CAMERA = /<b>([^<]*)<\/b>.*?CamWin\d\((\d+), \d+\)/gs;

const PARTS_OF_GUNMA = 5;
const GUNMA_PLACE = /&q=([\d.]+),([\d.]+)&.*?>([^<]*)<\/a><\/TH>/g;
const GUNMA_CAMERA = /<img id="(\d+)" src="/g;
const TOCHIGI_CAMERA = /Portable\/(\d+)_1\.htm">([^<]*)</g;
const SHIZUOKA_SITES = ["izu-e", "izu-s", "snowlive", "fujilive"];
const SHIZUOKA_CAMERA = /href="(\w+)\/(\w+)\/cam_(\w+)\.jpg"[^>]*title="([^"]*)/g;
const HYOGO_CAMERAS = /data-river-cameras="(.*?)"/;
const HYOGO_PICTURE =
  /^https:\/\/camera\.hyogo\.kasenkanshi\.info\/images\/static_cameras\/(\d+)\.jpg$/;
// The pictures of the cameras that are in no other list of ours.
const HYOGO_ONLY_HERE = new Set(["47", "61", "78", "82", "83", "84", "85", "86", "87", "90", "98"]);
const COMMENT = /<!--.*?-->/gs;

// Each reader gives its cameras as { id, route, address, latitude, longitude }, with no degrees when the source has none.
async function readTottori(folder) {
  const { features } = await readList(folder, "tottori.json");
  return features
    .filter(({ properties }) => properties.カメラ)
    .map(({ properties, geometry }) => ({
      id: `tottori/${String(properties.id).padStart(3, "0")}`,
      route: properties.name2,
      address: properties.name,
      latitude: geometry.coordinates[1],
      longitude: geometry.coordinates[0],
    }));
}

async function readShimane(folder) {
  const cameras = (await readText(folder, "shimane.json5")).match(SHIMANE_CAMERA);
  return cameras
    .filter((camera) => readField(camera, "camera_stat") === SHIMANE_WORKS)
    .map((camera) => ({
      id: `shimane/${readField(camera, "point_id")}`,
      route: readField(camera, "route"),
      address: readField(camera, "location"),
      latitude: Number(readField(camera, "lat")),
      longitude: Number(readField(camera, "lng")),
    }));
}

async function readShiga(folder) {
  const { cameras } = await readList(folder, "shiga.json");
  return cameras.map(({ id, address, route, latitude, longitude }) => ({
    id: `shiga/${id}`,
    route: route?.name,
    // "山寺町(草津市)"
    address: address.replace(/^(.*)\((.*)\)$/, "$2$1"),
    latitude,
    longitude,
  }));
}

async function readEhime(folder) {
  return Object.entries(await readList(folder, "ehime_maps.json")).map(
    ([id, { name, lat, lng }]) => ({
      id: `ehime/${id}`,
      route: name,
      address: name,
      latitude: Number(lat),
      longitude: Number(lng),
    }),
  );
}

async function readHiroshima(folder) {
  const [page, { features }] = await Promise.all([
    readText(folder, "hiroshima.html"),
    readList(folder, "hiroshima.json"),
  ]);
  const cameras = features.map(({ attributes }) => attributes);
  const places = new Map(
    cameras.map(({ DBXCM_image_URLs1: picture, latitude, longitude }) => [
      HIROSHIMA_PICTURE.exec(picture)?.[1],
      { latitude, longitude },
    ]),
  );
  const roads = [...page.matchAll(HIROSHIMA_CAMERA)].map(([, route, id, address]) => ({
    id: `hiroshima/${id}`,
    route,
    address,
    ...places.get(id),
  }));
  const waters = cameras
    .map(({ DBXCM_image_URLs3: link, DPF_address: address, latitude, longitude }) => {
      const number = HIROSHIMA_WATER.exec(link)?.[1];
      const id = `${number?.startsWith("ST") ? "saka" : "hiroshima-harbors"}/${number}`;
      return { id, spot: WATERS_OF_HIROSHIMA[number], address, latitude, longitude };
    })
    .filter(({ spot }) => spot);
  return [...roads, ...waters];
}

async function readFukushima(folder) {
  const pages = await Promise.all(
    Array.from({ length: PARTS_OF_FUKUSHIMA }, (_, i) =>
      readText(folder, `fukushima${i + 1}.html`),
    ),
  );
  return [...pages.join("").matchAll(FUKUSHIMA_CAMERA)].map(([, address, id]) => ({
    id: `fukushima/${id.padStart(3, "0")}`,
    address,
  }));
}

const readOldPage = async (folder, file) =>
  new TextDecoder("shift_jis").decode(await fs.readFile(`${folder}/${file}`)).replace(COMMENT, "");

// A table has a row with the names, and below it a row with their pictures in the same order.
async function readGunma(folder) {
  const pages = await Promise.all(
    Array.from({ length: PARTS_OF_GUNMA }, (_, i) => readOldPage(folder, `gunma${i + 1}.html`)),
  );
  return pages
    .flatMap((page) => page.split("<THEAD>").slice(1))
    .flatMap((table) => {
      const ids = [...table.matchAll(GUNMA_CAMERA)].map(([, id]) => id);
      const places = [...table.matchAll(GUNMA_PLACE)];
      // Some places in the last row have no picture.
      return ids.map((id, i) => {
        const [, latitude, longitude, route] = places[i];
        return {
          id: `gunma/${id}`,
          route,
          address: route,
          latitude: Number(latitude),
          longitude: Number(longitude),
        };
      });
    });
}

const readTochigi = async (folder) =>
  [...(await readOldPage(folder, "tochigi.html")).matchAll(TOCHIGI_CAMERA)].map(
    ([, id, address]) => ({ id: `tochigi/${id}`, address }),
  );

async function readShizuoka(folder) {
  const sites = await Promise.all(
    SHIZUOKA_SITES.map(async (site) => {
      const page = (await readText(folder, `${site}.html`)).replace(COMMENT, "");
      return [...page.matchAll(SHIZUOKA_CAMERA)].map(([, office, part, name, route]) => ({
        id: `shizuoka/${site}/${office}/${part}/${name}`,
        placeKey: `shizuoka/${site}-${name}`,
        route,
        address: "",
      }));
    }),
  );
  return sites.flat();
}

const readSaga = async (folder) =>
  Object.entries(await readList(folder, "saga.json")).map(([id, route]) => ({
    id: `saga/${id}`,
    route,
    address: route,
  }));

async function readHyogo(folder) {
  const [, list] = HYOGO_CAMERAS.exec(await readText(folder, "hyogo.html"));
  return JSON.parse(list.replaceAll("&quot;", '"').replaceAll("&amp;", "&"))
    .map(({ latitude, longitude, river_camera_source_link: link, river_station: station }) => ({
      number: HYOGO_PICTURE.exec(link?.camera_image_url)?.[1],
      address: `${station.city_name}${station.location}`,
      latitude: Number(latitude),
      longitude: Number(longitude),
    }))
    .filter(({ number }) => HYOGO_ONLY_HERE.has(number))
    .map(({ number, ...camera }) => ({ id: `hyogo/${number}`, isWater: true, ...camera }));
}

const READERS = {
  鳥取県: readTottori,
  島根県: readShimane,
  滋賀県: readShiga,
  愛媛県: readEhime,
  広島県: readHiroshima,
  福島県: readFukushima,
  群馬県: readGunma,
  栃木県: readTochigi,
  静岡県: readShizuoka,
  佐賀県: readSaga,
  兵庫県: readHyogo,
};

function getNewestAddress(camera) {
  return camera.clock ? getClockPictures(camera, Date.now())[0].address : camera.fullPicture;
}

const toDegrees = (number) => Number(number.toFixed(4));

// Fukushima and Tochigi do not name the road.
function nameWay(route) {
  if (route === undefined) {
    return "The road";
  }
  const [, number] = NATIONAL_ROAD.exec(route.normalize("NFKC")) ?? [];
  return number ? `National Route ${number}` : "Prefectural road";
}

async function readPrefecture(folder, prefecture) {
  const [cameras, findPlace] = await Promise.all([
    READERS[prefecture](folder),
    readJapanesePlaces(folder, prefecture),
  ]);
  return cameras.map((camera) => {
    const byHand = PLACES_OF_JAPANESE_ROADS[camera.placeKey ?? camera.id];
    if (Array.isArray(byHand)) {
      const [latitude, longitude, name] = byHand;
      return { ...camera, latitude, longitude, name };
    }
    return { ...findPlace(byHand ?? camera.address), ...camera };
  });
}

export default {
  async read(folder) {
    const all = await Promise.all(Object.keys(READERS).map((one) => readPrefecture(folder, one)));
    return all.flat().filter(({ id, latitude }) => latitude && !OUT.has(id));
  },
  getId: ({ id }) => id,
  getAddress: ({ id }) => getNewestAddress(getRoadPictures("prefectures-of-japan", [id])),
  isNight: true,
  toRow({ id, route, name, spot, isWater, latitude, longitude }) {
    const town = nameTown({ latitude, longitude });
    const way = isWater ? "The water" : nameWay(route);
    return [
      id,
      town ?? "Japan",
      spot ?? (name ? `${way} at ${name}` : way),
      toDegrees(latitude),
      toDegrees(longitude),
    ];
  },
};
