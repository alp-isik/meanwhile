// src/cameras/roads/skaping.json: the views of Skaping, ski areas, beaches, harbors and towns, most of them in France.
//
// cameras.json: what each page of https://www.skaping.com/sitemap.players.xml says about its camera, and about the others around it:
//   { page: { label, lat, lon, img } }, img is the address of its newest picture.
// clock.json: { page: [times, newest] }. times: "111" when it had a picture of 12:00, 12:30 and 13:10 on that day, and "110" for one each
//   half hour: the app asks for the last three times of 10 minutes, so it finds both. The others name their pictures after any minute, so
//   the app cannot know the address. newest: the time of the newest one, "22-00".
//
// Two harbors of Norway name theirs by a steady minute of their own. The page of Båtsfjord stands in no list:
// https://weathercam.kystnor.no/port-of-batsfjord.
import { MINUTES_LATE_AT_SKAPING } from "../../src/cameras/roads/skaping-minutes.js";
import { readList } from "../road-pictures.js";
import { nameTown, nameView } from "../road-rows.js";
import { findZone } from "../webcam-zone.js";

const PICTURE =
  /^https:\/\/skaping\.s3\.gra\.io\.cloud\.ovh\.net\/(.+)\/\d{4}\/\d\d\/\d\d\/large\//;
// Later it is night, and the clock would find no picture.
const STILL_ON_AT = "21-00";
const LEFT_OUT = new Set([
  // The yard of a building.
  "le-touquet/poste-central/vue-patio",
]);

// With words of our own: the page says only "Port of Alta".
const NAMES = {
  "port-of-alta": ["Alta", "The harbor and the town from the mountain"],
  "port-of-batsfjord": ["Båtsfjord", "The harbor of Båtsfjord"],
};

// "Webcam - Pic du Midi" is "Pic du Midi", and "Webcam de Narbonne-Plage" is "Narbonne-Plage".
function cleanLabel(label) {
  const [name] = label
    .replace(/^Webcams? (en direct |panoramique |6k 24\/24 )?((-|à|de la|de|du) )?/, "")
    .split(" | ");
  return name[0].toUpperCase() + name.slice(1);
}

export default {
  async read(folder) {
    const clock = await readList(folder, "clock.json");
    return Object.entries(await readList(folder, "cameras.json")).map(([page, camera]) => {
      const [times, newest] = clock[page] ?? ["", ""];
      return { ...camera, id: PICTURE.exec(camera.img)?.[1], times, newest };
    });
  },
  pickCameras: (cameras) =>
    cameras.filter(
      ({ id, times, newest }) =>
        id !== undefined &&
        (id in MINUTES_LATE_AT_SKAPING ||
          (times.startsWith("11") && newest >= STILL_ON_AT && !LEFT_OUT.has(id))),
    ),
  toRow({ id, label, lat, lon }) {
    const spot = { latitude: Number(lat), longitude: Number(lon) };
    if (id in NAMES) {
      return [id, ...NAMES[id], spot.latitude, spot.longitude, findZone(spot)];
    }
    const view = cleanLabel(label);
    const town = nameTown(spot) ?? view.split(" - ")[0];
    return [id, town, nameView(view, town), spot.latitude, spot.longitude, findZone(spot)];
  },
};
