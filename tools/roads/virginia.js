// src/cameras/roads/virginia.json: the road cameras of the Virginia Department of Transportation and the cities on its map, for who looks
// up their own town. No license is written, see docs/decisions.md.
//
// list.json: https://511.vdot.virginia.gov/services/511/map/layers/map/cams, the list of the map on https://511.vdot.virginia.gov
import { findNearest, toPoints } from "../../src/globe/sphere.js";
import { readList } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

const PICTURES = "https://snapshot.vdotcameras.com/thumbs/";
// "https://media-sfs5.vdotcameras.com/rtplive/NO0353/playlist.m3u8" gives "5/NO0353".
const VIDEO = /^https:\/\/media-sfs(\d)\.vdotcameras\.com\/rtplive\/([^/]+)\/playlist\.m3u8$/;
// Branches right in front, or a lens full of dirt.
const BAD_VIEWS = ["HR0201", "sen4y4xerxtif5rr57q9lb668kj15d10"];
// "STREAM NOT AVAILABLE".
const CARD_WIDTH = 1920;

// The nearest town in our list of places, but across the border.
const NOT_IN_VIRGINIA =
  /^(Augusta|Bellevue|Bloomingdale|Foggy Bottom|Kingsport|Mount Airy|Princeton|Southwest Waterfront)$/;
// Towns of Virginia by that border, and small ones that our list does not have.
const MORE_TOWNS = [
  { name: "Appomattox", latitude: 37.36, longitude: -78.83 },
  { name: "Arlington", latitude: 38.87, longitude: -77.06 },
  { name: "Bergton", latitude: 38.76, longitude: -78.96 },
  { name: "Bracey", latitude: 36.6, longitude: -78.14 },
  { name: "Brookneal", latitude: 37.05, longitude: -78.94 },
  { name: "Buchanan", latitude: 37.53, longitude: -79.68 },
  { name: "Castlewood", latitude: 36.89, longitude: -82.28 },
  { name: "Clintwood", latitude: 37.15, longitude: -82.46 },
  { name: "Cross Junction", latitude: 39.35, longitude: -78.29 },
  { name: "Dillwyn", latitude: 37.54, longitude: -78.46 },
  { name: "Elkton", latitude: 38.41, longitude: -78.62 },
  { name: "Floyd", latitude: 36.91, longitude: -80.32 },
  { name: "Gate City", latitude: 36.64, longitude: -82.58 },
  { name: "Gore", latitude: 39.26, longitude: -78.33 },
  { name: "Gretna", latitude: 36.95, longitude: -79.36 },
  { name: "Grundy", latitude: 37.28, longitude: -82.1 },
  { name: "Gum Spring", latitude: 37.78, longitude: -77.9 },
  { name: "Gwynn", latitude: 37.5, longitude: -76.29 },
  { name: "Jonesville", latitude: 36.69, longitude: -83.11 },
  { name: "Ladysmith", latitude: 38.02, longitude: -77.51 },
  { name: "Lambsburg", latitude: 36.58, longitude: -80.76 },
  { name: "Lawrenceville", latitude: 36.76, longitude: -77.85 },
  { name: "Lovingston", latitude: 37.76, longitude: -78.87 },
  { name: "Monterey", latitude: 38.41, longitude: -79.58 },
  { name: "New Kent", latitude: 37.52, longitude: -76.98 },
  { name: "New Market", latitude: 38.65, longitude: -78.67 },
  { name: "Pennington Gap", latitude: 36.76, longitude: -83.03 },
  { name: "Pound", latitude: 37.12, longitude: -82.6 },
  { name: "Rawley Springs", latitude: 38.51, longitude: -79.06 },
  { name: "Rocky Gap", latitude: 37.25, longitude: -81.12 },
  { name: "Rocky Mount", latitude: 37.0, longitude: -79.89 },
  { name: "South Hill", latitude: 36.73, longitude: -78.13 },
  { name: "Sperryville", latitude: 38.66, longitude: -78.23 },
  { name: "Tappahannock", latitude: 37.93, longitude: -76.86 },
  { name: "Vansant", latitude: 37.23, longitude: -82.1 },
  { name: "West Point", latitude: 37.53, longitude: -76.8 },
  { name: "White Stone", latitude: 37.64, longitude: -76.39 },
  { name: "Wylliesburg", latitude: 36.86, longitude: -78.59 },
];
const morePoints = toPoints(MORE_TOWNS);

function nameTownOf(spot) {
  const town = nameTown(spot);
  if (town !== null && !NOT_IN_VIRGINIA.test(town)) {
    return town;
  }
  return MORE_TOWNS[findNearest(morePoints, spot).index].name;
}

// "(BWMT Portable)" and "(Portable 05)": a camera on a trailer, with the number that only the source knows.
const TRAILER = / ?\((?:\w+ )?Portable(?: \d+)?\)/;

// "I-95 / MM 149.1 / SB" gives "I-95, mile 149, southbound".
const nameSpot = (text) =>
  text
    .replace(TRAILER, "")
    .split("/")
    .map((part) => part.trim())
    .filter((part) => !["", "M", "MM", "MD", "Median"].includes(part))
    .map((part) =>
      toPlainWords(part.replace(/\bMM ([\d.]+)/, (all, mile) => `mile ${Math.round(mile)}`)),
    )
    .join(", ")
    .replace(/\.$/, "");

const getId = ({ properties }) =>
  properties.image_url.replace(PICTURES, "").replace(/\.flv\.png$/, "");

function toRow({ geometry, properties }) {
  const [east, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
  // One camera has lost the minus of its longitude.
  const longitude = -Math.abs(east);
  const town = nameTownOf({ latitude, longitude });
  return [getId({ properties }), town, nameSpot(properties.description), latitude, longitude];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  isNight: true,
  isCard: ({ width }) => width === CARD_WIDTH,
  getId,
  getAddress: ({ properties }) => properties.image_url,
  getVideo: ({ properties }) => VIDEO.exec(properties.https_url)?.slice(1).join("/") ?? null,
  pickViews: (cameras) => cameras.filter((camera) => !BAD_VIEWS.includes(getId(camera))),
  toRow,
};
