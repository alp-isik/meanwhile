// Towns, harbors, mountains and roads whose cameras stand in an open map that a town, a region or a university publishes. The map gives
// the places, and each picture comes from its owner.
// What each part of a source means stands in ../roads.js.
import { getVideoOfPicture } from "./brownrice.js";
import { getIpcamlivePicture, getPictureOfOwner } from "./pictures.js";

const makeMapSource = (name, shortName, link) => ({
  name,
  shortName,
  link,
  license: "terms of the source",
  licenseLink: link,
});

// Its cameras show a town, a harbor or a school, and the owner of each one sends it there. The page of the camera is the credit.
const getIpcamliveCamera = (id) => ({
  ...getIpcamlivePicture(id),
  source: makeMapSource(
    "The owner of the camera, over ipcamlive.com",
    "ipcamlive.com",
    `https://www.ipcamlive.com/${id}`,
  ),
});

// Their robots.txt closes them to some tools, so ours do not ask them.
const CLOSED_HOSTS = new Set(["assets.koeln.de", "eservices.somerset.qld.gov.au"]);

export const VIEWS_FROM_OPEN_MAPS = {
  "views-of-lombardy": {
    loadRows: () => import("../views-of-lombardy.json"),
    box: { south: 44.8, north: 46.7, west: 8.5, east: 10.9 },
    getZone: () => "Europe/Rome",
    source: makeMapSource(
      "Webcams of Lombardy, an open map",
      "Lombardy",
      "https://www.arcgis.com/home/item.html?id=03a353cf4a0d41bdb7d567eaa064d599",
    ),
    getPictures: getPictureOfOwner,
  },
  "towns-of-north-america": {
    loadRows: () => import("../towns-of-north-america.json"),
    box: [
      { south: 48.91, north: 49.01, west: -95.12, east: -95.02 },
      { south: 46.75, north: 49.02, west: -101.47, east: -98.81 },
      { south: 47.76, north: 48.21, west: -103.69, east: -103.18 },
      { south: 46.15, north: 46.25, west: -103.44, east: -103.34 },
      { south: 43.03, north: 45.5, west: -99.04, east: -96.12 },
      { south: 44.01, north: 44.43, west: -103.78, east: -103.2 },
      { south: 44.33, north: 44.43, west: -100.39, east: -100.29 },
      { south: 41.74, north: 41.84, west: -86.79, east: -86.69 },
      { south: 44.19, north: 44.29, west: -86.37, east: -86.27 },
      { south: 46.79, north: 46.89, west: -90.84, east: -90.74 },
      { south: 43.01, north: 43.11, west: -86.28, east: -86.18 },
      { south: 41.63, north: 44.72, west: -81.48, east: -79.04 },
      { south: 45.6, north: 45.7, west: -84.52, east: -84.42 },
      { south: 35.02, north: 35.12, west: -83.23, east: -83.13 },
      { south: 35.3, north: 35.4, west: -80.25, east: -80.15 },
      { south: 36.12, north: 36.22, west: -75.81, east: -75.71 },
      { south: 35.28, north: 35.38, west: -81.91, east: -81.81 },
      { south: 44.12, north: 45.74, west: -123.6, east: -121.83 },
      { south: 41.6, north: 41.7, west: -83.58, east: -82.77 },
    ],
    getZone: (place, zone) => zone,
    source: makeMapSource(
      "Webcams of towns and harbors, an open map",
      "Towns of North America",
      "https://www.arcgis.com/home/item.html?id=34de5c5ca51241239ea226d51fd0bed9",
    ),
    // id: the name of a camera at ipcamlive.com, or the address of a picture.
    getPictures: (id) =>
      id.includes("/")
        ? { ...getPictureOfOwner(id), ...getVideoOfPicture(id) }
        : getIpcamliveCamera(id),
    hasVideos: true,
  },
  "views-from-open-maps": {
    loadRows: () => import("../views-from-open-maps.json"),
    box: [
      { south: 47.78, north: 48.54, west: 5.52, east: 7.09 },
      { south: 28.52, north: 28.86, west: -17.99, east: -17.73 },
      { south: 35.38, north: 35.76, west: 136.52, east: 136.74 },
      { south: 34.6, north: 34.83, west: 132.22, east: 132.61 },
      { south: -32.15, north: -32.05, west: 115.82, east: 115.92 },
      { south: 48.34, north: 48.46, west: 9.93, east: 10.03 },
      { south: -23.47, north: -23.37, west: 139.62, east: 139.72 },
      { south: -19.48, north: -19.08, west: 145.2, east: 146.04 },
      { south: 50.87, north: 51.01, west: 6.8, east: 7.05 },
      { south: -27.49, north: -26.99, west: 152.35, east: 152.72 },
    ],
    getZone: (place, zone) => zone,
    source: makeMapSource(
      "Open maps of cameras",
      "Open maps",
      "https://www.arcgis.com/home/item.html?id=16249e1960d647f6a081711bd2efbe63",
    ),
    getPictures: (id) => ({
      ...getPictureOfOwner(id),
      ...(CLOSED_HOSTS.has(id.split("/")[0]) ? { isClosedToTools: true } : {}),
    }),
  },
};
