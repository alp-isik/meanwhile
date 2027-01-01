// The cameras of the national roads of South Africa, of the airstrips and parks of Kenya, and of the lodges of Namibia.
// What each part of a source means stands in ../roads.js.
import { getOnePicture } from "./pictures.js";

export const CAMERAS_OF_AFRICA = {
  "south-africa": {
    loadRows: () => import("../south-africa.json"),
    box: [
      // Gauteng, the coast of KwaZulu-Natal with the road to Pietermaritzburg, Gqeberha, and Cape Town with its passes.
      { south: -27, north: -25.5, west: 27.5, east: 29 },
      { south: -30.6, north: -29, west: 29.5, east: 31.6 },
      { south: -34.2, north: -33.6, west: 25, east: 26.2 },
      { south: -34.5, north: -33.2, west: 18.2, east: 20 },
    ],
    getZone: () => "Africa/Johannesburg",
    source: {
      name: "SANRAL i-TRAFFIC, the national road agency of South Africa",
      shortName: "SANRAL i-TRAFFIC",
      link: "https://www.i-traffic.co.za/",
      license: "terms of the source",
      licenseLink: "https://www.i-traffic.co.za/",
    },
    getPictures: (id) => getOnePicture(`https://www.i-traffic.co.za/map/Cctv/${id}`),
  },
  // Not roads: they show pilots the weather.
  kenya: {
    loadRows: () => import("../kenya.json"),
    box: { south: -4.7, north: 1.3, west: 34.4, east: 41 },
    getZone: () => "Africa/Nairobi",
    source: {
      name: "Aero Club of East Africa",
      link: "https://webcams.aeroclubea.com/",
      license: "all rights reserved",
      licenseLink: "https://webcams.aeroclubea.com/",
    },
    getPictures: (id) => getOnePicture(`https://kenyawebcam.com/${id}/pic/upload.jpg`),
  },
  // Not roads: lodges at the desert, the Zambezi and the Fish River Canyon, and one circle of Windhoek.
  namibia: {
    loadRows: () => import("../namibia.json"),
    box: { south: -28, north: -17.4, west: 13.8, east: 24.7 },
    getZone: () => "Africa/Windhoek",
    source: {
      name: "Namibia Weather, Windhoek",
      shortName: "Namibia Weather",
      link: "https://weather.namsearch.com/",
      license: "terms of the source",
      licenseLink: "https://weather.namsearch.com/",
    },
    getPictures: (id) => getOnePicture(`https://weather.namsearch.com/${id}.jpg`),
  },
};
