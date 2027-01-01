// Asks the playlist of an open video (HLS) two times if it is live: it has a new part a minute later.
import { sleep } from "./chrome.js";

const ANSWER_MS = 10000;
// A live playlist has a new part by then.
const LEAST_WAIT_MS = 60 * 1000;

async function readText(address) {
  try {
    const response = await fetch(address, { signal: AbortSignal.timeout(ANSWER_MS) });
    return response.ok ? await response.text() : "";
  } catch {
    return "";
  }
}

const getAddresses = (list) => list.split("\n").filter((line) => line && !line.startsWith("#"));

// The last part of the video that a playlist names, or null without one.
const readNewestPart = async (address) => getAddresses(await readText(address)).at(-1) ?? null;

// A playlist names the parts of the video, or first the lists of its sizes, and each one of them the parts.
async function findParts(address) {
  const text = await readText(address);
  if (text.includes("#EXTINF")) {
    return address;
  }
  const list = getAddresses(text)[0];
  return list === undefined ? null : new URL(list, address).href;
}

// Runs ask(item) for each item, so many at a time.
async function askEach(items, atOnce, ask) {
  const waiting = [...items];
  const askNext = async () => {
    while (waiting.length > 0) {
      await ask(waiting.shift());
    }
  };
  await Promise.all(Array.from({ length: atOnce }, askNext));
}

// addresses: { id: the address of a playlist }. Gives { id: true for a live one }. atOnce: how many questions run at a time, 1 for one small server.
export async function findLive(addresses, atOnce = 1) {
  const first = [];
  await askEach(Object.entries(addresses), atOnce, async ([id, address]) => {
    const parts = await findParts(address);
    first.push({ id, parts, atMs: Date.now(), part: parts && (await readNewestPart(parts)) });
  });
  const live = {};
  await askEach(first, atOnce, async ({ id, parts, atMs, part }) => {
    await sleep(part === null ? 0 : Math.max(0, atMs + LEAST_WAIT_MS - Date.now()));
    const next = part && (await readNewestPart(parts));
    live[id] = Boolean(next) && next !== part;
  });
  return live;
}
