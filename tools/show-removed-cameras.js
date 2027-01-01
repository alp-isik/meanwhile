// Makes a page with every camera that was in a list and is not any more, with its picture, the day it left and why:
//   node tools/show-removed-cameras.js <folder>
// It reads the history of the lists, so nobody has to write anything down: the why is the message of the commit that took the camera out.
// It asks no server. The browser loads the pictures when a group opens. The page is for our own eyes and stays out of the repo.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getRoadPictures } from "../src/cameras/roads/roads.js";
import { listRemoved } from "./removed-cameras.js";

const ROADS = "src/cameras/roads";
const FILMS = "src/films/more-films.json";
const PAGE = new URL("./removed-cameras.html", import.meta.url);
const CLOCK = new URL("../src/data/clock-picture.js", import.meta.url);

const folder = process.argv[2];
if (folder === undefined) {
  console.error("Say where the page goes: node tools/show-removed-cameras.js <folder>");
  process.exit(1);
}

const WAY = ["--no-merges", "--reverse", "-p", "-U0", "--format=@@@%as|%s%n%b"];
const history = execFileSync("git", ["log", ...WAY, "--", ROADS, FILMS], {
  maxBuffer: 2 ** 31 - 1,
}).toString();

const files = readdirSync(ROADS)
  .filter((name) => name.endsWith(".json"))
  .map((name) => `${ROADS}/${name}`);
const lists = Object.fromEntries(
  [...files, FILMS].map((file) => [file, JSON.parse(readFileSync(file, "utf8"))]),
);

// The picture and the link of one row. The other lists that are gone have neither any more.
function getLinks(file, row) {
  if (file === FILMS) {
    return {
      picture: `https://i.ytimg.com/vi/${row[0]}/mqdefault.jpg`,
      link: `https://www.youtube.com/watch?v=${row[0]}`,
    };
  }
  const list = path.basename(file, ".json");
  try {
    const { smallPicture, fullPicture, video, clock } = getRoadPictures(list, row);
    const picture = smallPicture ?? fullPicture ?? null;
    return { picture, link: fullPicture ?? video ?? null, clock };
  } catch {
    return { picture: null, link: null };
  }
}

const removed = listRemoved(history, lists).map(({ file, row, day, why }) => {
  const [id, name, spot, latitude, longitude] = row;
  const list = path.basename(file, ".json");
  return { id: `${list}/${id}`, name, spot, latitude, longitude, day, why, ...getLinks(file, row) };
});

mkdirSync(folder, { recursive: true });
const page = path.join(folder, "index.html");
// "<" in a name must not end the script.
const data = JSON.stringify(removed).replaceAll("<", "\\u003c");
writeFileSync(
  page,
  readFileSync(PAGE, "utf8")
    .replace("[/* cameras */]", () => data)
    .replace("/* clock */", () => readFileSync(CLOCK, "utf8").replaceAll("export ", "")),
);
console.log(`${removed.length} cameras: ${page}`);
