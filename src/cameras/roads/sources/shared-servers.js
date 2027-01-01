// Some owners keep the picture of their camera on the server of a company. Then the address does not say who the owner is, and this list
// does, so the credit names the right one.
import { getPictureOfOwner } from "./pictures.js";

const DOMI = { name: "domi.at, Feldkirch", link: "https://www.domi.at/" };
const VILLARD = {
  name: "Villard-de-Lans and Corrençon-en-Vercors",
  link: "https://uk.villarddelans-correnconenvercors.com/",
};
const WURMBERG = { name: "Wurmbergseilbahn, Braunlage", link: "https://www.wurmberg-seilbahn.de/" };

// The start of an address, and its owner.
const OWNERS = Object.entries({
  "live.neos360.com/villard_de_lans/": VILLARD,
  "www.webcam-profi.de/bilder/wurmberg/": WURMBERG,
  "cameras.allgaeuer.at/": DOMI,
  "api.yellow.camera/feed/BZ9YZMFJP/": {
    name: "Canton of Bern, campus of the BFH",
    link: "https://www.campus-bern.bvd.be.ch/",
  },
  "api.yellow.camera/feed/7JIEUKFXU/": {
    name: "Swiss Federal Railways (SBB)",
    link: "https://company.sbb.ch/",
  },
  "api.yellow.camera/feed/amden_arvenbueel_monte_moi/": {
    name: "Amden Weesen Tourism",
    link: "https://www.amden-weesen.ch/",
  },
  "api.scenaridigitali.com/media/rifugiolocatelli-": {
    name: "Sexten, over Scenari Digitali",
    link: "https://www.sexten.it/",
  },
  "api.scenaridigitali.com/media/monterosa-": {
    name: "Rifugi Monterosa, over Scenari Digitali",
    link: "https://www.rifugimonterosa.it/",
  },
  "cam.4on.cc/": { name: "Airfield of Weißenhorn", link: "https://cam.4on.cc/" },
  "content.meteobridge.com/cam/be78ca6871b53e709691ab11b62abc16/": {
    name: "Airfield of Weißenhorn, over Meteobridge",
    link: "https://www.meteobridge.com/",
  },
  "content.meteobridge.com/cam/2879431bf0d9c0992dd71df8ccf19fc9/": {
    name: "Weather station Leuven-Sluispark, over Meteobridge",
    link: "https://www.meteobridge.com/",
  },
  "staticcam.solutionshosted.de/": { name: "Grassau", link: "https://www.grassau.com/" },
  "image.3bmeteo.com/": { name: "3Bmeteo", link: "https://www.3bmeteo.com/" },
  "cro3-tmp.hac.hr/": { name: "Hrvatske autoceste (HAC)", link: "https://www.hac.hr/" },
  "kamere.dars.si/kamere/drsi_vgrc/": {
    name: "Slovenian Infrastructure Agency (DRSI), over DARS",
    link: "https://www.promet.si/",
  },
  "kamere.dars.si/": { name: "DARS", link: "https://www.dars.si/" },
  "ftpkam.zzsvysocina.cz/": {
    name: "Ambulance service of the Vysočina Region",
    link: "https://www.zzsvysocina.cz/",
  },
  "emon.igb-berlin.de/": {
    name: "Leibniz Institute of Freshwater Ecology (IGB)",
    link: "https://www.igb-berlin.de/",
  },
  "www.stwo.biz/": { name: "Funkfreunde Landshut", link: "https://www.funkfreundelandshut.de/" },
  "ps-sw.de/catpoint/": { name: "Catpoint", link: "https://www.catpoint.nl/" },
  "www.meteoapuane.it/": { name: "MeteoApuane", link: "https://www.meteoapuane.it/" },
  "www.tripwebcam.com/": {
    name: "Observatory of Monte Romano, over TripWebcam",
    link: "https://www.osservatoriomonteromano.it/",
  },
});

export function getPictureOfRealOwner(id) {
  const view = getPictureOfOwner(id);
  const owner = OWNERS.find(([start]) => id.startsWith(start))?.[1];
  return owner ? { ...view, source: { ...view.source, ...owner, licenseLink: owner.link } } : view;
}
