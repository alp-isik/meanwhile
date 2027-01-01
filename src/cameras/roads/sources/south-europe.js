// The road cameras of Spain with the Canary Islands, Andorra, Italy and Croatia.
// What each part of a source means stands in ../roads.js.
import { getOnePicture } from "./pictures.js";

export const ROADS_OF_SOUTH_EUROPE = {
  spain: {
    loadRows: () => import("../spain.json"),
    box: { south: 35.8, north: 43.8, west: -9.3, east: 4.4 },
    getZone: () => "Europe/Madrid",
    source: {
      name: "Dirección General de Tráfico (DGT), Spain",
      shortName: "DGT, Spain",
      link: "https://nap.dgt.es/dataset/camaras-dgt",
      license: "CC BY",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://etraffic.dgt.es/camarasEtraffic/${id}.jpg`),
      cardWidth: 639,
    }),
  },
  andorra: {
    loadRows: () => import("../andorra.json"),
    box: { south: 42.4, north: 42.7, west: 1.4, east: 1.8 },
    getZone: () => "Europe/Andorra",
    source: {
      name: "Mobilitat, Govern d'Andorra",
      link: "https://www.mobilitat.ad/",
      license: "terms of the source",
      licenseLink: "https://www.govern.ad/ca/avis-legal",
    },
    // Each one is a short film of its last pictures.
    getPictures: (id) => getOnePicture(`https://imgs.mobilitat.ad/prod/${id}.gif`),
  },
  malaga: {
    loadRows: () => import("../malaga.json"),
    box: { south: 36.6, north: 36.8, west: -4.6, east: -4.3 },
    getZone: () => "Europe/Madrid",
    source: {
      name: "Ayuntamiento de Málaga",
      link: "https://datosabiertos.malaga.eu/dataset/camaras-de-trafico",
      license: "CC BY-SA 4.0",
      licenseLink: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
    getPictures: (id) =>
      getOnePicture(
        `https://ctraficomovilidad.malaga.eu/recursos/movilidad/camaras_trafico/${id}.jpg`,
      ),
  },
  biscay: {
    loadRows: () => import("../biscay.json"),
    box: { south: 43.1, north: 43.5, west: -3.2, east: -2.4 },
    getZone: () => "Europe/Madrid",
    source: {
      name: "Provincial Council of Biscay, from Open Data Euskadi",
      link: "https://opendata.euskadi.eus/catalogo/-/camaras-de-trafico-de-las-administraciones-publicas-de-euskadi/",
      license: "CC BY 4.0",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://www.bizkaimove.eus/camaras/cam${id}.jpg`),
      // A black picture.
      cardWidth: 350,
    }),
  },
  vitoria: {
    loadRows: () => import("../vitoria.json"),
    box: { south: 42.8, north: 42.9, west: -2.8, east: -2.6 },
    getZone: () => "Europe/Madrid",
    source: {
      name: "Ayuntamiento de Vitoria-Gasteiz",
      link: "https://www.vitoria-gasteiz.org/j34-01w/catalogo/portada?idioma=es",
      license: "CC BY 4.0",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    getPictures: (id) =>
      getOnePicture(`https://www.vitoria-gasteiz.org/c11-01w/cameras?action=get&id=${id}`),
  },
  vigo: {
    loadRows: () => import("../vigo.json"),
    box: { south: 42.1, north: 42.3, west: -8.8, east: -8.6 },
    getZone: () => "Europe/Madrid",
    // The words that the city asks for. It forbids a change, so the picture shows whole, with its time.
    source: {
      name: "Fuente de los datos: Ayuntamiento de Vigo",
      link: "https://datos2.vigo.org",
      license: "ODC-By 1.0",
      licenseLink: "https://opendatacommons.org/licenses/by/1-0/",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://camaras.vigo.org/webcam/camv2.php?id=${id}`),
      isWhole: true,
      cardWidth: 352,
    }),
  },
  catalonia: {
    loadRows: () => import("../catalonia.json"),
    box: { south: 41.2, north: 41.7, west: 0.4, east: 2.4 },
    getZone: () => "Europe/Madrid",
    // The words that the licence asks for. It also asks for the time of the picture, and forbids a change: it stands in the picture, so
    // the picture shows whole.
    source: {
      name: "Generalitat de Catalunya. Departament d'Interior i Seguretat Pública",
      link: "https://analisi.transparenciacatalunya.cat/d/3tzz-6b9y",
      license: "Open licence of Catalonia",
      licenseLink:
        "https://web.gencat.cat/ca/generalitat/dades-indicadors/dades-obertes/llicencies",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://mct.gencat.cat/mct2bo/RenderService?sctidcam=${id}.gif`),
      isWhole: true,
      cardWidth: 275,
    }),
  },
  "catalan-pyrenees": {
    loadRows: () => import("../catalan-pyrenees.json"),
    box: { south: 42.3, north: 42.6, west: 1, east: 2 },
    getZone: () => "Europe/Madrid",
    source: {
      name: "Ferrocarrils de la Generalitat de Catalunya (FGC)",
      link: "https://dadesobertes.fgc.cat/explore/dataset/webcams-actives-tim/",
      license: "CC BY 4.0",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    getPictures: (id) => getOnePicture(`https://media.turismefgc.cat/${id}.jpg`),
  },
  tenerife: {
    loadRows: () => import("../tenerife.json"),
    box: { south: 27.9, north: 28.7, west: -17, east: -16.1 },
    getZone: () => "Atlantic/Canary",
    source: {
      name: "Cabildo de Tenerife",
      link: "https://cic.tenerife.es/web3/index.html",
      license: "CC0",
      licenseLink: "https://www.tenerife.es/portalcabtfe/es/aviso-legal",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://cic.tenerife.es/e-Traffic3/data/camara-${id}.jpg`),
      // "No Video".
      cardWidth: 360,
    }),
  },
  brenner: {
    loadRows: () => import("../brenner.json"),
    box: { south: 44.6, north: 47.1, west: 10.7, east: 11.6 },
    getZone: () => "Europe/Rome",
    source: {
      name: "Autostrada del Brennero, from the Open Data Hub",
      link: "https://opendatahub.com/",
      license: "CC0",
      licenseLink: "https://creativecommons.org/publicdomain/zero/1.0/",
    },
    getPictures: (id) => getOnePicture(`https://www.autobrennero.it/WebCamImg/${id}.jpg`),
  },
  "venetian-motorways": {
    loadRows: () => import("../venetian-motorways.json"),
    box: { south: 45.35, north: 45.65, west: 11.8, east: 12.4 },
    getZone: () => "Europe/Rome",
    source: {
      name: "CAV, Concessioni Autostradali Venete",
      link: "https://www.cavspa.it/it/infotraffico/webcam/elenco",
      license: "terms of the source",
      licenseLink: "https://www.cavspa.it/",
    },
    // The mark of the company and the time stay.
    getPictures: (id) =>
      getOnePicture(`https://assets.cavspa.it/webcam/webcam${id}/image00001.jpg`),
  },
  // Its server refuses scripts, so only the browser of a visitor asks for its pictures.
  "italian-motorways": {
    loadRows: () => import("../italian-motorways.json"),
    box: [
      { south: 44, north: 46.55, west: 6.9, east: 13.65 },
      { south: 40.5, north: 44, west: 10, east: 17.1 },
    ],
    getZone: () => "Europe/Rome",
    source: {
      name: "Autostrade per l'Italia",
      link: "https://www.autostrade.it/",
      license: "terms of the source",
      licenseLink: "https://www.autostrade.it/",
    },
    // The mark of the company, the name of the place and the time stay.
    getPictures: (id) => ({
      ...getOnePicture(`https://video.autostrade.it/video-frames/${id}.jpg`),
      isWhole: true,
      isClosedToTools: true,
    }),
  },
  vedetta: {
    loadRows: () => import("../vedetta.json"),
    box: [
      { south: 43.5, north: 46.6, west: 7.3, east: 13.9 },
      { south: 36.7, north: 43.5, west: 8, east: 18.2 },
    ],
    getZone: () => "Europe/Rome",
    source: {
      name: "Vedetta.org",
      link: "https://vedetta.org/",
      license: "terms of the source",
      licenseLink: "https://vedetta.org/",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://vedetta.org/image-client/${id}/image.jpg`),
      isWhole: true,
    }),
  },
  friuli: {
    loadRows: () => import("../friuli.json"),
    box: { south: 45.7, north: 46.6, west: 12.4, east: 13.8 },
    getZone: () => "Europe/Rome",
    source: {
      name: "Protezione civile FVG, from ARPA FVG - OSMER",
      link: "https://www.meteo.fvg.it/webcam.php",
      license: "CC BY 4.0",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    // The name of the place, the time and the mark of the owner stay.
    getPictures: (id) => getOnePicture(`https://www.meteo.fvg.it/webcam/img/last/${id}.jpg`),
  },
  veneto: {
    loadRows: () => import("../veneto.json"),
    box: { south: 45.1, north: 46.7, west: 10.9, east: 12.7 },
    getZone: () => "Europe/Rome",
    source: {
      name: "ARPAV, http://www.arpa.veneto.it/",
      shortName: "ARPAV",
      link: "https://www.arpa.veneto.it/dati-ambientali/dati-in-diretta/radar/webcam",
      license: "CC BY 4.0",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    // They show whole, with the white corner that holds the name of the place and the time: a cut would go through its words.
    getPictures: (id) => ({
      ...getOnePicture(`https://www.arpa.veneto.it/risorse/data-bollettini/meteo/webcam/${id}.jpg`),
      isWhole: true,
    }),
  },
  trentino: {
    loadRows: () => import("../trentino.json"),
    box: { south: 45.7, north: 46.6, west: 10.4, east: 11.5 },
    getZone: () => "Europe/Rome",
    source: {
      name: "Provincia autonoma di Trento, Servizio geologico",
      shortName: "Provincia di Trento",
      link: "https://www.provincia.tn.it/News/Approfondimenti/Webcam-delle-stazioni-di-monitoraggio-sismico",
      license: "CC BY 4.0",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    // The name of the place and the time stay.
    getPictures: (id) => getOnePicture(`https://pctrento.it/PORTALE/webcam/${id}.jpg`),
  },
  livigno: {
    loadRows: () => import("../livigno.json"),
    box: { south: 46.4, north: 46.7, west: 10, east: 10.3 },
    getZone: () => "Europe/Rome",
    source: {
      name: "Comune di Livigno",
      link: "https://www.comune.livigno.so.it/",
      license: "CC BY 4.0",
      licenseLink: "https://www.comune.livigno.so.it/it/legal_notices",
    },
    getPictures: (id) => getOnePicture(`https://www.comune.livigno.so.it/s3/3608/public/${id}.jpg`),
  },
  // Not roads: Etna, Stromboli and Vulcano, from the volcano observatory in Catania.
  "sicilian-volcanoes": {
    loadRows: () => import("../sicilian-volcanoes.json"),
    box: [
      { south: 37.4, north: 37.9, west: 14.9, east: 15.3 },
      { south: 38.4, north: 38.9, west: 14.9, east: 15.3 },
    ],
    getZone: () => "Europe/Rome",
    source: {
      name: "INGV, Osservatorio Etneo, Catania",
      shortName: "INGV, Catania",
      link: "https://www.ct.ingv.it/",
      license: "CC BY 4.0",
      licenseLink: "https://www.ingv.it/it/note-legali",
    },
    // Each address has the day, the hour, and the count of the picture since midnight. They show whole: the line at the bottom has the
    // mark of the owner and the time.
    getPictures: (id) => ({
      ...getOnePicture(`https://www.ct.ingv.it/dati/webcams/${id}/{day}/{hour}00/${id}{count}.jpg`),
      clock: { everyMinutes: 3, atMinute: 0 },
      everyMinutes: { day: 3, night: 3 },
      isWhole: true,
    }),
  },
  // The motorways, borders, ferries and bridges of Croatia, shown by its car club for the road companies.
  "croatian-roads": {
    loadRows: () => import("../croatian-roads.json"),
    box: { south: 42.3, north: 46.6, west: 13.4, east: 19.5 },
    getZone: () => "Europe/Zagreb",
    source: {
      name: "HAK, Hrvatski autoklub",
      link: "https://www.hak.hr/info/kamere/",
      license: "terms of the source",
      licenseLink: "https://www.hak.hr/info/kamere/",
    },
    getPictures: (id) => getOnePicture(`https://www.hak.hr/info/kamere/${id}.jpg`),
  },
  croatia: {
    loadRows: () => import("../croatia.json"),
    box: { south: 43.4, north: 45.9, west: 15.9, east: 16.6 },
    getZone: () => "Europe/Zagreb",
    source: {
      name: "Izvor: DHMZ, the Croatian Meteorological and Hydrological Service",
      link: "https://meteo.hr/podaci.php?section=podaci_vrijeme&param=webkam",
      license: "free use with the source",
      licenseLink: "https://meteo.hr/o_nama.php?section=naslovnica&param=uvjeti",
    },
    // The line at the bottom has the time and the weather.
    getPictures: (id) => getOnePicture(`https://vrijeme.hr/${id}.jpg`),
  },
};
