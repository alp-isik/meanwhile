// Not roads: harbors, villages, beaches, squares and ski areas around the Baltic Sea and the North Sea, that a town, a harbor or a company
// shows to everybody. What each part of a source means stands in ../roads.js.
import { makeOwner, makeOwnerList } from "./owners.js";
import { getIpcamlivePicture, getOnePicture } from "./pictures.js";

const OWNERS = {
  // Denmark.
  juelsminde: makeOwner({
    name: "Juelsminde Havn og Marina",
    shortName: "Juelsminde Havn",
    link: "https://juelsmindehavn.dk/webcams.aspx",
    getView: (id) => getOnePicture(`https://juelsmindehavn.dk/kamera/${id}.jpg`),
  }),
  hou: makeOwner({
    name: "Hou Havn",
    link: "https://www.hou-havn.dk/webcams",
    getView: getIpcamlivePicture,
  }),
  danibo: makeOwner({
    name: "Danibo, Fanø",
    link: "https://www.danibo.dk/da/webcam/",
    getView: getIpcamlivePicture,
  }),
  udbyhoj: makeOwner({
    name: "Udbyhøj Lystbådehavn",
    link: "https://www.udbyhojlystbaadehavn.dk/webkamera/",
    getView: getIpcamlivePicture,
  }),
  // The Faroe Islands.
  "faroe-islands-live": makeOwner({
    name: "Faroe Islands Live",
    link: "https://www.faroeislandslive.com/",
    getView: getIpcamlivePicture,
  }),
  vedrid: makeOwner({
    name: "Vedrid.fo and Vørn, the fisheries inspection of the Faroe Islands",
    shortName: "Vedrid.fo",
    link: "https://vedrid.fo/",
    getView: (id) => getOnePicture(`https://vedrid.fo/Webcam/${id}.jpg`),
  }),
  // Svalbard. Each picture has a new address, and the list of the pictures of the station names the newest one, every 10 minutes.
  hornsund: makeOwner({
    name: "Polish Polar Station Hornsund, Institute of Geophysics PAS",
    shortName: "Polish Polar Station",
    link: "https://hornsund.igf.edu.pl/index.php/en/cameras-2/",
    getView: (id) => ({
      ...getOnePicture(
        `https://hornsund.igf.edu.pl/index.php/wp-json/wp/v2/media?search=${id}-&per_page=1&orderby=date&_fields=source_url`,
      ),
      isNamedInPage: true,
    }),
  }),
  // Norway.
  geilo: makeOwner({
    name: "SkiGeilo",
    link: "https://www.skigeilo.no/",
    getView: (id) => getOnePicture(`https://nettkamera.cid.no/${id}/current.jpg`),
  }),
  "geilo-slopes": makeOwner({
    name: "Geilo, over Infotec",
    link: "https://www.skigeilo.no/",
    getView: (id) => getOnePicture(`https://webcam.infotec.no/${id}.jpg`),
  }),
  hafjell: makeOwner({
    name: "Hafjell, over Norway Live",
    shortName: "Hafjell",
    link: "https://www.hafjell.no/",
    getView: (id) =>
      getOnePicture(
        `https://aws-cdn.norwaylive.tv/snapshots/ffbb7144-562d-4753-919f-52ebd0b72cbe/${id}.jpg`,
      ),
  }),
  kvitfjell: makeOwner({
    name: "Kvitfjell, over Norway Live",
    shortName: "Kvitfjell",
    link: "https://www.kvitfjell.no/",
    getView: (id) =>
      getOnePicture(
        `https://aws-cdn.norwaylive.tv/snapshots/b7c558b2-dcf2-4d38-8280-ee5afa0533b4/${id}.jpg`,
      ),
  }),
  // Its server refuses the question for its robots.txt.
  webbkameror: makeOwner({
    name: "SkiStar, over Webbkameror.se",
    shortName: "Webbkameror.se",
    link: "https://webcamcollections.com/countries/norway",
    getView: (id) => ({
      ...getOnePicture(`https://proxy-3.webbkameror.se/current/PtAAi7MzO4I/${id}.jpg`),
      isClosedToTools: true,
    }),
  }),
  // Finland. id: the name of the server, as each camera has its own.
  ruka: makeOwner({
    name: "Ruka Ski Resort",
    link: "https://www.ruka.fi/",
    getView: (id) => getOnePicture(`https://${id}.panocloud.webcam/panorama1.jpg`),
  }),
  pyha: makeOwner({
    name: "Pyhä Ski Resort",
    link: "https://pyha.fi/",
    getView: (id) => getOnePicture(`https://${id}.panocloud.webcam/panorama1.jpg`),
  }),
  // Latvia.
  "latvian-television": makeOwner({
    name: "Latvijas Televīzija",
    link: "https://www.lsm.lv/tiesraides-kameras/",
    getView: (id) => getOnePicture(`https://ltv.lsm.lv/webcams/image/${id}`),
  }),
  riga: makeOwner({
    name: "City of Riga, Digital Agency",
    shortName: "City of Riga",
    link: "https://webcam.riga.lv/",
    getView: (id) => getOnePicture(`https://webcam.riga.lv/webcam/${id}.jpg`),
  }),
  sigulda: makeOwner({
    name: "Siguldas sports",
    link: "https://www.siguldassports.lv/lv/siguldas_pilsetas_trase/kameras/",
    getView: (id) => getOnePicture(`https://www.siguldassports.lv/webcam_refresh.php?cam=${id}`),
  }),
  ventspils: makeOwner({
    name: "Piedzīvojumu parks, Ventspils",
    link: "https://www.lembergahute.lv/webkameras",
    getView: (id) => getOnePicture(`https://vstreams.ventspils.lv:8080/memfs/${id}.jpg`),
  }),
  cesis: makeOwner({
    name: "Cēsis",
    link: "https://eradio.lv/kameras/cesis1",
    getView: getIpcamlivePicture,
  }),
  zagarkalns: makeOwner({
    name: "Žagarkalns",
    link: "https://zagarkalns.lv/lv/kameras/",
    getView: getIpcamlivePicture,
  }),
  briezkalns: makeOwner({
    name: "Briežkalns",
    link: "https://briezkalns.lv/webcam/",
    getView: getIpcamlivePicture,
  }),
  milzkalns: makeOwner({
    name: "Milzkalns",
    link: "https://milzkalns.lv/webkamera/",
    getView: getIpcamlivePicture,
  }),
  gaizins: makeOwner({
    name: "Lielais Golgāts, Gaiziņkalns",
    shortName: "Lielais Golgāts",
    link: "https://www.ipcamlive.com/690fa57eb8d1b",
    getView: getIpcamlivePicture,
  }),
  riekstukalns: makeOwner({
    name: "Riekstukalns",
    link: "https://www.riekstukalns.lv/kameras",
    getView: getIpcamlivePicture,
  }),
  saulkrasti: makeOwner({
    name: "Saulkrasti",
    link: "https://eradio.lv/kameras/saulkrasti",
    getView: getIpcamlivePicture,
  }),
};

export const PLACES_OF_THE_NORTH = {
  "places-of-the-north": {
    loadRows: () => import("../places-of-the-north.json"),
    box: [
      { south: 55.4, north: 56.7, west: 8.3, east: 10.4 },
      { south: 61.3, north: 62.5, west: -7.8, east: -6.2 },
      { south: 60.4, north: 61.6, west: 8.1, east: 12.4 },
      { south: 66, north: 67.2, west: 27.1, east: 29.3 },
      { south: 56.6, north: 58.7, west: 21.4, east: 26.1 },
      { south: 76.9, north: 77.1, west: 15.4, east: 15.7 },
    ],
    ...makeOwnerList(OWNERS),
  },
};
