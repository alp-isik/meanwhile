// The cameras of Medellín, and of single owners from Nicaragua and Trinidad to the Falkland Islands.
// What each part of a source means stands in ../roads.js.
import { makeOwner, makeOwnerList } from "./owners.js";
import { getIpcamlivePicture, getOnePicture, getOnlyVideo } from "./pictures.js";

const PICTURES = {
  // The volcanoes.
  ineter: makeOwner({
    name: "INETER, Nicaragua",
    link: "https://www.ineter.gob.ni/",
    getView: (id) => getOnePicture(`https://webserver2.ineter.gob.ni/webcam/${id}/image.jpg`),
  }),
  "caracas-airport": makeOwner({
    name: "Aeropuerto Caracas, Venezuela",
    link: "https://www.aeropuertocaracas.net/",
    getView: (id) => getOnePicture(`https://www.aeropuertocaracas.net/weather/${id}.jpg`),
  }),
  "aeroclub-guatemala": makeOwner({
    name: "Aeroclub de Guatemala",
    link: "https://www.aeroclubguatemala.com/",
    getView: (id) => getOnePicture(`https://www.aeroclubguatemala.com/ftpcamaras/${id}.jpg`),
  }),
  // The number holds the part of its server too, such as "010/ptz_ijui". The ones in "ftp" stand in another folder.
  daer: makeOwner({
    name: "DAER, the road office of Rio Grande do Sul, Brazil",
    shortName: "DAER",
    link: "https://www.daer.rs.gov.br/cameras-de-monitoramento",
    getView(id) {
      const [part, camera] = id.split("/");
      if (part === "ftp") {
        return getOnePicture(`https://daer.kopp.com.br/ftp/imagem.php?id=${camera}`);
      }
      return getOnePicture(
        `https://daer.kopp.com.br/sistrak-base-${part}/rs/importacao/camera-importador-operacao-registro/codigo-camera/${camera}`,
      );
    },
  }),
  catedral: makeOwner({
    name: "Cerro Catedral, Argentina, over Varitech",
    shortName: "Cerro Catedral",
    link: "https://varitech.ar/",
    getView: (id) => getOnePicture(`https://varitech.ar/cameras/${id}/latest.jpg`),
  }),
  "nevados-de-chillan": makeOwner({
    name: "Nevados de Chillán, Chile",
    shortName: "Nevados de Chillán",
    link: "https://www.nevadosdechillan.com/camaras",
    getView: getIpcamlivePicture,
  }),
  stanley: makeOwner({
    name: "Sure, Falkland Islands",
    link: "https://webcams.sure.co.fk/",
    getView: (id) => getOnePicture(`https://webcams.sure.co.fk/images/${id}.jpg`),
  }),
};

const DUTRA_ON_SECOND_SERVER = new Set([
  "e324b6a41320417c9e63b06835fd3a5f",
  "4e01de7aff184385a6a4cff8524c742f",
]);

const VIDEOS = {
  trinidad: makeOwner({
    name: "CSN, for the roads and beaches of Trinidad and Tobago",
    shortName: "CSN",
    link: "https://www.traffictt.com/camera/",
    getView: (id) => getOnlyVideo(`https://cams1.csn-tt.com:31333/live/${id}.stream/playlist.m3u8`),
  }),
  "villa-gesell": makeOwner({
    name: "Villa Gesell, Argentina",
    link: "https://www.gesell.gob.ar/",
    getView: (id) => getOnlyVideo(`https://${id}.gesell.com.ar/playlist.m3u8`),
  }),
  neuquen: makeOwner({
    name: "Municipalidad de Neuquén, Argentina",
    shortName: "Neuquén",
    link: "https://camaras.neuquencapital.gov.ar/",
    getView: (id) => getOnlyVideo(`https://camaras.neuquencapital.gov.ar/live/${id}.m3u8`),
  }),
  mendoza: makeOwner({
    name: "Ciudad de Mendoza, Argentina",
    shortName: "Mendoza",
    link: "https://camarasmunicapital.ciudaddemendoza.gov.ar/",
    getView: (id) =>
      getOnlyVideo(`https://camarasmunicapital.ciudaddemendoza.gov.ar/memfs/${id}.m3u8`),
  }),
  tandil: makeOwner({
    name: "Municipio de Tandil, Argentina",
    shortName: "Tandil",
    link: "https://www.tandil.gov.ar/camara-vivo",
    getView: (id) => getOnlyVideo(`https://www.tandil.gov.ar/camera/stream/${id}.m3u8`),
  }),
  "monte-hermoso": makeOwner({
    name: "Montevisión, Monte Hermoso, Argentina",
    shortName: "Montevisión",
    link: "https://www.noticiasmontehermoso.com.ar/camara-de-monte-hermoso-en-vivo/",
    getView: (id) => getOnlyVideo(`https://encoder-1b.montevision.com.ar/live/${id}.m3u8`),
  }),
  // The number holds the server, the camera and the kind of stream, such as "5ffab78b24f94-ipcam10-stream".
  "cameras-do-tempo": makeOwner({
    name: "Câmeras do Tempo, Brazil",
    shortName: "Câmeras do Tempo",
    link: "https://camerasdotempo.com.br/",
    getView(id) {
      const [server, camera, kind] = id.split("-");
      return getOnlyVideo(
        `https://${server}.streamlock.net/${camera}/${camera}.${kind}/playlist.m3u8`,
      );
    },
  }),
  // The page of the motorway names the videos, and the robots.txt of their servers closes them to tools.
  dutra: makeOwner({
    name: "Motiva RioSP, the motorway from São Paulo to Rio de Janeiro",
    shortName: "Motiva RioSP",
    link: "https://rodovias.motiva.com.br/riosp/cameras-ao-vivo/",
    getView(id) {
      const server = DUTRA_ON_SECOND_SERVER.has(id) ? "dlziwpy8wmigq" : "d3b8201cy0qzzb";
      return {
        ...getOnlyVideo(`https://${server}.cloudfront.net/out/v1/${id}/CMAF_HLS/index.m3u8`),
        isClosedToTools: true,
      };
    },
  }),
};

export const CAMERAS_OF_LATIN_AMERICA = {
  // Not roads: the rivers and brooks around the city, and its sky.
  medellin: {
    loadRows: () => import("../medellin.json"),
    box: { south: 6, north: 6.5, west: -75.75, east: -75.35 },
    getZone: () => "America/Bogota",
    source: {
      name: "SIATA, the weather and river watch of Medellín, Colombia",
      shortName: "SIATA, Medellín",
      link: "https://siata.gov.co/",
      license: "terms of the source",
      licenseLink: "https://siata.gov.co/",
    },
    getPictures: (id) => getOnePicture(`https://siata.gov.co/ultimasFotosCamaras/${id}.jpg`),
  },
  "latin-america": {
    loadRows: () => import("../latin-america.json"),
    box: [
      // Nicaragua, Guatemala, Caracas, Rio Grande do Sul, Bariloche, Chillán and Stanley.
      { south: 11.3, north: 12.9, west: -87.2, east: -85.4 },
      { south: 14.4, north: 15.6, west: -91.8, east: -90.2 },
      { south: 10.2, north: 10.7, west: -67.1, east: -66.7 },
      { south: -30.3, north: -27.4, west: -54.2, east: -49.9 },
      { south: -41.3, north: -41, west: -71.6, east: -71.3 },
      { south: -37, north: -36.8, west: -71.5, east: -71.3 },
      { south: -51.8, north: -51.6, west: -58, east: -57.7 },
    ],
    ...makeOwnerList(PICTURES),
  },
  "videos-of-latin-america": {
    loadRows: () => import("../videos-of-latin-america.json"),
    box: [
      // Trinidad and Tobago, Villa Gesell, Neuquén, Mendoza, Tandil, Monte Hermoso, and São Paulo to Rio de Janeiro.
      { south: 10, north: 11.4, west: -61.9, east: -60.5 },
      { south: -37.4, north: -37.2, west: -57.1, east: -56.9 },
      { south: -39.1, north: -38.8, west: -68.2, east: -67.9 },
      { south: -33, north: -32.8, west: -68.95, east: -68.75 },
      { south: -37.45, north: -37.25, west: -59.25, east: -59 },
      { south: -39.05, north: -38.9, west: -61.4, east: -61.2 },
      { south: -24, north: -22.4, west: -47.8, east: -43.6 },
    ],
    hasOnlyVideos: true,
    ...makeOwnerList(VIDEOS),
  },
};
