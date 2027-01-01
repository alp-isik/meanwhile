// The road cameras of Europe, without the north (nordic.js) and the south (south-europe.js).
// What each part of a source means stands in ../roads.js.
import { GERMAN_WEATHER, getGermanWeatherPictures } from "../../world/sources.js";
import { getOnePicture } from "./pictures.js";

export const ROADS_OF_EUROPE = {
  london: {
    loadRows: () => import("../london.json"),
    box: { south: 51.3, north: 51.7, west: -0.5, east: 0.3 },
    getZone: () => "Europe/London",
    // The three lines that the licence asks for.
    source: {
      name: "Powered by TfL Open Data. Contains OS data © Crown copyright and database rights 2016 and Geomni UK Map data © and database rights [2019]",
      link: "https://tfl.gov.uk/info-for/open-data-users/",
      license: "TfL Transport Data Service",
      licenseLink: "https://tfl.gov.uk/corporate/terms-and-conditions/transport-data-service",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/${id}.jpg`,
      // The source makes a new one each few minutes.
      everyMinutes: { day: 5, night: 5 },
    }),
  },
  ireland: {
    loadRows: () => import("../ireland.json"),
    // Without Northern Ireland: the south, Donegal, and Monaghan.
    box: [
      { south: 51.4, north: 54.2, west: -10.6, east: -5.9 },
      { south: 54.2, north: 55.4, west: -8.9, east: -7.3 },
      { south: 54.1, north: 54.45, west: -7.4, east: -6.6 },
    ],
    getZone: () => "Europe/Dublin",
    source: {
      name: "Transport Infrastructure Ireland",
      link: "https://traffic.tii.ie/",
      license: "terms of the source",
      licenseLink: "https://traffic.tii.ie/help/53/TII-Terms-of-Use-",
    },
    // id: with its folder and its ending, such as "Kapsch/time_logo_cctv-107.jpg".
    getPictures: (id) => ({
      ...getOnePicture(`https://irecam.carsprogram.org/${id}`),
      // "In operational use".
      cardWidth: 1024,
    }),
  },
  "north-yorkshire": {
    loadRows: () => import("../north-yorkshire.json"),
    box: { south: 53.6, north: 54.6, west: -2.6, east: -0.2 },
    getZone: () => "Europe/London",
    source: {
      name: "North Yorkshire Council",
      link: "https://www.northyorks.gov.uk/road-cameras-and-weather-conditions",
      license: "terms of the source",
      licenseLink:
        "https://www.northyorks.gov.uk/your-council/websites-and-media/terms-and-conditions",
    },
    // id: with the number of the camera, when a station has two, such as "10888&cam=2".
    getPictures: (id) => ({
      ...getOnePicture(`https://www.northyorks.gov.uk/nycc_weather_cameras/cameras/${id}`),
      // "No Images!"
      cardWidth: 320,
    }),
  },
  // The council of the Outer Hebrides in Scotland. No license is written, and its disclaimer forbids nothing.
  "outer-hebrides": {
    loadRows: () => import("../outer-hebrides.json"),
    box: { south: 56.8, north: 58.6, west: -7.8, east: -6.1 },
    getZone: () => "Europe/London",
    source: {
      name: "Comhairle nan Eilean Siar",
      link: "https://www.cne-siar.gov.uk/roads-and-travel/road-monitoring-cameras",
      license: "terms of the source",
      licenseLink: "https://www.cne-siar.gov.uk/disclaimer",
    },
    getPictures: (id) =>
      getOnePicture(`https://www.cne-siar.gov.uk/sites/default/files/road-cameras/${id}.jpg`),
  },
  lyon: {
    loadRows: () => import("../lyon.json"),
    box: { south: 45.7, north: 45.8, west: 4.7, east: 5 },
    getZone: () => "Europe/Paris",
    source: {
      name: "Métropole de Lyon, Criter",
      link: "https://www.data.gouv.fr/datasets/cameras-web-criter-de-la-metropole-de-lyon",
      license: "Licence Ouverte 2.0",
      licenseLink: "https://www.etalab.gouv.fr/licence-ouverte-open-licence/",
    },
    getPictures: (id) => ({
      ...getOnePicture(
        `https://download.data.grandlyon.com/files/rdata/pvo_patrimoine_voirie.pvocameracriter/${id}.JPG`,
      ),
      cardWidth: 300,
    }),
  },
  // The road offices of two French departments. The others give each picture a new address, so they are not here.
  "alpes-maritimes": {
    loadRows: () => import("../alpes-maritimes.json"),
    box: { south: 43.5, north: 44.25, west: 6.6, east: 7.6 },
    getZone: () => "Europe/Paris",
    source: {
      name: "Inforoutes 06, Département des Alpes-Maritimes",
      shortName: "Inforoutes 06",
      link: "https://www.inforoutes06.fr/",
      license: "terms of the source",
      licenseLink: "https://www.inforoutes06.fr/mentions-legales.php",
    },
    // The newest of its five pictures.
    getPictures: (id) => getOnePicture(`https://www.inforoutes06.fr/webcam/${id}/snap1.jpg`),
  },
  // Not roads: the beaches, harbors and squares of France, one square in Geneva and one bay of Mauritius.
  viewsurf: {
    loadRows: () => import("../viewsurf.json"),
    box: [
      { south: 44.61, north: 44.72, west: -1.22, east: -1.11 },
      { south: 45.51, north: 46.13, west: -1.24, east: -0.9 },
      { south: 50.42, north: 51.02, west: 1.53, east: 1.89 },
      { south: 43.32, north: 43.74, west: -1.82, east: -1.38 },
      { south: 46.59, north: 47.32, west: -2.48, east: -1.84 },
      { south: 48.8, north: 48.91, west: 2.3, east: 2.42 },
      { south: 45.08, north: 45.18, west: 5.82, east: 5.92 },
      { south: 43.07, north: 43.75, west: 5.49, east: 7.32 },
      { south: 50.24, north: 50.34, west: 2.73, east: 2.83 },
      { south: 42.43, north: 42.53, west: 3.08, east: 3.18 },
      { south: 43.3, north: 43.59, west: 3.48, east: 4.19 },
      { south: 51.01, north: 51.13, west: 2.39, east: 2.57 },
      { south: 44.44, north: 45.25, west: 6.46, east: 6.75 },
      { south: 48.25, north: 48.35, west: 4.02, east: 4.12 },
      { south: 47.75, north: 47.94, west: -4.33, east: -3.93 },
      { south: 50.31, north: 50.41, west: 3.47, east: 3.57 },
      { south: 47.54, north: 47.69, west: -3.26, east: -2.95 },
      { south: -20.5, north: -20.4, west: 57.27, east: 57.37 },
      { south: 49.48, north: 49.98, west: 0.68, east: 1.14 },
      { south: 42.7, north: 42.8, west: 1.43, east: 1.89 },
      { south: 45.09, north: 45.19, west: 2.45, east: 2.54 },
      { south: 48.64, north: 48.74, west: 6.13, east: 6.23 },
      { south: 49.32, north: 49.73, west: -1.84, east: -1.69 },
      { south: 42.95, north: 43.05, west: -0.15, east: -0.05 },
      { south: 48.63, north: 48.73, west: -1.48, east: -1.38 },
      { south: 49.45, north: 49.56, west: 0.03, east: 0.15 },
      { south: 46.16, north: 46.25, west: 6.1, east: 6.2 },
      { south: 44.03, north: 44.13, west: 2.97, east: 3.07 },
    ],
    getZone: ({ longitude }) => (longitude > 50 ? "Indian/Mauritius" : "Europe/Paris"),
    hasVideos: true,
    source: {
      name: "Viewsurf, and the town in the picture",
      shortName: "Viewsurf",
      link: "https://www.viewsurf.com/",
      license: "terms of the source",
      licenseLink: "https://www.viewsurf.com/mentions-legales",
    },
    // A new picture each minute, and the video of the same camera.
    getPictures(id) {
      const folder = `https://ds2-cache.quanteec.com/contents/encodings/live/${id}`;
      return { ...getOnePicture(`${folder}/poster.jpg`), video: `${folder}/master.m3u8` };
    },
  },
  "haute-loire": {
    loadRows: () => import("../haute-loire.json"),
    box: { south: 44.75, north: 45.4, west: 3.2, east: 4.5 },
    getZone: () => "Europe/Paris",
    source: {
      name: "Inforoute 43, Département de la Haute-Loire",
      shortName: "Inforoute 43",
      link: "https://www.inforoute43.fr/",
      license: "terms of the source",
      licenseLink: "https://www.inforoute43.fr/mentions-legales.php",
    },
    // id: the folder and the picture in it, such as "TANLAS/tanlas".
    getPictures: (id) => getOnePicture(`https://www.inforoute43.fr/webcams/${id}.jpg`),
  },
  // The passes and valleys around Grenoble.
  isere: {
    loadRows: () => import("../isere.json"),
    box: { south: 44.7, north: 45.7, west: 4.75, east: 6.3 },
    getZone: () => "Europe/Paris",
    source: {
      name: "Itinisère, Département de l'Isère",
      shortName: "Itinisère",
      link: "https://itinisere.fr/",
      license: "terms of the source",
      licenseLink: "https://itinisere.fr/",
    },
    getPictures: (id) => getOnePicture(`https://itinisere.fr/webcam/${id}/${id}.jpg`),
  },
  // The motorways of the south of Belgium.
  wallonia: {
    loadRows: () => import("../wallonia.json"),
    box: { south: 49.5, north: 50.85, west: 3.2, east: 6.2 },
    getZone: () => "Europe/Brussels",
    source: {
      name: "Service public de Wallonie, Trafiroutes",
      shortName: "Trafiroutes",
      link: "https://trafiroutes.wallonie.be/",
      license: "terms of the source",
      licenseLink: "https://trafiroutes.wallonie.be/",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://trafiroutes.wallonie.be/images_uploaded/cameras/${id}.jpg`),
      // "No image available".
      cardWidth: 330,
    }),
  },
  luxembourg: {
    loadRows: () => import("../luxembourg.json"),
    box: { south: 49.4, north: 50.2, west: 5.7, east: 6.6 },
    getZone: () => "Europe/Luxembourg",
    source: {
      name: "CITA, Luxembourg",
      link: "https://data.public.lu/fr/datasets/cita-cameras-autoroute/",
      license: "CC0",
      licenseLink: "https://creativecommons.org/publicdomain/zero/1.0/",
    },
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://www.cita.lu/info_trafic/cameras/images/cccam_${id}.jpg`,
      cardWidth: 159,
    }),
  },
  germany: {
    loadRows: () => import("../germany.json"),
    box: [
      { south: 50, north: 50.8, west: 8.6, east: 10.9 },
      { south: 52, north: 53.7, west: 9.8, east: 14.3 },
    ],
    getZone: () => "Europe/Berlin",
    source: GERMAN_WEATHER,
    getPictures: (id) => ({
      ...getGermanWeatherPictures(id),
      crop: { top: 5.2, right: 5, bottom: 1.8 },
    }),
  },
  "upper-austria": {
    loadRows: () => import("../upper-austria.json"),
    box: { south: 47.5, north: 48.8, west: 12.7, east: 15 },
    getZone: () => "Europe/Vienna",
    source: {
      name: "Land Oberösterreich",
      link: "https://www.land-oberoesterreich.gv.at/webcam.htm",
      license: "free reuse with the source",
      licenseLink: "https://www.land-oberoesterreich.gv.at/nutzungsbedingungen.htm",
    },
    // id: the number of the station and its camera, such as "73/KAM1".
    getPictures: (id) => getOnePicture(`https://webcam.ooe.gv.at/a/${id}`),
  },
  czechia: {
    loadRows: () => import("../czechia.json"),
    box: { south: 48.5, north: 51.1, west: 12, east: 18.9 },
    getZone: () => "Europe/Prague",
    source: {
      name: "The Czech Hydrometeorological Institute (ČHMÚ)",
      link: "https://produkty.chmi.cz/webkamery/",
      license: "CC BY 4.0",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    // The corners name the institute, the place and the time, so they stay.
    getPictures: (id) =>
      getOnePicture(`https://produkty.chmi.cz/webkamery/input_data/kam/${id}.jpg`),
  },
  "czech-roads": {
    loadRows: () => import("../czech-roads.json"),
    box: { south: 48.5, north: 51.1, west: 12, east: 18.9 },
    getZone: () => "Europe/Prague",
    source: {
      name: "Ředitelství silnic a dálnic (ŘSD), the Czech road office",
      link: "https://dopravniinfo.gov.cz/",
      license: "terms of the source",
      licenseLink: "https://dopravniinfo.gov.cz/",
    },
    // The large mark of the road office is a part of the picture.
    getPictures: (id) => getOnePicture(`https://api.dopravniinfo.cz/CameraImage.ashx?camera=${id}`),
  },
  // The provincial roads around Krakow.
  "lesser-poland": {
    loadRows: () => import("../lesser-poland.json"),
    box: { south: 49.2, north: 50.55, west: 19.1, east: 21.4 },
    getZone: () => "Europe/Warsaw",
    source: {
      name: "Zarząd Dróg Wojewódzkich w Krakowie",
      shortName: "ZDW Kraków",
      link: "https://kamery.ezdw.pl/",
      license: "terms of the source",
      licenseLink: "https://www.zdw.krakow.pl/polityka-prywatnosci/",
    },
    getPictures: (id) => getOnePicture(`https://kamery.ezdw.pl/img/${id}.jpg`),
  },
  // Not roads: a harbor on Lake Maggiore, from its municipality. Its terms allow non-commercial use, with these words as the credit.
  ronco: {
    loadRows: () => import("../ronco.json"),
    box: { south: 46.1, north: 46.2, west: 8.65, east: 8.8 },
    getZone: () => "Europe/Zurich",
    source: {
      name: "©ComuneRonco-s-Ascona",
      link: "https://ronco-s-ascona.ch/scopri-ronco-sa/webcam/",
      license: "free for non-commercial use",
      licenseLink: "https://ronco-s-ascona.ch/note-legali/",
    },
    // It shows whole, with the date: the terms allow use and copies, and name no changes.
    getPictures: (id) => ({
      ...getOnePicture(`https://ronco-s-ascona.ch/webcam_ronco/${id}.jpg`),
      isWhole: true,
    }),
  },
};
