// The cameras of Poland and the Balkans, and of a few places in Belarus, Romania, Bulgaria and Turkey.
// What each part of a source means stands in ../roads.js.
import { makeOwner, makeOwnerList } from "./owners.js";
import { getOnePicture, getOnlyVideo } from "./pictures.js";

const PICTURES = {
  amsbih: makeOwner({
    name: "AMSBiH, a car club of Bosnia and Herzegovina",
    shortName: "AMSBiH",
    link: "https://www.amsbih.ba/kamere/",
    getView: (id) => getOnePicture(`https://www.amsbih.ba/amsbih.ba/kamere/kamere/${id}.jpg`),
  }),
  jahorina: makeOwner({
    name: "Jahorina ski resort, Bosnia and Herzegovina",
    link: "https://www.jahorina.org/",
    getView: (id) => getOnePicture(`https://www.jahorina.org/files/${id}.jpg`),
  }),
  "belarus-customs": makeOwner({
    name: "State Customs Committee of Belarus",
    link: "https://www.customs.gov.by/",
    getView: (id) => getOnePicture(`https://www.customs.gov.by/webcam/${id}.jpg`),
  }),
  "bulgarian-drivers": makeOwner({
    name: "Union of Bulgarian Motorists",
    link: "https://www.sba.bg/",
    getView: (id) => getOnePicture(`https://cdn.uab.org/images/cctv/images/cctv/${id}/cctv.jpg`),
  }),
  bansko: makeOwner({
    name: "Bansko ski resort, Bulgaria",
    link: "https://www.banskoski.com/",
    getView: (id) => getOnePicture(`https://www.banskoski.com/ext/webcams/${id}.jpg`),
  }),
  uludag: makeOwner({
    name: "The cameras of Uludağ, Turkey, from DGN",
    link: "https://www.dgn.net.tr/",
    getView: (id) => getOnePicture(`https://live.dgn.net.tr/uludag/${id}.jpg`),
  }),
  airfields: makeOwner({
    name: "aero.webcam, for the airfields of Poland",
    shortName: "aero.webcam",
    link: "https://aero.webcam/",
    getView: (id) => getOnePicture(`https://aero.webcam/${id}.jpg`),
  }),
};

const VIDEOS = {
  nadmorski24: makeOwner({
    name: "nadmorski24.pl, for the coast of Poland",
    shortName: "nadmorski24.pl",
    link: "https://nadmorski24.pl/kamery",
    getView: (id) => getOnlyVideo(`https://ls.tkchopin.pl/live/${id}.stream/playlist.m3u8`),
  }),
  mazury24: makeOwner({
    name: "mazury24.eu, for the lakes of Masuria",
    shortName: "mazury24.eu",
    link: "https://mazury24.eu/mazury-kamery-live",
    getView: (id) => getOnlyVideo(`https://stream.mazury24.eu/${id}/index.m3u8`),
  }),
  task: makeOwner({
    name: "CI TASK, the computer center of the universities of Gdańsk",
    shortName: "CI TASK, Gdańsk",
    link: "https://task.gda.pl/",
    getView: (id) => getOnlyVideo(`https://kamera.task.gda.pl/rtplive/${id}/playlist.m3u8`),
  }),
  digi: makeOwner({
    name: "DIGI, Romania",
    link: "https://www.digi.ro/",
    getView: (id) =>
      getOnlyVideo(`https://digilive.rcs-rds.ro/digilivedge/${id}.stream/index.m3u8`),
  }),
  neotel: makeOwner({
    name: "Neotel, for the borders of North Macedonia",
    shortName: "Neotel",
    link: "https://www.neotel.mk/",
    getView: (id) => getOnlyVideo(`https://streaming1.neotel.net.mk/stream/${id}.m3u8`),
  }),
};

// Both offices send their pictures through the server of the motorway company.
const getSlovenianRoad = (id) => getOnePicture(encodeURI(`https://kamere.dars.si/kamere/${id}`));
const SLOVENIAN_ROADS = {
  dars: makeOwner({
    name: "DARS, the motorway company of Slovenia",
    shortName: "DARS",
    link: "https://www.promet.si/",
    getView: getSlovenianRoad,
  }),
  drsi: makeOwner({
    name: "DRSI, the road office of Slovenia",
    shortName: "DRSI",
    link: "https://www.promet.si/",
    getView: getSlovenianRoad,
  }),
};

export const CAMERAS_OF_EAST_EUROPE = {
  "roads-of-slovenia": {
    loadRows: () => import("../roads-of-slovenia.json"),
    box: { south: 45.4, north: 46.9, west: 13.3, east: 16.7 },
    ...makeOwnerList(SLOVENIAN_ROADS),
    getZone: () => "Europe/Ljubljana",
  },
  // Not roads: beaches, ski slopes and market squares, and a few slopes over the border in Slovakia.
  "webcams-of-poland": {
    loadRows: () => import("../webcams-of-poland.json"),
    box: [
      { south: 50, north: 54.9, west: 14.1, east: 23.6 },
      { south: 49.1, north: 50, west: 18.4, east: 23 },
    ],
    getZone: () => "Europe/Warsaw",
    source: {
      name: "WebCamera.pl",
      link: "https://www.webcamera.pl/",
      license: "terms of the source",
      licenseLink: "https://www.webcamera.pl/",
    },
    getPictures: (id) => getOnePicture(`https://imageserver.webcamera.pl/miniaturki/${id}.jpg`),
  },
  "east-europe": {
    loadRows: () => import("../east-europe.json"),
    box: [
      // Bosnia and Herzegovina, Bulgaria, Mount Uludağ, Belarus and Poland.
      { south: 42.8, north: 45.3, west: 15.7, east: 18.8 },
      { south: 41.3, north: 43.5, west: 22.8, east: 27.9 },
      { south: 40, north: 40.2, west: 29, east: 29.3 },
      { south: 51.8, north: 56, west: 23.5, east: 28.2 },
      { south: 49.6, north: 54.7, west: 15.4, east: 23.1 },
    ],
    ...makeOwnerList(PICTURES),
  },
  "videos-of-east-europe": {
    loadRows: () => import("../videos-of-east-europe.json"),
    box: [
      // The north of Poland, Romania and the borders of North Macedonia.
      { south: 53.2, north: 55, west: 14.1, east: 22 },
      { south: 44, north: 48, west: 21, east: 28.2 },
      { south: 42.1, north: 42.3, west: 21.6, east: 22.6 },
    ],
    hasOnlyVideos: true,
    ...makeOwnerList(VIDEOS),
  },
};
