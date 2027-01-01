// src/cameras/roads/dolomites.json: the ski areas, huts and towns of South Tyrol and the valleys around it, each from the server of its
// own owner. No roads.
//
// The list is open (../open-data-hub.js). What stands elsewhere in the app stays out: feratel.json, south-tyrol.json, brenner.json and
// foto-webcam.eu.
import { readId, readWebcams } from "../open-data-hub.js";
import { nameTown } from "../road-rows.js";

const IN_ANOTHER_LIST = /ras\.bz\.it|autobrennero|foto-webcam/;

// The server of Kronplatz gives each file the time of today, and the date in these pictures is of months or years ago.
const OLD = new Set([
  "webcams.kronplatz.com/webcam/gsiweltaittv/cam1/webcam1.jpg",
  "webcams.kronplatz.com/webcam/gsiweltaittv/cam1/webcam2.jpg",
  "webcams.kronplatz.com/webcam/gsiweltaittv/cam1/webcam3.jpg",
  "webcams.kronplatz.com/webcam/gsiweltaittv/cam1/webcam4.jpg",
  "webcams.kronplatz.com/webcam/gsiweltaittv/cam1/webcam5.jpg",
  "webcams.kronplatz.com/webcam/gsiweltaittv/cam2/webcam1.jpg",
  "webcams.kronplatz.com/webcam/gsiweltaittv/cam2/webcam2.jpg",
  "webcams.kronplatz.com/webcam/gsiweltaittv/cam2/webcam3.jpg",
  "webcams.kronplatz.com/webcam/gsiweltaittv/cam2/webcam4.jpg",
  "webcams.kronplatz.com/webcam/gsiweltaittv/cam2/webcam5.jpg",
  "webcams.kronplatz.com/webcam/gsiweltaittv/taisten/webcamTaisten.jpg",
  "webcams.kronplatz.com/webcam/kronplatz/180/webcam18.jpg",
  "webcams.kronplatz.com/webcam/kronplatz/60/webcam6.jpg",
  "webcams.kronplatz.com/webcam/kronplatz/70/webcam7.jpg",
  "webcams.kronplatz.com/webcam/rasanttv/webcammittertal.jpg",
  "webcams.kronplatz.com/webcam/rasanttv/webcamniedertal.jpg",
]);
const LEFT_OUT = new Set([
  // It hangs down, and looks into a room.
  "altapusteria.it-wms.com/bauramseetoblach.jpg",
  // All of them show the picture of the first camera there.
  "4k.realcam.it/live/pub/9-6.jpg",
  "4k.realcam.it/live/pub/9-10.jpg",
  // This owner keeps old pictures, and nothing in this one says its day.
  "api.scenaridigitali.com/media/sassolungo/image.jpg",
]);

// The list has no place for them, so they stand in the middle of their village. It sets the first three in Zürich.
const PLACES = {
  "jochgrimm.com/webcam/webcam1.jpg": [46.353, 11.455],
  "live-image.panomax.com/cams/4495/recent_reduced.jpg": [46.527, 11.757],
  "live-image.panomax.com/cams/7296/preview_og.jpg": [46.557, 11.616],
  "ftp.schenna.com/webcams/zentrum.jpg": [46.689, 11.187],
  "ftp.schenna.com/webcams/resmairhof.jpg": [46.689, 11.187],
  "kastelruth.it-wms.com/panorama1.jpg": [46.567, 11.561],
  "marling.it-wms.com/customer_panorama1.jpg": [46.673, 11.135],
  "passeiertal.it-wms.com/panorama1.jpg": [46.811, 11.245],
  "reschenpass.it-wms.com/big_current1.jpg": [46.811, 10.536],
  "webcam.kiens.bz/panorama.jpg": [46.807, 11.838],
  "www.impianticolfosco.it/public/colpradat.jpg": [46.553, 11.856],
  "www.impianticolfosco.it/public/stellaalpina.jpg": [46.553, 11.856],
  "www.sockerhof.it/webcam/webcam.jpg": [46.688, 10.546],
};

export default {
  read: async (folder) =>
    (await readWebcams(folder, PLACES))
      .filter(({ feratel, address }) => !feratel && address && !IN_ANOTHER_LIST.test(address))
      .map((camera) => ({ ...camera, id: readId(camera.address) })),
  pickCameras: (cameras) => cameras.filter(({ id }) => !OLD.has(id) && !LEFT_OUT.has(id)),
  isNight: true,
  getId: ({ id }) => id,
  getAddress: ({ id }) => `https://${id}`,
  toRow: ({ id, title, latitude, longitude }) => [
    id,
    nameTown({ latitude, longitude }) ?? "Dolomites",
    title,
    latitude,
    longitude,
  ],
};
