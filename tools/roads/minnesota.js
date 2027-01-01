// src/cameras/roads/minnesota.json: the road cameras of the Minnesota Department of Transportation, for who looks up their own town. No
// license is written, see docs/decisions.md.
//
// list.json: https://api-511x-mn.carsprogram.org/cameras/map-features, the list of the map on https://511mn.org
import { readList } from "../road-pictures.js";
import { nameTown, readTown, toPlainWords } from "../road-rows.js";

const PICTURES = "https://public.carsprogram.org/cameras/MN/";
// Only a view with an open video has one, and its number is the one of the picture.
const VIDEO = /^https:\/\/video\.dot\.state\.mn\.us\/public\/(.+)\.stream\/playlist\.m3u8$/;
const WORDS = [
  [/T\.H\. ?/g, "Highway "],
  [/U\.S\. ?/g, "US "],
  [/C\.S\.A\.H\. ?|C\.R\. ?|\bCo Rd\b|\bCR-/g, "County Road "],
];

// "U.S.169 NB @ Broadway St (T.H.21 - MP 99.5)" gives "US 169 northbound, mile 100, at Broadway St". "T.H.52 (Coates - MP 110.4) View 4"
// gives "Highway 52, mile 110, view 4": a weather station looks at up to five things.
function nameSpot(text) {
  const mile = /MP ?([\d.]+)/.exec(text)?.[1];
  const view = / View (\d)/.exec(text)?.[1];
  const plain = WORDS.reduce((name, [word, long]) => name.replace(word, long), text);
  const [road, ...near] = plain
    .replace(/ ?\(.*\)?/, "")
    .replace(/ View \d+/, "")
    .split(/ (?=@|[NSEW] of )/);
  return [road, mile && `mile ${Math.round(mile)}`, near.join(" "), view && `view ${view}`]
    .filter(Boolean)
    .map(toPlainWords)
    .join(", ");
}

const getId = ({ address }) => address.replace(PICTURES, "");

// A few stations have their town only in their name.
const nameTownOf = ({ name, town, ...spot }) =>
  town ?? /\((.+?) - MP/.exec(name)?.[1] ?? nameTown(spot);

function toRow(camera) {
  const { name, latitude, longitude } = camera;
  return [getId(camera), nameTownOf(camera), nameSpot(name), latitude, longitude];
}

export default {
  async read(folder) {
    const { features } = await readList(folder, "list.json");
    return features.flatMap(({ geometry, properties }) => {
      const [longitude, latitude] = geometry.coordinates.map((degrees) =>
        Number(degrees.toFixed(4)),
      );
      const town = readTown(properties.location.cityReference);
      return properties.views.map(({ name, url, videoPreviewUrl = url }) => ({
        name,
        town,
        address: videoPreviewUrl,
        video: VIDEO.exec(url)?.[1] ?? null,
        latitude,
        longitude,
      }));
    });
  },
  getId,
  getAddress: ({ address }) => address,
  getVideo: ({ video }) => video,
  toRow,
};
