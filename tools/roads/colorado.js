// src/cameras/roads/colorado.json: the road cameras of the Colorado Department of Transportation, for who looks up their own town. No
// license is written, see docs/decisions.md.
//
// list.json: https://api-511x-co.carsprogram.org/cameras/map-features, the list of the map on https://www.cotrip.org
import { readList } from "../road-pictures.js";
import { nameTown, readTown, toPlainWords } from "../road-rows.js";

const PICTURES = "https://cocam.carsprogram.org/";

// "I-25 MP 253.30 SB : 1.0 mile S of E CR 16" gives "I-25 southbound, mile 253, 1 mile south of E CR 16".
function nameSpot(text, view) {
  const [, road, mile, way = "", near] =
    /^(.*?) MP ([\d.]+)(?: ([NSEW]B))? ?:? ?(.*)$/.exec(text) ?? [];
  const looking = /^Loo\w+ (\w+)$/.exec(view)?.[1].toLowerCase();
  return [
    toPlainWords(`${road ?? text} ${way}`.trim()),
    mile && `mile ${Math.round(mile)}`,
    near &&
      toPlainWords(
        near
          .replace(/ ?\(\d\)(?: : )?/, "")
          .replace(/^([\d.]+) miles?/, (all, miles) => all.replace(miles, Number(miles))),
      ),
    looking && `looking ${looking}`,
  ]
    .filter(Boolean)
    .join(", ");
}

// "Snapshots/025S25330CAM1RHS.flv.png" is the last picture of a live video, and "Cellular/070W13325CAM1RHS-W.jpg" a plain one.
const getId = ({ address }) => address.replace(PICTURES, "").replace(/\.flv\.png$/, "");

// Some cameras have their town only in their name: "CO 9 MP 047.00 SB at CO 9/US 24 in Hartsel".
const nameTownOf = ({ name, town, ...spot }) =>
  town ?? nameTown(spot) ?? /(?:in|of) ([A-Z][a-z]+)$/.exec(name)[1];

function toRow(camera) {
  const { name, view, latitude, longitude } = camera;
  return [getId(camera), nameTownOf(camera), nameSpot(name, view), latitude, longitude];
}

export default {
  async read(folder) {
    const { features } = await readList(folder, "list.json");
    return features.flatMap(({ geometry, properties }) => {
      const [longitude, latitude] = geometry.coordinates.map((degrees) =>
        Number(degrees.toFixed(4)),
      );
      const town = readTown(properties.location.cityReference);
      return properties.views.map(({ name: view, url, videoPreviewUrl = url }) => ({
        // Two cameras have their number in place of the road: "071S14405CAM1RHS at CR 18 in Woodrow".
        name: properties.name.replace(/^\d{3}[NSEW]\w+/, properties.route),
        view,
        town,
        address: videoPreviewUrl,
        latitude,
        longitude,
      }));
    });
  },
  // One camera has no longitude.
  pickCameras: (cameras) => cameras.filter(({ longitude }) => longitude !== 0),
  // "STREAM NOT AVAILABLE". A real picture so wide is a larger file.
  isCard: ({ width, bytes }) => width === 1920 && bytes < 25_000,
  getId,
  getAddress: ({ address }) => address,
  toRow,
};
