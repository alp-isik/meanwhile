// src/cameras/roads/peaks-of-san-diego.json: the views from the mountains of Southern California, by HPWREN of the University of
// California San Diego. Each peak looks to the north, the east, the south and the west.
//
// sites.json: https://www.hpwren.ucsd.edu/cameras/sites.js, only the object.
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const DIRECTIONS = { n: "north", e: "east", s: "south", w: "west", nw: "northwest" };

const LEFT_OUT = new Set([
  // A house stands close to it.
  "69bravo-w-mobo-c",
  // They look at a mast.
  "mp-n-hd5",
  "signal-w-mobo-c",
  "smarpk-s-mobo-c",
  "stgo-w-mobo-c",
]);
// The sites that somebody looked at. The server refused two cameras (Otay Mountain to the north, and Santa Ynez Peak), and no script
// asked it after that, so the sites behind them wait. The pictures of Red Mountain in Riverside are old.
const SEEN = new Set(
  "69bravo bh bi blkrc bm buff ch chino cp dwpgm hp lp marconi marion mg mlo mp mpo om pi rdd rm rndmsa sclm sedgwick signal sjh sm smarpk sojr starr stgo".split(
    " ",
  ),
);
const REFUSED = "om-n-mobo-c";

function readViews(sites) {
  return Object.values(sites).flatMap(({ name, lat, long, cams }) =>
    Object.entries(cams).map(([id, camera]) => ({ ...camera, id, name, lat, long })),
  );
}

export default {
  read: async (folder) => readViews(await readList(folder, "sites.json")),
  pickCameras: (cameras) =>
    cameras.filter(
      ({ id, active, imager }) =>
        active === "y" &&
        imager === "color" &&
        SEEN.has(id.split("-")[0]) &&
        id !== REFUSED &&
        !LEFT_OUT.has(id),
    ),
  toRow: ({ id, name, lat, long }) => [
    id,
    nameTown({ latitude: lat, longitude: long }) ?? "California",
    `${name}, to the ${DIRECTIONS[id.split("-")[1]]}`,
    lat,
    long,
  ],
};
