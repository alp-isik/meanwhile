// Gives the road cameras of a source that has pictures also their open live videos (HLS): the sixth part of their rows in
// src/cameras/roads/<source>.json. Run it after build-roads.js, with the same folder. A camera whose video is not live keeps its picture alone.
//
//   node tools/add-road-videos.js <source> <folder>
//
// tools/roads/<source>.js says what the video of a camera is: getVideo(camera), as in its row, or null without one.
// <folder>/live.json holds which ones are live: { id: true }. Take it away for a new look.
import fs from "node:fs/promises";
import { getRoadPictures } from "../src/cameras/roads/roads.js";
import { findLive } from "./live-playlists.js";
import { writeRows } from "./road-rows.js";

// The sources with thousands of videos have many servers.
const AT_ONCE = 8;

const [name, folder] = process.argv.slice(2);
const list = new URL(`../src/cameras/roads/${name}.json`, import.meta.url);
const { default: source } = await import(`./roads/${name}.js`);
const cameras = await source.read(folder);
const videos = new Map(cameras.map((camera) => [source.getId(camera), source.getVideo(camera)]));

const today = JSON.parse(await fs.readFile(list, "utf8"));
const rows = today.map((row) => {
  const video = videos.get(row[0]) ?? null;
  return video === null ? row.slice(0, 5) : [...row.slice(0, 5), video];
});
const addresses = Object.fromEntries(
  rows.filter((row) => row.length > 5).map((row) => [row[0], getRoadPictures(name, row).video]),
);

const file = `${folder}/live.json`;
const live = await fs
  .readFile(file, "utf8")
  .then(JSON.parse)
  .catch(() => findLive(addresses, AT_ONCE));
await fs.writeFile(file, JSON.stringify(live));
await writeRows(
  list,
  rows.map((row) => (live[row[0]] ? row : row.slice(0, 5))),
);
const count = rows.filter((row) => row.length > 5 && live[row[0]]).length;
console.log(`${count} of ${rows.length} cameras have a live video`);
