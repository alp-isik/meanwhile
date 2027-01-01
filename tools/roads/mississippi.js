// src/cameras/roads/mississippi.json: the road cameras of the Mississippi Department of Transportation, for who looks up their own town.
// Each one has a live video, and a small picture that its server takes from the video.
//
// list.json: the answer to a POST with {} (application/json) to https://www.mdottraffic.com/default.aspx/LoadCameraData, the places on
//   the map of https://www.mdottraffic.com
// sites/1.html, and so on: https://www.mdottraffic.com/mapbubbles/camerasite.aspx?site=1, one page for each place of the list
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { findNearest, toPoints } from "../../src/globe/sphere.js";
import { readList, readText } from "../road-pictures.js";
import { nameTown, toPlainWords } from "../road-rows.js";

// The buttons of a page: the server and the number of a video, and what it shows.
const BUTTON =
  /switchImage\('https:\/\/streaming(\w+)\.mdottraffic\.com\/thumbnail\?[^']*streamname=([\w-]+)\.stream[^']*', '[^']*', '([^']*)'/g;
const WAYS = { N: "north", E: "east", S: "south", W: "west" };

// The nearest town in our list of places, but across the border.
const NOT_IN_MISSISSIPPI = ["Collierville", "Helena-West Helena"];
// Towns of Mississippi by that border, and small ones that our list does not have.
const MORE_TOWNS = [
  { name: "Byhalia", latitude: 34.87, longitude: -89.69 },
  { name: "Collins", latitude: 31.65, longitude: -89.56 },
  { name: "Fulton", latitude: 34.27, longitude: -88.41 },
  { name: "Lucedale", latitude: 30.93, longitude: -88.59 },
  { name: "Lula", latitude: 34.45, longitude: -90.48 },
  { name: "Mount Olive", latitude: 31.76, longitude: -89.65 },
  { name: "Osyka", latitude: 31.01, longitude: -90.47 },
  { name: "Saucier", latitude: 30.64, longitude: -89.14 },
  { name: "Toomsuba", latitude: 32.42, longitude: -88.5 },
];
const morePoints = toPoints(MORE_TOWNS);

function nameTownOf(spot) {
  const town = nameTown(spot);
  if (town !== null && !NOT_IN_MISSISSIPPI.includes(town)) {
    return town;
  }
  return MORE_TOWNS[findNearest(morePoints, spot).index].name;
}

async function read(folder) {
  const { d: places } = await readList(folder, "list.json");
  const all = await Promise.all(
    places.map(async ({ framehtml, lat, lon }) => {
      const [, site] = /site=(\d+)/.exec(framehtml);
      const page = await readText(folder, `sites/${site}.html`);
      return [...page.matchAll(BUTTON)].map(([, server, number, title]) => ({
        id: `${server}/${number}`,
        title,
        latitude: Number(lat.toFixed(4)),
        longitude: Number(lon.toFixed(4)),
      }));
    }),
  );
  return all.flat();
}

// "I-55 S at MM 56 PTZ" gives "I-55 at mile 56, looking south". PTZ: a camera that turns.
function nameSpot(title) {
  const words = title
    .replace(/ PTZ\b.*$/, "")
    .replace(/\bMM (?=\d)/g, "mile ")
    .replace(/\bMS River\b/g, "Mississippi River")
    .replace("TN State Line", "the Tennessee state line");
  const [, road, way, rest] = /^(.+?) ([NESW]) ((?:at|to) .+)$/.exec(words) ?? [];
  return toPlainWords(way ? `${road} ${rest}, looking ${WAYS[way]}` : words);
}

const toRow = ({ id, title, latitude, longitude }) => [
  id,
  nameTownOf({ latitude, longitude }),
  nameSpot(title),
  latitude,
  longitude,
];

export default {
  read,
  isNight: true,
  getId: ({ id }) => id,
  getAddress: ({ id }) => getRoadPictures("mississippi", [id]).fullPicture,
  toRow,
};
