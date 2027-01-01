// Copies the newest picture in daylight of each camera of the national parks of Japan (src/cameras/japan/parks.js): in the dark most of
// them are black. A camera that sends nothing new keeps its last picture and time, from our own site.
import fs from "node:fs/promises";
import path from "node:path";
import { getSunHeight } from "../src/globe/sky/sun.js";
import { isJpeg, readWidth } from "./picture-size.js";

const SOURCE = "https://www.sizenken.biodic.go.jp/";
const ANSWER_MS = 20 * 1000;
const PAUSE_MS = 1000;
const MOST_BYTES = 1.5 * 1024 * 1024;
const LEAST_WIDTH = 320;
// After so many cameras in a row without an answer, the source is left alone until the next run.
const MOST_SILENT = 4;
const TRIES_OF_SITE = 3;
const TRIES_OF_SOURCE = 2;
// The clock of a camera may be a little early. A picture from later than that has a wrong time.
const EARLY_MS = 10 * 60 * 1000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function ask(address) {
  const answer = await fetch(address, { signal: AbortSignal.timeout(ANSWER_MS) });
  if (!answer.ok) {
    throw new Error(`${address} answered ${answer.status}`);
  }
  return answer;
}

async function askPicture(address) {
  const bytes = Buffer.from(await (await ask(address)).arrayBuffer());
  const isGood = isJpeg(bytes) && readWidth(bytes) >= LEAST_WIDTH && bytes.length <= MOST_BYTES;
  if (!isGood) {
    throw new Error(`${address} is no picture for us (${bytes.length} bytes)`);
  }
  return bytes;
}

// The page of a camera names its pictures after their time in Japan: camera_img/43_c/image/2026/12/27/NCS20261227080003710.jpg was
// taken at 08:00:03. Gives { address, takenAt } of the newest one that shows something, or null.
export function findNewest(text, camera) {
  const isWorthALook = (ms) => camera.isGoodAtNight || getSunHeight(new Date(ms), camera) > 0;
  const pictures = text.match(/camera_img\/[\w/]+\/NCS\d{14}\d*\.jpg/g) ?? [];
  const [newest] = pictures
    .map((address) => {
      const time = address.match(/NCS(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)/);
      const [year, month, day, hour, minute, second] = time.slice(1);
      const ms = Date.parse(`${year}-${month}-${day}T${hour}:${minute}:${second}+09:00`);
      return { address: SOURCE + address, ms };
    })
    .filter(({ ms }) => ms < Date.now() + EARLY_MS && isWorthALook(ms))
    .sort((a, b) => b.ms - a.ms);
  return newest === undefined
    ? null
    : { address: newest.address, takenAt: new Date(newest.ms).toISOString() };
}

// The source answers 502 now and then, and a lost answer of our own site would lose a picture.
async function tryAgain(work, mostTries) {
  for (let tries = 1; tries < mostTries; tries++) {
    try {
      return await work();
    } catch {
      await wait(PAUSE_MS);
    }
  }
  return work();
}

// Saves the last pictures of the site, and gives their times. Before the first run there are none.
async function takeLast(cameras, folder, site) {
  let last;
  try {
    last = await tryAgain(
      async () => (await ask(`${site}/${cameras[0].timesFile}`)).json(),
      TRIES_OF_SITE,
    );
  } catch (error) {
    console.log(`No last pictures. ${error.message}`);
    return {};
  }
  const times = {};
  await Promise.all(
    cameras.map(async ({ fullPicture }) => {
      if (Number.isNaN(Date.parse(last[fullPicture]))) {
        return;
      }
      try {
        const picture = await tryAgain(() => askPicture(`${site}/${fullPicture}`), TRIES_OF_SITE);
        await fs.writeFile(path.join(folder, fullPicture), picture);
        times[fullPicture] = last[fullPicture];
      } catch (error) {
        console.log(`A last picture is lost. ${error.message}`);
      }
    }),
  );
  return times;
}

// Gives true when it has a newer picture than the last one.
async function copyNewest(camera, folder, times) {
  const { fullPicture } = camera;
  const number = path.basename(fullPicture, ".jpg");
  const page = `${SOURCE}view_new.php?no=${number}`;
  const newest = findNewest(await (await ask(page)).text(), camera);
  if (newest === null || newest.takenAt <= times[fullPicture]) {
    return false;
  }
  const picture = await tryAgain(() => askPicture(newest.address), TRIES_OF_SOURCE);
  const file = path.join(folder, fullPicture);
  // A camera that hangs sends one picture for ever, each hour with a new time.
  if (times[fullPicture] !== undefined && picture.equals(await fs.readFile(file))) {
    return false;
  }
  await fs.writeFile(file, picture);
  times[fullPicture] = newest.takenAt;
  return true;
}

// folder: the one of the built page. site: the address of the live one, or undefined.
export async function copyParks(cameras, folder, site) {
  const timesFile = path.join(folder, cameras[0].timesFile);
  await fs.mkdir(path.dirname(timesFile), { recursive: true });
  const times = site === undefined ? {} : await takeLast(cameras, folder, site);
  // Written again after each camera, so the times are right when the job stops this script.
  const saveTimes = () => fs.writeFile(timesFile, `${JSON.stringify(times)}\n`);
  await saveTimes();
  let count = 0;
  let silentInRow = 0;
  for (const camera of cameras) {
    try {
      count += (await copyNewest(camera, folder, times)) ? 1 : 0;
      silentInRow = 0;
    } catch (error) {
      console.log(`${camera.id} keeps its last picture. ${error.message}`);
      silentInRow += 1;
    }
    if (silentInRow === MOST_SILENT) {
      // GitHub shows a line that starts like this on the page of the job.
      console.log("::warning::The national parks of Japan do not answer. The last pictures stay.");
      break;
    }
    await saveTimes();
    await wait(PAUSE_MS);
  }
  console.log(`${count} new pictures, ${Object.keys(times).length} of ${cameras.length} in all.`);
}
