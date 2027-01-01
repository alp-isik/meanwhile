// The road cameras of the east of the United States.
// What each part of a source means stands in ../roads.js.
import { get511Picture, getOnePicture, getOnlyVideo } from "./pictures.js";

function getVirginiaVideo(video) {
  const [server, name] = video.split("/");
  return `https://media-sfs${server}.vdotcameras.com/rtplive/${name}/playlist.m3u8`;
}

export const ROADS_OF_USA_EAST = {
  ohio: {
    loadRows: () => import("../ohio.json"),
    box: { south: 38.3, north: 42, west: -84.9, east: -80.5 },
    getZone: () => "America/New_York",
    source: {
      name: "Ohio Department of Transportation (OHGO)",
      shortName: "Ohio DOT",
      link: "https://www.ohgo.com/",
      license: "public domain",
      licenseLink: "https://publicapi.ohgo.com/",
    },
    // id: with its folder, such as "CMH/High-Goodale.jpg".
    getPictures: (id) =>
      getOnePicture(`https://itscameras.dot.state.oh.us/images/${encodeURI(id)}`),
  },
  // The page of its cameras names no terms, and the policy of the state lets everybody copy what its pages show.
  "rhode-island": {
    loadRows: () => import("../rhode-island.json"),
    box: { south: 41.3, north: 42.05, west: -71.9, east: -71.1 },
    getZone: () => "America/New_York",
    source: {
      name: "Rhode Island Department of Transportation",
      shortName: "Rhode Island DOT",
      link: "https://www.dot.ri.gov/travel/cameras_metro.php",
      license: "free to copy with credit",
      licenseLink: "https://www.ri.gov/policies/copyright/",
    },
    getPictures: (id) =>
      getOnePicture(`https://www.dot.ri.gov/img/travel/camimages/${encodeURIComponent(id)}.jpg`),
  },
  // Its map names no terms.
  delaware: {
    loadRows: () => import("../delaware.json"),
    box: { south: 38.4, north: 39.9, west: -75.8, east: -75 },
    getZone: () => "America/New_York",
    hasOnlyVideos: true,
    source: {
      name: "Delaware Department of Transportation (DelDOT)",
      link: "https://deldot.gov/map/",
      license: "terms of the source",
      licenseLink: "https://delaware.gov/privacy-policy/",
    },
    getPictures: (id) => getOnlyVideo(`https://video.deldot.gov/live/${id}.stream/playlist.m3u8`),
  },
  // Virginia writes "All rights reserved", and no word against showing its cameras. The link leads to its terms.
  virginia: {
    loadRows: () => import("../virginia.json"),
    box: { south: 36.5, north: 39.5, west: -83.7, east: -75.2 },
    getZone: () => "America/New_York",
    hasVideos: true,
    source: {
      name: "Virginia Department of Transportation (511)",
      shortName: "Virginia DOT",
      link: "https://511.vdot.virginia.gov/",
      license: "all rights reserved",
      licenseLink: "https://www.vdot.virginia.gov/policies/",
    },
    // The blue bar names the owner, so it stays. video: with the number of its server, such as "5/NO0353".
    getPictures: (id, video) => ({
      ...getOnePicture(`https://snapshot.vdotcameras.com/thumbs/${id}.flv.png`),
      // The robots.txt of its pictures closes them to tools.
      isClosedToTools: true,
      // "Stream not available".
      cardWidth: 1920,
      ...(video && { video: getVirginiaVideo(video) }),
    }),
  },
  // The county writes no license, and no word against showing its cameras.
  "beaufort-county": {
    loadRows: () => import("../beaufort-county.json"),
    box: { south: 32.1, north: 32.9, west: -81.1, east: -80.5 },
    getZone: () => "America/New_York",
    source: {
      name: "Beaufort County, South Carolina",
      shortName: "Beaufort County",
      link: "https://apps.beaufortcountysc.gov/traffic-cameras/",
      license: "terms of the source",
      licenseLink: "https://beaufortcountysc.gov/legal-notice.html",
    },
    getPictures: (id) => getOnePicture(`https://s3.us-east-1.wasabisys.com/itms/${id}.jpg`),
  },
  // Not roads: wide views of cities, a bay and mountains, to see the haze. Its site writes only "© CAMNET". The large pictures have up to 7 MB.
  camnet: {
    loadRows: () => import("../camnet.json"),
    box: [
      { south: 39, north: 39.9, west: -79.2, east: -76.3 },
      { south: 42.1, north: 44.7, west: -73.4, east: -67.9 },
    ],
    getZone: () => "America/New_York",
    source: {
      name: "CAMNET",
      link: "https://hazecam.net/",
      license: "all rights reserved",
      licenseLink: "https://hazecam.net/allsites.aspx",
    },
    getPictures: (id) => getOnePicture(`https://hazecam.net/images/main/${id}.jpg`),
  },
  // The company that runs its cameras hands out these pictures without a key, and its videos only with one.
  massachusetts: {
    loadRows: () => import("../massachusetts.json"),
    box: { south: 41.2, north: 42.9, west: -73.5, east: -69.9 },
    getZone: () => "America/New_York",
    source: {
      name: "Massachusetts Department of Transportation (Mass511)",
      shortName: "MassDOT",
      link: "https://mass511.com/",
      license: "terms of the source",
      licenseLink: "https://www.mass.gov/terms-of-use-policy",
    },
    // The logo of the owner stands in the corner, so it stays.
    getPictures: (id) =>
      getOnePicture(`https://public.carsprogram.org/cameras/MA/${id}-fullJpeg.jpg`),
  },
  // Its new site has no page of terms. Its agreement for developers is about the list that it gives with a key, see docs/decisions.md.
  "new-york": {
    loadRows: () => import("../new-york.json"),
    // Without Toronto, on the other side of the lake.
    box: [
      { south: 40.4, north: 43.4, west: -79.8, east: -71.8 },
      { south: 43.4, north: 45.1, west: -77, east: -73.2 },
    ],
    getZone: () => "America/New_York",
    hasOnlyVideos: true,
    source: {
      name: "New York State Department of Transportation (511NY)",
      shortName: "New York State DOT",
      link: "https://511ny.org/",
      license: "terms of the source",
      licenseLink: "https://511ny.org/",
    },
    // id: with the number of its server, such as "7/R10_248".
    getPictures(id) {
      const [server, name] = id.split("/");
      return getOnlyVideo(`https://s${server}.nysdot.skyvdn.com/rtplive/${name}/playlist.m3u8`);
    },
  },
  pennsylvania: {
    loadRows: () => import("../pennsylvania.json"),
    box: { south: 39.7, north: 42.3, west: -80.6, east: -74.6 },
    getZone: () => "America/New_York",
    source: {
      name: "Pennsylvania Department of Transportation (511PA)",
      shortName: "Pennsylvania DOT",
      link: "https://www.511pa.com/",
      license: "terms of the source",
      licenseLink: "https://www.511pa.com/about/disclaimer",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://511pa.com/map/Cctv/${id}`),
      // "No live camera feed at this time".
      cardWidth: 540,
    }),
  },
  // Its site refuses scripts, so only the browser of a visitor asks for its videos.
  maryland: {
    loadRows: () => import("../maryland.json"),
    box: { south: 37.9, north: 39.8, west: -79.5, east: -75 },
    getZone: () => "America/New_York",
    hasOnlyVideos: true,
    source: {
      name: "Maryland Department of Transportation (CHART)",
      shortName: "Maryland DOT",
      link: "https://chart.maryland.gov/",
      license: "terms of the source",
      licenseLink: "https://chart.maryland.gov/",
    },
    // id: with the number of its server, such as "5/7d000a98c47501b8004606363d235daa".
    getPictures(id) {
      const [server, name] = id.split("/");
      return {
        ...getOnlyVideo(`https://strmr${server}.sha.maryland.gov/rtplive/${name}/playlist.m3u8`),
        isClosedToTools: true,
      };
    },
  },
  connecticut: {
    loadRows: () => import("../connecticut.json"),
    box: { south: 40.95, north: 42.06, west: -73.75, east: -71.75 },
    getZone: () => "America/New_York",
    source: {
      name: "Connecticut Department of Transportation (CTroads)",
      shortName: "Connecticut DOT",
      link: "https://www.ctroads.org/",
      license: "terms of the source",
      licenseLink: "https://www.ctroads.org/termsandconditions",
    },
    getPictures: (id) => get511Picture("www.ctroads.org", id),
  },
  "new-england": {
    loadRows: () => import("../new-england.json"),
    box: { south: 42.65, north: 46.6, west: -73.5, east: -67.8 },
    getZone: () => "America/New_York",
    source: {
      name: "New England 511, the road offices of Maine, New Hampshire and Vermont",
      shortName: "New England 511",
      link: "https://www.newengland511.org/",
      license: "terms of the source",
      licenseLink: "https://www.newengland511.org/terms",
    },
    getPictures: (id) => get511Picture("www.newengland511.org", id),
  },
};
