// The cameras of the Goms and of Ilanz in Switzerland, and of the road to the Gotthard. Each one of the first two belongs to a hotel, a club
// or a hospital, so each has its own credit.
// What each part of a source means stands in ../roads.js.
import { getOnePicture } from "./pictures.js";

const GOMS = "https://www.goms.ch/webcams";
const makeSource = (name, licenseLink, link = GOMS) => ({
  name,
  link,
  license: "terms of the source",
  licenseLink,
});

// The number of a camera is the name of its source.
const PICTURES = {
  ilanz: "www.rss.ch/fileadmin/webcam/rssi_webcam.jpg",
  blitzingen: "www.meteo-oberwallis.ch/webcam/blitzingu/castle_w.php",
  bodmen: "olympia-sport.ch/webcam/webcam.jpg",
  reckingen: "www.hotelglocke.ch/webcam/webcam_hotelglocke_reckingen.jpg",
  muenster: "www.landhaus-goms.ch/webcam/image.jpg",
  ulrichen: "www.astoria-obergoms.ch/webcam/TVIP62000/ftpupload/event.jpeg",
  golf: "www.golfgoms.ch/img/webcam/webcam_sourcedurhone.jpg",
  gletsch: "webcam.dieselcrew.ch/gletsch.jpg",
  grimsel: "www.hotel-grimselpass.ch/webcams/grimsel.jpg",
};

export const SWISS_VALLEYS = {
  "swiss-valleys": {
    loadRows: () => import("../swiss-valleys.json"),
    box: [
      { south: 46.4, north: 46.6, west: 8.15, east: 8.4 },
      { south: 46.7, north: 46.85, west: 9.1, east: 9.3 },
    ],
    getZone: () => "Europe/Zurich",
    sources: {
      ilanz: makeSource(
        "Regionalspital Surselva",
        "https://www.rss.ch/",
        "https://www.surselva.info/webcams",
      ),
      blitzingen: makeSource("Meteo Oberwallis", "https://www.meteo-oberwallis.ch/"),
      bodmen: makeSource("Olympia Sport", "https://olympia-sport.ch/"),
      reckingen: makeSource("Hotel Glocke", "https://www.hotelglocke.ch/"),
      muenster: makeSource("Landhaus Goms", "https://www.landhaus-goms.ch/"),
      ulrichen: makeSource("Hotel Astoria", "https://www.astoria-obergoms.ch/"),
      golf: makeSource("Golfclub Source du Rhône", "https://www.golfgoms.ch/"),
      gletsch: makeSource("Dieselcrew", "https://webcam.dieselcrew.ch/"),
      grimsel: makeSource("Hotel Grimsel Passhöhe", "https://www.hotel-grimselpass.ch/"),
    },
    // The name of the place, the time and the mark of the owner stay.
    getPictures: (id) => getOnePicture(`https://${PICTURES[id]}`),
  },
  gotthard: {
    loadRows: () => import("../gotthard.json"),
    box: { south: 46.5, north: 47.1, west: 8.45, east: 8.7 },
    getZone: () => "Europe/Zurich",
    source: {
      name: "Amt für Betrieb Nationalstrassen (AfBN)",
      shortName: "AfBN",
      link: "https://www.afbn.ch/verkehr-und-baustellen/webcams",
      license: "terms of the source",
      licenseLink: "https://www.afbn.ch/rechtliches",
    },
    getPictures: (id) => getOnePicture(`https://webcam.afbn.ch/${id}.jpg`),
  },
};
