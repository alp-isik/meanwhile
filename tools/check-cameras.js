// Asks each live video and each camera once if it still works, and writes the ones that the app leaves out to a file. The job
// in .github/workflows/deploy-pages.yml runs it once a day, and puts the file next to index.html.
//
//   node tools/check-cameras.js <down.json> [--most=20]
//
// The file has the last state before, when there is one, and the new one after. --most: only so many cameras of each source, to try it.
// Live videos need the key YOUTUBE_KEY in the environment.
import fs from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { openApp } from "./app-modules.js";
import { checkCameras, readLast } from "./camera-check.js";

// The job stops this script after 20 minutes. Before that it writes what it knows.
const MOST_MS = 15 * 60 * 1000;
const endsAt = Date.now() + MOST_MS;

const { values, positionals } = parseArgs({
  options: { most: { type: "string" } },
  allowPositionals: true,
});
const [file] = positionals;
if (file === undefined) {
  throw new Error("Which file? The first lines of this file say how to run it.");
}

const app = await openApp();
const { loadAllLists } = await app.ssrLoadModule("/tools/lists.js");
const lists = await loadAllLists();
const { isLiveVideo } = await app.ssrLoadModule("/src/cameras/camera-kind.js");
const { STATION } = await app.ssrLoadModule("/src/station/station.js");
lists.films.push(STATION);
await app.close();

const mostOfSource = values.most && Number(values.most);
const last = await readLast(file);
// tools/copy-parks.js wrote it next to the page before this. Without it these cameras keep their last state.
const copyTimes = await fs
  .readFile(path.join(path.dirname(file), "parks/parks.json"), "utf8")
  .then(JSON.parse)
  .catch(() => null);
const down = await checkCameras(lists, last, new Date(), { mostOfSource, endsAt, copyTimes });
// The app counts photos and live videos apart, before it knows all cameras.
const hidden = new Set(down.hidden);
const videos = Object.values(lists)
  .flat()
  .filter((camera) => hidden.has(camera.id) && isLiveVideo(camera))
  .map(({ id }) => id);
await fs.writeFile(file, `${JSON.stringify({ ...down, videos })}\n`);
