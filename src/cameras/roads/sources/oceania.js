// The road cameras and the airfields of Australia and New Zealand.
// What each part of a source means stands in ../roads.js.
import { makeOwner, makeOwnerList } from "./owners.js";
import { getOnePicture, getOnlyVideo } from "./pictures.js";

// They show pilots the weather.
const AIRFIELDS = {
  // id: the number of the airport and of the direction, such as "009999/045".
  airservices: makeOwner({
    name: "Airservices Australia",
    link: "https://weathercams.airservicesaustralia.com/",
    getView(id) {
      const [airport, direction] = id.split("/");
      return getOnePicture(
        `https://weathercams.airservicesaustralia.com/wp-content/uploads/airports/${airport}/${airport}_${direction}.jpg`,
      );
    },
  }),
  // id: the airfield and the number of its camera, such as "YWOL/4", or the name of its page, such as "YKTN/camera1".
  myairportcams: makeOwner({
    name: "My Airport Cams, and the airfield in the picture",
    shortName: "My Airport Cams",
    link: "https://myairportcams.com/",
    getView(id) {
      const [airfield, camera] = id.split("/");
      const page = /^\d+$/.test(camera) ? `showimagecamera${camera}` : camera;
      return getOnePicture(`https://view.myairportcams.com/${airfield}/${page}.php`);
    },
  }),
  // id: the airfield and the number of its camera, such as "YBDV/1".
  onlyweathercams: makeOwner({
    name: "Only Weather Cams, and the airfield in the picture",
    shortName: "Only Weather Cams",
    link: "https://onlyweathercams.com/",
    getView(id) {
      const [airfield, camera] = id.split("/");
      return getOnePicture(
        `https://view.onlyweathercams.com/engine/airports/${airfield}/camera${camera}.jpg`,
      );
    },
  }),
  // id: the airfield and its camera, such as "gunnedah/CAM1".
  skycam: makeOwner({
    name: "Skycam, and the airfield in the picture",
    shortName: "Skycam",
    link: "https://skycam.net.au/",
    getView(id) {
      const [airfield, camera] = id.split("/");
      return getOnePicture(`https://www.${airfield}.skycam.net.au/${camera}/image.jpg`);
    },
  }),
};

// id: "1386" with the name of its file, such as "Bridge Deck", or its server and its name there, such as "valora/TMR_Archer_River". On
// the server "storage" some files have a number too: "storage/451".
function getFloodPictures(id, file) {
  const [server, name] = id.split("/");
  const jpeg = `${encodeURIComponent(file ?? "")}.jpeg`;
  const addresses = {
    storage: `https://prospectsstorageaccount.blob.core.windows.net/prospectpublicimages/${/^\d+$/.test(name) ? `${name}/` : ""}${jpeg}`,
    valora: `https://images.valora1.com.au/${name}.jpg`,
    toowoomba: `https://static.tr.qld.gov.au/otherApps/FloodCams/${name}FloodCam.jpg`,
    "fraser-coast": `https://media.floodmonitoraustralia.com/images/stations/fcrc-disaster-dashboard/${name}/camera1/current.jpg`,
  };
  return getOnePicture(
    addresses[server] ??
      `https://public.disasterwatch-iotp.com.au/prospectpublicimages/${id}/${jpeg}`,
  );
}

const ON_THE_OLD_SERVER = new Set(["tweedriverstatic", "ballinarms"]);

export const ROADS_OF_OCEANIA = {
  "new-south-wales": {
    loadRows: () => import("../new-south-wales.json"),
    box: { south: -37.6, north: -28.1, west: 141, east: 153.7 },
    getZone: () => "Australia/Sydney",
    source: {
      name: "Transport for NSW",
      link: "https://opendata.transport.nsw.gov.au/dataset/live-traffic-cameras",
      license: "CC BY",
      licenseLink: "https://creativecommons.org/licenses/by/4.0/",
    },
    // id: such as "kent_street_sydney".
    getPictures: (id) =>
      getOnePicture(`https://webcams.transport.nsw.gov.au/livetraffic-webcams/cameras/${id}.jpeg`),
  },
  // Not roads: the mouths of its rivers and its harbors, as live videos.
  "harbors-of-new-south-wales": {
    loadRows: () => import("../harbors-of-new-south-wales.json"),
    hasOnlyVideos: true,
    box: { south: -37.6, north: -28.1, west: 148.6, east: 153.7 },
    getZone: () => "Australia/Sydney",
    source: {
      name: "Transport for NSW, Maritime",
      link: "https://roads-waterways.transport.nsw.gov.au/maritime/using-waterways/conditions/web-cameras/",
      license: "terms of the source",
      licenseLink: "https://www.transport.nsw.gov.au/copyright",
    },
    // id: the name of a stream, such as "nambucca". Two are on another server.
    getPictures: (id) =>
      getOnlyVideo(
        `https://${ON_THE_OLD_SERVER.has(id) ? "streaming-au.coastalcoms.com" : "d1nm4r8e5x1rwd.cloudfront.net"}/cw/${id}camera.stream/playlist.m3u8`,
      ),
  },
  // Not roads: the harbors and the coast of Canterbury in New Zealand. Its terms allow non-commercial use.
  canterbury: {
    loadRows: () => import("../canterbury.json"),
    box: { south: -44, north: -42.3, west: 172.6, east: 173.9 },
    getZone: () => "Pacific/Auckland",
    source: {
      name: "Environment Canterbury",
      link: "https://www.ecan.govt.nz/webcams",
      license: "free for non-commercial use",
      licenseLink: "https://www.ecan.govt.nz/info/copyright",
    },
    getPictures: (id) => getOnePicture(`https://webcam.ecan.govt.nz/${id}.jpeg`),
  },
  // Not roads: the rivers and beaches of two regions of New Zealand.
  horizons: {
    loadRows: () => import("../horizons.json"),
    box: { south: -40.8, north: -38.7, west: 174.8, east: 176.7 },
    getZone: () => "Pacific/Auckland",
    source: {
      name: "Horizons Regional Council",
      link: "https://www.horizons.govt.nz/",
      license: "terms of the council",
      licenseLink: "https://www.horizons.govt.nz/terms-and-conditions",
    },
    getPictures: (id) =>
      getOnePicture(`https://www.horizons.govt.nz/media/webcam/${id}_latest_photo.jpg`),
  },
  southland: {
    loadRows: () => import("../southland.json"),
    box: { south: -46.6, north: -45.3, west: 167.8, east: 169.2 },
    getZone: () => "Pacific/Auckland",
    source: {
      name: "Environment Southland",
      link: "https://www.es.govt.nz/environment/web-cameras",
      license: "terms of the council",
      licenseLink: "https://www.es.govt.nz/terms-of-use",
    },
    // id: the river and the place, such as "Oreti River at Three Kings".
    getPictures: (id) =>
      getOnePicture(`https://envdata.es.govt.nz/webcam/${encodeURIComponent(id)}.jpg`),
  },
  "new-zealand": {
    loadRows: () => import("../new-zealand.json"),
    box: { south: -46.7, north: -34.3, west: 166.4, east: 178.6 },
    getZone: () => "Pacific/Auckland",
    source: {
      name: "NZ Transport Agency Waka Kotahi",
      link: "https://www.journeys.nzta.govt.nz/traffic-cameras",
      license: "terms of the agency",
      licenseLink: "https://www.nzta.govt.nz/about-us/about-this-site/terms-and-conditions/",
    },
    getPictures: (id) => getOnePicture(`https://trafficnz.info/camera/${id}.jpg`),
  },
  queensland: {
    loadRows: () => import("../queensland.json"),
    box: { south: -29.2, north: -12, west: 138, east: 153.6 },
    getZone: () => "Australia/Brisbane",
    source: {
      name: "QLDTraffic, State of Queensland (Department of Transport and Main Roads)",
      shortName: "QLDTraffic",
      link: "https://qldtraffic.qld.gov.au/cameras.html",
      license: "terms of the source",
      licenseLink: "https://qldtraffic.qld.gov.au/",
    },
    // id: the folder of the region and the camera, such as "Gold_Coast/MRSCHD-312".
    getPictures: (id) => getOnePicture(`https://cameras.qldtraffic.qld.gov.au/${id}.jpg`),
  },
  // The owner of each camera stands in its picture.
  "floods-of-queensland": {
    loadRows: () => import("../floods-of-queensland.json"),
    box: { south: -30.6, north: -12, west: 138, east: 153.6 },
    // Bellingen lies in New South Wales, and its clock changes in summer.
    getZone: ({ latitude }) => (latitude < -29.2 ? "Australia/Sydney" : "Australia/Brisbane"),
    source: {
      name: "The councils of Queensland and Bellingen Shire, each named in its picture",
      shortName: "Councils of Queensland",
      link: "https://www.arcgis.com/home/item.html?id=586b27c10999490eb4314fecfe322612",
      license: "terms of each council",
      licenseLink: "https://www.arcgis.com/home/item.html?id=586b27c10999490eb4314fecfe322612",
    },
    getPictures: getFloodPictures,
  },
  "airfields-of-oceania": {
    loadRows: () => import("../airfields-of-oceania.json"),
    box: [
      // Australia, Papua New Guinea, New Zealand, Christmas Island and the Cocos Islands, Lord Howe Island and Norfolk Island.
      { south: -43.7, north: -10, west: 112.9, east: 153.7 },
      { south: -10, north: -2.6, west: 140.8, east: 148 },
      { south: -46.7, north: -34.3, west: 166.4, east: 178.6 },
      { south: -12.4, north: -10.2, west: 96.5, east: 106 },
      { south: -31.8, north: -28.8, west: 158.8, east: 168.2 },
    ],
    ...makeOwnerList(AIRFIELDS),
  },
};
