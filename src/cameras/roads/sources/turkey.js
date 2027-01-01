// The cameras of the cities of Turkey, from the pages of the cities themselves.
// What each part of a source means stands in ../roads.js.
import { makeOwner, makeOwnerList } from "./owners.js";
import { getOnlyVideo } from "./pictures.js";

const CITIES = {
  ordu: makeOwner({
    name: "Ordu Büyükşehir Belediyesi, the city of Ordu",
    shortName: "The city of Ordu",
    link: "https://www.ordu.bel.tr/sehirkameralari.html",
    getView: (id) => getOnlyVideo(`https://broadcast.orbel.com.tr/memfs/${id}.m3u8`),
  }),
};

export const CAMERAS_OF_TURKEY = {
  "roads-and-cities-of-turkey": {
    loadRows: () => import("../roads-and-cities-of-turkey.json"),
    // The coast and the mountains of Ordu.
    box: [{ south: 40.3, north: 41.2, west: 37.1, east: 38.2 }],
    hasOnlyVideos: true,
    ...makeOwnerList(CITIES),
  },
};
