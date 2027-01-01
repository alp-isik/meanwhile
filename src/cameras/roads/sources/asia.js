// The road cameras of Asia: Japan, Taiwan, Macao, Hong Kong, South Korea, Thailand, Singapore and Indonesia.
// What each part of a source means stands in ../roads.js.
import { JAPANESE_ROADS, getJapanesePictures } from "../../japan/offices.js";
import { COAST_GUARD, getCoastGuardPictures } from "../../world/sources.js";
import { makeOwner, makeOwnerList } from "./owners.js";
import { getOnePicture, getOnlyVideo } from "./pictures.js";

// The road office of Indonesia has its junctions east of Jakarta, such as "CT-01", on its own server, and the bridges, such as "22", on another.
const getJavaVideo = (id) =>
  id.startsWith("CT-")
    ? `https://its.binamarga.pu.go.id:8989/play/hls/${id}/index.m3u8`
    : `https://apps.ptbtu.com:8078/hls-proxy/${id}/index.m3u8`;

// Each city of South Korea, the page that shows its cameras, and where its videos are.
const getWowzaVideo = (server) => (stream) =>
  `https://${server}/live/${stream}.stream/playlist.m3u8`;
// Asan has the national roads (DCCTV) and some junctions of the city on its first server, the other junctions on the second one.
const getServerOfAsan = (stream) => {
  const number = Number(stream.split("_")[1]);
  return stream.startsWith("DCCTV") || number <= 3 || number >= 40 ? "strm1its" : "strm2its";
};
const KOREAN_CITIES = {
  gyeongju: [
    "Gyeongju",
    "https://its.gyeongju.go.kr/cctvinfo.do",
    getWowzaVideo("streamits.gyeongju.go.kr:1935"),
  ],
  gumi: ["Gumi", "https://its.gumi.go.kr/traffic/cctv.do", getWowzaVideo("its.gumi.go.kr:9443")],
  gimhae: [
    "Gimhae",
    "https://its.gimhae.go.kr/info/map/02",
    getWowzaVideo("its.gimhae.go.kr:1443"),
  ],
  pohang: [
    "Pohang",
    "https://its.pohang.go.kr/trafficMap/cctvMap",
    getWowzaVideo("wowza.pohang.go.kr"),
  ],
  gimpo: [
    "Gimpo",
    "https://its.gimpo.go.kr/cctv.view",
    (stream) => `https://gimpo.cctvstream.net:8443/${stream}/playlist.m3u8`,
  ],
  asan: [
    "Asan",
    "https://its.asan.go.kr/traffic/cctv.do",
    (stream) => `https://${getServerOfAsan(stream)}.asan.go.kr/live/${stream}.stream/playlist.m3u8`,
  ],
  yeosu: ["Yeosu", "https://its.yeosu.go.kr/main", getWowzaVideo("itsstream.yeosu.go.kr")],
  jecheon: [
    "Jecheon",
    "https://its.jecheon.go.kr/traffic/cctv.do",
    getWowzaVideo("its.jecheon.go.kr:8080"),
  ],
  sejong: [
    "Sejong",
    "https://sejongn2.kr/",
    (stream) => `https://sejongn2.kr/weblive/live/${stream}/index.m3u8`,
  ],
  dangjin: [
    "Dangjin",
    "https://its.dangjin.go.kr/traffic/cctv",
    getWowzaVideo("its.dangjin.go.kr:4443"),
  ],
  // Paju writes "no limit on use" for its list.
  paju: [
    "Paju",
    "https://www.data.go.kr/data/15175754/fileData.do",
    getWowzaVideo("trafficcctv.paju.go.kr"),
    "no limit on use",
  ],
};
// On these pages a video stops after 30 seconds, until the next press. Out of respect for their servers it does so here too.
const makeKoreanSource = ([city, page, , ownLicense], license = "All rights reserved") => ({
  name: `Traffic Information Center of ${city}, South Korea`,
  link: page,
  license: ownLicense ?? license,
  licenseLink: page,
  playSeconds: 30,
});
// Seoul, and Ansan by its side. The stream "sd1_ch47" of Seoul is at sd1/ch47, and Ansan has the numbers from 4000 on its second server.
const SEOUL_AND_ANSAN = {
  seoul: [
    "Seoul (TOPIS)",
    "https://topis.seoul.go.kr/map/openCctvMap.do",
    (stream) => `https://topiscctv1.eseoul.go.kr/${stream.replace("_", "/")}.stream/playlist.m3u8`,
  ],
  ansan: [
    "Ansan",
    "https://its.ansan.go.kr/",
    (stream) => getWowzaVideo(`its.ansan.go.kr:${stream.startsWith("4") ? 50005 : 50004}`)(stream),
  ],
};

// The toll roads of Indonesia: each company has its own video servers, and the authority BPJT shows them all on its page.
const makeTollCompany = (name, link = "https://bpjt.pu.go.id/cctv/") => ({
  name,
  link,
  license: "terms of the source",
  licenseLink: link,
});
const HUTAMA_KARYA = makeTollCompany(
  "Hutama Karya, toll roads of Indonesia",
  "https://www.hutamakarya.com/",
);
const JAKARTA_TOLLROAD = makeTollCompany(
  "Jakarta Tollroad Development, Indonesia",
  "https://jtd.co.id/",
);
const TOLL_COMPANIES = {
  hk: HUTAMA_KARYA,
  hk2: HUTAMA_KARYA,
  hk3: HUTAMA_KARYA,
  jtd: JAKARTA_TOLLROAD,
  jtd4: JAKARTA_TOLLROAD,
  pptr: makeTollCompany("Pejagan Pemalang Toll Road, Indonesia"),
  tbs: makeTollCompany("Trans Bumi Serbaraja, the toll road Serpong - Balaraja, Indonesia"),
  jlb: makeTollCompany("Jakarta Lingkar Baratsatu, the outer ring road of Jakarta, Indonesia"),
  wbw: makeTollCompany("Waskita Bumi Wira, the toll road Krian - Gresik, Indonesia"),
  hmw: makeTollCompany("Hutama Marga Waskita, the toll road Tebing Tinggi - Parapat, Indonesia"),
  kkdm: makeTollCompany("Kresna Kusuma Dyandra Marga, the Becakayu toll road, Indonesia"),
  cms: makeTollCompany("Citra Margatama Surabaya, the toll road Waru - Juanda, Indonesia"),
};
const TOLL_ROAD_SERVERS = {
  hk: (stream) => `https://pub.hk-opt.com/LiveApp/streams/${stream}.m3u8`,
  hk2: (stream) => `https://extstream.hk-opt2.com/LiveApp/streams/${stream}.m3u8`,
  hk3: (stream) => `https://pub2.hk-opt.com/LiveApp/streams/${stream}.m3u8`,
  jtd: (stream) => `https://camera.jtd.co.id/camera/share/tios/2/${stream}/index.m3u8`,
  jtd4: (stream) => `https://camera.jtd.co.id/camera/share/tios/4/${stream}/index.m3u8`,
  pptr: (stream) => `https://pptrlive.co.id/memfs/${stream}.m3u8`,
  tbs: (stream) => `https://info.serbaraja-tollroad.co.id:20443/LiveApp/streams/${stream}.m3u8`,
  jlb: (stream) => `https://cctvjorrw1.com/${stream}.m3u8`,
  wbw: (stream) => `https://cctv.waskitabumiwira.com/LiveApp/streams/${stream}.m3u8`,
  hmw: (stream) => `https://cctv.hmwtoll.com/camera/bearer/jlp/3/${stream}/index.m3u8`,
  kkdm: (stream) => `https://cctv.kkdm.co.id/api/cctv/1/${stream}/index.m3u8`,
  cms: (stream) => `https://cctv.cms.co.id/${stream}/stream.m3u8`,
};

// Towns and regencies of Indonesia. Each office shows its cameras to everybody on its own page.
const TOWNS_OF_INDONESIA = {
  "bandung-barat": makeOwner({
    name: "Transport Office of the regency of West Bandung, Indonesia",
    link: "https://atcs.bandungbaratkab.go.id/",
    getView: (id) => getOnlyVideo(`https://atcs-dishubkbb.urbanaccess.net/memfs/${id}.m3u8`),
  }),
  cianjur: makeOwner({
    name: "Transport Office of the regency of Cianjur, Indonesia",
    link: "https://atcs.cianjurkab.go.id/",
    getView: (id) => getOnlyVideo(`https://atcs.cianjurkab.go.id:5443/LieApp/streams/${id}.m3u8`),
  }),
  kediri: makeOwner({
    name: "Transport Office of Kediri, Indonesia",
    link: "https://dishub.kedirikota.go.id/live-streaming-atcs/",
    getView: (id) => getOnlyVideo(`https://pplterpadu.kedirikota.go.id:8888/${id}/index.m3u8`),
  }),
  banyumas: makeOwner({
    name: "Transport Office of the regency of Banyumas, Indonesia",
    link: "https://atcs.banyumaskab.go.id/",
    getView: (id) => getOnlyVideo(`https://cctv.dev.banyumaskab.go.id/${id}/index.m3u8`),
  }),
  bogor: makeOwner({
    name: "Transport Office of the regency of Bogor, Indonesia",
    link: "https://itscctv-dishub.bogorkab.go.id/",
    getView: (id) => getOnlyVideo(`https://itscctv-dishub.bogorkab.go.id/stream/${id}/index.m3u8`),
  }),
  "tanah-bumbu": makeOwner({
    name: "Diskominfosp, the regency of Tanah Bumbu, Indonesia",
    link: "https://atcs.tanahbumbukab.go.id/",
    getView: (id) => getOnlyVideo(`https://atcs.tanahbumbukab.go.id/hls/${id}/index.m3u8`),
  }),
  magelang: makeOwner({
    name: "City of Magelang, Indonesia",
    link: "https://cctv.magelangkota.go.id/",
    getView: (id) => getOnlyVideo(`https://dev.cctv.magelangkota.go.id/memfs/${id}.m3u8`),
  }),
};

// The videos of the highways of Thailand come through the server of the foundation. Its own ones, in Bangkok, have the name of their server.
const getThaiVideo = (id) => {
  const [server, ...camera] = id.split("/");
  const name = camera.join("/");
  return server.startsWith("streaming")
    ? `https://camerai1.iticfoundation.org/pass2/${server}.highwaytraffic.go.th/${name}.stream/playlist.m3u8`
    : `https://${server}.iticfoundation.org/hls/${name}.m3u8`;
};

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

// The offices send a video that never ends (MJPEG), and twipcam keeps the newest picture of each. id: the number of the camera at twipcam.
const makeTaiwanCity = (part, name) => [
  part,
  makeOwner({
    name: `${name}, Taiwan, through twipcam`,
    shortName: name,
    link: "https://www.twipcam.com/",
    getView: (id) => getOnePicture(`https://c01.twipcam.com/cam/snapshot/${part}-${id}.jpg`),
  }),
];
const CITIES_OF_TAIWAN = Object.fromEntries([
  makeTaiwanCity("tpe", "Taipei City"),
  makeTaiwanCity("tao", "Taoyuan City"),
  makeTaiwanCity("hsz", "Hsinchu City"),
  makeTaiwanCity("hsp", "Hsinchu Science Park"),
  makeTaiwanCity("khh", "Kaohsiung City"),
  makeTaiwanCity("cha", "Changhua County"),
  makeTaiwanCity("ila", "Yilan County"),
  makeTaiwanCity("pif", "Pingtung County"),
  makeTaiwanCity("cyi", "Chiayi City"),
  makeTaiwanCity("nan", "Nantou County"),
  makeTaiwanCity("kin", "Kinmen County"),
  makeTaiwanCity("txg", "Taichung City"),
  makeTaiwanCity("ttt", "Taitung County"),
]);

const FREEWAYS_OF_TAIWAN = {
  name: "Freeway Bureau, Ministry of Transportation and Communications, Taiwan, 2026: CCTV static information (v2.0)",
  link: "https://data.gov.tw/en/datasets/37665",
  license: "OGDL 1.0",
  licenseLink: "https://data.gov.tw/en/license",
};
// The robots.txt of its servers refuses (403), so our tools do not ask them.
const getFreewayPicture = (server, camera) => ({
  ...getOnePicture(`https://cctv${server}.freeway.gov.tw/abs2mjpg/jpg?camera=${camera}`),
  isClosedToTools: true,
});

const makeRiverOwner = (part, name) => [
  part,
  makeOwner({
    name: `${name}, Taiwan, through twipcam`,
    shortName: name,
    link: "https://www.twipcam.com/wra",
    getView: (id) => getOnePicture(`https://c01.twipcam.com/cam/snapshot/wra-${id}.jpg`),
  }),
];
const RIVERS_OF_TAIWAN = Object.fromEntries([
  makeRiverOwner("wra", "Water Resources Agency"),
  makeRiverOwner("yunlin", "Yunlin County"),
  makeRiverOwner("taoyuan", "Taoyuan City"),
  makeRiverOwner("taichung", "Taichung City"),
  makeRiverOwner("pingtung", "Pingtung County"),
  makeRiverOwner("kaohsiung", "Kaohsiung City"),
  makeRiverOwner("hualien", "Hualien County"),
  makeRiverOwner("hsinchu-city", "Hsinchu City"),
  makeRiverOwner("hsinchu", "Hsinchu County"),
  makeRiverOwner("changhua", "Changhua County"),
  makeRiverOwner("kinmen", "Kinmen County"),
  makeRiverOwner("miaoli", "Miaoli County"),
  makeRiverOwner("taitung", "Taitung County"),
  makeRiverOwner("keelung", "Keelung City"),
  makeRiverOwner("chiayi-city", "Chiayi City"),
  makeRiverOwner("penghu", "Penghu County"),
]);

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

export const ROADS_OF_ASIA = {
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
  taiwan: {
    loadRows: () => import("../taiwan.json"),
    box: { south: 21.8, north: 25.4, west: 119.9, east: 122.1 },
    getZone: () => "Asia/Taipei",
    // The words that the license asks for: who gives it, the year, and the full name of the data.
    source: {
      name: "Highway Bureau, Ministry of Transportation and Communications, Taiwan, 2026: Provincial highway traffic control roadside equipment data",
      link: "https://data.gov.tw/en/datasets/29817",
      license: "OGDL 1.0",
      licenseLink: "https://data.gov.tw/en/license",
    },
    // id: with the number of its server, such as "02/T62-9K+020".
    getPictures(id) {
      const [server, name] = id.split("/");
      return {
        ...getOnePicture(`https://cctv-ss${server}.thb.gov.tw/${name}/snapshot`),
        // A red cross on white.
        cardWidth: 1024,
        // The source asks for at most one picture in 60 seconds.
        everyMinutes: { day: 1, night: 1 },
      };
    },
  },
  // Only the server of the middle of the freeways answers outside of Taiwan.
  "freeways-of-taiwan": {
    loadRows: () => import("../freeways-of-taiwan.json"),
    box: { south: 23.4, north: 24.9, west: 120.3, east: 121.1 },
    getZone: () => "Asia/Taipei",
    source: FREEWAYS_OF_TAIWAN,
    // id: the server and the camera, such as "c/184". The list names a video that never ends (MJPEG), and this is its newest picture.
    getPictures(id) {
      const [server, camera] = id.split("/");
      return getFreewayPicture(server, camera);
    },
  },
  // The rest of the freeways. The servers of the north and the south do not answer outside of Taiwan, and twipcam keeps the newest picture
  // of each camera. id: "twipcam/n1-n-56k-990", or the server of the office and the camera, such as "n5/f268f53f-...".
  "more-freeways-of-taiwan": {
    loadRows: () => import("../more-freeways-of-taiwan.json"),
    box: { south: 22.3, north: 25.3, west: 120.1, east: 121.9 },
    getZone: () => "Asia/Taipei",
    sources: {
      c: FREEWAYS_OF_TAIWAN,
      n5: FREEWAYS_OF_TAIWAN,
      twipcam: { ...FREEWAYS_OF_TAIWAN, name: `${FREEWAYS_OF_TAIWAN.name}, through twipcam` },
    },
    getPictures(id) {
      const [server, camera] = id.split("/");
      return server === "twipcam"
        ? getOnePicture(`https://c01.twipcam.com/cam/snapshot/${camera}.jpg`)
        : getFreewayPicture(server, camera);
    },
  },
  keelung: {
    loadRows: () => import("../keelung.json"),
    box: { south: 25, north: 25.2, west: 121.6, east: 121.9 },
    getZone: () => "Asia/Taipei",
    source: {
      name: "Department of Transportation, Keelung City Government, 2026: CCTV static information",
      link: "https://data.gov.tw/en/datasets/59458",
      license: "OGDL 1.0",
      licenseLink: "https://data.gov.tw/en/license",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://cctv.klcg.gov.tw/${id}/snapshot`),
      // "CCTV under repair".
      cardWidth: 917,
    }),
  },
  // The page of the traffic office writes no license, and no word against showing its videos.
  macao: {
    loadRows: () => import("../macao.json"),
    box: { south: 22.1, north: 22.25, west: 113.5, east: 113.6 },
    getZone: () => "Asia/Macau",
    hasOnlyVideos: true,
    source: {
      name: "Transport Bureau (DSAT), Macao",
      link: "https://www.dsat.gov.mo/dsat/realtime.aspx",
      license: "terms of the source",
      licenseLink: "https://www.dsat.gov.mo/dsat/realtime.aspx",
    },
    getPictures: (id) => getOnlyVideo(`https://streaming1.dsatmacau.com/traffic/${id}.m3u8`),
  },
  // Not roads: they show the weather over the islands and the harbor. The robots.txt closes the folder of the pictures, so only the
  // browser of a visitor loads them.
  "hong-kong": {
    loadRows: () => import("../hong-kong.json"),
    box: { south: 22.1, north: 22.6, west: 113.8, east: 114.45 },
    getZone: () => "Asia/Hong_Kong",
    source: {
      name: "Hong Kong Observatory",
      link: "https://www.hko.gov.hk/en/wxinfo/ts/index_webcam.htm",
      license: "only for non-commercial use",
      licenseLink: "https://www.hko.gov.hk/en/appweb/applink.htm",
    },
    getPictures: (id) => ({
      ...getOnePicture(
        `https://www.hko.gov.hk/wxinfo/aws/hko_mica/${id}/latest_${id.toUpperCase()}.jpg`,
      ),
      isClosedToTools: true,
    }),
  },
  "roads-of-hong-kong": {
    loadRows: () => import("../roads-of-hong-kong.json"),
    box: { south: 22.1, north: 22.6, west: 113.8, east: 114.4 },
    getZone: () => "Asia/Hong_Kong",
    source: {
      name: "Transport Department, Government of the Hong Kong Special Administrative Region, through DATA.GOV.HK",
      link: "https://data.gov.hk/en-data/dataset/hk-td-tis_2-traffic-snapshot-images",
      license: "Terms of DATA.GOV.HK",
      licenseLink: "https://data.gov.hk/en/terms-and-conditions",
    },
    getPictures: (id) => getOnePicture(`https://tdcctv.data.one.gov.hk/${id}.JPG`),
  },
  singapore: {
    loadRows: () => import("../singapore.json"),
    box: { south: 1.2, north: 1.5, west: 103.6, east: 104.1 },
    getZone: () => "Asia/Singapore",
    // The words that the licence asks for.
    source: {
      name: "Land Transport Authority. Contains information from Traffic Images accessed live from data.gov.sg, which is made available under the terms of the Singapore Open Data Licence version 1.0",
      link: "https://data.gov.sg/datasets/d_6cdb6b405b25aaaacbaf7689bcc6fae0/view",
      license: "Open Data Licence 1.0",
      licenseLink: "https://data.gov.sg/open-data-licence",
    },
    // One list names the newest pictures of all cameras. The end of the address only tells one camera from another.
    getPictures: (id) => ({
      ...getOnePicture(`https://api.data.gov.sg/v1/transport/traffic-images#${id}`),
      isNamedInPage: true,
      nameInPage: `"camera_id":"${id}"`,
    }),
  },
  // Magelang writes no license. The link leads to its page.
  magelang: {
    loadRows: () => import("../magelang.json"),
    box: { south: -7.6, north: -7.4, west: 110.1, east: 110.3 },
    getZone: () => "Asia/Jakarta",
    source: {
      name: "City of Magelang, Indonesia",
      link: "https://cctv.magelangkota.go.id/",
      license: "terms of the source",
      licenseLink: "https://cctv.magelangkota.go.id/",
    },
    // id: with its server, such as "restreamer/152c9fa2-0b6b-463f-acef-641d0930a284".
    getPictures(id) {
      const [server, name] = id.split("/");
      return getOnePicture(`https://${server}.magelangkota.go.id/memfs/${name}.jpg`);
    },
  },
  // The offices of Indonesia show their cameras to everybody, and their pages name no terms of use.
  java: {
    loadRows: () => import("../java.json"),
    box: { south: -8.4, north: -6, west: 105.8, east: 114.1 },
    getZone: () => "Asia/Jakarta",
    hasOnlyVideos: true,
    source: {
      name: "Directorate General of Highways (Bina Marga), Indonesia",
      link: "https://binamarga.pu.go.id/cctv-non-tol",
      license: "terms of the source",
      licenseLink: "https://binamarga.pu.go.id/cctv-non-tol",
    },
    getPictures: (id) => getOnlyVideo(getJavaVideo(id)),
  },
  // The page says "All rights reserved".
  semarang: {
    loadRows: () => import("../semarang.json"),
    box: { south: -7.15, north: -6.9, west: 110.25, east: 110.55 },
    getZone: () => "Asia/Jakarta",
    hasOnlyVideos: true,
    source: {
      name: "Transport Office of Semarang (Pantau Semar)",
      link: "https://pantausemar.semarangkota.go.id/",
      license: "all rights reserved",
      licenseLink: "https://pantausemar.semarangkota.go.id/",
    },
    getPictures: (id) => getOnlyVideo(`https://livepantau.semarangkota.go.id/${id}/index.m3u8`),
  },
  serang: {
    loadRows: () => import("../serang.json"),
    box: { south: -6.2, north: -6, west: 106.05, east: 106.3 },
    getZone: () => "Asia/Jakarta",
    hasOnlyVideos: true,
    source: {
      name: "Diskominfo Kota Serang",
      link: "https://cctv.serangkota.go.id/",
      license: "terms of the source",
      licenseLink: "https://cctv.serangkota.go.id/",
    },
    getPictures: (id) => getOnlyVideo(`https://stream.serangkota.go.id/LiveApp/streams/${id}.m3u8`),
  },
  pekanbaru: {
    loadRows: () => import("../pekanbaru.json"),
    box: { south: 0.4, north: 0.65, west: 101.3, east: 101.6 },
    getZone: () => "Asia/Jakarta",
    hasOnlyVideos: true,
    source: {
      name: "Pekanbaru CCTV, the city of Pekanbaru",
      link: "https://cctv.pekanbaru.go.id/cam",
      license: "terms of the source",
      licenseLink: "https://cctv.pekanbaru.go.id/cam",
    },
    getPictures: (id) => getOnlyVideo(`https://cctv.pekanbaru.go.id/hls/cam-${id}/index.m3u8`),
  },
  tapin: {
    loadRows: () => import("../tapin.json"),
    box: { south: -3.3, north: -2.7, west: 114.8, east: 115.4 },
    getZone: () => "Asia/Makassar",
    hasOnlyVideos: true,
    source: {
      name: "CCTV Tapin, the regency of Tapin",
      link: "https://cctv.tapinkab.go.id/",
      license: "terms of the source",
      licenseLink: "https://cctv.tapinkab.go.id/",
    },
    getPictures: (id) =>
      getOnlyVideo(`https://cctv.tapinkab.go.id/api/stream.m3u8?src=${id}&mp4=aac`),
  },
  "toll-roads-of-indonesia": {
    loadRows: () => import("../toll-roads-of-indonesia.json"),
    box: [
      // Sumatra: from Aceh to Parapat, the roads out of Pekanbaru and Padang, and from Jambi and Bengkulu to Menggala.
      { south: 2.8, north: 5.6, west: 95.3, east: 99.7 },
      { south: 0.2, north: 1.7, west: 100.7, east: 101.6 },
      { south: -0.9, north: -0.4, west: 100.2, east: 100.5 },
      { south: -4.8, north: -1.7, west: 102.3, east: 105.3 },
      // Java, from Serpong to Pemalang.
      { south: -7, north: -5.9, west: 105.9, east: 109.4 },
      // Surabaya.
      { south: -7.4, north: -7.1, west: 112.5, east: 112.8 },
    ],
    getZone: () => "Asia/Jakarta",
    hasOnlyVideos: true,
    sources: TOLL_COMPANIES,
    // id: the server and the name of its stream, such as "jtd/19".
    getPictures(id) {
      const cut = id.indexOf("/");
      return getOnlyVideo(TOLL_ROAD_SERVERS[id.slice(0, cut)](id.slice(cut + 1)));
    },
  },
  "towns-of-indonesia": {
    loadRows: () => import("../towns-of-indonesia.json"),
    box: [
      // The west of Java, the middle, and the east.
      { south: -7.1, north: -6.4, west: 106.7, east: 107.7 },
      { south: -7.6, north: -7.3, west: 109, east: 110.3 },
      { south: -7.9, north: -7.7, west: 111.9, east: 112.1 },
      // The south of Borneo.
      { south: -3.9, north: -3.3, west: 115.3, east: 116.1 },
    ],
    hasOnlyVideos: true,
    ...makeOwnerList(TOWNS_OF_INDONESIA),
  },
  bantul: {
    loadRows: () => import("../bantul.json"),
    box: { south: -8.1, north: -7.7, west: 110.1, east: 110.6 },
    getZone: () => "Asia/Jakarta",
    hasOnlyVideos: true,
    source: {
      name: "Diskominfo Bantul, the regency of Bantul",
      link: "https://diskominfo.bantulkab.go.id/",
      license: "terms of the source",
      licenseLink: "https://diskominfo.bantulkab.go.id/",
    },
    getPictures: (id) => getOnlyVideo(`https://stream.bantulkab.go.id/memfs/${id}.m3u8`),
  },
  ciamis: {
    loadRows: () => import("../ciamis.json"),
    box: { south: -7.4, north: -7.25, west: 108.25, east: 108.45 },
    getZone: () => "Asia/Jakarta",
    hasOnlyVideos: true,
    source: {
      name: "ATCS Kabupaten Ciamis",
      link: "https://atcs.ciamiskab.go.id/",
      license: "terms of the source",
      licenseLink: "https://atcs.ciamiskab.go.id/",
    },
    getPictures: (id) =>
      getOnlyVideo(`https://ams.ciamiskab.go.id:5443/LiveApp/streams/${id}.m3u8`),
  },
  tasikmalaya: {
    loadRows: () => import("../tasikmalaya.json"),
    box: { south: -7.45, north: -7.2, west: 108.1, east: 108.35 },
    getZone: () => "Asia/Jakarta",
    hasOnlyVideos: true,
    source: {
      name: "ATCS Kota Tasikmalaya",
      link: "https://atcs.tasikmalayakota.go.id/",
      license: "terms of the source",
      licenseLink: "https://atcs.tasikmalayakota.go.id/",
    },
    getPictures: (id) => getOnlyVideo(`https://atcs.tasikmalayakota.go.id/camera/${id}.m3u8`),
  },
  banjarmasin: {
    loadRows: () => import("../banjarmasin.json"),
    box: { south: -3.45, north: -3.2, west: 114.5, east: 114.7 },
    getZone: () => "Asia/Makassar",
    hasOnlyVideos: true,
    source: {
      name: "Transport Office of Banjarmasin (ATCS Banjarmasin)",
      link: "https://atcs.banjarmasinkota.go.id/",
      license: "terms of the source",
      licenseLink: "https://atcs.banjarmasinkota.go.id/",
    },
    getPictures: (id) => getOnlyVideo(`https://atcs.banjarmasinkota.go.id/stream/${id}/index.m3u8`),
  },
  mataram: {
    loadRows: () => import("../mataram.json"),
    box: { south: -8.7, north: -8.5, west: 116, east: 116.2 },
    getZone: () => "Asia/Makassar",
    hasOnlyVideos: true,
    source: {
      name: "Transport Office of Mataram",
      link: "https://cctv.mataramkota.go.id/",
      license: "terms of the source",
      licenseLink: "https://cctv.mataramkota.go.id/",
    },
    getPictures: (id) => getOnlyVideo(`https://relay-cctv.mataramkota.go.id/${id}/index.m3u8`),
  },
  // The site of the foundation says "All right reserved". It gives its list to everybody.
  thailand: {
    loadRows: () => import("../thailand.json"),
    box: { south: 5.6, north: 20.5, west: 97.3, east: 105.7 },
    getZone: () => "Asia/Bangkok",
    hasOnlyVideos: true,
    source: {
      name: "Department of Highways, Thailand, and the iTIC Foundation, through Longdo Traffic",
      link: "https://camera.longdo.com/",
      license: "all rights reserved",
      licenseLink: "https://iticfoundation.org/open-data-sharing/",
    },
    getPictures: (id) => getOnlyVideo(getThaiVideo(id)),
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
  // Each city shows its cameras to everybody on its own page, with "All rights reserved" and no ban.
  "south-korea": {
    loadRows: () => import("../south-korea.json"),
    box: [
      { south: 35.6, north: 36.4, west: 128.2, east: 129.7 },
      { south: 35.1, north: 35.4, west: 128.6, east: 129 },
      // Gimpo, by Seoul.
      { south: 37.5, north: 37.8, west: 126.4, east: 126.9 },
      // Asan.
      { south: 36.6, north: 37, west: 126.8, east: 127.2 },
      // Yeosu.
      { south: 34.5, north: 35, west: 127.4, east: 127.9 },
      // Jecheon.
      { south: 37, north: 37.3, west: 128, east: 128.4 },
      // Sejong.
      { south: 36.4, north: 36.7, west: 127.1, east: 127.4 },
      // Paju.
      { south: 37.6, north: 38, west: 126.6, east: 127.1 },
      // Dangjin.
      { south: 36.8, north: 37, west: 126.5, east: 126.8 },
    ],
    getZone: () => "Asia/Seoul",
    hasOnlyVideos: true,
    sources: Object.fromEntries(
      Object.entries(KOREAN_CITIES).map(([id, city]) => [id, makeKoreanSource(city)]),
    ),
    // id: the city and the name of its stream, such as "gumi/video22".
    getPictures(id) {
      const [city, stream] = id.split("/");
      const getVideo = KOREAN_CITIES[city][2];
      return getOnlyVideo(getVideo(stream));
    },
  },
  // The page of Seoul writes no license, and no word against showing its videos.
  seoul: {
    loadRows: () => import("../seoul.json"),
    box: { south: 37.1, north: 37.8, west: 126.5, east: 127.3 },
    getZone: () => "Asia/Seoul",
    hasOnlyVideos: true,
    sources: Object.fromEntries(
      Object.entries(SEOUL_AND_ANSAN).map(([id, city]) => [
        id,
        makeKoreanSource(city, "terms of the source"),
      ]),
    ),
    getPictures(id) {
      const [city, stream] = id.split("/");
      const getVideo = SEOUL_AND_ANSAN[city][2];
      return getOnlyVideo(getVideo(stream));
    },
  },
  "ho-chi-minh-city": {
    loadRows: () => import("../ho-chi-minh-city.json"),
    box: { south: 10.2, north: 11.2, west: 106.3, east: 107.3 },
    getZone: () => "Asia/Ho_Chi_Minh",
    source: {
      name: "Traffic portal of Ho Chi Minh City, Vietnam",
      shortName: "Ho Chi Minh City",
      link: "https://giaothong.hochiminhcity.gov.vn/",
      license: "terms of the source",
      licenseLink: "https://giaothong.hochiminhcity.gov.vn/",
    },
    getPictures: (id) =>
      getOnePicture(`https://giaothong.hochiminhcity.gov.vn/render/ImageHandler.ashx?id=${id}`),
  },
  "cities-of-taiwan": {
    loadRows: () => import("../cities-of-taiwan.json"),
    box: [
      // The island, and Kinmen.
      { south: 21.8, north: 25.4, west: 119.9, east: 122.1 },
      { south: 24.3, north: 24.6, west: 118.1, east: 118.6 },
    ],
    ...makeOwnerList(CITIES_OF_TAIWAN),
    getZone: () => "Asia/Taipei",
  },
  "rivers-of-taiwan": {
    loadRows: () => import("../rivers-of-taiwan.json"),
    box: [
      { south: 21.8, north: 25.4, west: 119.9, east: 122.1 },
      { south: 24.3, north: 24.6, west: 118.1, east: 118.6 },
      { south: 23.1, north: 23.8, west: 119.3, east: 119.8 },
    ],
    ...makeOwnerList(RIVERS_OF_TAIWAN),
    getZone: () => "Asia/Taipei",
  },
  // Each air station looks over the roofs of its town, to see how far the air is clear.
  "skies-of-taiwan": {
    loadRows: () => import("../skies-of-taiwan.json"),
    box: [
      { south: 21.8, north: 25.4, west: 119.4, east: 122.1 },
      { south: 24.3, north: 24.6, west: 118.1, east: 118.6 },
      { south: 26.1, north: 26.3, west: 119.8, east: 120.1 },
    ],
    getZone: () => "Asia/Taipei",
    source: {
      name: "Air Quality Monitoring Network, Ministry of Environment, Taiwan",
      shortName: "Taiwan MOENV",
      link: "https://airtw.moenv.gov.tw/",
      license: "terms of the source",
      licenseLink: "https://airtw.moenv.gov.tw/",
    },
    // A new picture every 10 minutes, that comes about 15 minutes after its time.
    getPictures: (id) => ({
      ...getOnePicture(
        `https://airtw.moenv.gov.tw/AirSitePic/{day}/${id}-{year}{month}{date}{hour}{minute}.jpg`,
      ),
      clock: { everyMinutes: 10, atMinute: 0, hoursAhead: 8 },
      everyMinutes: { day: 10, night: 10 },
    }),
  },
};
