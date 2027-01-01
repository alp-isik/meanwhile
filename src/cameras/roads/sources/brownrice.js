// Cameras that their owners send over Brownrice, a company for live video. Each gives its newest picture and an open video.
// The player of a camera names the websites that may show it (allowed_urls in its script). Only cameras without such a list are here.
// Some cameras of ski-areas.js, mountain-views.js and open-maps.js come over Brownrice too, and take their video from here.
// What each part of a source means stands in ../roads.js.
import { makeOwner, makeOwnerList } from "./owners.js";
import { getOnePicture } from "./pictures.js";

// The server of each video, as its player names it (playlistUrl). When a camera moves, its picture stays and its video stops.
const CAMERAS_OF_SERVERS = {
  "live3.brownrice.com:444": ["coastaloutdoorssunrisebeach", "swsummit", "bcspruce"],
  "live4.brownrice.com:444": [
    "marshallpoint1",
    "nrcmississippi",
    "westland",
    "afpark",
    "parkcitylookoutcabin",
  ],
  "live5.brownrice.com:444": [
    "cityofholland1",
    "cityofholland6",
    "cityofholland2",
    "cityofhollandkollenpark",
    "cityofholland8",
    "cityofholland4",
    "cityofholland5",
    "cityofholland7",
    "kirkwoodcornice",
  ],
  "live6.brownrice.com:444": [
    "coastaloutdoorsrolloverpass",
    "coastaloutdoorseastbay",
    "coastalsurfcam",
    "lakecam1",
    "rugbycam1",
  ],
  "live7.brownrice.com:444": ["saltwatergospelbeachfrontcam"],
  "live8.brownrice.com:444": ["hunter1", "jackfrost2", "keystonebergman"],
  "live9.brownrice.com:444": ["breckenridge9", "keystonedercum", "keystonenorthpeak", "vailch21"],
  "streamer2.brownrice.com": ["newrockfordcam1", "sunapeesummit"],
  "streamer3.brownrice.com": ["dl4thand4th", "harveycam1", "okemosummit", "parkcitycrescentridge"],
  "streamer4.brownrice.com": ["wolfcreeksummit"],
  "streamer5.brownrice.com": [
    "wolfcreektreasure",
    "wolfcreektresurlift",
    "pisgahinn1",
    "southlighthouse",
    "delraybeach1",
    "coastaloutdoorsbolivarflatscam",
    "candocam1",
  ],
  "streamer6.brownrice.com": ["cityofhollanddegraaf"],
  "streamer7.brownrice.com": ["bbhilltower"],
  "streamer8.brownrice.com": ["parkcitytopobx"],
};
const SERVERS = Object.fromEntries(
  Object.entries(CAMERAS_OF_SERVERS).flatMap(([server, ids]) => ids.map((id) => [id, server])),
);

const SNAPSHOT = "player.brownrice.com/snapshot/";

// The part of a camera that says where its video is, or nothing for one that shows only its picture.
const getVideo = (id) =>
  id in SERVERS ? { video: `https://${SERVERS[id]}/${id}/${id}.stream/main_playlist.m3u8` } : {};

export const getBrownriceView = (id) => ({
  ...getOnePicture(`https://${SNAPSHOT}${id}`),
  ...getVideo(id),
});

// The same for a list where the number of a camera is the address of its picture, on any server.
export const getVideoOfPicture = (address) =>
  address.startsWith(SNAPSHOT) ? getVideo(address.slice(SNAPSHOT.length)) : {};

const OWNERS = {
  holland: makeOwner({
    name: "City of Holland, Michigan",
    shortName: "City of Holland",
    link: "https://www.cityofholland.com/645/MIHollandCAM",
    // The windmill stands left of the middle, and a phone held upright cuts it off there.
    getView: (id) => ({
      ...getBrownriceView(id),
      ...(id === "cityofholland1" && { focus: 0.25 }),
    }),
  }),
  "wolf-creek": makeOwner({
    name: "Wolf Creek Ski Area",
    link: "https://wolfcreekski.com/",
    getView: getBrownriceView,
  }),
  hunter: makeOwner({
    name: "Hunter Mountain",
    link: "https://www.huntermtn.com/",
    getView: getBrownriceView,
  }),
  "pisgah-inn": makeOwner({
    name: "Pisgah Inn",
    link: "https://www.pisgahinn.com/live-video-camera/",
    getView: getBrownriceView,
  }),
  "marshall-point": makeOwner({
    name: "Marshall Point Lighthouse and Museum",
    shortName: "Marshall Point",
    link: "https://www.marshallpoint.org/webcam",
    getView: getBrownriceView,
  }),
  hillsboro: makeOwner({
    name: "Hillsboro Lighthouse Preservation Society",
    shortName: "Hillsboro Lighthouse",
    link: "https://www.hillsborolighthouse.org/",
    getView: getBrownriceView,
  }),
  westland: makeOwner({
    name: "Westland, the camera of Venice Beach",
    shortName: "Westland",
    link: "https://www.westland.net/beachcam/",
    getView: getBrownriceView,
  }),
  bolivar: makeOwner({
    name: "Bolivar Peninsula Tourism",
    link: "https://bolivarpeninsulatexas.com/webcams",
    getView: getBrownriceView,
  }),
  // Brownrice shows these itself, and names no owner.
  brownrice: makeOwner({
    name: "Brownrice Internet",
    shortName: "Brownrice",
    link: "https://brownrice.com/web-camera-software",
    getView: getBrownriceView,
  }),
};

export const VIDEOS_OVER_BROWNRICE = {
  brownrice: {
    loadRows: () => import("../brownrice.json"),
    box: [
      { south: 42.7, north: 42.9, west: -86.3, east: -86 },
      { south: 37.4, north: 37.5, west: -106.9, east: -106.7 },
      { south: 42.2, north: 42.3, west: -74.3, east: -74.2 },
      { south: 35.4, north: 35.5, west: -82.8, east: -82.7 },
      { south: 43.9, north: 44, west: -69.3, east: -69.2 },
      { south: 26.2, north: 26.5, west: -80.1, east: -80 },
      { south: 42.4, north: 42.5, west: -90.7, east: -90.6 },
      { south: 36.4, north: 36.5, west: -105.7, east: -105.6 },
      { south: 33.9, north: 34, west: -118.5, east: -118.4 },
      { south: 29.3, north: 29.6, west: -94.8, east: -94.4 },
    ],
    hasVideos: true,
    ...makeOwnerList(OWNERS),
  },
};
