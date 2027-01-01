// src/cameras/roads/north-yorkshire.json: the winter road cameras of North Yorkshire Council in England, in its moors and dales. No license
// is written, see docs/decisions.md.
//
// page.html: https://www.northyorks.gov.uk/road-cameras-and-weather-conditions, the names of the cameras
// markers.json: https://www.northyorks.gov.uk/nycc_weather_cameras/markers, the points on its map
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readList, readText } from "../road-pictures.js";

// <span class="accordion-pane__heading">A169 Hole of Horcum</span> ... src="/nycc_weather_cameras/cameras/12919"
const VIEW = /accordion-pane__heading">([^<]+)<|src="\/nycc_weather_cameras\/cameras\/([^"]+)"/g;
// "No Images!"
const CARD_WIDTH = 320;
// Its picture was from the day before.
const STILL = ["12918"];

const getStation = (id) => id.split("&")[0];

async function read(folder) {
  const page = await readText(folder, "page.html");
  const { features } = await readList(folder, "markers.json");
  // A station with two cameras has one point on the map.
  const points = new Map(
    features.map(({ geometry, properties }) => [
      getStation(properties.Weblink.split("/").pop()),
      geometry.coordinates.map((degrees) => Number(degrees.toFixed(4))),
    ]),
  );
  const cameras = [];
  let name;
  for (const [, heading, address] of page.matchAll(VIEW)) {
    name = heading ?? name;
    if (address) {
      const id = address.replace("&amp;", "&");
      const [longitude, latitude] = points.get(getStation(id));
      cameras.push({ id, name, latitude, longitude });
    }
  }
  return cameras;
}

// "A169 Blue Bank (downhill) (near Sleights)" is at Blue Bank, "A63 Selby Bypass" at Selby.
const namePlace = (name) => name.replace(/^\w+ | \(.*$| bypass$/gi, "");

const toRow = ({ id, name, latitude, longitude }) => [
  id,
  namePlace(name),
  name,
  latitude,
  longitude,
];

export default {
  read,
  isNight: true,
  isCard: ({ width }) => width === CARD_WIDTH,
  pickViews: (cameras) => cameras.filter(({ id }) => !STILL.includes(id)),
  getId: ({ id }) => id,
  getAddress: ({ id }) => getRoadPictures("north-yorkshire", [id]).fullPicture,
  toRow,
};
