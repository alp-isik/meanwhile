// The live videos of Mallorca, Menorca, Ibiza and Formentera. Not roads: peaks, bays, harbors and villages.
// What each part of a source means stands in ../roads.js.
import { makeOwner, makeOwnerList } from "./owners.js";
import { getOnlyVideo } from "./pictures.js";

const SERVERS = { 2: "str2.eivotv.es", 4: "str4.strei.es" };

const VIDEOS = {
  // id: its server and its channel, such as "2/canal_g".
  avista: makeOwner({
    name: "Avista Baleares, by ib-red",
    shortName: "Avista Baleares",
    link: "https://www.avistabaleares.es/",
    getView(id) {
      const [server, channel] = id.split("/");
      return getOnlyVideo(`https://${SERVERS[server]}/${channel}/index.m3u8`);
    },
  }),
  conectabalear: makeOwner({
    name: "ConectaBalear Visiona",
    link: "https://visiona.conectabalear.com/",
    getView: (id) => getOnlyVideo(`https://livecam.conectabalear.tv/${id}/index.m3u8`),
  }),
};

export const VIDEOS_OF_THE_BALEARIC_ISLANDS = {
  "balearic-islands": {
    loadRows: () => import("../balearic-islands.json"),
    box: { south: 38.6, north: 40.1, west: 1.2, east: 4.4 },
    hasOnlyVideos: true,
    ...makeOwnerList(VIDEOS),
  },
};
