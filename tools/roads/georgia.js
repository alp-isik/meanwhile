// src/cameras/roads/georgia.json: the road cameras of the Georgia Department of Transportation, for who looks up their own town.
//
// list.json: the answer of its API for developers, with the free key of an account (GEORGIA_KEY in .env, at most 10 calls a minute):
//   https://511ga.org/api/v2/get/cameras?format=json&key=<key>
// pictures.json: a look at a part of them, see tools/road-look.js. robots.txt of the site closes /map/map, not the pictures at /map/Cctv.
// The number of a row is the one of the view, not of the camera. The office gives a camera a new number now and then, and the old one goes on
// for a while with the same picture: so match new numbers with our rows by name and place before they come in, or they come in twice.
import { readList } from "../road-pictures.js";
import { calmWords, readDown, toRowPlace } from "../road-look.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// "Stream not available" and "Camera error", as wide as a real picture.
const CARD_BYTES = [7574, 11908];
// A black or gray picture without a road. The smallest one of a road at night has 100,000.
const EMPTY_BYTES = 4000;

const SIDES = { N: "north", S: "south", E: "east", W: "west" };
const WORDS = [
  // The office replaced "san" with "SSP" in all names: "PleaSSPtdale", "SSPdy Plains".
  [/\bSSP/g, "San"],
  [/SSP/g, "san"],
  // Clayton County writes its two main roads with their first letters.
  [/\/OD\b/, "/Old Dixie Hwy"],
  [/\/TB\b/, "/Tara Blvd"],
  [/\bCW Grant\b/, "C W Grant"],
  [/\bM\.?L\.?K\b/gi, "M L King"],
  [/\bHS\b/, "High School"],
  [/\bMS\b/, "Middle School"],
  [/ at ([NSEW])(?:orth|outh|ast|est)? Of\b/i, (all, side) => ` ${SIDES[side.toUpperCase()]} of`],
  [/ at Near\b/i, " near"],
  // The lights for people on foot.
  [/ PHB\b/, ""],
  [/\bNWC EL\b/, "Express Lanes"],
  // "GDOT-0251: " and the county at the end.
  [/^[\w-]+: ?/, ""],
  [/ \([^)]*\)$/, ""],
  // The express lanes.
  [/^[A-Z]+_EL\//, "Express lanes of "],
  [/\b[A-Z]+_EL\//, ""],
  [/ MM (\d+(?:\.\d+)?)/, (all, mile) => `, mile ${Math.round(mile)}`],
  [/ CCW\b/, " counterclockwise"],
  [/ CW\b/, " clockwise"],
  // "SR20" and "LenoxRd" are one word there.
  [/\b(SR|US|I) ?-?(\d+)/g, "$1-$2"],
  [/([a-z])([A-Z])(?!c?[A-Z]|$)/g, "$1 $2"],
  [/\bMc ([A-Z])/g, "Mc$1"],
  [/\b(SR|US|I)-(\d+)([NSEW])\b/g, "$1-$2 $3"],
];

export const nameSpotOfGeorgia = (text) => {
  const spot = WORDS.reduce((words, [short, plain]) => words.replace(short, plain), text.trim());
  return toPlainWords(calmWords(spot).replace(/ ?\/ ?/g, " / ")).replace(/ ,/g, ",");
};

function toRow({ id, Location, Latitude, Longitude }) {
  // One of them stands in China, without its minus.
  const [latitude, longitude] = toRowPlace(Latitude, -Math.abs(Longitude));
  const town = nameTown({ latitude, longitude }) ?? "Georgia";
  return [id, town, nameSpotOfGeorgia(Location), latitude, longitude];
}

// Each view that sends a picture is a camera of its own. One without a place stands at 0, 0.
const listViews = (cameras) =>
  cameras
    .filter(({ Latitude }) => Latitude !== 0)
    .flatMap(({ Views, ...camera }) =>
      Views.filter(({ Status }) => Status === "Enabled").map(({ Id, Url }) => ({
        ...camera,
        id: String(Id),
        address: Url,
      })),
    );

export default {
  async read(folder) {
    const cameras = listViews(await readList(folder, "list.json"));
    const addresses = cameras.map(({ id, address }) => [id, address]);
    const isCard = ({ bytes }) => bytes < EMPTY_BYTES || CARD_BYTES.includes(bytes);
    const isDown = await readDown(folder, Object.fromEntries(addresses), isCard);
    return cameras.filter(({ id }) => !isDown(id));
  },
  toRow,
};
