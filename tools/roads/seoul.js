// src/cameras/roads/seoul.json: the main roads, bridges and junctions of Seoul and of Ansan, its neighbour, live videos only.
//
// index.json: the cameras of topis-seoul and ansan in Argus, an open index of public cameras (https://github.com/GoSlowPoke168/Argus, MIT),
// as [{ id, name, latitude, longitude }]. id: the city and the name of its stream, "seoul/sd1_ch47" for sd1/ch47.stream. The first
// half of Seoul and all of Ansan were asked for a picture, and the ones that gave none are not in it.
import { readList } from "../road-pictures.js";

// A camera with a home or a school in its name stays out, as in the other cities of South Korea. A university may stay.
const IS_HOME_OR_SCHOOL =
  /\b(?:apartments?|complex|(?:high|middle|elementary|primary) school)\b|shindongan/i;
// Most videos of these two servers of Seoul stop in Chrome after the first part.
const BREAKS_IN_CHROME = /^seoul\/edge1[23]_/;
// Only a blur.
const OUT = new Set(["seoul/edge6_ch70"]);
const CITIES = { seoul: "Seoul", ansan: "Ansan" };

// The index writes some names in more than one way.
const FIXES = [
  [/, (?:Seoul|Ansan)$/, ""],
  [
    /\b(?:Four|Three|Five)-way (?:Intersection|Junction)\b|\b(?:Intersection|Junction)\b/gi,
    "junction",
  ],
  [/\bInterchange\b|\bIC\b/g, "interchange"],
  [/\bJC\b|\bJCT\b/g, "junction"],
];

const cleanName = (name) =>
  FIXES.reduce((words, [wrong, right]) => words.replace(wrong, right), name.trim());

export default {
  read: (folder) => readList(folder, "index.json"),
  pickCameras: (cameras) =>
    cameras.filter(
      ({ id, name }) => !IS_HOME_OR_SCHOOL.test(name) && !BREAKS_IN_CHROME.test(id) && !OUT.has(id),
    ),
  toRow: ({ id, name, latitude, longitude }) => [
    id,
    CITIES[id.split("/")[0]],
    cleanName(name),
    latitude,
    longitude,
  ],
};
