// The motorways of England and Wales, and the streets of the north-east of England and of Nottinghamshire. London and the councils stand in europe.js.
// What each part of a source means stands in ../roads.js.
import { getOnePicture } from "./pictures.js";

const getZone = () => "Europe/London";

const HOURS_OF_NOTTINGHAM = [
  { days: ["Mon", "Tue", "Wed", "Thu", "Fri"], from: 7, to: 18 },
  { days: ["Sat"], from: 7, to: 13 },
];

export const ROADS_OF_ENGLAND_AND_WALES = {
  // A camera that is down sends a notice, as large as a real picture.
  england: {
    loadRows: () => import("../england.json"),
    box: { south: 50.3, north: 55.1, west: -5.1, east: 1.4 },
    getZone,
    source: {
      name: "National Highways, © Crown copyright",
      shortName: "National Highways",
      link: "https://nationalhighways.co.uk/roads-and-travel/live-travel-updates/",
      license: "terms of the source",
      licenseLink:
        "https://nationalhighways.co.uk/about-us/our-responsibilities/terms-and-conditions/",
    },
    getPictures: (id) =>
      getOnePicture(
        `https://public.highwaystrafficcameras.co.uk/cctvpublicaccess/images/${id}.jpg`,
      ),
  },
  wales: {
    loadRows: () => import("../wales.json"),
    box: [
      { south: 51.4, north: 51.9, west: -4.1, east: -2.6 },
      { south: 53.1, north: 53.4, west: -4.7, east: -2.9 },
    ],
    getZone,
    source: {
      name: "Traffic Wales, Welsh Government, © Crown copyright",
      shortName: "Traffic Wales",
      link: "https://traffic.wales/",
      license: "terms of the source",
      licenseLink: "https://traffic.wales/terms-and-conditions",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://members.traffic.wales/cctvimages/${id}.jpg`),
      // "The camera you have selected is unavailable".
      cardWidth: 607,
    }),
  },
  "north-east-england": {
    loadRows: () => import("../north-east-england.json"),
    box: { south: 54.5, north: 55.8, west: -2.5, east: -1.1 },
    getZone,
    source: {
      name: "North East Urban Traffic Management and Control (NETRAVEL)",
      shortName: "NETRAVEL",
      link: "https://www.netraveldata.co.uk/",
      license: "Open Government Licence v3.0",
      licenseLink: "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/",
    },
    getPictures: (id) =>
      getOnePicture(`https://www.netraveldata.co.uk/api/v1/cctv/images/${id}.jpg`),
  },
  // Outside its hours each picture is a notice, "Image unavailable", as wide as a real one.
  nottinghamshire: {
    loadRows: () => import("../nottinghamshire.json"),
    box: { south: 52.8, north: 53.45, west: -1.35, east: -0.75 },
    getZone,
    source: {
      name: "Nottingham City Council, with Nottinghamshire County Council and National Highways",
      shortName: "Nottingham Travelwise",
      link: "https://www.nottinghamtravelwise.org.uk/",
      license: "Open Government Licence v3.0",
      licenseLink: "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://data.nottinghamtravelwise.org.uk/images${id}.jpg`),
      openHours: HOURS_OF_NOTTINGHAM,
    }),
  },
};
