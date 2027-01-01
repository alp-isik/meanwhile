// src/cameras/roads/nebraska.json: the road cameras of the Nebraska Department of Transportation, for who looks up their own town.
//
// list.json: https://netg.carsprogram.org/cameras_v1/api/cameras, the list of the map on https://511.nebraska.gov
// pictures.json: a look at each of them, see tools/road-look.js.
// More than half of the list has its pictures at dot511.nebraska.gov, which does not answer, so only the ones at PICTURES are in.
import { readList } from "../road-pictures.js";
import { readDown, toRowPlace } from "../road-look.js";
import { nameTown, readTown, toPlainWords } from "../road-rows.js";

const PICTURES = "https://public.carsprogram.org/cameras/NE/Snapshots/";
const DAY_MS = 24 * 3600 * 1000;

const SIDES = /^(?:Looking )?(North|East|South|West)$/i;

// "NE 12" and "20 looking west" give "NE-12, looking west", and "Junction" gives "NE-35, junction".
function nameSpotOfNebraska(road, view) {
  const words = view
    .trim()
    .replace("Juction", "Junction")
    .replace(SIDES, "looking $1")
    .replace(/^(?:Hwy )?\S*\d\S* (?:looking |look )?(North|East|South|West)$/i, "looking $1")
    .replace(/^(?=\d$)/, "view ")
    .replace(/^Home$/i, "main view")
    .replace(/^Various.*$/i, "many views")
    .replace(/ (?:Overhead|Ramp)$/, (end) => end.toLowerCase());
  const isName = /\d|\b[NSEW]B /.test(words);
  const plain = toPlainWords(isName ? words : words.toLowerCase());
  return `${road.replace(/ /, "-")}, ${plain}`;
}

function toRow({ id, name, route, town, location }) {
  const [latitude, longitude] = toRowPlace(location.latitude, location.longitude);
  const place = town ?? nameTown({ latitude, longitude }) ?? "Nebraska";
  return [id, place, nameSpotOfNebraska(route, name), latitude, longitude];
}

export default {
  async read(folder) {
    const cameras = await readList(folder, "list.json");
    const times = cameras.flatMap(({ views }) => views.map((view) => view.imageTimestamp ?? 0));
    const newest = Math.max(...times);
    const views = cameras.flatMap(({ location, views }) =>
      views.map(({ name, url, imageTimestamp }) => ({
        name,
        location,
        route: location.routeId,
        town: readTown(location.cityReference),
        address: url.trim(),
        isNew: newest - imageTimestamp < DAY_MS,
      })),
    );
    const found = views
      .filter(({ address, isNew }) => address.startsWith(PICTURES) && isNew)
      .map((camera) => ({ ...camera, id: camera.address.replace(PICTURES, "") }));
    const addresses = Object.fromEntries(found.map(({ id, address }) => [id, address]));
    const isDown = await readDown(folder, addresses);
    return found.filter(({ id }) => !isDown(id));
  },
  toRow,
};
