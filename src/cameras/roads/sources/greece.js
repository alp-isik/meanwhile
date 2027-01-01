// Harbors, beaches, villages, cities and ski centers of Greece, from the weather clubs that hang cameras there. What each part of a source
// means stands in ../roads.js.
import { makeOwner, makeOwnerList } from "./owners.js";
import { getIpcamlivePicture, getOnePicture } from "./pictures.js";

const OWNERS = {
  metar: makeOwner({
    name: "metar.gr",
    link: "https://metar.gr/",
    getView: (id) => getOnePicture(`https://metar.gr/cam/${id}.jpg`),
  }),
  // A new picture every 15 minutes. The video next to it refuses other websites.
  meteocam: makeOwner({
    name: "Meteocam",
    link: "https://www.meteocam.gr/",
    getView: (id) => getOnePicture(`https://pluto13.cybex.gr/appl/meteocam/frame/${id}.jpg`),
  }),
  meteohellas: makeOwner({
    name: "Meteohellas",
    link: "https://meteohellas-weathercams.gr/",
    getView: (id) => getOnePicture(`https://meteohellas-weathercams.gr/cam/${id}/index.php`),
  }),
  kalamata: makeOwner({
    name: "Weather station of Kalamata, Meteoclub",
    shortName: "Meteoclub Kalamata",
    link: "https://kalamata.meteoclub.gr/",
    getView: (id) => getOnePicture(`https://kalamata.meteoclub.gr/webcam/${id}.jpg`),
  }),
  messinia: makeOwner({
    name: "Weather Messinia",
    link: "https://weather-messinia.gr/",
    getView: (id) => getOnePicture(`https://weather-messinia.gr/cams/${id}.jpg`),
  }),
  nikaia: makeOwner({
    name: "Weather station of Nikaia, Meteoclub",
    shortName: "Meteoclub Nikaia",
    link: "https://nikaia-davis.meteoclub.gr/",
    getView: (id) => getOnePicture(`https://nikaia-davis.meteoclub.gr/${id}.jpg`),
  }),
  // A new picture every few minutes, 480 pixels wide.
  trikala: makeOwner({
    name: "Trikalaweb and meteolive.gr",
    shortName: "Trikalaweb",
    link: "https://livecam.trikalaweb.com/",
    getView: (id) => getOnePicture(`https://livecam.trikalaweb.com/assets/snapshots/${id}.jpg`),
  }),
  elaticam: makeOwner({
    name: "meteolive.gr and Northellas.eyes",
    shortName: "meteolive.gr",
    link: "https://www.meteolive.gr/",
    getView: (id) => getOnePicture(`https://cams.elaticam.com/output/${id}/webcamimage.jpg`),
  }),
  evmenia: makeOwner({
    name: "Evmenia, Oia",
    shortName: "Evmenia",
    link: "https://www.evmenia.gr/livewebcam/",
    getView: getIpcamlivePicture,
  }),
  // The five other cameras of the motorway have their picture switched off, and only a player of ipcamlive.com.
  "attiki-odos": makeOwner({
    name: "Nea Attiki Odos",
    link: "https://www.naodos.gr/live-streaming/",
    getView: getIpcamlivePicture,
  }),
  melissi: makeOwner({
    name: "Camping Melissi, Sykia",
    shortName: "Camping Melissi",
    link: "https://camping-melissi.gr/",
    getView: (id) => getOnePicture(`https://camping-melissi.gr/images/melissicam/snap/${id}.jpg`),
  }),
};

export const GREECE = {
  "views-of-greece": {
    loadRows: () => import("../views-of-greece.json"),
    box: { south: 34.7, north: 41.8, west: 19.3, east: 28.3 },
    ...makeOwnerList(OWNERS),
  },
};
