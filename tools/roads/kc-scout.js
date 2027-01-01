// src/cameras/roads/kc-scout.json: the road cameras of KC Scout around Kansas City, in Kansas and in Missouri, for who looks up their
// own town.
//
// list.json: https://kstg.carsprogram.org/cameras_v1/api/cameras, the list of the map on https://www.kandrive.gov
// pictures.json: a look at each of them, see tools/road-look.js.
import { readList } from "../road-pictures.js";
import { calmWords, readDown, toRowPlace } from "../road-look.js";
import { nameTown, readTown, toPlainWords } from "../road-rows.js";

const PICTURES = "https://www.kcscout.net/TransSuite.VCS.CameraSnapshots/";
// "Last camera image missing."
const CARD_WIDTH = 320;

const WORDS = [
  [/^71SB @ 435WB$/, "US-71 SB @ I-435 WB"],
  [/^(\d{3}) (?=[NSEW]B)/, "I-$1 "],
  [/^(\S+) ([NSEW]) @/, "$1 $2B @"],
  [/@ (?:at|prior to) /i, (words) => (/at/i.test(words) ? "@ " : "before ")],
  [/@ (?=(?:before|past|after|north|south|east|west)\b|[NSEW] ?of)/i, ""],
  [/\b([NSEW]) ?of ?(?=\w)/gi, "$1 of "],
  [/\b(\d+) (?:Hwy|Highway)\b/i, "Highway $1"],
];
const QUIET = /\b(?:At|Of|Before|Past|After|(?:North|South|East|West)(?= [Oo]f\b))\b/g;

const nameSpotOfKansasCity = (text) =>
  toPlainWords(
    calmWords(WORDS.reduce((words, [short, plain]) => words.replace(short, plain), text.trim())),
  )
    .replace(QUIET, (word) => word.toLowerCase())
    .replace(/ at at /, " at ");

function toRow({ id, name, town, location }) {
  const [latitude, longitude] = toRowPlace(location.latitude, location.longitude);
  const place = town ?? nameTown({ latitude, longitude }) ?? "Kansas City";
  return [id, place, nameSpotOfKansasCity(name), latitude, longitude];
}

export default {
  async read(folder) {
    const cameras = await readList(folder, "list.json");
    const found = cameras
      .flatMap(({ name, location, views }) =>
        views.map(({ url, videoPreviewUrl }) => ({
          name,
          location,
          town: readTown(location.cityReference),
          address: videoPreviewUrl || url,
        })),
      )
      .filter(({ address }) => address.startsWith(PICTURES))
      .map((camera) => ({ ...camera, id: camera.address.replace(PICTURES, "") }));
    const addresses = Object.fromEntries(found.map(({ id, address }) => [id, address]));
    const isDown = await readDown(folder, addresses, ({ width }) => width === CARD_WIDTH);
    return found.filter(({ id }) => !isDown(id));
  },
  toRow,
};
