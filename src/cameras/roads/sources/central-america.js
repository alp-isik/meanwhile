// The road cameras of Puerto Rico, the ports of the Cayman Islands, and the ones that watch the volcanoes of Guatemala and Costa Rica.
// What each part of a source means stands in ../roads.js.
import { getOnePicture } from "./pictures.js";

export const ROADS_OF_CENTRAL_AMERICA = {
  // Its site says "All rights reserved", and no word against showing them.
  "puerto-rico": {
    loadRows: () => import("../puerto-rico.json"),
    box: { south: 18.2, north: 18.5, west: -66.2, east: -65.9 },
    getZone: () => "America/Puerto_Rico",
    source: {
      name: "Puerto Rico Highways and Transportation Authority (ACT)",
      shortName: "Puerto Rico ACT",
      link: "https://its.act.pr.gov/en/TrafficCameras.aspx",
      license: "all rights reserved",
      licenseLink: "https://its.act.pr.gov/en/TrafficCameras.aspx",
    },
    // The label names the owner, so it stays.
    getPictures: (id) => getOnePicture(`https://its.act.pr.gov/images/cameras/${id}`),
  },
  // Not roads: the volcanoes Fuego and Santiaguito. The page says "all rights reserved".
  guatemala: {
    loadRows: () => import("../guatemala.json"),
    box: { south: 13.7, north: 17.9, west: -92.3, east: -88.2 },
    getZone: () => "America/Guatemala",
    source: {
      name: "INSIVUMEH, Guatemala",
      link: "https://insivumeh.gob.gt/camaras-de-vigilancia-volcanica/",
      license: "all rights reserved",
      licenseLink: "https://insivumeh.gob.gt/camaras-de-vigilancia-volcanica/",
    },
    // The strip at the top names the volcano and the time, and the logo its owner, so the picture shows whole.
    getPictures: (id) => ({
      ...getOnePicture(`https://geo.insivumeh.gob.gt/${id}`),
      isWhole: true,
    }),
  },
  // Not roads: volcanoes. No license is written.
  "costa-rica": {
    loadRows: () => import("../costa-rica.json"),
    box: { south: 9.9, north: 10.9, west: -85.4, east: -83.8 },
    getZone: () => "America/Costa_Rica",
    source: {
      name: "OVSICORI-UNA, the volcano observatory of the National University of Costa Rica",
      shortName: "OVSICORI-UNA",
      link: "https://www.ovsicori.una.ac.cr/sistemas/camaras-volcanes/",
      license: "terms of the source",
      licenseLink: "https://www.ovsicori.una.ac.cr/sistemas/camaras-volcanes/",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://www.ovsicori.una.ac.cr/images/stories/camaras/${id}/camara.jpg`),
      // The heads of visitors at the railing of the crater.
      ...(id === "livecraterpoas" && { crop: { bottom: 8 } }),
    }),
  },
  // Not roads: ports. Its site names no license.
  "cayman-islands": {
    loadRows: () => import("../cayman-islands.json"),
    box: { south: 19.2, north: 19.8, west: -81.5, east: -79.7 },
    getZone: () => "America/Cayman",
    source: {
      name: "Port Authority of the Cayman Islands",
      link: "https://www.caymanport.com/webcams/",
      license: "terms of the source",
      licenseLink: "https://www.caymanport.com/webcams/",
    },
    getPictures: (id) =>
      getOnePicture(`https://www.caymanport.com/wp-content/uploads/webcam/${id}.jpg`),
  },
};
