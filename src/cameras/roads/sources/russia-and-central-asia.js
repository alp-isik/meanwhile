// The city cameras of Astrakhan, Kyrgyzstan and Aktau, and the volcanoes of Kamchatka.
// What each part of a source means stands in ../roads.js.
import { makeOwner, makeOwnerList } from "./owners.js";
import { getOnePicture, getOnlyVideo } from "./pictures.js";

const VIDEOS = {
  // The city has five servers: "dvr2/cam20hd" is cam20hd on the second one.
  astrakhan: makeOwner({
    name: "Astrakhan.ru, for the streets of Astrakhan, Russia",
    shortName: "Astrakhan.ru",
    link: "https://astrakhan.ru/",
    getView(id) {
      const [server, camera] = id.split("/");
      return getOnlyVideo(`https://${server}.astrakhan.ru/${camera}/index.m3u8`);
    },
  }),
  elcat: makeOwner({
    name: "ElCat, for the towns and passes of Kyrgyzstan",
    shortName: "ElCat, Kyrgyzstan",
    link: "https://kg.camera/",
    getView: (id) => getOnlyVideo(`https://webcam.elcat.kg/${id}/index.m3u8`),
  }),
  aktau: makeOwner({
    name: "X-COM, for the streets and the shore of Aktau, Kazakhstan",
    shortName: "X-COM, Aktau",
    link: "https://xcom.kz/",
    getView: (id) => getOnlyVideo(`https://cam.xcom.kz:8081/${id}/index.m3u8`),
  }),
};

export const CAMERAS_OF_RUSSIA_AND_CENTRAL_ASIA = {
  "videos-of-central-asia": {
    loadRows: () => import("../videos-of-central-asia.json"),
    box: [
      // Astrakhan, Aktau and Kyrgyzstan.
      { south: 46.2, north: 46.8, west: 47.7, east: 48.2 },
      { south: 43.5, north: 43.8, west: 51, east: 51.3 },
      { south: 39.6, north: 43.2, west: 69.4, east: 80.3 },
    ],
    hasOnlyVideos: true,
    ...makeOwnerList(VIDEOS),
  },
  // Its robots.txt closes the folder of the pictures, so only the browser of a visitor loads them.
  kamchatka: {
    loadRows: () => import("../kamchatka.json"),
    box: { south: 50.6, north: 56.8, west: 155.9, east: 161.5 },
    getZone: () => "Asia/Kamchatka",
    source: {
      name: "Kamchatka Branch of the Geophysical Survey, Russian Academy of Sciences (KB GS RAS)",
      shortName: "KB GS RAS",
      link: "https://www.emsd.ru/",
      license: "all rights reserved",
      licenseLink: "https://www.emsd.ru/",
    },
    getPictures: (id) => ({
      ...getOnePicture(`https://www.emsd.ru/video/${id}/img_1.jpg`),
      isClosedToTools: true,
    }),
  },
};
