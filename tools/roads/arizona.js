// src/cameras/roads/arizona.json: the road cameras of the Arizona Department of Transportation, for who looks up their own town.
//
// list.json, from the map office of the state, with the picture address of each one:
//   https://services6.arcgis.com/clPWQMwZfdWn4MQZ/arcgis/rest/services/ADOT_cameras/FeatureServer/0/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson&resultRecordCount=2000
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { bySharp, readList } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

const CARD_WIDTH = 540;
// A black picture, also for a night.
const MIN_CONTRAST = 4;
// A picture that stands still: it showed daylight while it was night in Arizona.
const STANDS_STILL = ["718", "769", "1244"];
// A lens that sees nothing, no picture at all, a road sign right in front, or a car park.
const BAD_VIEWS = new Set([...STANDS_STILL, "863", "904", "1024", "1173", "1430"]);

const getId = ({ properties }) => properties.Views.split("/").pop();

// "I-10 @E of 16th St" gives "I-10 at east of 16th St", and "I-40 @ 190.78" gives "I-40 at mile 191".
function nameSpot(text) {
  // SB-40: the old main street of a town, beside I-40.
  const [road, ...rest] = text.trim().replace(/^SB-/, "Business I-").split(/ ?@ ?/);
  const place = rest.join(" and ").trim();
  const number = /^(?:MP ?)?(\d+\.\d+)$/.exec(place)?.[1];
  const mile = number && `mile ${Math.round(number)}`;
  return toPlainWords(`${road} at ${mile || place}`)
    .replace(/ at (north|east|south|west) of\b/i, ", $1 of")
    .replace(/ at (\d+ miles) W of\b/, ", $1 west of")
    .replace(/POE\b/, " Port of Entry")
    .replace(/\s+/g, " ");
}

function toRow(camera) {
  const [longitude, latitude] = camera.geometry.coordinates.map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  const town = nameTown({ latitude, longitude }) ?? "Arizona";
  return [getId(camera), town, nameSpot(camera.properties.Location), latitude, longitude];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  pickCameras: (cameras) => cameras.filter((camera) => !BAD_VIEWS.has(getId(camera))),
  isNight: true,
  isCard: ({ width, contrast }) => width === CARD_WIDTH || contrast < MIN_CONTRAST,
  getId,
  getAddress: (camera) => getRoadPictures("arizona", [getId(camera)]).fullPicture,
  compare: bySharp,
  toRow,
};
