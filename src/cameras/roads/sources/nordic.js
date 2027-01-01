// The road cameras of Norway, Sweden, Finland, Iceland and the Faroe Islands.
// What each part of a source means stands in ../roads.js.
import { FINNISH_ROADS, getFinnishPictures } from "../../finland/pictures.js";
import { ICELANDIC_ROADS, getIcelandicPictures } from "../../world/sources.js";
import { getOnePicture, getOnlyVideo, getPictureOfOwner } from "./pictures.js";

const NORWAY = "https://ogckart-sn1.atlas.vegvesen.no/datex_3_1/ows";

const ONE_OF_NORWAY = new URLSearchParams({
  service: "WFS",
  version: "1.0.0",
  request: "GetFeature",
  typeName: "datex_3_1:CctvSimple",
  outputFormat: "application/json",
});

const SWEDISH_ROADS = {
  name: "Trafikverket, the Swedish Transport Administration",
  shortName: "Trafikverket",
  link: "https://trafiken.nu/",
  license: "terms of the source",
  licenseLink:
    "https://www.trafikverket.se/e-tjanster/trafikverkets-oppna-api-for-trafikinformation/",
};
// The same picture without "_fullsize" is 385 pixels wide, this one 1,920.
const getSwedishPicture = (name) =>
  getOnePicture(
    `https://api.trafikinfo.trafikverket.se/v2/Images/data/road.infrastructure.camera/${name}_fullsize.jpg`,
  );

// These servers refuse the question for their robots.txt, and show their pictures on every page.
const CLOSED_IN_SWEDEN =
  /^(?:proxy-3\.webbkameror\.se|cdn\.branasgruppen\.se|branasgruppen-web-prod-media\.s3\.|annaboda\.s3\.)/;
// The servers of Webbkameror.se itself. On all others the owner of the camera has the picture, and gets the credit.
const WEBBKAMEROR =
  /^(?:proxy-3\.webbkameror\.se|(?:www\.)?(?:liveevents?\.(?:se|nu)|live24\.nu))\//;

export const NORDIC_ROADS = {
  norway: {
    loadRows: () => import("../norway.json"),
    box: { south: 57.9, north: 71.3, west: 4.5, east: 31.2 },
    getZone: () => "Europe/Oslo",
    source: {
      name: "The Norwegian Public Roads Administration",
      shortName: "Norwegian Public Roads",
      link: "https://www.vegvesen.no/en/",
      license: "NLOD 2.0",
      licenseLink: "https://data.norge.no/nlod/en/2.0",
    },
    getPictures: (id) => ({
      // A black strip with the road, the place and the time.
      crop: { top: 7 },
      ...getOnePicture(`https://kamera.atlas.vegvesen.no/api/images/${id}`),
      // The entry of this one camera in the open list of them.
      downSign: {
        page: `${NORWAY}?${ONE_OF_NORWAY}&CQL_FILTER=cameraId='${id}'`,
        words: "videoOrImagesUnavailable",
      },
    }),
  },
  // Sweden writes no license next to its pictures, and no word against showing them. The link leads to its open data.
  sweden: {
    loadRows: () => import("../sweden.json"),
    box: { south: 55.3, north: 60, west: 11.2, east: 18.9 },
    getZone: () => "Europe/Stockholm",
    source: SWEDISH_ROADS,
    getPictures: (id) => getSwedishPicture(`TrafficFlowCamera_${id}`),
  },
  // The weather stations at the roads of the whole country, each with a camera. id: the number of the station.
  "weather-stations-of-sweden": {
    loadRows: () => import("../weather-stations-of-sweden.json"),
    box: [
      { south: 55.3, north: 59.1, west: 11.2, east: 19.3 },
      { south: 59.1, north: 68.5, west: 11.6, east: 24.1 },
    ],
    getZone: () => "Europe/Stockholm",
    source: SWEDISH_ROADS,
    getPictures: (id) => getSwedishPicture(`RoadConditionCamera_VViS_${id}_K1`),
  },
  // Not roads: ski areas, harbors, towns, islands and golf courses. The number of a camera is the address of its picture.
  "places-of-sweden": {
    loadRows: () => import("../places-of-sweden.json"),
    box: { south: 55.3, north: 68.5, west: 11.2, east: 23.5 },
    getZone: () => "Europe/Stockholm",
    source: {
      name: "Webbkameror.se and the owners of the cameras",
      shortName: "Webbkameror.se",
      link: "https://webcamcollections.com/countries/sweden",
      license: "terms of the source",
      licenseLink: "https://webcamcollections.com/about",
    },
    getPictures: (id) => ({
      ...(WEBBKAMEROR.test(id)
        ? { ...getOnePicture(`https://${id}`), isWhole: true }
        : getPictureOfOwner(id)),
      ...(CLOSED_IN_SWEDEN.test(id) && { isClosedToTools: true }),
    }),
  },
  finland: {
    loadRows: () => import("../finland.json"),
    box: { south: 59.7, north: 70.1, west: 19.3, east: 31.6 },
    getZone: () => "Europe/Helsinki",
    source: FINNISH_ROADS,
    getPictures: getFinnishPictures,
  },
  // The city. The cameras of the road office around it are in finland.json.
  oulu: {
    loadRows: () => import("../oulu.json"),
    box: { south: 64.9, north: 65.1, west: 25.3, east: 25.7 },
    getZone: () => "Europe/Helsinki",
    source: {
      name: "City of Oulu",
      link: "https://avoindata.suomi.fi/data/dataset/004d65b7-09ca-4243-935d-ea5fa6da4d34",
      license: "CC BY 4.0",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    getPictures: (id) =>
      getOnePicture(`https://d2gakb5f3pwfh0.cloudfront.net/images/cameras/${id}.jpg`),
  },
  // The map of the office asks the same list, with no key. id: the folder of the camera, and each picture in it has the minute in its name.
  "roads-of-estonia": {
    loadRows: () => import("../roads-of-estonia.json"),
    box: { south: 57.5, north: 59.7, west: 21.8, east: 28.2 },
    getZone: () => "Europe/Tallinn",
    source: {
      name: "Transpordiamet, the Estonian Transport Administration",
      shortName: "Transpordiamet",
      link: "https://tarktee.ee/",
      license: "terms of the source",
      licenseLink: "https://andmed.eesti.ee/datasets/teekaamerate-pildid",
    },
    getPictures: (id) => ({
      ...getOnePicture(
        `https://tarktee.ee/tarktee/rest/services/tram/road_cameras/MapServer/0/query?where=image_path+LIKE+%27${id}/%25%27&outFields=image_path&returnGeometry=false&f=json`,
      ),
      isNamedInPage: true,
      pictureFolder: "/images/",
    }),
  },
  iceland: {
    loadRows: () => import("../iceland.json"),
    box: { south: 63.3, north: 66.6, west: -24.6, east: -13.4 },
    getZone: () => "Atlantic/Reykjavik",
    source: ICELANDIC_ROADS,
    getPictures: getIcelandicPictures,
  },
  // Not roads: the harbor, from the municipality. Its page names no terms.
  husavik: {
    loadRows: () => import("../husavik.json"),
    box: { south: 66, north: 66.1, west: -17.45, east: -17.2 },
    getZone: () => "Atlantic/Reykjavik",
    hasOnlyVideos: true,
    source: {
      name: "Municipality of Norðurþing",
      link: "https://vefmyndavel.nordurthing.is/",
      license: "terms of the source",
      licenseLink: "https://vefmyndavel.nordurthing.is/",
    },
    getPictures: (id) => getOnlyVideo(`https://vefmyndavel.nordurthing.is/app/${id}.m3u8`),
  },
  // Not roads: the harbors around the fjord Eyjafjörður, and the island Grímsey. The site says "Allur réttur áskilinn", all rights reserved.
  akureyri: {
    loadRows: () => import("../akureyri.json"),
    box: { south: 65.6, north: 66.6, west: -18.5, east: -17.9 },
    getZone: () => "Atlantic/Reykjavik",
    hasOnlyVideos: true,
    source: {
      name: "Hafnasamlag Norðurlands, the Port of Akureyri",
      shortName: "Port of Akureyri",
      link: "https://port.is/index.php/vefmyndavelar/",
      license: "all rights reserved",
      licenseLink: "https://port.is/index.php/vefmyndavelar/",
    },
    getPictures: (id) => getOnlyVideo(`https://myndavelar.port.is/${id}/index.m3u8`),
  },
  // Not roads: the harbor of the municipality Vopnafjörður. No license is written.
  vopnafjordur: {
    loadRows: () => import("../vopnafjordur.json"),
    box: { south: 65.6, north: 65.9, west: -15, east: -14.6 },
    getZone: () => "Atlantic/Reykjavik",
    source: {
      name: "Vopnafjarðarhreppur, Iceland",
      link: "https://www.vopnafjardarhreppur.is/stjornsysla/stofnanir/vopnafjardarhofn/vefmyndavelar",
      license: "terms of the source",
      licenseLink: "https://www.vopnafjardarhreppur.is/",
    },
    getPictures: (id) => getOnePicture(`https://www.vopnafjardarhreppur.is/webcams/${id}`),
  },
  // Not roads: the volcanic island Surtsey and two coasts, from the cameras of the weather office. Each picture has the time in its name.
  "icelandic-weather": {
    loadRows: () => import("../icelandic-weather.json"),
    box: [
      { south: 63.2, north: 63.4, west: -20.7, east: -20.5 },
      { south: 64.2, north: 64.3, west: -15.3, east: -15.1 },
      { south: 66.15, north: 66.25, west: -17.2, east: -17 },
    ],
    getZone: () => "Atlantic/Reykjavik",
    source: {
      name: "Icelandic Meteorological Office",
      shortName: "Veðurstofa Íslands",
      link: "https://en.vedur.is/weather/observations/webcams/",
      license: "free use with the source",
      licenseLink: "https://en.vedur.is/about-imo/the-web/conditions",
    },
    // The mark of the owner, the name of the place and the time stay, and they show whole: the terms allow a change only
    // when it is named. Surtsey sends one picture an hour, the others six.
    getPictures(id) {
      const clock =
        id === "camN_surt" ? { everyMinutes: 60, atMinute: 0 } : { everyMinutes: 10, atMinute: 2 };
      return {
        ...getOnePicture(`https://en.vedur.is/photos/${id}/{time}.jpg`),
        clock,
        everyMinutes: { day: clock.everyMinutes, night: clock.everyMinutes },
        isWhole: true,
        before: id === "camN_surt" ? "on" : "in",
      };
    },
  },
  // Not roads: the harbors of a municipality in the far northeast of Iceland. It writes no license. The link leads to its page.
  langanes: {
    loadRows: () => import("../langanes.json"),
    box: { south: 65.9, north: 66.5, west: -16, east: -14.5 },
    getZone: () => "Atlantic/Reykjavik",
    source: {
      name: "Langanesbyggð, Iceland",
      link: "https://www.langanesbyggd.is/cdn/index.html",
      license: "terms of the source",
      licenseLink: "https://www.langanesbyggd.is/",
    },
    getPictures: (id) => getOnePicture(`https://www.langanesbyggd.is/cdn/${id}.jpg`),
  },
  // No license is written.
  "faroe-islands": {
    loadRows: () => import("../faroe-islands.json"),
    box: { south: 61.3, north: 62.5, west: -7.8, east: -6.1 },
    getZone: () => "Atlantic/Faroe",
    source: {
      name: "Landsverk, the road and harbor office of the Faroe Islands",
      shortName: "Landsverk",
      link: "https://www.landsverk.fo/fo-fo/borgari/vevmyndatol",
      license: "terms of the source",
      licenseLink: "https://www.landsverk.fo/fo-fo/borgari/vevmyndatol",
    },
    // The label in the corner names the owner and the time, so it stays.
    getPictures: (id) => getOnePicture(`https://www.lv.fo/tmp/${id}.jpg`),
  },
};
