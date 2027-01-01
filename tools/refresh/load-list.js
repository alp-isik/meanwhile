// Loads the files of one source into a folder, and gives the rows that tools/roads/<name>.js makes of them.
import fs from "node:fs/promises";
import { fixFarTown } from "../road-rows.js";

// A list on ArcGIS sends a part at a time. More parts than this: it sends the same one again and again.
const MOST_PAGES = 40;
const keepAll = (cameras) => cameras;

async function askBytes(asker, address) {
  const answer = await asker.ask(address);
  if (answer.problem) {
    throw new Error(`${new URL(address).host}: ${answer.problem}`);
  }
  return answer.bytes;
}

async function loadPages(asker, { pages, form }) {
  const features = [];
  for (let page = 0; page < MOST_PAGES; page++) {
    const answer = JSON.parse(
      await askBytes(asker, `${pages}&resultRecordCount=1000&resultOffset=${features.length}`),
    );
    // ArcGIS says "200 OK" for an error too.
    if (!Array.isArray(answer.features)) {
      throw new Error(`${new URL(pages).host}: ${answer.error?.message ?? "sends no list"}`);
    }
    features.push(...answer.features);
    const hasMore = answer.exceededTransferLimit ?? answer.properties?.exceededTransferLimit;
    if (!hasMore || answer.features.length === 0) {
      return JSON.stringify(
        form === "whole" ? { features } : features.map(({ attributes }) => attributes),
      );
    }
  }
  throw new Error(`${new URL(pages).host}: its list has no end`);
}

// The address holds the key, so it stands in no error.
function addKey({ start, key }) {
  if (!process.env[key]) {
    throw new Error(`no ${key} in the environment`);
  }
  return start + encodeURIComponent(process.env[key]);
}

async function loadFile(asker, file) {
  if (typeof file === "string") {
    return askBytes(asker, file);
  }
  if ("key" in file) {
    return askBytes(asker, addKey(file));
  }
  return "fixed" in file ? JSON.stringify(file.fixed) : loadPages(asker, file);
}

export async function loadFiles(asker, files, folder) {
  await fs.mkdir(folder, { recursive: true });
  for (const [name, file] of Object.entries(files)) {
    await fs.writeFile(`${folder}/${name}`, await loadFile(asker, file));
  }
}

const isWhole = ([id, name, spot, latitude, longitude]) =>
  [id, name, spot].every((text) => typeof text === "string") &&
  id !== "" &&
  name !== "" &&
  Number.isFinite(latitude) &&
  Number.isFinite(longitude);

// One camera with an empty field must not stop a whole list.
function tryRow(source, camera) {
  try {
    const row = fixFarTown(source.toRow(camera));
    return isWhole(row) ? [row] : [];
  } catch {
    return [];
  }
}

// The ids of all cameras that this source names today, also of one that rests, such as at a river in the ice.
export async function readIds(source, folder) {
  const cameras = await source.read(folder);
  return new Set(cameras.flatMap((camera) => tryRow(source, camera)).map(([id]) => id));
}

// The rows of all cameras that this source would show today. An id that stands there twice counts once.
export async function readRows(source, folder) {
  const { pickCameras = keepAll, pickViews = keepAll } = source;
  const cameras = pickViews(pickCameras(await source.read(folder)));
  const rows = cameras.flatMap((camera) => tryRow(source, camera));
  return [...new Map(rows.toReversed().map((row) => [row[0], row])).values()].toReversed();
}
