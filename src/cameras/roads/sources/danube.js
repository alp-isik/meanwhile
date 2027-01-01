// The road cameras of Bavaria, Austria and Hungary. What each part of a source means stands in ../roads.js.
import { getOnePicture } from "./pictures.js";

// The road office of Bavaria shows its own cameras, and those of the motorways and of Tyrol, all from one server.
const BAVARIA = "https://www.bayerninfo.de/cam/";

export const ROADS_ON_THE_DANUBE = {
  bavaria: {
    loadRows: () => import("../bavaria.json"),
    box: { south: 47.35, north: 50.6, west: 9.1, east: 13.8 },
    getZone: () => "Europe/Berlin",
    source: {
      name: "BayernInfo, Bayerisches Staatsministerium für Wohnen, Bau und Verkehr",
      shortName: "BayernInfo",
      link: "https://www.bayerninfo.de/de/verkehrskameras",
      license: "terms of the source",
      licenseLink: "https://www.bayerninfo.de/de/nutzungsbedingungen",
    },
    getPictures: (id) => getOnePicture(`${BAVARIA}bi/jpg/${id}.jpg`),
  },
  "austrian-motorways": {
    loadRows: () => import("../austrian-motorways.json"),
    box: { south: 47, north: 48.55, west: 9.6, east: 14.55 },
    getZone: () => "Europe/Vienna",
    source: {
      name: "ASFINAG, from BayernInfo",
      link: "https://www.asfinag.at/verkehr-reise/webcams/",
      license: "terms of the source",
      licenseLink:
        "https://media.asfinag.at/media/b3fngdvg/webcam-informationen-nutzungsbedingunge_-august-2007.pdf",
    },
    // id: the road, its kilometer and the number of the camera, such as "A012_013,546_1_00108670".
    getPictures: (id) => getOnePicture(`${BAVARIA}asfinag/${id}`),
  },
  tyrol: {
    loadRows: () => import("../tyrol.json"),
    box: { south: 46.7, north: 47.7, west: 10.15, east: 12.95 },
    getZone: () => "Europe/Vienna",
    source: {
      name: "Land Tirol, from BayernInfo",
      link: "https://www.tirol.gv.at/verkehr/strassenbau-und-strassenerhaltung/webcams/",
      license: "terms of the source",
      licenseLink: "https://www.tirol.gv.at/impressum/",
    },
    getPictures: (id) => getOnePicture(`${BAVARIA}asfinag/${id}`),
  },
  hungary: {
    loadRows: () => import("../hungary.json"),
    box: { south: 45.85, north: 48.6, west: 16.25, east: 22.55 },
    getZone: () => "Europe/Budapest",
    source: {
      name: "Útinform, Magyar Közút",
      link: "https://www.utinform.hu/",
      license: "terms of the source",
      licenseLink: "https://www.utinform.hu/",
    },
    // id: the place and the number of the camera there, such as "mcs217_2".
    getPictures: (id) => getOnePicture(`https://cdnuiwebcams.utinform.hu/webcamimages/${id}.jpg`),
  },
};
