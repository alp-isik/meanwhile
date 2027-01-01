// src/cameras/roads/massachusetts.json: the road cameras of the Massachusetts Department of Transportation, for who looks up their own
// town.
//
// list.json: https://matg.carsprogram.org/cameras_v1/api/cameras, the list of the map on https://mass511.com. The addresses of its
// videos hold a key, so only the pictures are here: take "url" out of each view before you save the list.
import { bySharp, readList } from "../road-pictures.js";
import { nameTown, readTown, toPlainWords } from "../road-rows.js";

// "This image is temporarily unavailable".
const CARD_BYTES = 9170;
// "No video" on black, only the logo has light.
const BLACK_BRIGHT = 35;
// Only grey stripes, or a lens that sees nothing.
const BAD_VIEWS = ["406575", "406576", "407731", "407955"];
const SIDES = { NB: "northbound", EB: "eastbound", SB: "southbound", WB: "westbound" };

const getAddress = ({ views }) => views[0].videoPreviewUrl;
const getId = (camera) => /MA\/(\d+)-fullJpeg\.jpg$/.exec(getAddress(camera))[1];

// "I-90-EB-MM62.6-Palmer-Ex 63 Rt 32" gives "I-90, eastbound, mile 63, Exit 63 Route 32".
function nameSpot({ name, location }) {
  if (location.routeId === "Unknown") {
    return toPlainWords(name.split("-")[0].replace(/([a-z])([A-Z])/g, "$1 $2"));
  }
  const side = SIDES[/-([NESW]B)-/.exec(name)?.[1]];
  const mile = /-MM([\d.]+)-/.exec(name)?.[1];
  const place = name
    .replace(/^.*?-(?:[NESW]B|ME|CN)-(?:MM[\d.]+-)?/, "")
    .replace(/^[A-Z][\w. ]+-(?=.)/, "")
    .replace(/ [a-d]$| \[.*\]$/, "")
    .replace(/\bEx(?:it)? (?=\d)/g, "Exit ")
    .replace(/\bRt ?(?=\d)/g, "Route ");
  return toPlainWords(
    [location.routeId.replace(/^RT-/, "Route "), side, mile && `mile ${Math.round(mile)}`, place]
      .filter(Boolean)
      .join(", "),
  );
}

function toRow(camera) {
  const [latitude, longitude] = [camera.location.latitude, camera.location.longitude].map(
    (degrees) => Number(degrees.toFixed(4)),
  );
  const town = readTown(camera.location.cityReference) ?? nameTown({ latitude, longitude });
  return [getId(camera), town ?? "Massachusetts", nameSpot(camera), latitude, longitude];
}

export default {
  read: async (folder) =>
    (await readList(folder, "list.json")).filter((camera) => getAddress(camera)),
  pickCameras: (cameras) => cameras.filter((camera) => !BAD_VIEWS.includes(getId(camera))),
  isCard: ({ bytes, bright }) => bytes === CARD_BYTES || bright < BLACK_BRIGHT,
  getId,
  getAddress,
  compare: bySharp,
  toRow,
};
