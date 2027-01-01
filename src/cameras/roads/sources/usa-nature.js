// The cameras of the United States that show no road: rivers, parks, mountains, the prairie, and the buoys far out at sea. They fill the
// globe the same way.
// What each part of a source means stands in ../roads.js.
import { getRiverPictures } from "../../america/pictures.js";
import { RIVERS, getVolcanoPictures } from "../../world/sources.js";
import { getOnePicture } from "./pictures.js";

const VOLCANO_LICENSE =
  "https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits";

const VIEWS_OF_A_BUOY = 6;

// Ships far from land keep the hour of their longitude. The sign is the other way around in these names: "Etc/GMT+8" is 8 hours behind.
const getZoneAtSea = ({ longitude }) => `Etc/GMT+${Math.round(-longitude / 15)}`;

export const NATURE_OF_USA = {
  // The rivers and lakes that the U.S. Geological Survey measures.
  "american-rivers": {
    loadRows: () => import("../american-rivers.json"),
    box: [
      { south: 26.9, north: 49, west: -124.3, east: -69.7 },
      { south: 55.8, north: 66.3, west: -166.4, east: -133.1 },
      { south: 21.4, north: 21.5, west: -158.1, east: -158 },
    ],
    getZone: (place, zone) => zone,
    source: RIVERS,
    getPictures: getRiverPictures,
  },
  // The weather buoys of the oceans.
  buoys: {
    loadRows: () => import("../buoys.json"),
    box: [
      { south: 19.8, north: 29.3, west: -94.5, east: -84.4 },
      { south: 14.1, north: 32.6, west: -80.3, east: -46 },
      { south: 35, north: 44.3, west: -75.4, east: -66.5 },
      { south: 32.4, north: 48.4, west: -131.1, east: -119 },
      { south: 51.6, north: 57.9, west: -172.2, east: -152.5 },
      { south: 17, north: 24.5, west: -162.1, east: -152.1 },
    ],
    getZone: getZoneAtSea,
    source: {
      name: "NOAA National Data Buoy Center",
      shortName: "NOAA Buoy Center",
      link: "https://www.ndbc.noaa.gov/buoycams.shtml",
      license: "public domain",
      licenseLink: "https://www.weather.gov/disclaimer",
    },
    // The picture holds six views side by side, on a black bar with the time. view: the number of the one that shows, from the left.
    getPictures: (id, view) => ({
      before: "in the",
      crop: {
        left: ((view - 1) * 100) / VIEWS_OF_A_BUOY,
        right: ((VIEWS_OF_A_BUOY - view) * 100) / VIEWS_OF_A_BUOY,
        bottom: 12.5,
      },
      ...getOnePicture(`https://www.ndbc.noaa.gov/buoycam.php?station=${id}`),
      // "BuoyCAM photo for this station is older than 16 hours".
      cardWidth: 2000,
    }),
  },
  // The national parks.
  "american-parks": {
    loadRows: () => import("../american-parks.json"),
    box: [
      { south: 27.4, north: 48.6, west: -124.1, east: -96.8 },
      { south: 48.1, north: 48.2, west: -88.6, east: -88.5 },
      { south: 42.3, north: 42.4, west: -71.1, east: -70.8 },
      { south: 58.4, north: 63.8, west: -149, east: -135.8 },
      { south: 19.4, north: 19.5, west: -155.3, east: -155.2 },
    ],
    getZone: (place, zone) => zone,
    source: {
      name: "National Park Service",
      link: "https://www.nps.gov/",
      license: "public domain",
      licenseLink: "https://home.nps.gov/aboutus/disclaimer.htm",
    },
    // id: the park and its picture. "air/havo" is the camera of its air quality.
    getPictures: (id) => ({
      before: "in",
      ...getOnePicture(
        id.startsWith("air/")
          ? `https://www.nps.gov/featurecontent/ard/webcams/images/${id.slice(4)}large.jpg`
          : `https://www.nps.gov/webcams-${id}`,
      ),
    }),
  },
  // The cameras that look for wildfires from the mountains. The license allows no change and no commercial use, so the picture
  // shows whole, with its logos and its bar.
  "alert-california": {
    loadRows: () => import("../alert-california.json"),
    box: { south: 32.5, north: 42.1, west: -124.5, east: -114.1 },
    getZone: () => "America/Los_Angeles",
    // The words that the program asks for.
    source: {
      name: "ALERTCalifornia | UC San Diego",
      shortName: "ALERTCalifornia",
      link: "https://cameras.alertcalifornia.org/",
      license: "CC BY-NC-ND 4.0",
      licenseLink: "https://alertcalifornia.org/terms/",
    },
    getPictures: (id) => ({
      ...getOnePicture(
        `https://cameras.alertcalifornia.org/public-camera-data/${id}/latest-frame.jpg`,
      ),
      isWhole: true,
    }),
  },
  // The weather stations on the prairie and in the mountains.
  montana: {
    loadRows: () => import("../montana.json"),
    box: { south: 44.3, north: 49.1, west: -116.1, east: -103.6 },
    getZone: () => "America/Denver",
    source: {
      name: "Montana Mesonet, Montana Climate Office. A service of the University of Montana",
      shortName: "Montana Mesonet",
      link: "https://climate.umt.edu/mesonet/citation/",
      license: "CC BY 4.0",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    // id: the station and the way it looks, such as "aceabsar/e".
    getPictures: (id) =>
      getOnePicture(`https://mesonet.climate.umt.edu/api/photos/${id}/?web=true`),
  },
  // The small airports of Alaska. The site of the flight service itself is locked, but the volcano watch gives its pictures to everybody.
  "airfields-of-alaska": {
    loadRows: () => import("../airfields-of-alaska.json"),
    box: [
      { south: 53.8, north: 62.7, west: -166.7, east: -144.3 },
      // Sitka.
      { south: 57, north: 57.1, west: -135.5, east: -135.3 },
    ],
    getZone: () => "America/Anchorage",
    source: {
      name: "Federal Aviation Administration, by the U.S. Geological Survey",
      shortName: "FAA by USGS",
      link: "https://weathercams.faa.gov/",
      license: "public domain",
      licenseLink: VOLCANO_LICENSE,
    },
    getPictures: getVolcanoPictures,
  },
  "american-volcanoes": {
    loadRows: () => import("../american-volcanoes.json"),
    box: [
      { south: 51.3, north: 52.1, west: 178.5, east: 179.7 },
      { south: 51.7, north: 61.3, west: -177.9, east: -135.7 },
      { south: 44.3, north: 47, west: -122.3, east: -121.6 },
      { south: 44.4, north: 44.6, west: -110.9, east: -110.3 },
      { south: 19.4, north: 19.5, west: -155.3, east: -155.2 },
    ],
    getZone: (place, zone) => zone,
    source: {
      name: "U.S. Geological Survey",
      shortName: "USGS",
      link: "https://volcview.wr.usgs.gov/",
      license: "public domain",
      licenseLink: VOLCANO_LICENSE,
    },
    getPictures: getVolcanoPictures,
  },
  // The weather stations on universities, stadiums, fire stations and piers. Its terms want its name and the name of the place: the spot
  // of each camera says who hosts it. Most are in Florida, a few
  // on islands of the Caribbean Sea.
  weatherstem: {
    loadRows: () => import("../weatherstem.json"),
    box: [
      { south: 24.4, north: 38.5, west: -91.3, east: -75.6 },
      { south: 29.4, north: 37, west: -104.2, east: -92 },
      { south: 38.5, north: 43.8, west: -83.6, east: -70.8 },
      { south: 39.5, north: 44.1, west: -96.5, east: -86 },
      { south: 39.4, north: 40, west: -105.5, east: -105.1 },
      { south: 34.1, north: 38.2, west: -120.7, east: -115.1 },
      { south: 44, north: 48.7, west: -123.2, east: -123 },
      // The Virgin Islands, and Panama.
      { south: 17.6, north: 18.5, west: -64.9, east: -64.5 },
      { south: 9, north: 9.1, west: -79.7, east: -79.5 },
    ],
    getZone: (place, zone) => zone,
    source: {
      name: "WeatherSTEM",
      link: "https://www.weatherstem.com/",
      license: "terms of the source",
      licenseLink: "https://www.weatherstem.com/media",
    },
    // id: the county, the station and its camera, such as "alachua/uf/stadium". The server refuses its robots.txt, so our tools ask it
    // nothing.
    getPictures: (id) => ({
      ...getOnePicture(`https://images.weatherstem.com/skycamera/${id}/snapshot.jpg`),
      isClosedToTools: true,
    }),
  },
  // The cameras that look for wildfires from the mountains of the other states of the West. They show whole, with their logos and their bar.
  alertwest: {
    loadRows: () => import("../alertwest.json"),
    box: [
      { south: 41.9, north: 48.7, west: -124.6, east: -108.4 },
      { south: 35.1, north: 41.9, west: -120.8, east: -105.1 },
      { south: 19, north: 21.8, west: -158.3, east: -154.8 },
      { south: 54.5, north: 55.2, west: -116, east: -114.8 },
      { south: 43, north: 45, west: -99, east: -97.9 },
    ],
    getZone: (place, zone) => zone,
    source: {
      name: "ALERTWest, with the Nevada Seismological Laboratory and the Oregon Hazards Lab",
      shortName: "ALERTWest",
      link: "https://www.alertwest.org/",
      license: "terms of the source",
      licenseLink: "https://alertwest.live/tou",
    },
    // The site refuses some scripts, so our tools ask it nothing.
    getPictures: (id) => ({
      ...getOnePicture(`https://alertwest.live/api/firecams/v0/currentimage?name=${id}`),
      isWhole: true,
      isClosedToTools: true,
    }),
  },
};
