// The cameras of small municipalities in the northwest of Italy. Each town gives its own pictures, so each one has its own credit.
// What each part of a source means stands in ../roads.js.
import { getOnePicture } from "./pictures.js";

const CC_BY = "CC BY 4.0";

const makeSource = (town, name, license) => ({
  name: `Comune di ${name}`,
  link: `https://www.comune.${town}.it/it-it/vivere-il-comune/webcam`,
  license,
  licenseLink: `https://www.comune.${town}.it/it-it/note-legali`,
});

// The first part of the number of a camera is its town. The site of a town has its province in it.
const SITES = {
  garessio: "garessio.cn",
  locana: "locana.to",
  noasca: "noasca.to",
  torgnon: "torgnon.ao",
  valperga: "valperga.to",
};

export const ITALIAN_TOWNS = {
  "italian-towns": {
    loadRows: () => import("../italian-towns.json"),
    box: [
      { south: 45.3, north: 45.9, west: 7.2, east: 7.9 },
      { south: 44.1, north: 44.4, west: 7.8, east: 8.1 },
    ],
    getZone: () => "Europe/Rome",
    sources: {
      garessio: makeSource(SITES.garessio, "Garessio", CC_BY),
      locana: makeSource(SITES.locana, "Locana", CC_BY),
      noasca: makeSource(SITES.noasca, "Noasca", CC_BY),
      torgnon: makeSource(SITES.torgnon, "Torgnon", "public domain"),
      valperga: makeSource(SITES.valperga, "Valperga", CC_BY),
    },
    // The name of the place and the time stay.
    getPictures(id) {
      const [town, ...file] = id.split("/");
      return getOnePicture(`https://www.comune.${SITES[town]}.it/wcam/${file.join("/")}.jpg`);
    },
  },
};
