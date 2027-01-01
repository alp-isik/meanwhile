// The road cameras of Canada: its provinces and territories from west to east, and the cities behind their province.
// What each part of a source means stands in ../roads.js.
import { DRIVE_BC, getDriveBcPictures } from "../../world/sources.js";
import { getOnePicture } from "./pictures.js";

// Most of the province has the time of the Pacific, and its mountains in the southeast the time of Alberta.
function getZoneOfBritishColumbia({ latitude, longitude }) {
  const isInRockies = longitude > -116.005 || (latitude > 50.3 && longitude > -117.53);
  return latitude < 52 && isInRockies ? "America/Edmonton" : "America/Vancouver";
}

// Labrador has the time of the Atlantic, but its south coast goes with the island.
const getZoneOfNewfoundland = ({ latitude }) =>
  latitude > 52.5 ? "America/Goose_Bay" : "America/St_Johns";

// The far west of Ontario has the time of Manitoba, but the town of Atikokan keeps its own.
function getZoneOfOntario({ latitude, longitude }) {
  if (latitude < 49 && longitude > -92 && longitude < -91) {
    return "America/Atikokan";
  }
  return longitude < -90 ? "America/Winnipeg" : "America/Toronto";
}

// The cameras of DriveBC that belong to a partner, or that a partner keeps going.
const PARTNERS_OF_DRIVE_BC = {
  "Parks Canada": ["142", "189", "1016"],
  "Parks Canada and Alberta Motor Association": ["218", "219", "220", "221", "524", "557", "558"],
  TransLink: ["695", "696", "719", "796", "797", "827"],
  AtkinsRéalis: ["147", "148", "149", "150"],
  "Capilano Highway Services": ["243", "244"],
  Kitsumkalum: ["146"],
  "Government of Canada": ["484"],
  "Peace River Regional District": ["970"],
};

function getPartnerOfDriveBc(id) {
  const [partner] = Object.entries(PARTNERS_OF_DRIVE_BC).find(([, ids]) => ids.includes(id)) ?? [];
  return (
    partner && {
      source: {
        name: `${partner}, by DriveBC`,
        link: "https://www.drivebc.ca/",
        license: "terms of the source",
        licenseLink: "https://www.drivebc.ca/",
      },
    }
  );
}

export const ROADS_OF_CANADA = {
  // Yukon writes no license.
  yukon: {
    loadRows: () => import("../yukon.json"),
    box: { south: 59.5, north: 69, west: -141.1, east: -123.8 },
    getZone: () => "America/Whitehorse",
    source: {
      name: "511 Yukon, Government of Yukon",
      shortName: "511 Yukon",
      link: "https://511yukon.ca/",
      license: "terms of the source",
      licenseLink: "https://511yukon.ca/about/disclaimer",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://511yukon.ca/map/Cctv/${id}`),
      // "No live camera feed at this time".
      cardWidth: 540,
    }),
  },
  "british-columbia": {
    loadRows: () => import("../british-columbia.json"),
    box: { south: 48.3, north: 60, west: -139.1, east: -114 },
    getZone: getZoneOfBritishColumbia,
    source: DRIVE_BC,
    // A black bar with the time. On the smallest pictures it takes the most room.
    getPictures: (id) => ({
      ...getDriveBcPictures(id),
      crop: { bottom: 6.3 },
      ...getPartnerOfDriveBc(id),
    }),
  },
  vancouver: {
    loadRows: () => import("../vancouver.json"),
    box: { south: 49.1, north: 49.4, west: -123.3, east: -123 },
    getZone: () => "America/Vancouver",
    source: {
      name: "City of Vancouver",
      link: "https://opendata.vancouver.ca/explore/dataset/web-cam-url-links/",
      license: "OGL Vancouver",
      licenseLink: "https://opendata.vancouver.ca/pages/licence/",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://trafficcams.vancouver.ca/cameraimages/${id}`),
      // "This camera is temporarily out-of-service".
      cardWidth: 300,
    }),
  },
  surrey: {
    loadRows: () => import("../surrey.json"),
    box: { south: 49, north: 49.23, west: -122.93, east: -122.67 },
    getZone: () => "America/Vancouver",
    source: {
      name: "City of Surrey, British Columbia. Contains information licensed under the Open Government License – City of Surrey",
      link: "https://www.arcgis.com/home/item.html?id=94b17026e83d49d58b41fd75933166db",
      license: "OGL - City of Surrey",
      licenseLink: "https://opendata-surrey.hub.arcgis.com/pages/55089a19491a4fe59a41e059fd8af708",
    },
    // id: with its folder, such as "TMCNVR01/enc_152_152fg_cam1".
    getPictures: (id) =>
      getOnePicture(`https://stcameleonprod.blob.core.windows.net/prodcameleon-blob/${id}.jpg`),
  },
  richmond: {
    loadRows: () => import("../richmond.json"),
    box: { south: 49.17, north: 49.2, west: -123.1, east: -123.06 },
    getZone: () => "America/Vancouver",
    source: {
      name: "City of Richmond, British Columbia",
      shortName: "City of Richmond",
      link: "https://www.richmond.ca/",
      license: "terms of the source",
      licenseLink: "https://www.richmond.ca/",
    },
    getPictures: (id) => getOnePicture(`https://www.richmond.ca/trafficcam/${id}.jpg`),
  },
  langley: {
    loadRows: () => import("../langley.json"),
    box: { south: 49, north: 49.2, west: -122.7, east: -122.4 },
    getZone: () => "America/Vancouver",
    source: {
      name: "Township of Langley",
      link: "https://www.tol.ca/services/traffic-cameras",
      license: "Open Government License - Township of Langley",
      licenseLink:
        "https://www.tol.ca/connect/freedom-of-information-and-data-use/open-data-licence",
    },
    getPictures: (id) =>
      getOnePicture(`https://tolwestus2filestore.blob.core.windows.net/%24web/traffic/${id}.jpg`),
  },
  // The town of Squamish in Canada. No license is written, and nothing on its site forbids it.
  squamish: {
    loadRows: () => import("../squamish.json"),
    box: { south: 49.6, north: 49.8, west: -123.3, east: -123 },
    getZone: () => "America/Vancouver",
    source: {
      name: "District of Squamish",
      link: "https://squamish.ca/government-and-administration/district-information/webcams/",
      license: "terms of the source",
      licenseLink: "https://squamish.ca/about/websiteprivacy/",
    },
    getPictures: (id) => getOnePicture(`https://squamish.ca/assets/webcam/${id}.jpg`),
  },
  "northwest-territories": {
    loadRows: () => import("../northwest-territories.json"),
    box: { south: 60, north: 69, west: -134.5, east: -112 },
    // Inuvik and Yellowknife have the same time.
    getZone: () => "America/Edmonton",
    source: {
      name: "DriveNWT, © Government of the Northwest Territories",
      shortName: "DriveNWT",
      link: "https://drivenwt.ca/",
      license: "free for non-commercial use",
      licenseLink: "https://gnwt.ca/terms-use",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://drivenwt.ca/File/GetVersionedFile?fileName=${id}.jpg`),
      // "Image Unavailable".
      cardWidth: 704,
    }),
  },
  // Its terms allow non-commercial use without a question.
  alberta: {
    loadRows: () => import("../alberta.json"),
    box: { south: 48.9, north: 60, west: -120, east: -109.9 },
    getZone: () => "America/Edmonton",
    source: {
      name: "511 Alberta, Government of Alberta",
      shortName: "511 Alberta",
      link: "https://511.alberta.ca/",
      license: "terms of the source",
      licenseLink: "https://511.alberta.ca/about/about",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://511.alberta.ca/map/Cctv/${id}`),
      // "No live camera feed at this time".
      cardWidth: 540,
    }),
  },
  calgary: {
    loadRows: () => import("../calgary.json"),
    box: { south: 50.8, north: 51.3, west: -114.4, east: -113.8 },
    getZone: () => "America/Edmonton",
    source: {
      name: "City of Calgary. Contains information licensed under the Open Government Licence – City of Calgary",
      link: "https://data.calgary.ca/d/k7p9-kppz",
      license: "OGL - City of Calgary",
      licenseLink: "https://data.calgary.ca/d/u45n-7awa",
    },
    getPictures: (id) => getOnePicture(`https://trafficcam.calgary.ca/loc${id}.jpg`),
  },
  // Manitoba writes no license.
  manitoba: {
    loadRows: () => import("../manitoba.json"),
    box: { south: 48.9, north: 60, west: -102.1, east: -94.9 },
    getZone: () => "America/Winnipeg",
    source: {
      name: "Manitoba 511, Government of Manitoba",
      shortName: "Manitoba 511",
      link: "https://www.manitoba511.ca/",
      license: "terms of the source",
      licenseLink: "https://www.manitoba511.ca/about/about",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://www.manitoba511.ca/map/Cctv/${id}`),
      // "No live camera feed at this time".
      cardWidth: 540,
    }),
  },
  ontario: {
    loadRows: () => import("../ontario.json"),
    box: { south: 41.9, north: 51.5, west: -95.2, east: -74.3 },
    getZone: getZoneOfOntario,
    source: {
      name: "Ontario 511. Contains information licensed under the Open Government Licence – Ontario",
      shortName: "Ontario 511",
      link: "https://511on.ca/",
      license: "OGL - Ontario",
      licenseLink: "https://www.ontario.ca/page/open-government-licence-ontario",
    },
    getPictures: (id) => getOnePicture(`https://511on.ca/map/Cctv/${id}`),
  },
  toronto: {
    loadRows: () => import("../toronto.json"),
    box: { south: 43.5, north: 43.9, west: -79.7, east: -79.1 },
    getZone: () => "America/Toronto",
    source: {
      name: "City of Toronto. Contains information licensed under the Open Government Licence – Toronto",
      link: "https://open.toronto.ca/dataset/traffic-cameras/",
      license: "OGL - Toronto",
      licenseLink: "https://open.toronto.ca/open-data-licence/",
    },
    getPictures: (id) => ({
      ...getOnePicture(
        `https://opendata.toronto.ca/transportation/tmc/rescucameraimages/CameraImages/loc${id}.jpg`,
      ),
      cardWidth: 704,
    }),
  },
  "york-region": {
    loadRows: () => import("../york-region.json"),
    box: { south: 43.7, north: 44.4, west: -79.8, east: -79.1 },
    getZone: () => "America/Toronto",
    source: {
      name: "The Regional Municipality of York",
      shortName: "York Region",
      link: "https://www.arcgis.com/home/item.html?id=e24962903b8b4677aa939d7d356603fb",
      license: "York Region Open Data Licence",
      licenseLink: "https://www.arcgis.com/home/item.html?id=78cc02388af248c0b7a30eda6adfade0",
    },
    getPictures: (id) => getOnePicture(`https://ww5.yorkmaps.ca/webtrafficimages/loc${id}.jpg`),
  },
  // New Brunswick writes no license.
  "new-brunswick": {
    loadRows: () => import("../new-brunswick.json"),
    box: { south: 44.5, north: 48.1, west: -69.1, east: -63.7 },
    getZone: () => "America/Moncton",
    source: {
      name: "511 New Brunswick, Government of New Brunswick",
      shortName: "511 New Brunswick",
      link: "https://511.gnb.ca/",
      license: "terms of the source",
      licenseLink: "https://511.gnb.ca/about/about",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://511.gnb.ca/map/Cctv/${id}`),
      // A camera with a line through it.
      cardWidth: 320,
    }),
  },
  "nova-scotia": {
    loadRows: () => import("../nova-scotia.json"),
    // The Bay of Fundy cuts New Brunswick off.
    box: [
      { south: 43.3, north: 45.3, west: -66.3, east: -59.6 },
      { south: 45.2, north: 47.1, west: -64.5, east: -59.6 },
    ],
    getZone: () => "America/Halifax",
    source: {
      name: "Government of Nova Scotia, Crown copyright",
      link: "https://novascotia.ca/tran/cameras/",
      license: "free for non-commercial use",
      licenseLink: "https://novascotia.ca/copyright/",
    },
    getPictures: (id) => ({
      ...getOnePicture(
        `https://novascotia.ca/tran/webcam/secure/images/rwis_cam/${encodeURIComponent(id)}.jpg`,
      ),
      // The province forbids a change, so the picture shows whole, with its name, time and wind.
      isWhole: true,
      // A crossed-out camera.
      cardWidth: 200,
    }),
  },
  newfoundland: {
    loadRows: () => import("../newfoundland.json"),
    box: { south: 46.6, north: 53.7, west: -66.9, east: -52.6 },
    getZone: getZoneOfNewfoundland,
    source: {
      name: "Government of Newfoundland and Labrador. Contains information licensed under the Open Government Licence - Newfoundland and Labrador",
      link: "https://www.gov.nl.ca/ti/",
      license: "OGL - Newfoundland",
      licenseLink: "https://opendata.gov.nl.ca/public/opendata/page/?page-id=licence",
    },
    getPictures: (id) =>
      getOnePicture(`https://www.gov.nl.ca/ti/highway-cams/cameras/sites/${id}/current.jpg`),
  },
  saskatchewan: {
    loadRows: () => import("../saskatchewan.json"),
    box: { south: 48.9, north: 60.1, west: -110.1, east: -101.3 },
    getZone: () => "America/Regina",
    source: {
      name: "Government of Saskatchewan (Highway Hotline)",
      shortName: "Highway Hotline",
      link: "https://hotline.gov.sk.ca/",
      license: "terms of the source",
      licenseLink: "https://www.saskatchewan.ca/terms-of-use",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://hotline.gov.sk.ca/map/Cctv/${id}`),
      // "No live camera feed at this time".
      cardWidth: 540,
    }),
  },
  ottawa: {
    loadRows: () => import("../ottawa.json"),
    box: { south: 45, north: 45.6, west: -76.3, east: -75.3 },
    getZone: () => "America/Toronto",
    source: {
      name: "City of Ottawa",
      link: "https://traffic.ottawa.ca/",
      license: "terms of the source",
      licenseLink: "https://ottawa.ca/en/terms-and-conditions",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://traffic.ottawa.ca/camera?id=${id}`),
      // "Camera Video Unavailable".
      cardWidth: 704,
    }),
  },
};
