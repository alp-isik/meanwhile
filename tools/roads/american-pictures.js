// What the lists of Pennsylvania and Alaska have in common: they come out of one open map file with the pictures of many states.
//
// list.kml: https://www.arcgis.com/sharing/rest/content/items/87840911a90e4563957bd32a73c32a43/data, a file of January 2025 by a private
// person. A place can have more than one picture, with ";" between them.
// pictures.json: a look at them. The first run writes addresses.json, and says how to make it.
import { calmWords, toRowPlace } from "../road-look.js";
import { readText } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

const readTag = (placemark, tag) =>
  (new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(placemark)?.[1] ?? "")
    .replaceAll("&amp;", "&")
    .trim();

// Gives { id, name, latitude, longitude } for each picture whose address fits the pattern: its group is the number of the camera.
export async function readPicturesOf(folder, pattern) {
  const placemarks = (await readText(folder, "list.kml")).split("<Placemark").slice(1);
  return placemarks.flatMap((placemark) => {
    const [longitude, latitude] = readTag(placemark, "coordinates").split(",").map(Number);
    const ids = readTag(placemark, "description")
      .split(";")
      .map((address) => pattern.exec(address.trim())?.[1])
      .filter(Boolean);
    return ids.map((id) => ({ id, name: readTag(placemark, "name"), latitude, longitude }));
  });
}

export const nameSpotOf = (text) =>
  toPlainWords(
    calmWords(text)
      .replace(/ & /g, " and ")
      .replace(/\bHwy\b/g, "Highway")
      .replace(/\b([NESW])\/B\b/g, "$1B")
      .replace(/ (?:Co\.|County)$/, " County")
      .replace(/ @ (?=[^@]*@)/, ", ")
      .replace(/ (?:@ )?M[MP] ?(\d+(?:\.\d+)?)/, (all, mile) => `, mile ${Math.round(mile)}`),
  ).replace(/ ,/g, ",");

export function toPictureRow({ id, name, latitude, longitude }, state) {
  const [lat, lng] = toRowPlace(latitude, longitude);
  return [id, nameTown({ latitude: lat, longitude: lng }) ?? state, nameSpotOf(name), lat, lng];
}
