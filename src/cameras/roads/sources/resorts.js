// Not roads: hotels, ski resorts, a zoo, an observatory and radio stations that show their view to everybody, in countries where no office has an open list.
// What each part of a source means stands in ../roads.js.
import { makeOwner, makeOwnerList } from "./owners.js";
import { getIpcamlivePicture, getOnePicture, getOnlyVideo } from "./pictures.js";

const PICTURES = {
  lomani: makeOwner({
    name: "Lomani Island Resort, Fiji",
    link: "https://www.lomaniisland.com/",
    getView: getIpcamlivePicture,
  }),
  "tahiti-airport-motel": makeOwner({
    name: "Tahiti Airport Motel",
    link: "https://tahitiairportmotel.net/webcam-1.html",
    getView: getIpcamlivePicture,
  }),
  "ponta-preta": makeOwner({
    name: "Restaurant Ponta Preta, Cape Verde",
    link: "https://www.ipcamlive.com/5e454f7085ee7",
    getView: getIpcamlivePicture,
  }),
  "radio-sal-one": makeOwner({
    name: "RadioTv Sal One, Cape Verde",
    link: "https://www.ipcamlive.com/5909f8967b7d3",
    getView: getIpcamlivePicture,
  }),
  "manx-radio": makeOwner({
    name: "Manx Radio, Isle of Man",
    link: "https://www.manxradio.com/webcams/",
    getView: getIpcamlivePicture,
  }),
  "saba-rock": makeOwner({
    name: "Saba Rock, British Virgin Islands",
    link: "https://www.ipcamlive.com/mooringscam",
    getView: getIpcamlivePicture,
  }),
  "casa-caribe": makeOwner({
    name: "Casa Caribe, Grand Cayman",
    link: "https://www.ipcamlive.com/casacaribecayman",
    getView: getIpcamlivePicture,
  }),
  kiten: makeOwner({
    name: "South Beach of Kiten, Bulgaria",
    link: "https://www.ipcamlive.com/59404534cf240",
    getView: getIpcamlivePicture,
  }),
  "orchid-bay": makeOwner({
    name: "Orchid Bay, Belize",
    link: "https://www.livebeaches.com/webcams/orchid-bay-beach-live-webcam-in-belize/",
    getView: getIpcamlivePicture,
  }),
  rhadc: makeOwner({
    name: "Royal Hamilton Amateur Dinghy Club, Bermuda",
    link: "https://www.rhadc.bm/",
    getView: getIpcamlivePicture,
  }),
  "hamilton-bermuda": makeOwner({
    name: "The camera over Hamilton, Bermuda",
    link: "https://www.ipcamlive.com/605517bcba481",
    getView: getIpcamlivePicture,
  }),
  "sea-palace": makeOwner({
    name: "Sea Palace Resort, Sint Maarten",
    link: "https://seapalaceresort.com/",
    getView: getIpcamlivePicture,
  }),
  tulemar: makeOwner({
    name: "Tulemar Resort, Costa Rica",
    link: "https://www.tulemarresort.com/live-cam/",
    getView: getIpcamlivePicture,
  }),
  "arenas-del-mar": makeOwner({
    name: "Arenas del Mar, Costa Rica",
    link: "https://www.ipcamlive.com/66158db846b75",
    getView: getIpcamlivePicture,
  }),
  "pink-house": makeOwner({
    name: "Pink House Villas, British Virgin Islands",
    link: "https://www.ipcamlive.com/60c929b4ef0cb",
    getView: getIpcamlivePicture,
  }),
  "westin-grand-cayman": makeOwner({
    name: "The Westin Grand Cayman",
    link: "https://www.ipcamlive.com/westin2",
    getView: getIpcamlivePicture,
  }),
  "casa-malca": makeOwner({
    name: "Casa Malca, Mexico",
    link: "https://casamalca.com/",
    getView: getIpcamlivePicture,
  }),
  meteology: makeOwner({
    name: "Meteology, the camera of the ski center on Troodos, Cyprus",
    shortName: "Meteology",
    link: "https://www.meteology.gr/live-cameras/",
    getView: (id) => getOnePicture(`https://www.meteology.gr/cam/${id}/${id}.png`),
  }),
  trappist: makeOwner({
    name: "TRAPPIST-North, University of Liège, Oukaïmeden Observatory",
    shortName: "TRAPPIST, ULiège",
    link: "https://www.trappist.uliege.be/cms/c_5284756/en/trappist-live",
    getView: () =>
      getOnePicture("https://www2.cometa.uliege.be/TRAPPIST/Camera/images/TNcamera.jpg"),
  }),
  kuredu: makeOwner({
    name: "Kuredu Island Resort, Maldives",
    link: "https://www.maldiveswebcams.com/",
    getView: (id) => getOnePicture(`https://www.maldiveswebcams.com/kuredu/${id}/LiveImage.jpg`),
  }),
  "cooper-island": makeOwner({
    name: "The camera of Quart-A-Nancy Point, Cooper Island",
    link: "https://cooperisland-bvi.com/",
    getView: (id) => getOnePicture(`https://cooperisland-bvi.com/${id}.jpg`),
  }),
};

const VIDEOS = {
  bukovel: makeOwner({
    name: "Bukovel ski resort, Ukraine",
    link: "https://bukovel.com/cams",
    getView: (id) => getOnlyVideo(`https://eu2.camflg.com:5443/LiveApp/streams/${id}.m3u8`),
  }),
  cocoview: makeOwner({
    name: "CocoView Resort, Roatán, Honduras",
    link: "https://www.cocoviewresort.com/",
    getView: (id) =>
      getOnlyVideo(`https://live7.brownrice.com:444/${id}/${id}.stream/main_playlist.m3u8`),
  }),
  "san-diego-zoo": makeOwner({
    name: "San Diego Zoo",
    link: "https://zoo.sandiegozoo.org/live-cameras",
    getView: (id) =>
      getOnlyVideo(`https://${id}.hls.camzonecdn.com/CamzoneStreams/${id}/playlist.m3u8`),
  }),
  "radio-vidin": makeOwner({
    name: "Radio Vidin, Bulgarian National Radio",
    shortName: "Radio Vidin",
    link: "https://bnrnews.bg/vidin",
    getView: (id) => getOnlyVideo(`https://streamer103.neterra.tv/${id}/live.m3u8`),
  }),
  "salda-tv": makeOwner({
    name: "Salda TV, the camera of Lake Salda, Turkey",
    shortName: "Salda TV",
    link: "https://saldagolu.gov.tr/saldagolu/canli.html",
    getView: () =>
      getOnlyVideo(
        "https://5a1178b42cc03.streamlock.net/salda-golu-2/salda_golu_2.stream/playlist.m3u8",
      ),
  }),
};

export const RESORTS_OF_THE_WORLD = {
  resorts: {
    loadRows: () => import("../resorts.json"),
    box: [
      { south: 5.5, north: 5.6, west: 73.4, east: 73.5 },
      // The British Virgin Islands and Sint Maarten.
      { south: 18.3, north: 18.6, west: -64.8, east: -64.3 },
      { south: 18, north: 18.1, west: -63.1, east: -63 },
      { south: 19.2, north: 19.4, west: -81.5, east: -81.3 },
      // Bermuda, Belize, Tulum and Manuel Antonio.
      { south: 32.2, north: 32.4, west: -64.9, east: -64.6 },
      { south: 18.3, north: 18.4, west: -88.3, east: -88.2 },
      { south: 20.1, north: 20.2, west: -87.5, east: -87.4 },
      { south: 9.4, north: 9.5, west: -84.2, east: -84.1 },
      { south: -17.9, north: -17.7, west: 177.1, east: 177.3 },
      { south: -17.6, north: -17.5, west: -149.7, east: -149.5 },
      { south: 16.5, north: 16.7, west: -23, east: -22.8 },
      { south: 54.1, north: 54.2, west: -4.6, east: -4.4 },
      { south: 42.2, north: 42.3, west: 27.7, east: 27.8 },
      // Morocco and Cyprus.
      { south: 31.2, north: 31.3, west: -7.9, east: -7.8 },
      { south: 34.9, north: 35, west: 32.8, east: 32.9 },
    ],
    ...makeOwnerList(PICTURES),
  },
  "resort-videos": {
    loadRows: () => import("../resort-videos.json"),
    box: [
      { south: 48.3, north: 48.4, west: 24.3, east: 24.5 },
      { south: 16.3, north: 16.4, west: -86.5, east: -86.4 },
      { south: 32.7, north: 32.8, west: -117.2, east: -117.1 },
      { south: 43.9, north: 44, west: 22.8, east: 22.9 },
      { south: 37.5, north: 37.6, west: 29.6, east: 29.8 },
    ],
    hasOnlyVideos: true,
    ...makeOwnerList(VIDEOS),
  },
};
