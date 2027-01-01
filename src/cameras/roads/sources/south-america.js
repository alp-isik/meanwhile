// The road cameras of South America: São Paulo in Brazil, and the ones that watch the volcanoes of Peru and Ecuador.
// What each part of a source means stands in ../roads.js.
import { getOnePicture } from "./pictures.js";

export const ROADS_OF_SOUTH_AMERICA = {
  "sao-paulo": {
    loadRows: () => import("../sao-paulo.json"),
    box: { south: -23.8, north: -23.4, west: -46.9, east: -46.4 },
    getZone: () => "America/Sao_Paulo",
    source: {
      name: "CET São Paulo",
      link: "https://cameras.cetsp.com.br/View/Cam.aspx",
      license: "terms of the source",
      licenseLink: "https://cameras.cetsp.com.br/View/Cam.aspx",
    },
    getPictures: (id) => getOnePicture(`https://cameras.cetsp.com.br/Cams/${id}/1.jpg`),
  },
  // Not roads: volcanoes. No license is written.
  peru: {
    loadRows: () => import("../peru.json"),
    box: { south: -18.4, north: -13, west: -76, east: -68.6 },
    getZone: () => "America/Lima",
    source: {
      name: "Instituto Geofísico del Perú",
      link: "https://cenvul.igp.gob.pe/",
      license: "terms of the source",
      licenseLink: "https://cenvul.igp.gob.pe/sobre-el-cenvul",
    },
    // The strip and the logo of the institute are its credit, so the picture shows whole.
    getPictures: (id) => ({
      ...getOnePicture(`https://ide.igp.gob.pe/ltImages/${id}.jpg`),
      isWhole: true,
    }),
  },
  // Not roads: volcanoes. No license is written.
  ecuador: {
    loadRows: () => import("../ecuador.json"),
    box: { south: -1.6, north: 0.1, west: -78.8, east: -77.5 },
    getZone: () => "America/Guayaquil",
    source: {
      name: "Instituto Geofísico, Escuela Politécnica Nacional, Ecuador",
      shortName: "IG-EPN, Ecuador",
      link: "https://www.igepn.edu.ec/cotopaxi-camaras",
      license: "terms of the source",
      licenseLink: "https://www.igepn.edu.ec/",
    },
    // A short film of its last ten pictures. The name of the institute in it is its credit, so it shows whole.
    getPictures: (id) => ({
      ...getOnePicture(`https://www.igepn.edu.ec/images/portal/camaras/${id}_HD.webp`),
      everyMinutes: { day: 10, night: 10 },
      isWhole: true,
    }),
  },
};
