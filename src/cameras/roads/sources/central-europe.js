// Mountains, towns and passes in the middle of Europe: South Tyrol, the Bohemian Forest, the Vosges, Szczecin and Zernez. Most are no
// roads. What each part of a source means stands in ../roads.js.
import { makeOwner, makeOwnerList } from "./owners.js";
import { getOnePicture } from "./pictures.js";

const ROAD_OFFICES_OF_FRANCE = {
  "dir-est": makeOwner({
    name: "DIR Est, Direction interdépartementale des routes",
    shortName: "DIR Est",
    link: "https://webcam.dir-est.fr/",
    getView: (id) => getOnePicture(`https://webcam.dir-est.fr/lastimg/${id}`),
  }),
  "dir-centre-est": makeOwner({
    name: "DIR Centre-Est, Direction interdépartementale des routes",
    shortName: "DIR Centre-Est",
    link: "https://www.webcams-dir.centre-est.developpement-durable.gouv.fr/",
    getView: (id) =>
      getOnePicture(
        `https://www.webcams-dir.centre-est.developpement-durable.gouv.fr/streams/last/nce.${id}.thumbnail.jpg`,
      ),
  }),
};

export const PLACES_OF_CENTRAL_EUROPE = {
  "south-tyrol": {
    loadRows: () => import("../south-tyrol.json"),
    box: { south: 46.2, north: 47.1, west: 10.4, east: 12.4 },
    getZone: () => "Europe/Rome",
    source: {
      name: "RAS, Rundfunkanstalt Südtirol",
      link: "https://www.ras.bz.it/de/webcams/",
      license: "terms of the source",
      licenseLink: "https://www.ras.bz.it/de/impressum/",
    },
    // They show whole: the line at the bottom has the name of the place and the time.
    getPictures: (id) => ({
      ...getOnePicture(`https://www.ras.bz.it/fileadmin/Webcams/sorted/${id}/latest.webp`),
      isWhole: true,
    }),
  },
  "bohemian-forest": {
    loadRows: () => import("../bohemian-forest.json"),
    box: { south: 48.45, north: 49.45, west: 13, east: 14.4 },
    getZone: () => "Europe/Prague",
    source: {
      name: "Šumava.eu",
      link: "https://webcam.sumava.eu/",
      license: "terms of the source",
      licenseLink: "https://webcam.sumava.eu/",
    },
    getPictures: (id) => getOnePicture(`https://camdata.sumava.eu/${id}/1024/last.jpg`),
  },
  // The state roads.
  "national-roads-of-france": {
    loadRows: () => import("../national-roads-of-france.json"),
    box: [
      { south: 46.4, north: 49.6, west: 5, east: 7 },
      { south: 44.9, north: 46.5, west: 3.3, east: 6.8 },
      { south: 47.2, north: 47.4, west: 2.9, east: 3 },
    ],
    ...makeOwnerList(ROAD_OFFICES_OF_FRANCE),
    getZone: () => "Europe/Paris",
  },
  vosges: {
    loadRows: () => import("../vosges.json"),
    box: { south: 48, north: 48.55, west: 7, east: 7.3 },
    getZone: () => "Europe/Paris",
    source: {
      name: "Inforoute Alsace, Collectivité européenne d'Alsace",
      shortName: "Inforoute Alsace",
      link: "https://www.inforoute68.fr/",
      license: "terms of the source",
      licenseLink: "https://www.inforoute68.fr/mentions-legales.php",
    },
    getPictures: (id) => getOnePicture(`https://inforoute.alsace.eu/${id}/lastimage.jpeg`),
  },
  szczecin: {
    loadRows: () => import("../szczecin.json"),
    box: { south: 53.3, north: 53.6, west: 14.4, east: 14.8 },
    getZone: () => "Europe/Warsaw",
    source: {
      name: "Miasto Szczecin",
      link: "https://kamery.um.szczecin.pl/",
      license: "terms of the source",
      licenseLink: "https://szczecin.eu/pl/polityka-prywatnosci",
    },
    getPictures: (id) => getOnePicture(`https://kamery.um.szczecin.pl/${id}.jpg`),
  },
  zernez: {
    loadRows: () => import("../zernez.json"),
    box: { south: 46.65, north: 46.75, west: 10, east: 10.2 },
    getZone: () => "Europe/Zurich",
    source: {
      name: "Schweizerischer Nationalpark",
      link: "https://nationalpark.ch/besuchen/webcams/",
      license: "terms of the source",
      licenseLink: "https://nationalpark.ch/impressum/",
    },
    getPictures: (id) => getOnePicture(`https://webcam.nationalpark.ch/cam/${id}.jpg`),
  },
};
