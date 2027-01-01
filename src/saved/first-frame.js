// The first picture of a live video, for a row of the saved list that has none yet: it plays without sound and out of sight until that
// picture is there, and stops right after. One video at a time, so a long list never fills the line.
import { createOpenVideo } from "../cameras/open-video.js";
import { canPlayStreams } from "../cameras/play-stream.js";
import { takeFrame } from "./kept-frames.js";

const START_MS = 15000;

let lastInLine = Promise.resolve();
// Those that gave nothing are not asked again before the page loads anew.
const failed = new Set();

function waitForEnd(signal) {
  return new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
}

// It is there before the video is seen to move, and each second more costs megabytes. At "loadeddata" the picture is still black.
const waitForPicture = (element) =>
  new Promise((resolve) => element.requestVideoFrameCallback?.(resolve));

async function playToFirstFrame({ id, video }, signal) {
  signal.throwIfAborted();
  const player = createOpenVideo(video, () => {}, START_MS);
  try {
    await Promise.race([waitForPicture(player.element), player.started, waitForEnd(signal)]);
    return await takeFrame(player.element);
  } catch (error) {
    if (!signal.aborted) {
      failed.add(id);
    }
    throw error;
  } finally {
    player.stop();
  }
}

// signal: ends it when the list closes.
export async function getFirstFrame(camera, signal) {
  if (navigator.connection?.saveData || failed.has(camera.id) || !canPlayStreams()) {
    throw new Error("This video does not load for a small picture");
  }
  const frame = lastInLine.then(() => playToFirstFrame(camera, signal));
  lastInLine = frame.catch(() => {});
  return frame;
}
