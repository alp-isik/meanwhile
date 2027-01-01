// The cameras of small countries of Europe and their neighbors: from Gibraltar and Montenegro to Lithuania and Estonia.
// What each part of a source means stands in ../roads.js.
import { makeOwner, makeOwnerList } from "./owners.js";
import { getIpcamlivePicture, getOnePicture, getOnlyVideo } from "./pictures.js";

const PICTURES = {
  arso: makeOwner({
    name: "Slovenian Environment Agency, ARSO",
    shortName: "ARSO",
    link: "https://meteo.arso.gov.si/",
    getView(id) {
      const [station, direction] = id.split("/");
      return getOnePicture(
        `https://meteo.arso.gov.si/uploads/probase/www/observ/webcam/${station}_dir/siwc_${station}_${direction}_latest.jpg`,
      );
    },
  }),
  kolasin: makeOwner({
    name: "Kolašin 1450 ski resort, Montenegro",
    link: "https://www.kolasin1450.com/webcams2.php",
    getView: getIpcamlivePicture,
  }),
  lithuania: makeOwner({
    name: "The cameras of Nida and Vilnius, over ipcamlive",
    shortName: "ipcamlive",
    link: "https://lietuvoskameros.lt/en/live-cameras/",
    getView: getIpcamlivePicture,
  }),
  gibraltar: makeOwner({
    name: "The camera of Catalan Bay, over ipcamlive",
    shortName: "ipcamlive",
    link: "https://www.ipcamlive.com/5b699d468d77e",
    getView: getIpcamlivePicture,
  }),
  virtsu: makeOwner({
    name: "The harbor of Virtsu, over ipcamlive",
    shortName: "ipcamlive",
    link: "https://www.ipcamlive.com/610b7a2f40433",
    getView: getIpcamlivePicture,
  }),
  viljandi: makeOwner({
    name: "The city of Viljandi, Estonia",
    link: "https://viljandi.ee/linn-uudised-ja-kontakt/linna-info/veebikaamera/",
    getView: getIpcamlivePicture,
  }),
  stringmeteo: makeOwner({
    name: "stringmeteo.com, the weather stations of Bulgaria",
    shortName: "stringmeteo.com",
    link: "https://www.stringmeteo.com/",
    getView: (id) => getOnePicture(`https://www.stringmeteo.com/stations/${id}/webcamimage.jpg`),
  }),
};

const VIDEOS = {
  amss: makeOwner({
    name: "AMSS, the car club of Serbia",
    shortName: "AMSS",
    link: "https://kamere.amss.org.rs/",
    getView: (id) => getOnlyVideo(`https://kamere.amss.org.rs/${id}/${id}.m3u8`),
  }),
  levira: makeOwner({
    name: "Levira SkyView, Estonia",
    link: "https://skyview.ee/",
    getView: (id) => getOnlyVideo(`https://sv.levira.com/${id}/smil:${id}.smil/playlist.m3u8`),
  }),
  kaunas: makeOwner({
    name: "Matau Kauną, the camera on the hill of Aleksotas",
    shortName: "Matau Kauną",
    link: "https://lietuvoskameros.lt/en/aleksotas-observation-deck-panorama-view/",
    getView: (id) => getOnlyVideo(`https://st-a.lcdn.eu/eproma/${id}.stream/playlist.m3u8`),
  }),
  ohrid: makeOwner({
    name: "WhatsUpCams, for Ohrid",
    shortName: "WhatsUpCams",
    link: "https://www.whatsupcams.com/",
    getView: (id) => getOnlyVideo(`https://cdn-007.whatsupcams.com/hls/${id}.m3u8`),
  }),
  burgas: makeOwner({
    name: "The city of Burgas, Bulgaria",
    link: "https://smartburgas.eu/",
    getView: (id) => getOnlyVideo(`https://pics.smartburgas.eu/m3u8/${id}.m3u8`),
  }),
  kukaj: makeOwner({
    name: "kukaj.sk, the birds of Slovakia",
    shortName: "kukaj.sk",
    link: "https://kukaj.sk/",
    getView: (id) => getOnlyVideo(`https://kukaj.profi-net.sk/live/${id}.stream/playlist.m3u8`),
  }),
};

export const CAMERAS_OF_SMALL_COUNTRIES = {
  "small-countries-of-europe": {
    loadRows: () => import("../small-countries-of-europe.json"),
    box: [
      // Slovenia, Montenegro, Lithuania, Estonia, Gibraltar and Bulgaria.
      { south: 45.4, north: 46.4, west: 13.6, east: 15.4 },
      { south: 42.7, north: 42.9, west: 19.5, east: 19.7 },
      { south: 54.6, north: 55.4, west: 20.9, east: 25.4 },
      { south: 58.3, north: 58.7, west: 23.4, east: 25.7 },
      { south: 36.1, north: 36.2, west: -5.4, east: -5.3 },
      { south: 41.9, north: 43.8, west: 23.4, east: 26.1 },
    ],
    ...makeOwnerList(PICTURES),
  },
  "videos-of-small-countries": {
    loadRows: () => import("../videos-of-small-countries.json"),
    box: [
      // Serbia and Ohrid, Estonia, Kaunas, Burgas and Slovakia.
      { south: 41, north: 46.3, west: 19, east: 22.9 },
      { south: 58.3, north: 59.5, west: 23, east: 27.2 },
      { south: 54.8, north: 55, west: 23.8, east: 24 },
      { south: 42.4, north: 42.6, west: 27.4, east: 27.5 },
      { south: 47.7, north: 49.2, west: 17.5, east: 20.4 },
    ],
    hasOnlyVideos: true,
    ...makeOwnerList(VIDEOS),
  },
};
