// The road cameras of the middle of the United States, from the Great Plains to the Mississippi.
// What each part of a source means stands in ../roads.js.
import { AUSTIN, getAustinPictures } from "../../world/sources.js";
import { getOnePicture, getOnlyVideo } from "./pictures.js";

// The far west of Kansas has the time of the mountains, but not its corners.
const getZoneOfKansas = ({ latitude, longitude }) =>
  longitude < -101.48 && latitude > 37.74 && latitude < 39.57
    ? "America/Denver"
    : "America/Chicago";

// The west of Nebraska has the time of the mountains, and in the sand hills it begins more to the east.
const getZoneOfNebraska = ({ latitude, longitude }) =>
  longitude < -101.27 || (longitude < -100.85 && latitude > 41.75 && latitude < 42.1)
    ? "America/Denver"
    : "America/Chicago";

// The southwest of North Dakota has the time of the mountains: south of Watford City, and at the bottom more to the east.
function getZoneOfNorthDakota({ latitude, longitude }) {
  const isInMountains =
    (longitude < -102.1 && latitude < 47.58) || (longitude < -101.3 && latitude < 46.63);
  return isInMountains ? "America/Denver" : "America/Chicago";
}

// The west of South Dakota has the time of the mountains, and Murdo not yet.
const getZoneOfSouthDakota = ({ longitude }) =>
  longitude < -101.2 ? "America/Denver" : "America/Chicago";

// Four counties of Michigan beside Wisconsin have the time of Chicago.
const getZoneOfMichigan = ({ latitude, longitude }) =>
  longitude < (latitude < 46.25 ? -87.4 : -89.0) && latitude > 45
    ? "America/Chicago"
    : "America/Detroit";

// video: with its server, such as "BR2/shr-cam-030".
function getLouisianaVideo(video) {
  const [server, name] = video.split("/");
  return `https://ITSStreaming${server}.dotd.la.gov/public/${name}.streams/playlist.m3u8`;
}

const getLouisianaPictures = (id, video) => ({
  ...getOnePicture(`https://511la.org/map/Cctv/${id}`),
  // "No live camera feed at this time".
  cardWidth: 540,
  ...(video && { video: getLouisianaVideo(video) }),
});

// Two corners of Indiana have the time of Chicago: the northwest up to Michigan City and La Porte, and the southwest around Evansville.
function getZoneOfIndiana({ latitude, longitude }) {
  const isNorthwest =
    (latitude > 41.17 && longitude < -86.5) || (latitude > 40.73 && longitude < -86.93);
  const isSouthwest =
    (latitude < 38.2 && longitude < -86.5) || (latitude < 38.53 && longitude < -87.4);
  return isNorthwest || isSouthwest ? "America/Chicago" : "America/New_York";
}

// id: with its server, such as "6ae605e8ad364/141_@_Carman", "sfs01/MODOT_CAM_284", or "ozarks/CAM38" for the southwest.
function getMissouriVideo(id) {
  const [server, name] = id.split("/");
  if (server.startsWith("sfs")) {
    return `https://${server}-traveler.modot.mo.gov/rtplive/${name}/playlist.m3u8`;
  }
  return server === "ozarks"
    ? `https://s2.ozarkstrafficoneview.com/rtplive/${name}/playlist.m3u8`
    : `https://${server}.streamlock.net/live/${encodeURIComponent(name)}.stream/playlist.m3u8`;
}

const IOWA = {
  name: "Iowa Department of Transportation",
  shortName: "Iowa DOT",
  link: "https://www.arcgis.com/home/item.html?id=c4063f200a7b4da5826e2ac86c677cf5",
  license: "CC0",
  licenseLink: "https://creativecommons.org/publicdomain/zero/1.0/",
};
const getVideoOfIowa = (id) => `https://video.iowadot.gov/hls/${id}/playlist.m3u8`;

export const ROADS_OF_USA_MIDDLE = {
  // North Dakota writes no license.
  "north-dakota": {
    loadRows: () => import("../north-dakota.json"),
    box: { south: 45.9, north: 49.1, west: -104.1, east: -96.5 },
    getZone: getZoneOfNorthDakota,
    source: {
      name: "North Dakota Department of Transportation",
      shortName: "North Dakota DOT",
      link: "https://travel.dot.nd.gov/",
      license: "terms of the source",
      licenseLink: "https://www.dot.nd.gov/policies-and-disclaimer",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://www.dot.nd.gov/travel-info/cameras/${id}.jpg`),
      // "Image Not Available".
      cardWidth: 640,
    }),
  },
  "south-dakota": {
    loadRows: () => import("../south-dakota.json"),
    box: { south: 42.4, north: 46, west: -104.1, east: -96.4 },
    getZone: getZoneOfSouthDakota,
    source: {
      name: "South Dakota Department of Transportation (SD511)",
      shortName: "South Dakota DOT",
      link: "https://sd511.org/",
      license: "free to copy",
      licenseLink: "https://www.sd.gov/cs?id=kb_article_view&sysparm_article=KB0010221",
    },
    // id: its station and its number there, such as "CSDATY/1".
    getPictures: (id) => ({
      // A black bar with the road, the place and the time.
      crop: { top: 9.4 },
      ...getOnePicture(`https://sd.cdn.iteris-atis.com/camera_images/${id}/latest.jpg`),
    }),
  },
  // Minnesota writes no license, and no word against showing its cameras. The link leads to its terms.
  minnesota: {
    loadRows: () => import("../minnesota.json"),
    box: { south: 43.4, north: 49.1, west: -97.3, east: -89.4 },
    getZone: () => "America/Chicago",
    hasVideos: true,
    source: {
      name: "Minnesota Department of Transportation (511)",
      shortName: "Minnesota DOT",
      link: "https://511mn.org/",
      license: "terms of the source",
      licenseLink: "https://www.dot.state.mn.us/information/disclaimer.html",
    },
    getPictures: (id, video) => ({
      smallPicture: null,
      fullPicture: `https://public.carsprogram.org/cameras/MN/${id}`,
      ...(video && { video: `https://video.dot.state.mn.us/public/${video}.stream/playlist.m3u8` }),
    }),
  },
  iowa: {
    loadRows: () => import("../iowa.json"),
    box: { south: 40.3, north: 43.6, west: -96.7, east: -90.1 },
    getZone: () => "America/Chicago",
    hasVideos: true,
    source: IOWA,
    // id: with its folder and its ending, such as "metro/80tv010hd.jpeg". video: such as "ames/amtv02lb".
    getPictures: (id, video) => ({
      // A white strip with the road, the place and the time.
      crop: { top: 7 },
      ...getOnePicture(`https://atmsqf.iowadot.gov/snapshots/public/${id}`),
      ...(video && { video: getVideoOfIowa(video) }),
    }),
  },
  // The cameras of Iowa that have a live video and no picture.
  "videos-of-iowa": {
    loadRows: () => import("../videos-of-iowa.json"),
    box: { south: 42.4, north: 42.6, west: -92.5, east: -92.2 },
    getZone: () => "America/Chicago",
    hasOnlyVideos: true,
    source: IOWA,
    // id: the part of its address that is its own, such as "waterloo/wltv200clb".
    getPictures: (id) => getOnlyVideo(getVideoOfIowa(id)),
  },
  kansas: {
    loadRows: () => import("../kansas.json"),
    box: { south: 36.9, north: 40.1, west: -102.1, east: -94.6 },
    getZone: getZoneOfKansas,
    source: {
      name: "Kansas Department of Transportation (KanDrive)",
      shortName: "Kansas DOT",
      link: "https://www.kandrive.gov/",
      license: "terms of the source",
      licenseLink: "https://www.ksdot.gov/about/publications-and-reports/kdot-website-terms-of-use",
    },
    // id: "KDOT_505010_IMAGE001.JPG"
    getPictures: (id) => ({
      smallPicture: null,
      fullPicture: `https://kscam.carsprogram.org/${id}`,
    }),
  },
  // Its license is for the use of one person or business. The link leads to it.
  "kc-scout": {
    loadRows: () => import("../kc-scout.json"),
    box: { south: 38.4, north: 39.5, west: -95.1, east: -94 },
    getZone: () => "America/Chicago",
    source: {
      name: "KC Scout, the road offices of Kansas and Missouri",
      shortName: "KC Scout",
      link: "https://www.kcscout.net/",
      license: "terms of the source",
      licenseLink: "https://www.kcscout.net/UserLicense.aspx",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://www.kcscout.net/TransSuite.VCS.CameraSnapshots/${id}`),
      // "Last camera image missing".
      cardWidth: 320,
    }),
  },
  // Nebraska shows its cameras "for transportation purposes".
  nebraska: {
    loadRows: () => import("../nebraska.json"),
    box: { south: 39.9, north: 43.05, west: -104.1, east: -95.3 },
    getZone: getZoneOfNebraska,
    source: {
      name: "Nebraska Department of Transportation (511)",
      shortName: "Nebraska DOT",
      link: "https://511.nebraska.gov/",
      license: "terms of the source",
      licenseLink: "https://511.nebraska.gov/",
    },
    getPictures: (id) => getOnePicture(`https://public.carsprogram.org/cameras/NE/Snapshots/${id}`),
  },
  austin: {
    loadRows: () => import("../austin.json"),
    box: { south: 30, north: 30.6, west: -98.1, east: -97.4 },
    getZone: () => "America/Chicago",
    source: AUSTIN,
    getPictures: getAustinPictures,
  },
  arlington: {
    loadRows: () => import("../arlington.json"),
    box: { south: 32.5, north: 32.9, west: -97.3, east: -96.9 },
    getZone: () => "America/Chicago",
    source: {
      name: "City of Arlington, Texas",
      shortName: "City of Arlington",
      link: "https://www.arcgis.com/home/item.html?id=27304d8d6a974f7d8998e198f225ee71",
      license: "terms of the city",
      licenseLink: "https://www.arlingtontx.gov/",
    },
    // id: the name of its picture, such as "Abram_Center".
    getPictures: (id) => getOnePicture(`https://webapps.arlingtontx.gov/webcams/${id}.jpg`),
  },
  // Louisiana writes no license, and no word against showing its cameras.
  louisiana: {
    loadRows: () => import("../louisiana.json"),
    box: { south: 29.1, north: 32.7, west: -94, east: -89.6 },
    getZone: () => "America/Chicago",
    hasVideos: true,
    source: {
      name: "Louisiana Department of Transportation and Development (511)",
      shortName: "Louisiana DOTD",
      link: "https://511la.org/",
      license: "terms of the source",
      licenseLink: "https://511la.org/about/disclaimer",
    },
    getPictures: getLouisianaPictures,
  },
  "baton-rouge": {
    loadRows: () => import("../baton-rouge.json"),
    box: { south: 30.1, north: 30.8, west: -91.7, east: -90.7 },
    getZone: () => "America/Chicago",
    hasVideos: true,
    source: {
      name: "Louisiana Department of Transportation and Development, from Open Data BR",
      shortName: "Louisiana DOTD",
      link: "https://data.brla.gov/d/6z6u-ts44",
      license: "public domain",
      licenseLink: "https://data.brla.gov/d/6z6u-ts44",
    },
    getPictures: getLouisianaPictures,
  },
  // Its terms call what it shows "in general" public domain and ask for this credit, but also allow only non-commercial use.
  mississippi: {
    loadRows: () => import("../mississippi.json"),
    box: { south: 30.1, north: 35.1, west: -91.7, east: -88 },
    getZone: () => "America/Chicago",
    hasVideos: true,
    source: {
      name: "Mississippi Department of Transportation (MDOTtraffic)",
      shortName: "Mississippi DOT",
      link: "https://www.mdottraffic.com/",
      license: "terms of the source",
      licenseLink: "https://mdot.ms.gov/documents/Administration/TermsOfUse.pdf",
    },
    // id: with its server, such as "jxn2/010406". The server takes the picture from the video at that moment, as high as we ask.
    getPictures(id) {
      const [server, number] = id.split("/");
      const origin = `https://streaming${server}.mdottraffic.com`;
      return {
        smallPicture: null,
        fullPicture: `${origin}/thumbnail?application=rtplive&streamname=${number}.stream&size=1280x720&format=jpg&fitmode=fitheight`,
        video: `${origin}/rtplive/${number}.stream/playlist.m3u8`,
      };
    },
  },
  indiana: {
    loadRows: () => import("../indiana.json"),
    box: { south: 37.7, north: 41.8, west: -88.1, east: -84.7 },
    getZone: getZoneOfIndiana,
    source: {
      name: "Indiana Department of Transportation (INDOT)",
      shortName: "Indiana DOT",
      link: "https://511in.org/",
      license: "terms of the source",
      licenseLink: "https://www.in.gov/core/terms_of_use.html",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://public.carsprogram.org/cameras/IN/${id}.flv.png`),
      // "Stream not available".
      cardWidth: 1920,
    }),
  },
  missouri: {
    loadRows: () => import("../missouri.json"),
    box: { south: 35.9, north: 40.7, west: -95.8, east: -89 },
    getZone: () => "America/Chicago",
    hasOnlyVideos: true,
    source: {
      name: "Missouri Department of Transportation (MoDOT)",
      shortName: "Missouri DOT",
      link: "https://traveler.modot.org/",
      license: "terms of the source",
      licenseLink: "https://www.modot.org/disclaimer",
    },
    getPictures: (id) => getOnlyVideo(getMissouriVideo(id)),
  },
  houston: {
    loadRows: () => import("../houston.json"),
    box: { south: 28.9, north: 30.9, west: -96.7, east: -94.3 },
    getZone: () => "America/Chicago",
    source: {
      name: "Houston TranStar",
      link: "https://traffic.houstontranstar.org/",
      license: "terms of the source",
      licenseLink: "https://traffic.houstontranstar.org/disclaimer.aspx",
    },
    // The strip at the bottom is its copyright, so the picture shows whole.
    getPictures: (id) => ({
      ...getOnePicture(`https://www.houstontranstar.org/snapshots/cctv/${id}.jpg`),
      isWhole: true,
    }),
  },
  // The site of its map lets nobody from abroad in, so its terms are not read. No script of ours asks for its videos.
  wisconsin: {
    loadRows: () => import("../wisconsin.json"),
    box: { south: 42.4, north: 47.1, west: -92.9, east: -86.8 },
    getZone: () => "America/Chicago",
    hasOnlyVideos: true,
    source: {
      name: "Wisconsin Department of Transportation (511WI)",
      shortName: "Wisconsin DOT",
      link: "https://511wi.gov/",
      license: "terms of the source",
      licenseLink: "https://wisconsindot.gov/",
    },
    // id: with the number of its server, such as "1/CCTV-49-0011".
    getPictures(id) {
      const [server, name] = id.split("/");
      return {
        ...getOnlyVideo(`https://cctv${server}.dot.wi.gov/rtplive/${name}/playlist.m3u8`),
        isClosedToTools: true,
      };
    },
  },
  // Its site refuses scripts, so only the browser of a visitor asks for its pictures.
  michigan: {
    loadRows: () => import("../michigan.json"),
    box: { south: 41.6, north: 47.5, west: -90.5, east: -82.3 },
    getZone: getZoneOfMichigan,
    source: {
      name: "Michigan Department of Transportation (Mi Drive)",
      shortName: "Michigan DOT",
      link: "https://mdotjboss.state.mi.us/MiDrive/map",
      license: "terms of the source",
      licenseLink: "https://www.arcgis.com/home/item.html?id=2bb761d0aec94f8c9995a83607aa79a3",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://micamerasimages.net/thumbs/${id}.flv.jpg`),
      isClosedToTools: true,
      // "Stream not available".
      cardWidth: 1920,
    }),
  },
};
