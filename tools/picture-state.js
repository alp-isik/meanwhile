// Asks each camera, and says which ones show nothing. One with only a video gets one small question for its playlist. A camera fails here for the same reasons as in
// src/data/camera-pictures.js. What needs the pixels (a black picture, a white card) shows in two other ways: the source says it in its
// list, or some of its cameras send the very same bytes.
import { createHash } from "node:crypto";
import { getClockPictures } from "../src/data/clock-picture.js";
import { getCopyTime } from "../src/data/copied-picture.js";
import { findPictureInPage } from "../src/data/page-picture.js";
import { isPicture, readWidth } from "./picture-size.js";

const ANSWER_MS = 15000;
const MOST_AT_ONCE = 4;
// Node finds the addresses of new hosts with only four threads. With a thousand hosts at once their questions wait there until they are too
// old, and then no host seems to answer.
const MOST_HOSTS_AT_ONCE = 80;
// After so many questions in a row without an answer a host is left alone.
const MOST_SILENT = 20;
// Two cameras can stand in the list twice, but no three real pictures are the same.
const LEAST_SAME = 3;
// The host says: not now. As no answer at all.
const NOT_NOW = [429, 503];

const MISSING_CERTIFICATE = [
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
];

const SILENT = { problem: "does not answer", isSilent: true };

const get = (address, method = "GET") =>
  fetch(address, { method, signal: AbortSignal.timeout(ANSWER_MS) });

async function askJson(address) {
  const response = await get(address);
  if (!response.ok) {
    throw new Error(`${address} answered ${response.status}`);
  }
  return response.json();
}

// The sources that tell the state of all cameras in one answer. Each gives the addresses of the ones that are down.
async function findDownInNorway(cameras) {
  const withSign = cameras.filter(({ downSign }) => downSign !== undefined);
  if (withSign.length === 0) {
    return [];
  }
  // The page of one camera, without the words that choose it, is the list of all.
  const page = new URL(withSign[0].downSign.page);
  page.searchParams.delete("CQL_FILTER");
  const { features } = await askJson(page);
  const texts = new Map(features.map((one) => [one.properties.cameraId, JSON.stringify(one)]));
  return withSign
    .filter(({ downSign }) => {
      const [, number] = downSign.page.match(/cameraId='(.+)'/);
      return texts.get(number)?.includes(downSign.words);
    })
    .map(({ id }) => id);
}

const DRIVE_BC = /^https:\/\/www\.drivebc\.ca\/images\/(\d+)\.jpg$/;
async function findDownInBritishColumbia(cameras) {
  const numbers = cameras
    .map(({ id, fullPicture }) => [id, fullPicture?.match(DRIVE_BC)?.[1]])
    .filter(([, number]) => number !== undefined);
  if (numbers.length === 0) {
    return [];
  }
  const list = await askJson("https://www.drivebc.ca/api/webcams/");
  const off = new Set(list.filter((one) => one.is_on === false).map((one) => String(one.id)));
  return numbers.filter(([, number]) => off.has(number)).map(([id]) => id);
}

async function findDownInLists(cameras) {
  // Without such a list the pictures tell what they can.
  const answers = await Promise.allSettled([
    findDownInNorway(cameras),
    findDownInBritishColumbia(cameras),
  ]);
  return new Set(answers.flatMap(({ value }) => value ?? []));
}

// The small copy does not say when the picture was taken. When the app needs to know that, the head of the full picture says it, and
// the picture itself stays there.
const isHeadEnough = ({ isImageOnly, smallPicture }) => !isImageOnly && smallPicture !== null;
const isVideo = ({ fullPicture }) => fullPicture === null;
function getAddress(camera) {
  if (isVideo(camera)) {
    return camera.video;
  }
  return isHeadEnough(camera) ? camera.fullPicture : (camera.smallPicture ?? camera.fullPicture);
}

// The first picture that is there, or the answer for the oldest one.
async function askByClock(camera) {
  let response = null;
  for (const { address } of getClockPictures(camera, Date.now())) {
    // An answer can be read only once, and who asked reads the last one.
    await response?.arrayBuffer();
    response = await get(address);
    if (response.ok) {
      return response;
    }
  }
  return response;
}

async function askPicture(camera) {
  if (camera.clock !== undefined) {
    return askByClock(camera);
  }
  const address = getAddress(camera);
  const response = await get(address, isHeadEnough(camera) ? "HEAD" : "GET");
  if (!camera.isNamedInPage || !response.ok) {
    return response;
  }
  const newest = findPictureInPage(await response.text(), camera);
  return newest === null ? null : get(new URL(newest, address));
}

// The first line of every playlist of a live video (HLS).
const isPlaylist = (bytes) => bytes.toString("utf8", 0, 20).trimStart().startsWith("#EXTM3U");

function findProblem(camera, bytes) {
  if (!isPicture(bytes)) {
    return "sends no picture";
  }
  const isCard = camera.cardWidth !== undefined && readWidth(bytes) === camera.cardWidth;
  return isCard ? "sends its notice" : null;
}

// Gives { problem, isSilent, mark }. mark: the same for two pictures with the same bytes. Gives null when only a browser can tell.
async function lookAt(camera) {
  try {
    const response = await askPicture(camera);
    if (response === null) {
      return { problem: "names no picture" };
    }
    // Read to its end in any case, so the connection is free for the next question.
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!response.ok) {
      return { problem: `answers ${response.status}`, isSilent: NOT_NOW.includes(response.status) };
    }
    // Two videos may well have the same playlist, so it gets no mark.
    if (isVideo(camera)) {
      return { problem: isPlaylist(bytes) ? null : "sends no playlist" };
    }
    // The video shows in place of the picture, so nobody asks when that one was taken.
    const needsTime = !camera.isImageOnly && !camera.video;
    if (needsTime && !response.headers.has(camera.timeHeader ?? "last-modified")) {
      return { problem: "has no time" };
    }
    if (isHeadEnough(camera)) {
      return { problem: null };
    }
    const mark = createHash("sha1").update(bytes).digest("hex");
    return { problem: findProblem(camera, bytes), mark };
  } catch (error) {
    // The host does not send all of its certificates. A browser finds the missing one by itself, and Node does not.
    if (MISSING_CERTIFICATE.includes(error.cause?.code)) {
      return null;
    }
    return SILENT;
  }
}

// So many cameras of one host in a day. The largest hosts come first, side by side, so the largest one says how long the check takes: about six
// answers a second, so this many take seven minutes of the fifteen.
const MOST_OF_HOST = 2500;
const DAY_MS = 24 * 60 * 60 * 1000;

// The cameras of a host that have their turn on this day. A host with more than MOST_OF_HOST takes two days, or three.
export function pickToday(cameras, now) {
  const parts = Math.ceil(cameras.length / MOST_OF_HOST);
  const today = Math.floor(now / DAY_MS) % parts;
  return cameras.filter((_, i) => i % parts === today);
}

// Begins at another camera each time, so a check without time for all of them never leaves out the same ones.
function startAnywhere(cameras) {
  const start = Math.floor(Math.random() * cameras.length);
  return [...cameras.slice(start), ...cameras.slice(0, start)];
}

// Asks some cameras of one host until endsAt, and gives true when the host stopped to answer.
async function askAll(cameras, seen, endsAt) {
  const left = startAnywhere(cameras);
  let silentInRow = 0;
  const work = async () => {
    while (left.length > 0 && silentInRow < MOST_SILENT && Date.now() < endsAt) {
      const camera = left.shift();
      const look = await lookAt(camera);
      if (look !== null) {
        seen.set(camera.id, look);
        silentInRow = look.isSilent ? silentInRow + 1 : 0;
      }
    }
  };
  await Promise.all(Array.from({ length: MOST_AT_ONCE }, work));
  return silentInRow >= MOST_SILENT;
}

// hosts: [name, cameras] of each. look(name, cameras) runs for some of them at a time, the largest first, because it takes the longest.
async function goThroughHosts(hosts, look) {
  const left = hosts.toSorted(([, a], [, b]) => b.length - a.length);
  const work = async () => {
    while (left.length > 0) {
      await look(...left.shift());
    }
  };
  await Promise.all(Array.from({ length: MOST_HOSTS_AT_ONCE }, work));
}

// Gives what it saw of the cameras of one host, by their ids.
async function lookAtHost(cameras, endsAt) {
  const seen = new Map();
  const hasStopped = await askAll(cameras, seen, endsAt);
  const looks = [...seen.values()];
  if (hasStopped && looks.every(({ isSilent }) => isSilent)) {
    return new Map(cameras.map(({ id }) => [id, SILENT]));
  }
  // It has had enough of us, so its silence says nothing about a camera.
  if (hasStopped) {
    return new Map([...seen].filter(([, { isSilent }]) => !isSilent));
  }
  return seen;
}

// Marks that three or more cameras share: the notice of a source, or a black picture.
function findNotices(looks) {
  const counts = new Map();
  for (const { mark } of looks) {
    counts.set(mark, (counts.get(mark) ?? 0) + 1);
  }
  counts.delete(undefined);
  return new Set([...counts].filter(([, count]) => count >= LEAST_SAME).map(([mark]) => mark));
}

// The host that takes the longest says how much room the daily check has left.
function printSlowest(times, allMs) {
  const [host, { count, ms }] = [...times].sort(([, a], [, b]) => b.ms - a.ms)[0];
  const toSeconds = (time) => Math.round(time / 1000);
  console.log(
    `${times.size} hosts in ${toSeconds(allMs)} s. The slowest: ${host}, ${count} cameras in ${toSeconds(ms)} s.`,
  );
}

// The pictures that we copy ourselves lie next to the page, and their times tell all.
const lookAtCopies = (cameras, copyTimes) =>
  cameras.map((camera) => [
    camera.id,
    getCopyTime(copyTimes, camera, Date.now()) === null ? "has no picture of the last day" : null,
  ]);

// copyTimes: the file with the times of the pictures that we copy, or null when it is not there.
// Gives a Map with the problem of each camera, or null when it works. A camera that nobody can judge now, or that had no turn today,
// is not in it.
export async function lookAtPictures(all, endsAt, copyTimes = null) {
  const copied = all.filter(({ timesFile }) => timesFile !== undefined);
  const cameras = all.filter(({ timesFile }) => timesFile === undefined);
  const startedAt = Date.now();
  const times = new Map();
  const down = await findDownInLists(cameras);
  const ofHosts = Map.groupBy(
    cameras.filter(({ id }) => !down.has(id)),
    (camera) => new URL(getAddress(camera)).host,
  );
  const hosts = [...ofHosts].map(([host, group]) => [host, pickToday(group, startedAt)]);
  const seen = new Map();
  await goThroughHosts(hosts, async (host, group) => {
    const beganAt = Date.now();
    for (const [id, look] of await lookAtHost(group, endsAt)) {
      seen.set(id, look);
    }
    times.set(host, { count: group.length, ms: Date.now() - beganAt });
  });
  if (times.size > 0) {
    printSlowest(times, Date.now() - startedAt);
  }
  // A busy source drops a question now and then, and some take a picture away for a moment when a new one comes. So who failed gets a
  // second question, after all others. Not when most cameras of the host failed.
  const failed = hosts
    .map(([host, group]) => [host, group.filter(({ id }) => seen.get(id)?.problem), group.length])
    .filter(([, some, all]) => some.length > 0 && some.length <= all / 2);
  await goThroughHosts(failed, (_, some) => askAll(some, seen, endsAt));
  const notices = findNotices(seen.values());
  return new Map([
    ...(copyTimes === null ? [] : lookAtCopies(copied, copyTimes)),
    ...[...down].map((id) => [id, "is down, says its source"]),
    ...[...seen].map(([id, { problem, mark }]) => [
      id,
      problem ?? (notices.has(mark) ? "sends the same picture as others" : null),
    ]),
  ]);
}
