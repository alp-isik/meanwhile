// What an open view is: "live" for a stream, "off" for one while the network is gone, "paused" for one that waits for a press, "camera" for a photo that renews, "webcam" for
// the last day of one of Windy, "clip" for the newest short video of one that opens in the player of its source, "place" for a place without a camera of its own, or "country" for a whole
// country. The only place that knows it, and what a camera is for the filter: the words of an open camera (../screen/words.js), the
// label of a dot (../screen/place-label.js), the lists and the numbers ask here.
import { isFilm } from "../films/films.js";
import { isWindy } from "../windy/windy.js";
import { areLampsOn } from "./lamps.js";

export const KIND_WORDS = {
  live: { name: "Live video", explains: "Live, right now" },
  off: { name: "Video", explains: "Live again when the network is back" },
  paused: {
    name: "Paused",
    explains: "The last picture of the video. A press plays it live again",
  },
  camera: { name: "Photo", explains: "A photo that renews by itself, often every few minutes" },
  place: { name: "No camera", explains: "A place with no camera of its own" },
  country: { name: "Country", explains: "The whole country from above" },
  clip: {
    name: "Short video",
    explains: "The newest short video of the camera, not live. Its time stands in the player",
  },
  webcam: { name: "Webcam, 24 h", explains: "The last 24 hours of a webcam, not live, by Windy" },
};

// It has a live video, also when it has a photo for when the video does not play. This is what it is, whatever shows right now.
export const isLiveVideo = (camera) => isFilm(camera) || camera.video !== undefined;

// It opens in the player of its source, and its picture is only the small first look.
export const hasOwnPlayer = (camera) => camera.ownPlayer !== undefined;

// If the filter shows this camera. A short video that is not live stands with the photos. kind: "all", "pictures", "films" or "webcams".
export function isOfKind(camera, kind) {
  if (kind === "all") {
    return true;
  }
  if (isWindy(camera)) {
    return kind === "webcams";
  }
  return kind === (isLiveVideo(camera) ? "films" : "pictures");
}

// Its source sends only a live video, and no picture. It stands on the globe with the road cameras.
export const hasOnlyVideo = ({ video, fullPicture, still }) =>
  video !== undefined && fullPicture === null && still === undefined;

// playsVideo: the open stream of this camera plays or is on its way, and not only its picture. YouTube and the space station always stream.
// isPaused: that stream waits for a press.
export function getKind(camera, playsVideo, isPaused = false) {
  if (isPaused) {
    return "paused";
  }
  if (isWindy(camera)) {
    return "webcam";
  }
  if (hasOwnPlayer(camera)) {
    return "clip";
  }
  if (!isFilm(camera) && !playsVideo) {
    return "camera";
  }
  return navigator.onLine === false ? "off" : "live";
}

// Before a press nobody knows if the stream answers. In the deep sea it shows nothing while the lamps are out.
export const getExpectedKind = (camera) =>
  getKind(
    camera,
    camera.video !== undefined &&
      (camera.lamps === undefined || areLampsOn(camera.lamps, new Date())),
  );
