// The road cameras of the south of the United States: Georgia, Florida, South Carolina and Tennessee.
// What each part of a source means stands in ../roads.js.
import { get511Picture, getOnePicture, getOnlyVideo } from "./pictures.js";

// The west of the panhandle of Florida has the time of Chicago: from the Apalachicola River on, and in the north a little before it.
const getZoneOfFlorida = ({ latitude, longitude }) =>
  longitude < (latitude > 30.55 ? -84.9 : -85.12) ? "America/Chicago" : "America/New_York";

// The east of Tennessee has the time of New York: from Rockwood on, and around Chattanooga a little before it.
const getZoneOfTennessee = ({ latitude, longitude }) =>
  longitude > (latitude < 35.6 ? -85.45 : -84.95) ? "America/New_York" : "America/Chicago";

export const ROADS_OF_USA_SOUTH = {
  // Its terms ask for a permission to share its logo. It shows only as a part of the pictures, never next to them.
  georgia: {
    loadRows: () => import("../georgia.json"),
    box: { south: 30.3, north: 35.05, west: -85.7, east: -80.8 },
    getZone: () => "America/New_York",
    source: {
      name: "Georgia Department of Transportation (511GA)",
      shortName: "Georgia DOT",
      link: "https://511ga.org/",
      license: "terms of the source",
      licenseLink: "https://511ga.org/privacy",
    },
    // Its notice "Stream not available" is as wide as its real pictures, so only the daily check knows it.
    getPictures: (id) => getOnePicture(`https://511ga.org/map/Cctv/${id}`),
  },
  florida: {
    loadRows: () => import("../florida.json"),
    box: { south: 24.5, north: 31.05, west: -87.7, east: -79.9 },
    getZone: getZoneOfFlorida,
    source: {
      name: "Florida Department of Transportation (FL511)",
      shortName: "Florida DOT",
      link: "https://fl511.com/",
      license: "terms of the source",
      licenseLink: "https://fl511.com/privacy",
    },
    // id: such as "chan-1_h", or only a number for the cameras that stand on the website alone.
    getPictures: (id) =>
      /^\d+$/.test(id)
        ? get511Picture("fl511.com", id)
        : getOnePicture(`https://images-dis.divas.cloud/DGI/${id}.jpg`),
  },
  "south-carolina": {
    loadRows: () => import("../south-carolina.json"),
    box: { south: 32, north: 35.25, west: -83.4, east: -78.5 },
    getZone: () => "America/New_York",
    hasOnlyVideos: true,
    source: {
      name: "South Carolina Department of Transportation (511SC)",
      shortName: "South Carolina DOT",
      link: "https://www.511sc.org/",
      license: "all rights reserved",
      licenseLink: "https://www.511sc.org/",
    },
    // id: with its server, such as "s18/50001".
    getPictures(id) {
      const [server, number] = id.split("/");
      return getOnlyVideo(`https://${server}.us-east-1.skyvdn.com/rtplive/${number}/playlist.m3u8`);
    },
  },
  // Its site refuses scripts, so only the browser of a visitor asks for its pictures and videos.
  tennessee: {
    loadRows: () => import("../tennessee.json"),
    box: { south: 34.9, north: 36.7, west: -90.4, east: -81.6 },
    getZone: getZoneOfTennessee,
    hasVideos: true,
    source: {
      name: "Tennessee Department of Transportation (SmartWay)",
      shortName: "Tennessee DOT",
      link: "https://smartway.tn.gov/",
      license: "terms of the source",
      licenseLink: "https://smartway.tn.gov/",
    },
    // video: with the number of its server, such as "1/R1_081".
    getPictures(id, video) {
      const [server, name] = video.split("/");
      return {
        ...getOnePicture(`https://tnsnapshots.com/thumbs/${id}.flv.png`),
        video: `https://mcleansfs${server}.us-east-1.skyvdn.com/rtplive/${name}/playlist.m3u8`,
        isClosedToTools: true,
        // "Stream not available".
        cardWidth: 1920,
      };
    },
  },
};
