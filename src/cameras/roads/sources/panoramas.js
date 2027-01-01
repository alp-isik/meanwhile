// The wide views of mountains, lakes, ski areas and towns, from the companies that turn a camera around for them. No roads. A picture
// shows a half or a whole circle, and a visitor looks around in it (../../look-around.js).
// What each part of a source means stands in ../roads.js.
import { MINUTES_LATE_AT_SKAPING } from "../skaping-minutes.js";
import { getOnePicture } from "./pictures.js";

const makeOwner = (name, shortName, link, licenseLink) => ({
  name: `${name}, and the owners of the cameras`,
  shortName,
  link,
  license: "terms of the source",
  licenseLink,
});

// One clock for all rows of the list: to make one takes longer than all else about a row.
const CLOCK_OF_PARIS = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Paris",
  hour: "2-digit",
});

// How far the clock of Paris is ahead of UTC today: one hour, and two in summer.
function getHoursAheadInParis(now) {
  return (Number(CLOCK_OF_PARIS.format(now)) - now.getUTCHours() + 24) % 24;
}

// Many of these lists span the world, so the zone stands in the row.
const getZone = (place, zone) => zone;

export const PANORAMAS = {
  panomax: {
    loadRows: () => import("../panomax.json"),
    box: [
      { south: 43.8, north: 51.22, west: 6.2, east: 16.96 },
      { south: 60.42, north: 61.47, west: 22.25, east: 23.86 },
      { south: 36.52, north: 36.55, west: 30.43, east: 30.46 },
      { south: 69.62, north: 69.65, west: 18.98, east: 19.01 },
      { south: 41.75, north: 41.78, west: -72.69, east: -72.66 },
      { south: 53.07, north: 54.95, west: 8.31, east: 14.18 },
      { south: 51.51, north: 51.54, west: -0.27, east: -0.24 },
      { south: 67.78, north: 68.4, west: 23.62, east: 24.86 },
      { south: 60.79, north: 62.58, west: 6.82, east: 9 },
      { south: 27.8, north: 27.83, west: 86.71, east: 86.74 },
      { south: 41.28, north: 41.34, west: 48.12, east: 48.16 },
      { south: -29.33, north: -29.3, west: -50.87, east: -50.84 },
      { south: 43.31, north: 43.34, west: 142.34, east: 142.37 },
      { south: 31.76, north: 31.79, west: 35.21, east: 35.24 },
      { south: 36.65, north: 36.74, west: 137.8, east: 137.85 },
      { south: 51.07, north: 51.1, west: -115.36, east: -115.33 },
      { south: -33.97, north: -33.94, west: 18.39, east: 18.42 },
      { south: 71.16, north: 71.19, west: 25.77, east: 25.8 },
      { south: 38.64, north: 38.67, west: -27.23, east: -27.2 },
      { south: 35.45, north: 35.48, west: 135.33, east: 135.36 },
      { south: 49.51, north: 49.54, west: -119.66, east: -119.63 },
    ],
    getZone,
    source: makeOwner(
      "Panomax",
      "Panomax",
      "https://www.panomax.com/",
      "https://www.panomax.com/en/imprint",
    ),
    // The full one is 7000 to 20000 pixels wide. This one is 1080 high, at most about half a megabyte.
    getPictures: (id) => ({
      smallPicture: `https://live-image.panomax.com/cams/${id}/recent_optimized.jpg`,
      fullPicture: `https://live-image.panomax.com/cams/${id}/recent_hd.jpg`,
      isImageOnly: true,
    }),
  },
  roundshot: {
    loadRows: () => import("../roundshot.json"),
    box: [
      { south: 45.83, north: 47.71, west: 6.08, east: 9.84 },
      { south: 49.39, north: 49.42, west: 8.71, east: 8.74 },
      { south: 61.49, north: 61.53, west: 23.67, east: 23.83 },
      { south: 47.85, north: 47.88, west: 12.38, east: 12.41 },
      { south: 61.04, north: 61.07, west: 28.18, east: 28.21 },
    ],
    getZone,
    source: makeOwner(
      "Roundshot",
      "Roundshot",
      "https://www.roundshot.com/",
      "https://www.roundshot.com/",
    ),
    // The robots.txt of its picture server closes it to tools, so ours do not ask it.
    getPictures: (id) => ({
      smallPicture: `https://backend.roundshot.com/cams/${id}/oneeighth`,
      fullPicture: `https://backend.roundshot.com/cams/${id}/half`,
      isImageOnly: true,
      isClosedToTools: true,
    }),
  },
  "webcam-hd": {
    loadRows: () => import("../webcam-hd.json"),
    box: [
      { south: 44.63, north: 48.15, west: 5.31, east: 7.1 },
      { south: 46.68, north: 46.79, west: -2.07, east: -1.95 },
    ],
    getZone: () => "Europe/Paris",
    source: makeOwner(
      "Webcam-HD",
      "Webcam-HD",
      "https://www.webcam-hd.com/",
      "https://www.webcam-hd.com/",
    ),
    getPictures: (id) => ({
      smallPicture: `https://app.webcam-hd.com/api/webcam-image/panorama/${id}/small_${id}.jpg`,
      fullPicture: `https://app.webcam-hd.com/api/webcam-image/panorama/${id}/1080_${id}.jpg`,
      isImageOnly: true,
    }),
  },
  skaping: {
    loadRows: () => import("../skaping.json"),
    box: [
      { south: 42.76, north: 50.72, west: -5.9, east: 7.55 },
      { south: 44.48, north: 44.54, west: -80.37, east: -80.3 },
      { south: 45.27, north: 48.18, west: -75.87, east: -70.07 },
      { south: 46.61, north: 46.64, west: -60.45, east: -60.42 },
      { south: 48.12, north: 48.98, west: -67.59, east: -64.2 },
      { south: 49.37, north: 49.43, west: -123.21, east: -123.06 },
      { south: 62.81, north: 62.84, west: -150.12, east: -150.09 },
      { south: 69.67, north: 69.7, west: 18.97, east: 19 },
      { south: 51.13, north: 51.21, west: -115.63, east: -115.56 },
      { south: 36.02, north: 36.05, west: -113.84, east: -113.81 },
      { south: 60.1, north: 60.13, west: -149.45, east: -149.42 },
      { south: 69.97, north: 70, west: 23.27, east: 23.3 },
      { south: 70.62, north: 70.65, west: 29.71, east: 29.74 },
    ],
    getZone,
    source: makeOwner(
      "Skaping",
      "Skaping",
      "https://www.skaping.com/",
      "https://about.skaping.com/en/",
    ),
    // Each picture has its time as its name, by the clock of Paris, also in Canada.
    getPictures: (id) => ({
      ...getOnePicture(
        `https://skaping.s3.gra.io.cloud.ovh.net/${id}/{year}/{month}/{date}/large/{hour}-{minute}.jpg`,
      ),
      clock: {
        everyMinutes: 10,
        atMinute: MINUTES_LATE_AT_SKAPING[id] ?? 0,
        hoursAhead: getHoursAheadInParis(new Date()),
      },
      everyMinutes: { day: 10, night: 10 },
    }),
  },
};
