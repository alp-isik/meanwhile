// Keeps a small picture of a camera of the panel, saved or seen last, that has only a live video, once each time that it plays on the screen: for its row in the list.
import { hasOnlyVideo } from "../cameras/camera-kind.js";
import { keepFrame, takeFrame } from "./kept-frames.js";

// isInPanel(camera): if it is saved or one of those seen last. getVideo(): the video that plays on the screen, or null. Gives a function for each second.
export function createFrameKeeper({ isInPanel, getCamera, getVideo }) {
  // The video whose picture is kept already.
  let done = null;

  return function keepFrameOfNow() {
    const camera = getCamera();
    if (camera === null || !hasOnlyVideo(camera) || !isInPanel(camera)) {
      done = null;
      return;
    }
    const video = getVideo();
    if (video === null || video === done) {
      return;
    }
    done = video;
    takeFrame(video)
      .then((blob) => keepFrame(camera.id, blob))
      // The browser may not read this video, so the row keeps its sign.
      .catch(() => {});
  };
}
