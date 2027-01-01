// The road cameras of the west of the United States, from the Rocky Mountains to the Pacific.
// What each part of a source means stands in ../roads.js.
import { get511Picture, getOnePicture, getOnlyVideo } from "./pictures.js";

// Malheur County in the southeast of Oregon has the time of Idaho, but the desert below it does not. Its north edge lies higher in
// the hills than by the Snake River.
function getZoneOfOregon({ latitude, longitude }) {
  const north = longitude > -118.05 && longitude < -117.35 ? 44.4 : 44.28;
  const isInMalheur = longitude > -118.2 && latitude > 42.45 && latitude < north;
  return isInMalheur ? "America/Boise" : "America/Los_Angeles";
}

// Arizona has no summer time, but the Navajo Nation in its northeast does.
const getZoneOfArizona = ({ latitude, longitude }) =>
  latitude > 35.6 && longitude > -111.3 ? "America/Denver" : "America/Phoenix";

// West Wendover has the time of Utah.
const getZoneOfNevada = ({ latitude, longitude }) =>
  latitude > 40.6 && latitude < 40.9 && longitude > -114.2
    ? "America/Denver"
    : "America/Los_Angeles";

// The north of Idaho has the time of the Pacific, from the Salmon River up. Lemhi County in the east does not.
function getZoneOfIdaho({ latitude, longitude }) {
  const isInLemhi = latitude < 45.72 && longitude > -114.6;
  return latitude > 45.4 && !isInLemhi ? "America/Los_Angeles" : "America/Boise";
}

const CALTRANS = {
  name: "California Department of Transportation (Caltrans)",
  shortName: "Caltrans",
  link: "https://cwwp2.dot.ca.gov/vm/iframemap.htm",
  license: "public domain",
  licenseLink: "https://dot.ca.gov/conditions-of-use",
};
const getVideoOfCalifornia = (id) => `https://wzmedia.dot.ca.gov/${id}.stream/playlist.m3u8`;

export const ROADS_OF_USA_WEST = {
  washington: {
    loadRows: () => import("../washington.json"),
    box: { south: 45.5, north: 49.1, west: -124.8, east: -116.9 },
    getZone: () => "America/Los_Angeles",
    source: {
      name: "Washington State Department of Transportation",
      shortName: "Washington State DOT",
      link: "https://wsdot.com/travel/real-time/cameras",
      license: "terms of the source",
      licenseLink: "https://www.arcgis.com/home/item.html?id=6692b4f163bd4ec99b5a897b2d207aa6",
    },
    // id: with its folder and its ending, such as "nw/005vc25630.jpg". The line at the bottom names the owner and the time, so it stays.
    // Its notices are as wide as its real pictures, so there is no cardWidth.
    getPictures: (id) => getOnePicture(`https://images.wsdot.wa.gov/${id}`),
  },
  seattle: {
    loadRows: () => import("../seattle.json"),
    box: { south: 47.4, north: 47.8, west: -122.5, east: -122.2 },
    getZone: () => "America/Los_Angeles",
    hasVideos: true,
    source: {
      name: "City of Seattle, Seattle Department of Transportation",
      shortName: "Seattle DOT",
      link: "https://data-seattlecitygis.opendata.arcgis.com/datasets/45a7e9f4d9584dbd9fdce1b951a7c4f6_0",
      license: "open data",
      licenseLink:
        "https://www.seattle.gov/documents/Departments/Tech/OpenData/COS_OpenDataPolicy.pdf",
    },
    getPictures: (id, video) => ({
      ...getOnePicture(`https://www.seattle.gov/trafficcams/images/${id}`),
      // "Camera under maintenance".
      cardWidth: 352,
      ...(video && {
        video: `https://61e0c5d388c2e.streamlock.net/live/${video}.stream/playlist.m3u8`,
      }),
    }),
  },
  oregon: {
    loadRows: () => import("../oregon.json"),
    box: { south: 41.9, north: 46.3, west: -124.6, east: -116.8 },
    getZone: getZoneOfOregon,
    source: {
      name: "Camera courtesy of ODOT, Oregon Department of Transportation",
      shortName: "Courtesy of ODOT",
      link: "https://tripcheck.com/",
      license: "free to use with credit",
      licenseLink: "https://www.tripcheck.com/Pages/Frequently-Asked-Questions",
    },
    // id: the name of its file. The bar below the picture names the owner, so it stays.
    getPictures: (id) =>
      getOnePicture(`https://tripcheck.com/RoadCams/cams/${encodeURIComponent(id)}`),
  },
  california: {
    loadRows: () => import("../california.json"),
    box: { south: 32.5, north: 42.1, west: -124.5, east: -114.1 },
    getZone: () => "America/Los_Angeles",
    hasVideos: true,
    source: CALTRANS,
    // id: with its district, such as "d3/hwy5atpocket". video: such as "D3/5_Pocket_Rd_OC_SAC5_SB".
    getPictures(id, video) {
      const [district, name] = id.split("/");
      return {
        // A grey bar with the time.
        crop: { bottom: 6 },
        smallPicture: null,
        fullPicture: `https://cwwp2.dot.ca.gov/data/${district}/cctv/image/${name}/${name}.jpg`,
        isWhiteWhenDown: true,
        ...(video && { video: getVideoOfCalifornia(video) }),
      };
    },
  },
  // The cameras of California whose picture is only a notice, or that have none.
  "videos-of-california": {
    loadRows: () => import("../videos-of-california.json"),
    box: { south: 32.5, north: 42.1, west: -124.5, east: -114.1 },
    getZone: () => "America/Los_Angeles",
    hasOnlyVideos: true,
    source: CALTRANS,
    // id: the part of its address that is its own, such as "D3/80_JCT5_OC_SAC80_MD".
    getPictures: (id) => getOnlyVideo(getVideoOfCalifornia(id)),
  },
  // Arizona writes no license, and no word against showing its cameras.
  arizona: {
    loadRows: () => import("../arizona.json"),
    box: { south: 31.3, north: 37.01, west: -114.9, east: -109 },
    getZone: getZoneOfArizona,
    source: {
      name: "Arizona Department of Transportation (AZ511)",
      shortName: "Arizona DOT",
      link: "https://www.az511.gov/",
      license: "terms of the source",
      licenseLink: "https://www.az511.gov/about/disclaimer",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://www.az511.gov/map/Cctv/${id}`),
      // "No live camera feed at this time".
      cardWidth: 540,
    }),
  },
  // Colorado writes no license, and no word against showing its cameras. The link leads to its terms.
  colorado: {
    loadRows: () => import("../colorado.json"),
    box: { south: 36.9, north: 41.1, west: -109.1, east: -102 },
    getZone: () => "America/Denver",
    source: {
      name: "Colorado Department of Transportation (COtrip)",
      shortName: "Colorado DOT",
      link: "https://www.cotrip.org/",
      license: "terms of the source",
      licenseLink: "https://www.codot.gov/topcontent/privacypolicy",
    },
    // id: with its folder, such as "Snapshots/025S25330CAM1RHS", the last picture of a video, or "Cellular/070W13325CAM1RHS-W.jpg".
    getPictures: (id) => ({
      ...getOnePicture(
        `https://cocam.carsprogram.org/${id.endsWith(".jpg") ? id : `${id}.flv.png`}`,
      ),
      // "Stream not available". The plain pictures have no such card, and some are as wide.
      ...(!id.endsWith(".jpg") && { cardWidth: 1920 }),
    }),
  },
  // Each picture says "All rights reserved", and its disclaimer writes no word against showing them.
  wyoming: {
    loadRows: () => import("../wyoming.json"),
    box: { south: 40.9, north: 45.1, west: -111.1, east: -104 },
    getZone: () => "America/Denver",
    source: {
      name: "Wyoming Department of Transportation (WYDOT)",
      shortName: "Wyoming DOT",
      link: "https://www.wyoroad.info/",
      license: "all rights reserved",
      licenseLink: "https://www.wyoroad.info/disclaimer.html",
    },
    // id: its site and its number there, such as "I80Summit/1". code: how the source names the picture in its address. The two lines at the top name
    // the owner and the time, so they stay.
    getPictures: (id, code) =>
      getOnePicture(`https://www.wyoroad.info/web-cam/cache?ref=${encodeURIComponent(code)}`),
  },
  // The list of the city says "all rights reserved", and no word against showing them.
  kirkland: {
    loadRows: () => import("../kirkland.json"),
    box: { south: 47.6, north: 47.8, west: -122.3, east: -122.1 },
    getZone: () => "America/Los_Angeles",
    source: {
      name: "City of Kirkland, Washington",
      shortName: "City of Kirkland",
      link: "https://www.arcgis.com/home/item.html?id=2bb9ce8e219d4aedab8ddb7a90098cde",
      license: "all rights reserved",
      licenseLink: "https://www.arcgis.com/home/item.html?id=2bb9ce8e219d4aedab8ddb7a90098cde",
    },
    getPictures: (id) => getOnePicture(`https://its.kirklandwa.gov/CamView/${id}.jpg`),
  },
  alaska: {
    loadRows: () => import("../alaska.json"),
    box: { south: 54.5, north: 71.5, west: -170, east: -129.9 },
    getZone: () => "America/Anchorage",
    source: {
      name: "Alaska Department of Transportation and Public Facilities (511)",
      shortName: "Alaska DOT",
      link: "https://511.alaska.gov/",
      license: "terms of the source",
      licenseLink: "https://511.alaska.gov/about/disclaimer",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://511.alaska.gov/map/Cctv/${id}`),
      // "No live camera feed at this time".
      cardWidth: 540,
    }),
  },
  "king-county": {
    loadRows: () => import("../king-county.json"),
    box: { south: 47, north: 47.8, west: -122.6, east: -121 },
    getZone: () => "America/Los_Angeles",
    source: {
      name: "King County, Washington",
      shortName: "King County",
      link: "https://www.arcgis.com/home/item.html?id=488167659ce544f3a525d0eb0bb9301c",
      license: "terms of the source",
      licenseLink: "https://kingcounty.gov/en/legacy/about/website/termsofuse",
    },
    getPictures: (id) =>
      getOnePicture(
        `https://info.kingcounty.gov/transportation/kcdot/Roads/TrafficCameras/ImageHandler/Handler.ashx?id=${encodeURIComponent(id)}`,
      ),
  },
  // "montana" is the name of the weather stations of the university.
  "roads-of-montana": {
    loadRows: () => import("../roads-of-montana.json"),
    box: { south: 44.3, north: 49.1, west: -116.1, east: -104 },
    getZone: () => "America/Denver",
    source: {
      name: "Montana Department of Transportation (511MT)",
      shortName: "Montana DOT",
      link: "https://www.511mt.net/",
      license: "terms of the source",
      licenseLink: "https://www.mdt.mt.gov/mdt/disclaimer.aspx",
    },
    getPictures: (id) => getOnePicture(`https://mt.cdn.iteris-atis.com/rwis_images/${id}.jpg`),
  },
  nevada: {
    loadRows: () => import("../nevada.json"),
    box: { south: 35, north: 42.05, west: -120.1, east: -114 },
    getZone: getZoneOfNevada,
    hasOnlyVideos: true,
    source: {
      name: "Nevada Department of Transportation (Nevada 511)",
      shortName: "Nevada DOT",
      link: "https://www.nvroads.com/",
      license: "terms of the source",
      licenseLink: "https://www.nvroads.com/about/privacy",
    },
    // id: with its server and its folder, and "lv" for Las Vegas or "hsp" for the north in its name.
    getPictures(id) {
      const [server, ...path] = id.split("/");
      return getOnlyVideo(
        `https://${server}.its.nv.gov/${path.join("/")}_public.stream/playlist.m3u8`,
      );
    },
  },
  idaho: {
    loadRows: () => import("../idaho.json"),
    box: { south: 41.95, north: 49.05, west: -117.3, east: -111 },
    getZone: getZoneOfIdaho,
    source: {
      name: "Idaho Transportation Department (Idaho 511)",
      shortName: "Idaho DOT",
      link: "https://511.idaho.gov/",
      license: "terms of the source",
      licenseLink: "https://511.idaho.gov/about/privacy",
    },
    getPictures: (id) => get511Picture("511.idaho.gov", id),
  },
  // The pictures. "nevada" is the name of the live videos.
  "roads-of-nevada": {
    loadRows: () => import("../roads-of-nevada.json"),
    box: { south: 35, north: 42.05, west: -120.1, east: -114 },
    getZone: getZoneOfNevada,
    source: {
      name: "Nevada Department of Transportation (Nevada 511)",
      shortName: "Nevada DOT",
      link: "https://www.nvroads.com/",
      license: "terms of the source",
      licenseLink: "https://www.nvroads.com/about/privacy",
    },
    getPictures: (id) => get511Picture("www.nvroads.com", id),
  },
};
