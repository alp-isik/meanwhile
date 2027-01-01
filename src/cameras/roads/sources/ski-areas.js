// Not roads: the ski areas of the United States that show their slopes and summits to everybody, and the mountains around them.
// What each part of a source means stands in ../roads.js.
import { getBrownriceView } from "./brownrice.js";
import { makeOwner, makeOwnerList } from "./owners.js";
import { getOnePicture, getOnlyVideo } from "./pictures.js";

// Most of them send their cameras over Brownrice.
const makeSkiArea = (name, link, getView = getBrownriceView) => makeOwner({ name, link, getView });

const SKI_AREAS = {
  "angel-fire": makeSkiArea("Angel Fire Resort", "https://www.angelfireresort.com/"),
  taos: makeSkiArea("Taos Ski Valley", "https://www.skitaos.com/"),
  purgatory: makeSkiArea("Purgatory Resort", "https://www.purgatory.ski/"),
  "crested-butte": makeSkiArea("Crested Butte Mountain Resort", "https://www.skicb.com/"),
  "beaver-creek": makeSkiArea("Beaver Creek Resort", "https://www.beavercreek.com/"),
  vail: makeSkiArea("Vail Mountain", "https://www.vail.com/"),
  breckenridge: makeSkiArea("Breckenridge Ski Resort", "https://www.breckenridge.com/"),
  keystone: makeSkiArea("Keystone Resort", "https://www.keystoneresort.com/"),
  "park-city": makeSkiArea("Park City Mountain", "https://www.parkcitymountain.com/"),
  heavenly: makeSkiArea("Heavenly Mountain Resort", "https://www.skiheavenly.com/"),
  kirkwood: makeSkiArea("Kirkwood Mountain Resort", "https://www.kirkwood.com/"),
  northstar: makeSkiArea("Northstar California", "https://www.northstarcalifornia.com/"),
  okemo: makeSkiArea("Okemo Mountain Resort", "https://www.okemo.com/"),
  sunapee: makeSkiArea("Mount Sunapee Resort", "https://www.mountsunapee.com/"),
  "jack-frost": makeSkiArea("Jack Frost Big Boulder", "https://www.jfbb.com/"),
  roundtop: makeSkiArea("Roundtop Mountain Resort", "https://www.skiroundtop.com/"),
  "jackson-hole": makeSkiArea(
    "Jackson Hole Mountain Resort",
    "https://www.jacksonhole.com/",
    (id) => getOnePicture(`https://cams.jacksonhole.com/webcam/${id}.jpg`),
  ),
  "mount-bachelor": makeSkiArea("Mt. Bachelor", "https://www.mtbachelor.com/", (id) =>
    getOnePicture(`https://api.mtbachelor.com/api/v1/cams/mtn/${id}`),
  ),
};

export const SKI_AREAS_OF_USA = {
  "ski-areas": {
    loadRows: () => import("../ski-areas.json"),
    box: [
      { south: 36.3, north: 36.7, west: -105.5, east: -105.2 },
      { south: 37.6, north: 37.7, west: -107.9, east: -107.7 },
      { south: 38.8, north: 39.7, west: -107, east: -105.9 },
      { south: 40.6, north: 40.7, west: -111.6, east: -111.4 },
      { south: 38.6, north: 39.3, west: -120.2, east: -119.9 },
      { south: 43.3, north: 43.5, west: -72.8, east: -72 },
      { south: 40.1, north: 41.1, west: -77, east: -75.5 },
      { south: 43.5, north: 43.6, west: -110.9, east: -110.8 },
      { south: 43.9, north: 44, west: -121.7, east: -121.6 },
    ],
    hasVideos: true,
    ...makeOwnerList(SKI_AREAS),
  },
  // The camera of a ski area, a town or a park, all sent by one company.
  "blue-ridge": {
    loadRows: () => import("../blue-ridge.json"),
    box: [
      { south: 34.7, north: 39.6, west: -84, east: -78.4 },
      { south: 36.2, north: 36.3, west: -86.6, east: -86.5 },
      { south: 43.4, north: 43.5, west: -71.9, east: -71.8 },
      { south: 46.7, north: 46.8, west: -92.3, east: -92.2 },
    ],
    getZone: ({ longitude }) => (longitude < -86 ? "America/Chicago" : "America/New_York"),
    hasOnlyVideos: true,
    source: {
      name: "ResortCams and the owners of the cameras",
      shortName: "ResortCams",
      link: "https://www.resortcams.com/",
      license: "terms of the source",
      licenseLink: "https://www.resortcams.com/",
    },
    getPictures: (id) => getOnlyVideo(`https://stream.resortcams.com/live/${id}/playlist.m3u8`),
  },
};
