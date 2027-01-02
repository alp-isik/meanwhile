// The road cameras of Japan, and its rivers, coasts and mountain villages.
// What each part of a list means stands in ../roads.js.
import { JAPANESE_ROADS, getJapanesePictures } from "../../japan/offices.js";
import { COAST_GUARD, getCoastGuardPictures } from "../../world/sources.js";
import { getOnePicture } from "./pictures.js";

const JAPAN_HOURS_AHEAD = 9;

const makePrefecture = (name, link, licenseLink, getPictures) => ({
  source: {
    name: `${name} Prefecture, Japan`,
    link,
    license: "terms of the prefecture",
    licenseLink,
  },
  getPictures,
});

const getWaterOfHiroshima = (number) =>
  getOnePicture(
    `https://vms1.chudenko-svc.net/StillListMobile/PublicList/GetImage?fName=${number}&skip=0`,
  );

const JAPANESE_PREFECTURES = {
  tottori: makePrefecture(
    "Tottori",
    "https://tori-bousai.jp/yukinavi/",
    "https://www.pref.tottori.lg.jp/9314.htm",
    (number) =>
      getOnePicture(
        `https://tori-bousai.s3.ap-northeast-1.amazonaws.com/yukinavi/camera/${number}/camera.jpg`,
      ),
  ),
  shimane: makePrefecture(
    "Shimane",
    "https://www.roadi.pref.shimane.jp/",
    "https://www.pref.shimane.lg.jp/cl.html",
    (number) => getOnePicture(`https://www.roadi.pref.shimane.jp/data/snapshot/${number}.jpg`),
  ),
  // A new picture every 10 minutes.
  shiga: makePrefecture(
    "Shiga",
    "https://www.shiga-douro.jp/",
    "https://www.pref.shiga.lg.jp/ab00/9916.html",
    (number) => ({
      ...getOnePicture(
        `https://www.shiga-douro.jp/camera/shiga/${number}/{year}/{month}/{date}/{hour}{minute}00.jpg`,
      ),
      clock: { everyMinutes: 10, atMinute: 0, hoursAhead: JAPAN_HOURS_AHEAD },
      everyMinutes: { day: 10, night: 10 },
    }),
  ),
  ehime: makePrefecture(
    "Ehime",
    "https://www.pref.ehime.jp/dkanri/",
    "https://www.pref.ehime.jp/page/14959.html",
    (number) => getOnePicture(`https://www.pref.ehime.jp/dkanri/json/${number}_resent_png.jpg`),
  ),
  hiroshima: makePrefecture(
    "Hiroshima",
    "https://www.roadnavi.pref.hiroshima.lg.jp/",
    "https://www.pref.hiroshima.lg.jp/soshiki/19/1173052529569.html",
    (number) => getOnePicture(`https://www.roadnavi.pref.hiroshima.lg.jp/snow_pic/${number}.jpg`),
  ),
  "hiroshima-harbors": makePrefecture(
    "Hiroshima",
    "https://www.pref.hiroshima.lg.jp/",
    "https://www.pref.hiroshima.lg.jp/soshiki/19/1173052529569.html",
    getWaterOfHiroshima,
  ),
  saka: {
    source: {
      name: "Town of Saka, Hiroshima, Japan",
      link: "https://www.town.saka.lg.jp/",
      license: "terms of the town",
      licenseLink: "https://www.town.saka.lg.jp/",
    },
    getPictures: getWaterOfHiroshima,
  },
  fukushima: makePrefecture(
    "Fukushima",
    "https://fukushima-road.net/douro_kanri/",
    "https://www.pref.fukushima.lg.jp/sec/01010d/koho-chosakuken.html",
    (number) => getOnePicture(`https://absv1.f-road.info/ca/cam${number}m.jpg`),
  ),
  gunma: makePrefecture(
    "Gunma",
    "https://www.kendobousai-gunma.jp/photo/",
    "https://www.pref.gunma.jp/page/15257.html",
    (number) => getOnePicture(`https://www.kendobousai-gunma.jp/photo/snow/snow${number}.jpg`),
  ),
  tochigi: makePrefecture(
    "Tochigi",
    "https://www.kendo.pref.tochigi.lg.jp/roadcctv/",
    "https://www.pref.tochigi.lg.jp/kensei/kouhou/hp/chosakuken/index.html",
    (number) =>
      getOnePicture(`https://www.kendo.pref.tochigi.lg.jp/roadcctv/General/${number}_0.jpg`),
  ),
  // Three offices with four sites. The number is the site and the folder of the camera, such as "izu-e/atami/03_usami/usami".
  shizuoka: makePrefecture(
    "Shizuoka",
    "https://izu-e.pref.shizuoka.jp/",
    "https://izu-e.pref.shizuoka.jp/attention.html",
    (number) => {
      const [site, office, folder, camera] = number.split("/");
      return getOnePicture(
        `https://${site}.pref.shizuoka.jp/${office}/${folder}/cam_${camera}.jpg`,
      );
    },
  ),
  saga: makePrefecture(
    "Saga",
    "https://www.sagacat.or.jp/roadinfo/camimage/map/map.html",
    "https://www.sagacat.or.jp/roadinfo/camimage/map/map.html",
    (number) => getOnePicture(`https://www.sagacat.or.jp/roadinfo/camimage/data/${number}.jpg`),
  ),
  // Rivers and harbors.
  hyogo: makePrefecture(
    "Hyogo",
    "https://hyogo.kasenkanshi.info/",
    "https://web.pref.hyogo.lg.jp/about_link.html",
    (number) =>
      getOnePicture(`https://camera.hyogo.kasenkanshi.info/images/static_cameras/${number}.jpg`),
  ),
};

const WATERS_OF_WEST_JAPAN = {
  // A new picture every 10 minutes.
  kyoto: makePrefecture(
    "Kyoto",
    "https://chisuibousai.pref.kyoto.jp/",
    "https://www.pref.kyoto.jp/copyright.html",
    (number) =>
      getOnePicture(
        `https://chisuibousai.pref.kyoto.jp/camera/now/now_${number.padStart(3, "0")}.jpg`,
      ),
  ),
  fukuoka: {
    source: {
      name: "Fukuoka City, Japan",
      link: "https://bousai.city.fukuoka.lg.jp/",
      license: "terms of the city",
      licenseLink: "https://www.city.fukuoka.lg.jp/sub/tyosakuken.html",
    },
    getPictures: (number) =>
      getOnePicture(`https://bousai.city.fukuoka.lg.jp/${number}/moboImage.jpg`),
  },
};

// The owners of the list roads-of-east-japan. The number is the rest of the address, such as "river/cctv/C01769" of kanto.
const OWNERS_OF_EAST_JAPAN = {
  nexco: {
    source: {
      name: "East Nippon Expressway Company (NEXCO East), Japan",
      shortName: "NEXCO East",
      link: "https://www.driveplaza.com/traffic/camera/",
      license: "terms of the company",
      licenseLink: "https://www.driveplaza.com/site_info/usage.html",
    },
    getPictures: (number) =>
      getOnePicture(`https://cdn-livecamera-pic.drivetraffic.jp/l/${number}.jpg`),
  },
  kanto: {
    source: {
      name: "Kanto Regional Development Bureau, Ministry of Land, Infrastructure, Transport and Tourism, Japan",
      shortName: "Japan MLIT",
      link: "https://www.ktr.mlit.go.jp/",
      license: "PDL 1.0",
      licenseLink: "https://www.ktr.mlit.go.jp/guide/copyright.html",
    },
    getPictures: (number) => getOnePicture(`https://www.ktr.mlit.go.jp/${number}.jpg`),
  },
  route348: {
    source: {
      name: "Yamagata Prefecture, Japan",
      link: "https://yamagata-road.net/murasou/route348/camera.html",
      license: "terms of the prefecture",
      licenseLink: "https://yamagata-road.net/murasou/route348/camera.html",
    },
    getPictures: (number) =>
      getOnePicture(`https://yamagata-road.net/murasou/route348/murasou_cam${number}.jpg`),
  },
  nomi: {
    source: {
      name: "Nomi City, Japan",
      link: "https://www.road-river-bousai-cam-nomi.jp/monitoring",
      license: "terms of the city",
      licenseLink: "https://www.road-river-bousai-cam-nomi.jp/monitoring",
    },
    getPictures: (number) =>
      getOnePicture(`https://www.road-river-bousai-cam-nomi.jp/storage/${number}/cam.jpg`),
  },
  kuzumaki: {
    source: {
      name: "Kuzumaki Town, Japan",
      link: "https://www.town.kuzumaki.lg.jp/bousai-camera/camera-list.html",
      license: "terms of the town",
      licenseLink: "https://www.town.kuzumaki.lg.jp/docs/2023021700016/",
    },
    getPictures: (number) =>
      getOnePicture(`https://www.town.kuzumaki.lg.jp/webcamera/cam${number}.jpg`),
  },
  gujo: {
    source: {
      name: "Gujo City, Japan",
      link: "https://www.city.gujo.gifu.jp/pages/live-camera.html",
      license: "terms of the city",
      licenseLink: "https://www.city.gujo.gifu.jp/pages/live-camera.html",
    },
    getPictures: (number) =>
      getOnePicture(`https://www.city.gujo.gifu.jp/application/sumaho/${number}.jpg`),
  },
};

// The owners of the list waters-and-expressways-of-japan. Where the address holds the minute, the clock of Japan names the newest picture.
const makeJapaneseOwner = (name, license, link, getView, clock) => ({
  source: { name: `${name}, Japan`, link, license, licenseLink: link },
  getPictures: (number) => ({
    ...getOnePicture(getView(number)),
    ...(clock && {
      clock: { ...clock, atMinute: 0, hoursAhead: JAPAN_HOURS_AHEAD },
      everyMinutes: { day: 10, night: 10 },
    }),
  }),
});
const EVERY_10_MINUTES = { everyMinutes: 10 };

const OWNERS_ACROSS_JAPAN = {
  // The prefecture itself paints over the homes in its pictures.
  yamaguchi: makeJapaneseOwner(
    "Yamaguchi Prefecture",
    "terms of the prefecture",
    "https://y-bousai.pref.yamaguchi.lg.jp/",
    (number) =>
      `https://y-bousai.pref.yamaguchi.lg.jp/img/cameraImage/{day}/{hour}{minute}/${number}_L.jpg`,
    EVERY_10_MINUTES,
  ),
  // Mountain passes and other roads, for the snow.
  "yamaguchi-roads": makeJapaneseOwner(
    "Yamaguchi Prefecture",
    "terms of the prefecture",
    "https://www.roadinfo.pref.yamaguchi.lg.jp/",
    (name) => `https://www.roadinfo.pref.yamaguchi.lg.jp/CCS/${name}.jpg`,
  ),
  aichi: makeJapaneseOwner(
    "Aichi Prefecture",
    "terms of the prefecture",
    "https://www.kasen-aichi.jp/",
    (number) => `https://www.kasen-aichi.jp/Images/CameraImage/${number}.jpg`,
  ),
  // A new picture every 2 minutes.
  kumamoto: makeJapaneseOwner(
    "Kumamoto Prefecture",
    "terms of the prefecture",
    "https://www.bousai.pref.kumamoto.jp/",
    (number) =>
      `https://came-sv7.bousai.pref.kumamoto.jp/CameraWeb/CameraData/VGA/Now${number}/{year}{month}/{date}/{day}{hour}{minute}00_Now${number}.jpg`,
    { everyMinutes: 2 },
  ),
  saitama: makeJapaneseOwner(
    "Saitama City",
    "terms of the city",
    "https://www.flood-info.city.saitama.jp/",
    (number) =>
      `https://www.flood-info.city.saitama.jp/camera/${number}/{day}/{year}{month}{date}{hour}{minute}.jpg`,
    EVERY_10_MINUTES,
  ),
  nagaoka: makeJapaneseOwner(
    "Nagaoka City",
    "terms of the city",
    "https://www.kishou.city.nagaoka.niigata.jp/camera/guest/",
    (number) =>
      `https://www.kishou.city.nagaoka.niigata.jp/camera/img/st${number}/{day}/{year}{month}{date}{hour}{minute}.jpg`,
    EVERY_10_MINUTES,
  ),
  hanshin: makeJapaneseOwner(
    "Hanshin Expressway Company",
    "terms of the company",
    "https://www.hanshin-exp.co.jp/drivers/",
    (number) => `https://www.hanshin-exp.co.jp/drivers/douro/live/cam${number}.jpg`,
  ),
  chiyoda: makeJapaneseOwner(
    "Chiyoda City in Tokyo",
    "terms of the city",
    "https://chiyoda-kasen.tenki.ne.jp/picture_list.html",
    (name) => `https://chiyoda-kasen.tenki.ne.jp/image/camera/${name}_now.jpg`,
  ),
  // The cameras of the prefecture, on the page of the city of Hamamatsu.
  hamamatsu: makeJapaneseOwner(
    "Shizuoka Prefecture, by the City of Hamamatsu",
    "terms of the city",
    "https://www.hamamatsu-dobokubousai.net/",
    (number) => `https://www.hamamatsu-dobokubousai.net/cm/cm${number}/cam.jpg`,
  ),
  suwa: makeJapaneseOwner(
    "Suwa City",
    "terms of the city",
    "https://city-suwa.jyouho.net/",
    (number) => `https://city-suwa.jyouho.net/camera_img/image${number}.jpg`,
  ),
};

export const ROADS_OF_JAPAN = {
  japan: {
    loadRows: () => import("../japan.json"),
    box: [
      { south: 34.2, north: 41.2, west: 135.9, east: 142 },
      { south: 33.4, north: 36.5, west: 134.2, east: 139 },
      // Hokkaido.
      { south: 41.3, north: 45.6, west: 139.7, east: 145.9 },
      // Shikoku.
      { south: 33.4, north: 34.4, west: 132.4, east: 134.8 },
      { south: 31.2, north: 34, west: 129.5, east: 132.1 },
    ],
    getZone: () => "Asia/Tokyo",
    source: JAPANESE_ROADS,
    getPictures: getJapanesePictures,
  },
  // The site asks everybody not to collect from it with tools, so only the browser of a visitor loads its pictures.
  "rivers-of-japan": {
    loadRows: () => import("../rivers-of-japan.json"),
    box: { south: 31.2, north: 45.6, west: 128.6, east: 145.4 },
    getZone: () => "Asia/Tokyo",
    source: {
      name: "River Disaster Information, Ministry of Land, Infrastructure, Transport and Tourism, Japan (出典：国土交通省 川の防災情報ホームページ)",
      shortName: "Japan MLIT",
      link: "https://www.river.go.jp/",
      license: "Government of Japan Standard Terms of Use 2.0",
      licenseLink: "https://www.river.go.jp/kawabou/kwb_apend/html/caution.html",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://cam.river.go.jp/cam/now/${id}.jpg`),
      isClosedToTools: true,
      // "The picture could not be fetched". The largest pictures of these cameras are 1280 wide.
      cardWidth: 1920,
      everyMinutes: { day: 10, night: 10 },
    }),
  },
  hokuriku: {
    loadRows: () => import("../hokuriku.json"),
    box: { south: 36, north: 38.7, west: 137.5, east: 139.8 },
    getZone: () => "Asia/Tokyo",
    source: {
      name: "Hokuriku Regional Development Bureau, Ministry of Land, Infrastructure, Transport and Tourism, Japan",
      shortName: "Japan MLIT",
      link: "https://www.hrr.mlit.go.jp/",
      license: "PDL 1.0",
      licenseLink: "https://www.hrr.mlit.go.jp/help.html",
    },
    getPictures: (id) => getOnePicture(`https://www.hrr.mlit.go.jp/bosai/img/${id}.jpg`),
  },
  // The rivers and roads of the prefecture, and a few of its towns and expressways. The ones of the state are in hokuriku.
  niigata: {
    loadRows: () => import("../niigata.json"),
    box: { south: 36.7, north: 38.7, west: 137.6, east: 140 },
    getZone: () => "Asia/Tokyo",
    source: {
      name: "Niigata Prefecture, Japan",
      link: "https://www.live-cam.pref.niigata.jp/",
      license: "terms of the prefecture",
      licenseLink: "https://www.pref.niigata.lg.jp/site/userguide/chosakuken.html",
    },
    // id: with the end of its file, such as "kangawa.jpg".
    getPictures: (id) => getOnePicture(`https://www.live-cam.pref.niigata.jp/camera/pc/${id}`),
  },
  toyama: {
    loadRows: () => import("../toyama.json"),
    box: { south: 36.3, north: 37, west: 136.7, east: 137.8 },
    getZone: () => "Asia/Tokyo",
    source: {
      name: "Toyama Prefecture, Japan",
      link: "https://www.toyama-douro.toyama.toyama.jp/",
      license: "terms of the prefecture",
      licenseLink: "https://www.pref.toyama.jp/1021/kensei/kouhou/0.html",
    },
    getPictures: (id) =>
      getOnePicture(`https://www.toyama-douro.toyama.toyama.jp/kl/camimg/camimg${id}.jpg`),
  },
  ishikawa: {
    loadRows: () => import("../ishikawa.json"),
    box: { south: 36, north: 37.6, west: 136.2, east: 137.4 },
    getZone: () => "Asia/Tokyo",
    source: {
      name: "Ishikawa Prefecture, Japan",
      link: "https://douro.pref.ishikawa.lg.jp/",
      license: "terms of the prefecture",
      licenseLink: "https://www.pref.ishikawa.lg.jp/about_site/sitepolicy/index.html",
    },
    getPictures: (id) => getOnePicture(`https://douro.pref.ishikawa.lg.jp/img/camera/${id}.jpg`),
  },
  fukui: {
    loadRows: () => import("../fukui.json"),
    box: { south: 35.3, north: 36.4, west: 135.4, east: 136.9 },
    getZone: () => "Asia/Tokyo",
    source: {
      name: "Fukui Prefecture, Japan",
      link: "https://www.hozen.pref.fukui.lg.jp/hozen/yuki/",
      license: "terms of the prefecture",
      licenseLink: "https://www.pref.fukui.lg.jp/doc/dx-suishin/intro.html",
    },
    getPictures: (id) =>
      getOnePicture(`https://www.hozen.pref.fukui.lg.jp/hozen/yuki/assets/images/camera/${id}.jpg`),
  },
  // Not a road: the village with the steep thatched roofs, one camera.
  "shirakawa-go": {
    loadRows: () => import("../shirakawa-go.json"),
    box: { south: 36.2, north: 36.3, west: 136.8, east: 137 },
    getZone: () => "Asia/Tokyo",
    source: {
      name: "Shirakawa Village, Japan",
      link: "https://www.vill.shirakawa.lg.jp/livecam/",
      license: "terms of the village",
      licenseLink: "https://www.vill.shirakawa.lg.jp/1036.htm",
    },
    // id: the name of its file.
    getPictures: (id) => getOnePicture(`https://livecam.vill-shirakawa.jp/${id}.jpg`),
  },
  // The roads of ten prefectures, and rivers of Hyogo. id: the prefecture and the number of its camera.
  "prefectures-of-japan": {
    loadRows: () => import("../prefectures-of-japan.json"),
    box: [
      { south: 32.8, north: 35.7, west: 131.6, east: 136.6 },
      // The islands of Oki.
      { south: 35.9, north: 36.4, west: 132.9, east: 133.5 },
      { south: 36.7, north: 38.1, west: 139.1, east: 141.1 },
      // Gunma and Tochigi.
      { south: 35.9, north: 37.2, west: 138.3, east: 140.4 },
      { south: 34.5, north: 35.5, west: 138.4, east: 139.3 },
      { south: 32.9, north: 33.6, west: 129.7, east: 130.6 },
      { south: 34.1, north: 35.7, west: 134.2, east: 135.5 },
    ],
    getZone: () => "Asia/Tokyo",
    sources: Object.fromEntries(
      Object.entries(JAPANESE_PREFECTURES).map(([id, { source }]) => [id, source]),
    ),
    getPictures(id) {
      const [prefecture] = id.split("/");
      return JAPANESE_PREFECTURES[prefecture].getPictures(id.slice(prefecture.length + 1));
    },
  },
  // Rivers of Kyoto Prefecture and of the city of Fukuoka. id: the owner and the number of its camera.
  "waters-of-west-japan": {
    loadRows: () => import("../waters-of-west-japan.json"),
    box: [
      { south: 34.6, north: 35.8, west: 134.8, east: 136.1 },
      { south: 33.4, north: 33.7, west: 130.1, east: 130.6 },
    ],
    getZone: () => "Asia/Tokyo",
    sources: Object.fromEntries(
      Object.entries(WATERS_OF_WEST_JAPAN).map(([id, { source }]) => [id, source]),
    ),
    getPictures(id) {
      const [owner, number] = id.split("/");
      return WATERS_OF_WEST_JAPAN[owner].getPictures(number);
    },
  },
  // Lighthouses, capes and harbors. id: the name of the camera. A new picture about every 5 minutes.
  "coasts-of-japan": {
    loadRows: () => import("../coasts-of-japan.json"),
    box: { south: 26, north: 45.6, west: 127.6, east: 145.9 },
    getZone: () => "Asia/Tokyo",
    source: COAST_GUARD,
    getPictures: getCoastGuardPictures,
  },
  // The expressways from Lake Biwa to Kagoshima. id: the number of the camera. A new picture about every 10 minutes.
  "highways-of-west-japan": {
    loadRows: () => import("../highways-of-west-japan.json"),
    box: { south: 31.4, north: 35.8, west: 129.6, east: 136.4 },
    getZone: () => "Asia/Tokyo",
    source: {
      name: "iHighway, West Nippon Expressway Company Limited (NEXCO West)",
      shortName: "NEXCO West",
      link: "https://www.ihighway.jp/pcsite/",
      license: "terms of the company",
      licenseLink: "https://www.ihighway.jp/pcsite/common/load/static/CM_Attention.html",
    },
    getPictures: (id) => getOnePicture(`https://ihighway.jp/camera/webcam${id}-00.jpg`),
  },
  "roads-of-east-japan": {
    loadRows: () => import("../roads-of-east-japan.json"),
    box: [
      { south: 34.9, north: 42, west: 136.3, east: 141.9 },
      { south: 42, north: 44.5, west: 139.9, east: 144 },
    ],
    getZone: () => "Asia/Tokyo",
    sources: Object.fromEntries(
      Object.entries(OWNERS_OF_EAST_JAPAN).map(([id, { source }]) => [id, source]),
    ),
    getPictures(id) {
      const [owner] = id.split("/");
      return OWNERS_OF_EAST_JAPAN[owner].getPictures(id.slice(owner.length + 1));
    },
  },
  // Rivers of Yamaguchi, Aichi, Kumamoto and four cities, the roads of Yamaguchi, and the expressways of Osaka and Kobe. id: the owner and the number of its camera.
  "waters-and-expressways-of-japan": {
    loadRows: () => import("../waters-and-expressways-of-japan.json"),
    box: [
      { south: 33.8, north: 34.7, west: 130.7, east: 132.4 },
      { south: 32.4, north: 33.1, west: 130.2, east: 131.1 },
      { south: 34.4, north: 34.9, west: 135, east: 135.8 },
      { south: 34.7, north: 35.5, west: 136.6, east: 137.4 },
      // Hamamatsu.
      { south: 34.6, north: 35.2, west: 137.5, east: 138 },
      { south: 35.6, north: 36.2, west: 137.9, east: 139.9 },
      { south: 37.1, north: 37.7, west: 138.5, east: 139.2 },
    ],
    getZone: () => "Asia/Tokyo",
    sources: Object.fromEntries(
      Object.entries(OWNERS_ACROSS_JAPAN).map(([id, { source }]) => [id, source]),
    ),
    getPictures(id) {
      const [owner, number] = id.split("/");
      return OWNERS_ACROSS_JAPAN[owner].getPictures(number);
    },
  },
  // id: the name of its file. Its page asks other sites not to link straight to a picture, and nothing stops a visitor who sees one here. A folder with new pictures
  // comes every 5 minutes, and the pictures in it change every 15.
  "national-roads-of-japan": {
    loadRows: () => import("../national-roads-of-japan.json"),
    box: { south: 26, north: 45.5, west: 127.6, east: 145.6 },
    getZone: () => "Asia/Tokyo",
    source: {
      name: "Road Information Provision System, Ministry of Land, Infrastructure, Transport and Tourism, Japan",
      shortName: "Japan MLIT",
      link: "https://www.road-info-prvs.mlit.go.jp/roadinfo/pc/",
      license: "terms of the ministry",
      licenseLink: "https://www.road-info-prvs.mlit.go.jp/roadinfo/pc/pcWhenUsing_00_0.html",
    },
    getPictures: (id) => ({
      ...getOnePicture(
        `https://www.road-info-prvs.mlit.go.jp/roadinfo/img/doro_gazo/pc/{day}{hour}{minute}00/${id}`,
      ),
      clock: { everyMinutes: 15, atMinute: 5, hoursAhead: JAPAN_HOURS_AHEAD },
      everyMinutes: { day: 15, night: 15 },
    }),
  },
  // Not roads: ski slopes. The page says "All Rights Reserved".
  otari: {
    loadRows: () => import("../otari.json"),
    box: { south: 36.7, north: 36.9, west: 137.8, east: 138 },
    getZone: () => "Asia/Tokyo",
    source: {
      name: "Otari Village, Nagano",
      link: "https://www.vill.otari.nagano.jp/soshiki/somu-kikakuzaisei/gyomu/3/2/223.html",
      license: "all rights reserved",
      licenseLink: "https://www.vill.otari.nagano.jp/soshiki/somu-kikakuzaisei/gyomu/3/2/223.html",
    },
    getPictures: (id) =>
      getOnePicture(`https://livecam-web.vill.otari.nagano.jp/pics/recent/${id}.jpg`),
  },
  // Not roads: mountain villages. The page says "All Rights Reserved".
  shichikashuku: {
    loadRows: () => import("../shichikashuku.json"),
    box: { south: 37.9, north: 38.1, west: 140.2, east: 140.6 },
    getZone: () => "Asia/Tokyo",
    source: {
      name: "Shichikashuku Town, Miyagi",
      link: "https://www.town.shichikashuku.miyagi.jp/webcamera/",
      license: "all rights reserved",
      licenseLink: "https://www.town.shichikashuku.miyagi.jp/webcamera/",
    },
    // The mountains have one picture. A village has the hours 0 to 3 of each block of four hours, 0400004 is the one of 7 o'clock.
    getPictures: (id) =>
      id.includes("/")
        ? getOnePicture(`https://shichikashuku.jp/${id}.jpg`)
        : {
            ...getOnePicture(`https://shichikashuku.jp/${id}/image{hour}00004.jpg`),
            clock: { everyMinutes: 240, atMinute: 120, hoursAhead: JAPAN_HOURS_AHEAD - 3 },
            everyMinutes: { day: 240, night: 240 },
          },
  },
};
