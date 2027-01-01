// Not roads: skylines, harbors, beaches, ski slopes and market squares that a town, a company or a club shows to everybody. Each list
// has the cameras of many owners. What each part of a source means stands in ../roads.js.
import { getVolcanoPictures } from "../../world/sources.js";
import { makeOwner, makeOwnerList } from "./owners.js";
import { getOnePicture } from "./pictures.js";

const AMERICA = {
  // The TV stations and hotels that hang their cameras here also get a video, but its address is signed and ends after a while.
  wetmet: makeOwner({
    name: "WetMet, now WMVision",
    shortName: "WetMet",
    link: "https://www.wmvision.com/",
    getView: (id) =>
      getOnePicture(
        `https://api.wetmet.net/widgets/image/frame.php?uid=${id}&type=image&format=image.jpg`,
      ),
  }),
  "ski-utah": makeOwner({
    name: "Ski Utah and its ski resorts",
    shortName: "Ski Utah",
    link: "https://www.skiutah.com/",
    getView: (id) => getOnePicture(`https://www.skiutah.com/files/blob/webcam/${id}`),
  }),
  "usgs-coast": {
    source: {
      name: "U.S. Geological Survey, CoastCams",
      shortName: "USGS CoastCams",
      link: "https://www.usgs.gov/programs/cmhrp/science/usgs-coastcams",
      license: "public domain",
      licenseLink:
        "https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits",
    },
    // id: its beach and its picture, such as "sunset/c1_snap".
    getView(id) {
      const [beach, picture] = id.split("/");
      return getOnePicture(
        `https://cmgp-coastcam.s3.us-west-2.amazonaws.com/cameras/${beach}/latest/${picture}.jpg`,
      );
    },
  },
  mcdonald: makeOwner({
    name: "McDonald Observatory, University of Texas at Austin",
    shortName: "McDonald Observatory",
    link: "https://mcdonaldobservatory.org/live-cameras/",
    getView: (id) =>
      getOnePicture(`https://live.neos360.com/MCD/VisitorCenter/img/latest/${id}.jpg`),
  }),
};

const WEST = {
  "hawaii-volcanoes": {
    source: {
      name: "U.S. Geological Survey, Hawaiian Volcano Observatory",
      shortName: "USGS, Hawaii",
      link: "https://www.usgs.gov/observatories/hvo",
      license: "public domain",
      licenseLink:
        "https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits",
    },
    getView: (id) => getOnePicture(`https://volcanoes.usgs.gov/cams/${id}/images/M.jpg`),
  },
  hakai: makeOwner({
    name: "Hakai Institute",
    link: "https://hakai.org/",
    getView: (id) => getOnePicture(`https://hecate.hakai.org/webcams/images/${id}/current.jpg`),
  }),
  "canadian-coast-guard": makeOwner({
    name: "Canadian Coast Guard",
    link: "https://e-nav.ccg-gcc.gc.ca/",
    getView: (id) => getOnePicture(`https://e-nav.ccg-gcc.gc.ca/nvss-svsn/sequences/${id}.jpg`),
  }),
  // Other owners in the list of the volcano watch.
  "mount-hood-meadows": makeOwner({
    name: "Mount Hood Meadows, over the U.S. Geological Survey",
    shortName: "Mount Hood Meadows",
    link: "https://www.skihood.com/",
    getView: getVolcanoPictures,
  }),
  timberline: makeOwner({
    name: "Timberline Lodge, over the U.S. Geological Survey",
    shortName: "Timberline Lodge",
    link: "https://www.timberlinelodge.com/",
    getView: getVolcanoPictures,
  }),
  snowcrest: makeOwner({
    name: "SnowCrest, over the U.S. Geological Survey",
    shortName: "SnowCrest",
    link: "https://sc.snowcrest.net/",
    getView: getVolcanoPictures,
  }),
  "crystal-mountain": makeOwner({
    name: "Crystal Mountain Resort, over the U.S. Geological Survey",
    shortName: "Crystal Mountain",
    link: "https://crystalmountainresort.roundshot.com/summit/",
    getView: getVolcanoPictures,
  }),
  rainier: makeOwner({
    name: "National Park Service, over the U.S. Geological Survey",
    shortName: "National Park Service",
    link: "https://www.nps.gov/mora/",
    getView: getVolcanoPictures,
  }),
  faa: makeOwner({
    name: "Federal Aviation Administration, over the U.S. Geological Survey",
    shortName: "FAA",
    link: "https://weathercams.faa.gov/",
    getView: getVolcanoPictures,
  }),
  "yosemite-conservancy": makeOwner({
    name: "Yosemite Conservancy",
    link: "https://yosemite.org/webcams/",
    getView: (id) => getOnePicture(`https://pixelcaster.com/yosemite/webcams/${id}.jpg`),
  }),
  "glacier-conservancy": makeOwner({
    name: "Glacier National Park Conservancy",
    shortName: "Glacier Conservancy",
    link: "https://glacier.org/webcams/",
    getView: (id) => getOnePicture(`https://glacier.org/webcam/${id}.jpg`),
  }),
  eaglecrest: makeOwner({
    name: "Eaglecrest Ski Area, City and Borough of Juneau",
    shortName: "Eaglecrest",
    link: "https://skieaglecrest.com/",
    getView: (id) => getOnePicture(`https://eaglecams.ci.juneau.ak.us/${id}.jpeg`),
  }),
  "webcams-de-mexico": makeOwner({
    name: "Webcams de México",
    link: "https://webcamsdemexico.com/",
    getView: (id) => getOnePicture(`https://webcamsdemexico.net/${id}/live.jpg`),
  }),
  silverstar: makeOwner({
    name: "SilverStar Mountain Resort",
    shortName: "SilverStar",
    link: "https://www.skisilverstar.com/",
    getView: (id) => getOnePicture(`https://silverstar.panocloud.webcam/${id}.jpg`),
  }),
  "mckinley-beach": makeOwner({
    name: "McKinley Beach, Kelowna",
    shortName: "McKinley Beach",
    link: "https://mckinleybeach.ca/",
    getView: (id) => getOnePicture(`https://player.brownrice.com/snapshot/${id}`),
  }),
  "king-5": makeOwner({
    name: "KING 5, Seattle",
    shortName: "KING 5",
    link: "https://www.king5.com/",
    getView: (id) => getOnePicture(`https://cdn.tegna-media.com/king/weather/${id}.jpg`),
  }),
};

// Their robots.txt closes them to some tools, so ours do not ask them.
const closeToTools = (view) => ({ ...view, isClosedToTools: true });

const EUROPE = {
  rbb: makeOwner({
    name: "Rundfunk Berlin-Brandenburg (rbb)",
    shortName: "rbb",
    link: "https://www.rbb24.de/",
    getView: (id) => getOnePicture(`https://www.rbb24.de/include/webcam/${id}/hugesize_logo.jpg`),
  }),
  wdr: makeOwner({
    name: "Westdeutscher Rundfunk (WDR)",
    shortName: "WDR",
    link: "https://www.wdr.de/",
    getView: (id) =>
      closeToTools(
        getOnePicture(`https://www.wdr.de/themen/global/webcams/${id}/${id}_960_live.jpg`),
      ),
  }),
  mainhattan: makeOwner({
    name: "Mainhattan-Webcam",
    link: "https://www.mainhattan-webcam.de/",
    getView: (id) => getOnePicture(`https://www.mainhattan-webcam.de/live/${id}_1920.JPG`),
  }),
  "messe-frankfurt": makeOwner({
    name: "Messe Frankfurt",
    link: "https://www.messefrankfurt.com/",
    getView: (id) => getOnePicture(`https://www.messefrankfurt.com/webcam/${id}big.jpg`),
  }),
  goslar: makeOwner({
    name: "Town of Goslar",
    link: "https://www.goslar.de/",
    getView: (id) => getOnePicture(`https://webcams.goslar.de/${id}.jpg`),
  }),
  koethen: makeOwner({
    name: "Heiko Kaiser Hausverwaltung, Köthen",
    shortName: "Heiko Kaiser",
    link: "https://www.hkimmo.de/",
    getView: (id) => getOnePicture(`https://www.hkimmo.de/webcam/${id}.jpg`),
  }),
  "arthotel-bakker": makeOwner({
    name: "Arthotel Bakker, Borkum",
    shortName: "Arthotel Bakker",
    link: "https://www.arthotel-bakker.de/",
    getView: () => getOnePicture("https://www.arthotel-bakker.de/Webcam/image-hq.jpg"),
  }),
  borkum: makeOwner({
    name: "Nordseeheilbad Borkum",
    link: "https://www.borkum.de/webcams-auf-borkum/",
    getView: (id) => getOnePicture(`https://webcam.borkum.de/${id}.jpg`),
  }),
  coburg: makeOwner({
    name: "Airfield of Coburg",
    link: "https://www.vlp-coburg.de/",
    getView: () => getOnePicture("https://www.vlp-coburg.de/webcam/webcam-preview.jpg"),
  }),
  oberjoch: makeOwner({
    name: "Bergbahnen Hindelang-Oberjoch",
    link: "https://www.bergbahnen-hindelang-oberjoch.de/",
    getView: (id) =>
      getOnePicture(
        `https://www.bergbahnen-hindelang-oberjoch.de/wp-content/uploads/${id}/${id}.jpg`,
      ),
  }),
  tegel: makeOwner({
    name: "Tegeler Segel-Club, Berlin",
    shortName: "Tegeler Segel-Club",
    link: "https://www.tegeler-segel-club.de/",
    getView: (id) => getOnePicture(`https://www.tegeler-segel-club.de/webcam/${id}_webcam.jpg`),
  }),
  reutlingen: makeOwner({
    name: "Town of Reutlingen",
    link: "https://www.reutlingen.de/",
    getView: () => closeToTools(getOnePicture("https://www.reutlingen.de/tools/showImage.php5")),
  }),
  rostock: makeOwner({
    name: "Max Planck Institute for Demographic Research, Rostock",
    shortName: "Max Planck Institute",
    link: "https://www.demogr.mpg.de/en",
    getView: () => getOnePicture("https://www.demogr.mpg.de/images/webcam/Cam2Huge.jpg"),
  }),
  tuebingen: makeOwner({
    name: "Town of Tübingen",
    link: "https://www.tuebingen.de/",
    getView: (id) => getOnePicture(`https://www.tuebingen.de/camera/webcam_${id}.jpg`),
  }),
  warnemuende: makeOwner({
    name: "Leibniz Institute for Baltic Sea Research (IOW)",
    shortName: "IOW",
    link: "https://www.iow.de/webcam.html",
    getView: () => getOnePicture("https://www.io-warnemuende.de/files/xWebcam/iow-webcam730.jpg"),
  }),
  iama: makeOwner({
    name: "Iama pharmacy, Thessaloniki",
    shortName: "Iama",
    link: "https://www.iama.gr/",
    getView: () => getOnePicture("https://www.iama.gr/weather/image.jpg"),
  }),
  vyronas: makeOwner({
    name: "Weather station of Vyronas, Athens",
    shortName: "Meteo Vyronas",
    link: "https://meteovyronas.gr/",
    getView: () => getOnePicture("https://meteovyronas.gr/webcam.jpg"),
  }),
  stoupa: makeOwner({
    name: "Meteohellas",
    link: "https://meteohellas-weathercams.gr/",
    getView: () => getOnePicture("https://meteohellas-weathercams.gr/cam/stoupa/index.php"),
  }),
  borovets: makeOwner({
    name: "Borovets ski resort",
    link: "https://www.borovets-bg.com/",
    getView: (id) => getOnePicture(`https://media.borovets-bg.com/cams/channel?channel=${id}`),
  }),
  zlatograd: makeOwner({
    name: "Zlatograd.com",
    link: "https://zlatograd.com/",
    getView: () => getOnePicture("https://weather.zlatograd.com/img-live/live-center-full.png"),
  }),
  fulda: makeOwner({
    name: "Town of Fulda",
    link: "https://www.fulda.de/webcam",
    getView: (id) => getOnePicture(`https://www.fulda.de/${id}.jpg`),
  }),
  plauen: makeOwner({
    name: "Town of Plauen",
    link: "https://www.plauen.de/webcam",
    getView: (id) => getOnePicture(`https://media.plauen.de/webcam/${id}.jpg`),
  }),
  topr: makeOwner({
    name: "TOPR, the mountain rescue of the Tatras",
    shortName: "TOPR",
    link: "https://pogoda.topr.pl/",
    getView: (id) => getOnePicture(`https://pogoda.topr.pl/download/current/${id}.jpeg`),
  }),
  hirtshals: makeOwner({
    name: "Port of Hirtshals",
    link: "https://portofhirtshals.dk/da/aktuelt/webcams/",
    getView: (id) =>
      getOnePicture(`https://data.portofhirtshals.dk/webcam/webcam.aspx?imgno=${id}`),
  }),
  stranda: makeOwner({
    name: "Stranda Hamnevesen, the port of the Geirangerfjord",
    shortName: "Stranda Hamnevesen",
    link: "https://www.stranda-hamnevesen.no/geirangerfjord-webcam/",
    getView: (id) => getOnePicture(`https://tsftp.no/strandahamnevesen/${id}.jpg`),
  }),
};

// The Aosta Valley shows the cameras of all these owners on one page of its flood office.
const AOSTA_VALLEY = {
  "faure-ragani": makeOwner({
    name: "Faure Ragani",
    link: "https://www.faureragani.it/",
    getView: (id) => getOnePicture(`https://www.faureragani.it/webcam/foto/${id}.jpg`),
  }),
  "alpine-club": makeOwner({
    name: "Club Alpino Italiano, Rifugi Sentinella",
    shortName: "Club Alpino Italiano",
    link: "https://rifugisentinella.cai.cnr.it/",
    getView: (id) =>
      getOnePicture(`https://rifugisentinella.cai.cnr.it/wp-content/uploads/webcams/${id}.jpg`),
  }),
  meteoproject: makeOwner({
    name: "Meteoproject",
    link: "https://www.meteoproject.it/",
    getView: (id) =>
      getOnePicture(
        id === "morgex"
          ? "https://stazioni.meteoproject.it/webcam/morgex/morgex.jpg"
          : `https://www.meteoproject.it/ftp/webcam/${id}/${id}.jpg`,
      ),
  }),
  cervino: makeOwner({
    name: "Cervino Ski Paradise",
    link: "https://www.cervinia.it/",
    getView: (id) => getOnePicture(`https://cervinia-api.therocks.it/api/webcam/${id}.jpg`),
  }),
  monterosa: makeOwner({
    name: "Monterosa Ski",
    link: "https://www.visitmonterosa.com/",
    getView: (id) =>
      getOnePicture(`https://webcam.visitmonterosa.com/webcam.php?wid=${id}&ext=.jpg`),
  }),
  panoramica: makeOwner({
    name: "Panoramica.it",
    link: "https://live.panoramica.it/",
    getView: (id) => getOnePicture(`https://live.panoramica.it/out.php?camPerm=${id}`),
  }),
  chamois: makeOwner({
    name: "Comune di Chamois",
    link: "https://www.comune.chamois.ao.it/",
    getView: (id) =>
      getOnePicture(
        `https://www.comune.chamois.ao.it/it-it/immagine/imgurl-bfd9ffa94b4a8b106cfd184df7913f74?q=http%3a%2f%2fwww.comune.chamois.ao.it%2fwcam%2fwebcam_images%2f${id}.jpg`,
      ),
  }),
};

export const VIEWS_OF_MANY_OWNERS = {
  "american-views": {
    loadRows: () => import("../american-views.json"),
    box: [
      { south: 33.9, north: 34.1, west: -118.6, east: -117.5 },
      { south: 36.8, north: 37.9, west: -122.4, east: -121.8 },
      { south: 47.2, north: 47.5, west: -122.6, east: -122.2 },
      { south: 33.3, north: 35.3, west: -112.3, east: -111.3 },
      { south: 40.3, north: 42, west: -111.9, east: -111.4 },
      { south: 32.7, north: 32.9, west: -97.1, east: -96.7 },
      { south: 29.7, north: 29.8, west: -95.5, east: -95.3 },
      { south: 30.6, north: 30.7, west: -104.1, east: -104 },
      { south: 43, north: 45, west: -93.3, east: -87.8 },
      { south: 41.8, north: 43.2, west: -88, east: -87.6 },
      { south: 42.4, north: 42.6, west: -83.3, east: -82.8 },
      { south: 33.6, north: 34, west: -84.6, east: -84.2 },
      { south: 27.9, north: 29.3, west: -82.9, east: -80.5 },
      { south: 38.7, north: 40.8, west: -77.9, east: -73.9 },
      { south: 41.8, north: 41.9, west: -70, east: -69.9 },
    ],
    ...makeOwnerList(AMERICA),
  },
  // From Hawaii and Alaska to Mexico.
  "views-of-the-west": {
    loadRows: () => import("../views-of-the-west.json"),
    box: [
      { south: 19.3, north: 19.9, west: -155.9, east: -155.1 },
      { south: 58.2, north: 58.4, west: -134.6, east: -134.4 },
      { south: 47.6, north: 51.9, west: -128.3, east: -122.3 },
      { south: 49.9, north: 50.4, west: -119.5, east: -119 },
      { south: 18.9, north: 23.8, west: -103.7, east: -98.4 },
      { south: 37.5, north: 37.8, west: -119.8, east: -119.5 },
      { south: 41.3, north: 41.4, west: -122.4, east: -122.3 },
      { south: 45.3, north: 45.4, west: -121.8, east: -121.6 },
      { south: 46.7, north: 47, west: -121.8, east: -121.4 },
      { south: 61.1, north: 61.3, west: -150, east: -149.8 },
      { south: 48.4, north: 48.9, west: -114.1, east: -113.5 },
    ],
    ...makeOwnerList(WEST),
  },
  "european-views": {
    loadRows: () => import("../european-views.json"),
    box: [
      { south: 47.4, north: 54.2, west: 6.6, east: 13.5 },
      { south: 36.8, north: 42.3, west: 22.1, east: 25 },
      { south: 49.1, north: 49.3, west: 19.7, east: 20.1 },
      { south: 57.5, north: 57.7, west: 9.9, east: 10 },
      { south: 62, north: 62.2, west: 6.8, east: 6.9 },
    ],
    ...makeOwnerList(EUROPE),
  },
  "aosta-valley": {
    loadRows: () => import("../aosta-valley.json"),
    box: { south: 45.5, north: 46, west: 7, east: 7.9 },
    ...makeOwnerList(AOSTA_VALLEY),
    getZone: () => "Europe/Rome",
  },
  // A new picture every 5 minutes. The name says when it was taken, in UTC.
  "weather-cameras-of-belgium": {
    loadRows: () => import("../weather-cameras-of-belgium.json"),
    box: { south: 50, north: 51.4, west: 3, east: 6.1 },
    getZone: () => "Europe/Brussels",
    source: {
      name: "Royal Meteorological Institute of Belgium",
      shortName: "RMI Belgium",
      link: "https://www.meteo.be/en/weather/observations/webcams",
      license: "terms of the source",
      licenseLink: "https://www.meteo.be/en/about-rmi/legal-informations",
    },
    getPictures: (id) => ({
      ...getOnePicture(
        `https://www.meteo.be/media/cache/resolve/meteostore_background_jpg/images/Webcams/${id}/EN/%2E/cam${id}{time}00.jpg`,
      ),
      clock: { everyMinutes: 5, atMinute: 0 },
      everyMinutes: { day: 5, night: 5 },
    }),
  },
};
