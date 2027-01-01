// src/cameras/roads/indiana.json: the road cameras of the Indiana Department of Transportation, for who looks up their own town.
//
// list.json: https://intg.carsprogram.org/cameras_v1/api/cameras, the list of the map on https://511in.org. Its video server refuses
// us, so only the pictures are here.
import { bySharp, readList } from "../road-pictures.js";
import { nameTown, readTown, toPlainWords } from "../road-rows.js";

// "STREAM NOT AVAILABLE".
const CARD_WIDTH = 1920;
// The number of the pole, such as "1-094-027-4-1 " or "gtmc-cam1".
const POLE = /^(?:\S*\d-\S+|\w+-cam\d+) ?/i;
// The road that stands before the spot already, with its mile, such as "US31/140.0 " or "US41 @ ".
const ROAD_AGAIN = /^(?:IN )?(?:I-|US ?|SR[ -]?)\d+(?:-\d+)?(?:\/[\d.]+)?(?: ?[@/&]| AT)? +(?=\S)/i;
// "OLD IN 62 SEC 1" is a part of the road that has a new way now, and "I-80 Illinois" is the end of the road there.
const OLD_ROAD = /^OLD (.+?)(?: SEC \d+)?$/;

const getAddress = ({ views }) => views[0].videoPreviewUrl;
const getId = (camera) => /IN\/(.+)\.flv\.png$/.exec(getAddress(camera))[1];

// "1-094-027-4-1 E OF SR 49" on I-94 gives "I-94, east of SR 49", and without a word of its own "I-65, mile 172".
function nameSpot({ name, location }) {
  const { linearReference } = location;
  // A crossing of two streets has no road number.
  const road =
    location.routeId === "Unknown"
      ? ""
      : `${location.routeId.replace(OLD_ROAD, "Old $1").replace(" Illinois", "")}, `;
  const place = name
    .replace(POLE, "")
    .replace(/^\W+|\W+$/g, "")
    .replace(ROAD_AGAIN, "")
    .replace(/ ?& ?/g, " and ")
    .replace(/\b(RD|ST|DR|LN|BR|CT|PL)\b/g, (word) => word[0] + word[1].toLowerCase())
    .replace(/(\d)(RD|ST|ND|TH)\b/g, (all, number, end) => number + end.toLowerCase())
    .replace(/[A-Z]{3,}/g, (word) => word[0] + word.slice(1).toLowerCase())
    .replace(/\bOf\b|\bOF\b/g, "of");
  const mile = `mile ${Math.round(linearReference)}`;
  return toPlainWords(`${road}${/[a-z]{3}|\d/i.test(place) ? place : mile}`);
}

function toRow(camera) {
  const [latitude, longitude] = [camera.location.latitude, camera.location.longitude].map(
    (degrees) => Number(degrees.toFixed(4)),
  );
  const town = readTown(camera.location.cityReference) ?? nameTown({ latitude, longitude });
  return [getId(camera), town ?? "Indiana", nameSpot(camera), latitude, longitude];
}

export default {
  // One camera has no name and no road.
  read: async (folder) =>
    (await readList(folder, "list.json")).filter(({ name }) => name !== "1-070-012-8-1"),
  isCard: ({ width }) => width === CARD_WIDTH,
  getId,
  getAddress,
  compare: bySharp,
  toRow,
};
