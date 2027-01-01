// The live video of a camera from an open stream (HLS) of its owner, in a plain <video>: no buttons, no logo, no sound.
import { playStream } from "./play-stream.js";

// Who sees nothing move for so long gets the picture.
const START_MS = 8000;
// Chrome fails on a broken part of a stream until that part has left the list, which can take three parts of 10 seconds. A camera that has
// no picture to show waits for that, at the start and in the middle.
export const LONG_WAIT_MS = 30000;
// Some answers of a stream come broken, and the next one is fine.
const RETRY_MS = 1000;

// The picture of this moment, or "" when there is none.
export function getStill(video) {
  try {
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width: video.videoWidth, height: video.videoHeight });
    canvas.getContext("2d").drawImage(video, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.9);
  } catch {
    return "";
  }
}

// Chrome keeps the list of a stream, and fails on it when it asks for the same address again.
function withNewAddress(address) {
  const url = new URL(address, location.href);
  url.searchParams.set("at", Date.now());
  return url.href;
}

// address: the stream. onEnd: a video that played has stopped by itself. Gives { element, started, playOn, stop }. started: a promise that
// is done with the first picture, and fails when none comes within waitMs. In a hidden tab that time has not begun.
// limit: { ms, onPause }, for a source that lets a video play only so long. Then its last picture stays and nothing loads, until playOn(),
// a promise that is done when it moves again.
export function createOpenVideo(address, onEnd, waitMs = START_MS, limit = null) {
  const video = document.createElement("video");
  Object.assign(video, {
    muted: true,
    playsInline: true,
    disablePictureInPicture: true,
    // So the page may read its picture (getStill).
    crossOrigin: "anonymous",
  });
  let hasLoaded = false;
  let stopStream = () => {};
  let hasStarted = false;
  // The time in the video when it was last seen to move.
  let lastTime;
  let isOver = false;
  let timer;
  let retryTimer;
  let limitTimer;
  let isPaused = false;
  let tellPlaysOn = () => {};
  let tellStarted;
  let tellFailed;
  const started = new Promise((resolve, reject) => {
    tellStarted = resolve;
    tellFailed = reject;
  });

  function waitForMove() {
    clearTimeout(timer);
    timer = setTimeout(fail, waitMs);
  }

  function stopTimers() {
    clearTimeout(timer);
    clearTimeout(retryTimer);
    clearTimeout(limitTimer);
    limitTimer = undefined;
  }

  // Nothing loads any more.
  function unload() {
    stopTimers();
    stopStream();
  }

  // A stream that has not begun has no picture, and the one before stays.
  function keepPicture() {
    if (video.currentTime > 0) {
      video.poster = getStill(video);
    }
  }

  // The picture of this moment stays, without the stream.
  function freeze() {
    keepPicture();
    unload();
  }

  function pause() {
    isPaused = true;
    freeze();
    limit.onPause();
  }

  // The stream loads anew, so it starts at now and not where it stopped.
  function load() {
    lastTime = Infinity;
    stopStream();
    stopStream = playStream(video, hasLoaded ? withNewAddress(address) : address, tryAgain);
    hasLoaded = true;
  }

  function tryAgain() {
    clearTimeout(retryTimer);
    if (!isOver && !isPaused && !document.hidden) {
      // Until it moves again.
      keepPicture();
      retryTimer = setTimeout(load, RETRY_MS);
    }
  }

  function start() {
    waitForMove();
    load();
  }

  function followTab() {
    if (isPaused) {
      return;
    }
    if (document.hidden) {
      freeze();
    } else {
      start();
    }
  }

  function end() {
    isOver = true;
    stopTimers();
    document.removeEventListener("visibilitychange", followTab);
  }

  function fail() {
    end();
    if (hasStarted) {
      freeze();
      onEnd();
    } else {
      unload();
      tellFailed(new Error(`${address} does not play`));
    }
  }

  // A browser can say "playing" before there is a picture. Only a time that moves on shows that there is one.
  video.addEventListener("timeupdate", () => {
    const { currentTime } = video;
    const isMoving = currentTime > lastTime;
    lastTime = currentTime;
    if (isMoving && !isOver && !isPaused && !document.hidden) {
      waitForMove();
      if (limit !== null) {
        limitTimer ??= setTimeout(pause, limit.ms);
      }
      hasStarted = true;
      tellStarted();
      tellPlaysOn();
    }
  });
  video.addEventListener("error", tryAgain);
  video.addEventListener("ended", tryAgain);
  document.addEventListener("visibilitychange", followTab);
  // A page that opens in a hidden tab plays nothing. followTab starts it when someone looks.
  if (!document.hidden) {
    start();
  }

  return {
    element: video,
    started,
    playOn() {
      isPaused = false;
      start();
      return new Promise((resolve) => (tellPlaysOn = resolve));
    },
    // The last picture stays for so long, while the camera closes.
    stop(leaveMs = 0) {
      end();
      video.pause();
      setTimeout(unload, leaveMs);
    },
  };
}
