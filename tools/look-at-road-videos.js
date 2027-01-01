// Looks once at each open video (HLS) of a source, and writes what it found to <folder>/videos.json. It is for a source whose cameras
// have no picture: build-roads.js says when to run it. First it asks each playlist two times if it is live, one question at a time.
// Then it plays the live ones in a hidden Chrome, a few at a time with a pause, because a playlist can be live and still not play.
//
//   node tools/look-at-road-videos.js <folder>
//
// <folder>/addresses.json: { id: the address of its playlist }. videos.json: { id: true for one that plays, and is not black and does not stand still }.
// frames/<id>.jpg is a picture of each one that plays, to look at: a notice such as "no signal" goes out by hand, in tools/roads/<source>.js.
// live.json and plays.json hold what is known so far, so a look that was stopped goes on there. Take them away for a new look.
import fs from "node:fs/promises";
import { openPage, sleep, startChrome } from "./chrome.js";
import { findLive } from "./live-playlists.js";

/* global document -- playVideo() runs in the page */

// The videos of a source mostly come from one small server, so it plays no more at a time.
const AT_ONCE = 2;
const PAUSE_MS = 500;
// Between the two frames that say if anything moves.
const MOVE_MS = 3000;
// One that gave nothing gets a second and longer try, when all others are done: a broken part of a stream goes away in that time.
const TRIES_MS = [12 * 1000, 30 * 1000];
// A camera that sends only black. A dark road with one lamp has more.
const MIN_BRIGHT = 5;

// Runs in the page. Gives { startMs, bright, contrast, change, frame }, or null when no picture moves on in time. bright and contrast go from 0 to 255,
// and change is the largest difference of a pixel between two frames: 0 for a video that stands still.
async function playVideo(address, playMs, moveMs) {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const video = Object.assign(document.createElement("video"), {
    muted: true,
    playsInline: true,
    crossOrigin: "anonymous",
  });
  document.body.append(video);
  const load = (at) => {
    video.src = address + at;
    video.play().catch(() => {});
  };
  // Some answers of a stream come broken, and the next one is fine: the app asks again too.
  video.addEventListener("error", () => setTimeout(load, 1000, `?at=${Date.now()}`));
  const beginMs = Date.now();
  load("");
  async function hasMoved() {
    let lastTime = Infinity;
    while (!(video.currentTime > lastTime && video.videoWidth > 0)) {
      if (Date.now() - beginMs > playMs) {
        return false;
      }
      lastTime = video.currentTime;
      await wait(100);
    }
    return true;
  }
  if (!(await hasMoved())) {
    return null;
  }
  const startMs = Date.now() - beginMs;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  function readFrame() {
    canvas.width = 320;
    canvas.height = Math.round((320 * video.videoHeight) / video.videoWidth);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    return context
      .getImageData(0, 0, canvas.width, canvas.height)
      .data.filter((_, i) => i % 4 === 1);
  }
  const before = readFrame();
  await wait(moveMs);
  // A broken part can stop it here, and then it has no picture until it loads again.
  if (video.videoWidth === 0 && !(await hasMoved())) {
    return null;
  }
  const after = readFrame();
  const bright = after.reduce((sum, value) => sum + value, 0) / after.length;
  const spread = after.reduce((sum, value) => sum + (value - bright) ** 2, 0) / after.length;
  return {
    startMs,
    bright: Math.round(bright),
    contrast: Math.round(Math.sqrt(spread)),
    change: after.reduce((most, value, i) => Math.max(most, Math.abs(value - before[i])), 0),
    frame: canvas.toDataURL("image/jpeg", 0.8),
  };
}

async function lookAt(chrome, address, playMs) {
  const page = await openPage(chrome);
  try {
    const call = `(${playVideo})(${JSON.stringify(address)}, ${playMs}, ${MOVE_MS})`;
    // A page that crashes never answers.
    return (await Promise.race([page.run(call), sleep(2 * playMs + MOVE_MS)])) ?? null;
  } finally {
    await page.close();
  }
}

const [folder] = process.argv.slice(2);
const readJson = async (file) => JSON.parse(await fs.readFile(`${folder}/${file}`, "utf8"));
const writeJson = (file, value) => fs.writeFile(`${folder}/${file}`, JSON.stringify(value));

const addresses = await readJson("addresses.json");
const live = await readJson("live.json").catch(() => findLive(addresses));
await writeJson("live.json", live);
const liveIds = Object.keys(addresses).filter((id) => live[id]);
console.log(`${liveIds.length} of ${Object.keys(addresses).length} are live`);

// { startMs, bright, contrast, change } of one that played, and { tries } of one that did not.
const plays = await readJson("plays.json").catch(() => ({}));
const hasPlayed = (id) => plays[id]?.startMs !== undefined;
const showsSomething = ({ bright, change }) => bright >= MIN_BRIGHT && change > 0;
await fs.mkdir(`${folder}/frames`, { recursive: true });
const chrome = await startChrome();
try {
  for (const [i, playMs] of TRIES_MS.entries()) {
    const tries = i + 1;
    const waiting = liveIds.filter((id) => !hasPlayed(id) && (plays[id]?.tries ?? 0) < tries);
    const lookAtNext = async () => {
      while (waiting.length > 0) {
        const id = waiting.shift();
        const look = await lookAt(chrome, addresses[id], playMs);
        if (look !== null) {
          const { frame, ...numbers } = look;
          await fs.writeFile(`${folder}/frames/${id}.jpg`, frame.split(",")[1], "base64");
          plays[id] = numbers;
        } else {
          plays[id] = { tries };
        }
        await writeJson("plays.json", plays);
        await sleep(PAUSE_MS);
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, lookAtNext));
  }
} finally {
  await chrome.close();
}

const videos = Object.fromEntries(
  Object.keys(addresses).map((id) => [id, hasPlayed(id) && showsSomething(plays[id])]),
);
await writeJson("videos.json", videos);
const count = Object.values(videos).filter(Boolean).length;
console.log(`${count} of ${liveIds.length} play and show something. Now look at ${folder}/frames`);
