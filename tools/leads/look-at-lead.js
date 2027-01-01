// One look at a camera: its picture, or its playlist and 10 seconds of its live video (HLS). Gives { problem, note, needsEyes } or what it
// found: { bytes, mark, modified, file } of a picture, { newest, tenSecondsMs, file } of a video.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import { promisify } from "node:util";
import { isPicture } from "../picture-size.js";
import { isVideo } from "./lead-list.js";

export const MOST_BYTES = 1.5e6;
const MOST_VIDEO_BYTES = 40e6;
const VIDEO_SECONDS = 10;
const MOST_MS = 8000;
// Some servers write the time of the question as the time of the picture.
const SAME_TIME_MS = 3000;

const run = promisify(execFile);
const toMark = (bytes) => createHash("sha1").update(bytes).digest("hex");
const toFile = (folder, address) => `${folder}/pictures/${toMark(address).slice(0, 16)}.jpg`;

function findWhyNoBrowser({ headers }) {
  const policy = headers.get("cross-origin-resource-policy");
  return policy && policy !== "cross-origin"
    ? { problem: "closed to other websites", note: `Cross-Origin-Resource-Policy: ${policy}` }
    : null;
}

function readTime(headers) {
  const modified = Date.parse(headers.get("last-modified"));
  const now = Date.parse(headers.get("date"));
  return Number.isNaN(modified) || Math.abs(now - modified) < SAME_TIME_MS
    ? null
    : new Date(modified).toISOString();
}

async function lookAtPicture(asker, address, folder) {
  const answer = await asker.ask(address, { mostBytes: MOST_BYTES });
  const problem = answer.problem ? answer : findWhyNoBrowser(answer);
  if (problem) {
    return problem;
  }
  const { bytes, headers } = answer;
  if (!isPicture(bytes)) {
    return { problem: "sends no picture", note: headers.get("content-type") ?? "" };
  }
  if (bytes.length > MOST_BYTES) {
    return { problem: "too heavy", note: "over 1.5 MB" };
  }
  const file = toFile(folder, address);
  await fs.writeFile(file, bytes);
  return { bytes: bytes.length, mark: toMark(bytes), modified: readTime(headers), file };
}

// A page of nobody asks: a server for all websites answers "*", or names it.
const FROM_ANY_PAGE = { headers: { origin: "null" } };
const isOpenToPages = ({ headers }) =>
  ["*", "null"].includes(headers.get("access-control-allow-origin"));

const getAddresses = (text) =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));

// The newest parts of a playlist, with 10 seconds or more of video.
function pickNewest(text, address) {
  const seconds = [...text.matchAll(/#EXTINF:([\d.]+)/g)].map(([, length]) => Number(length));
  const all = getAddresses(text).map((one, i) => ({
    address: new URL(one, address).href,
    seconds: seconds[i] || 0,
  }));
  let sum = 0;
  let start = all.length;
  while (start > 0 && sum < VIDEO_SECONDS) {
    start -= 1;
    sum += all[start].seconds;
  }
  return { parts: all.slice(start), seconds: sum };
}

async function askForPage(asker, address, mostBytes) {
  const answer = await asker.ask(address, { ...FROM_ANY_PAGE, mostBytes });
  return answer.problem || isOpenToPages(answer)
    ? answer
    : { problem: "closed to other websites", note: "no Access-Control-Allow-Origin" };
}

// Gives { text, address } of the list that names the parts. The first list of a playlist names only the lists of its sizes.
async function readPlaylist(asker, address) {
  let next = address;
  for (let i = 0; i < 2; i++) {
    const answer = await askForPage(asker, next, MOST_BYTES);
    if (answer.problem) {
      return answer;
    }
    const text = answer.bytes.toString();
    if (!text.trimStart().startsWith("#EXTM3U")) {
      return { problem: "sends no playlist" };
    }
    if (text.includes("#EXTINF")) {
      return { text, address: answer.address };
    }
    const [first] = getAddresses(text);
    if (first === undefined) {
      return { problem: "an empty playlist" };
    }
    next = new URL(first, answer.address).href;
  }
  return { problem: "an empty playlist" };
}

// Without ffmpeg there is only no frame.
async function saveFrame(bytes, file) {
  const part = `${file}.part`;
  await fs.writeFile(part, bytes);
  const to = ["-frames:v", "1", "-q:v", "4", file];
  await run("ffmpeg", ["-v", "error", "-y", "-protocol_whitelist", "file", "-i", part, ...to], {
    timeout: 20000,
  }).catch(() => {});
  await fs.rm(part);
  return fs.access(file).then(
    () => file,
    () => null,
  );
}

async function lookAtVideo(asker, address, folder, isAgain) {
  const list = await readPlaylist(asker, address);
  if (list.problem) {
    return list;
  }
  const { text } = list;
  if (/#EXT-X-KEY:(?!.*METHOD=NONE)/.test(text)) {
    return { problem: "locked by a key" };
  }
  if (text.includes("#EXT-X-ENDLIST")) {
    return { problem: "a recording, not live" };
  }
  const { parts, seconds } = pickNewest(text, list.address);
  const newest = parts.at(-1)?.address;
  if (isAgain) {
    return { newest };
  }
  const start = text.match(/#EXT-X-MAP:.*URI="([^"]+)"/)?.[1];
  const addresses = [
    ...(start ? [new URL(start, list.address).href] : []),
    ...parts.map((part) => part.address),
  ];
  const loaded = [];
  for (const part of addresses) {
    const answer = await askForPage(asker, part, MOST_VIDEO_BYTES);
    if (answer.problem) {
      return { ...answer, problem: `its video: ${answer.problem}` };
    }
    loaded.push(answer);
  }
  const ms = loaded.reduce((sum, answer) => sum + answer.ms, 0);
  const tenSecondsMs = Math.round((ms * VIDEO_SECONDS) / (seconds || VIDEO_SECONDS));
  if (tenSecondsMs > MOST_MS) {
    return {
      problem: "too slow",
      note: `10 s of video take ${(tenSecondsMs / 1000).toFixed(1)} s`,
    };
  }
  const bytes = Buffer.concat(loaded.slice(0, start ? 2 : 1).map((answer) => answer.bytes));
  return { newest, tenSecondsMs, file: await saveFrame(bytes, toFile(folder, address)) };
}

export const lookAtLead = (asker, lead, folder, isAgain = false) =>
  isVideo(lead)
    ? lookAtVideo(asker, lead.address, folder, isAgain)
    : lookAtPicture(asker, lead.address, folder);
