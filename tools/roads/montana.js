// src/cameras/roads/montana.json: the cameras at the weather stations of Montana (Montana Mesonet of the University of Montana, CC BY 4.0),
// out on the prairie and in the valleys of the mountains.
//
// stations.json: https://mesonet.climate.umt.edu/api/stations?type=json
// photos.json:   https://mesonet.climate.umt.edu/api/photos/?type=json
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// To the north stands the rain gauge of the station, and to the south its solar panel.
const VIEWS = { E: "east", W: "west" };
// A look by day: the picture of noon on the day before.
const NOON = "2026-12-26T12:00:00";

// The mesonet paints a wide black box over a part of these.
const HIDDEN = new Set(["acebarth/w", "acefoxcr/e", "acejudit/w", "acesunpr/w"]);

const getId = ({ station, view }) => `${station.station}/${view.toLowerCase()}`;

function toRow(camera) {
  const { name, latitude, longitude } = camera.station;
  const town = nameTown({ latitude, longitude });
  const spot = `${name} weather station, looking ${VIEWS[camera.view]}`;
  return [getId(camera), town ?? name, spot, latitude, longitude];
}

export default {
  async read(folder) {
    const stations = await readList(folder, "stations.json");
    const photos = await readList(folder, "photos.json");
    const byId = new Map(stations.map((station) => [station.station, station]));
    return photos.flatMap((photo) =>
      photo["Photo Directions"]
        .map((direction) => ({
          station: byId.get(photo["Station ID"]),
          view: direction[0],
          direction,
        }))
        .filter(({ station, view, direction }) => station && view in VIEWS && direction[1] === " "),
    );
  },
  pickCameras: (cameras) => cameras.filter((camera) => !HIDDEN.has(getId(camera))),
  getId,
  getAddress: (camera) =>
    `https://mesonet.climate.umt.edu/api/photos/${getId(camera)}/?web=true&dt=${NOON}`,
  toRow,
};
