// What the lists of New York, Nevada and Wisconsin have in common: they come out of one open list of the live videos of many states.
//
// list.json: https://services2.arcgis.com/1xpxJqyECZmZIKoc/arcgis/rest/services/VA_RoadCameras/FeatureServer/1/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=json, 2000 at a time (resultOffset), all features in one array. A fire office in Virginia keeps it.
import { toRowPlace } from "../road-look.js";
import { readList } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

const SIDES = { n: "north", e: "east", s: "south", w: "west" };
const nameSide = (all, side) => ` ${SIDES[side.toLowerCase()]} of `;
const WORDS = [
  // "I-24 e/o Old Hickory" and "I-90 E of Exit 26".
  [/ ([nesw])\/o /gi, nameSide],
  [/ ([nesw])\.? of /gi, nameSide],
  [/ [@&] (?=(?:north|east|south|west) of )/g, " "],
  [/ btw?n?\.? /g, " between "],
  [/\bEx\.? (?=\d)/gi, "Exit "],
  [
    /,? *\(?\bM\.?[MP]\.? ?(\d+(?:\.\d+)?)\)?(?=([A-Z])?)/i,
    (all, mile, next) => `, mile ${Math.round(mile)}${next ? " " : ""}`,
  ],
  [/^IR-/, "I-"],
  [/\b(I|SR|US|NY|MD|WIS) ?-?(?=\d)/g, "$1-"],
  [/\bRwis\b/g, "RWIS"],
  [/\b(?:AT|OF|NEAR|AND)\b/g, (word) => word.toLowerCase()],
  // The words in capitals, but not the roads and signs such as "RWIS" and "County HH".
  [
    /\b(?!WIS\b|RWIS\b|ICC\b|BLM\b|CIP\b|SSP\b|NYS\b|DMS\b|VMS\b)(?:[A-Z]{3,}|RD|ST|DR|LN|PK|AV|BR|CO)\b/g,
    (word) => word[0] + word.slice(1).toLowerCase(),
  ],
  [/(\d)(ST|ND|RD|TH)\b/g, (all, digit, end) => digit + end.toLowerCase()],
];

// "I-90 MP 153.00 EB West of  Exit 26" gives "I-90, mile 153 eastbound west of Exit 26".
export const nameSpotOf = (text) => {
  const start = text.replace(/\s+/g, " ").trim();
  const spot = WORDS.reduce((words, [short, plain]) => words.replace(short, plain), start);
  return toPlainWords(spot.replace(/_/g, " "))
    .replace(/(?: at)? ?,/g, ",")
    .replace(/^, |[ ,.-]+$/g, "")
    .replace(/^[a-z]/, (letter) => letter.toUpperCase());
};

// Gives a source for the videos whose address fits the pattern: its groups are the number of the camera.
export const readVideosOf = async (folder, pattern) =>
  (await readList(folder, "list.json"))
    .map(({ attributes, geometry }) => ({
      id: pattern.exec(attributes.PopupInfo)?.slice(1).join("/"),
      name: attributes.Name,
      latitude: geometry.y,
      longitude: geometry.x,
    }))
    .filter(({ id }) => id);

export function toVideoRow({ id, name, latitude, longitude }, state) {
  const [lat, lng] = toRowPlace(latitude, longitude);
  const town = nameTown({ latitude: lat, longitude: lng }) ?? state;
  // GeoNames has one such name, near Detroit.
  return [id, town.replace(/ DUPLICATE OF .*/, ""), nameSpotOf(name), lat, lng];
}
