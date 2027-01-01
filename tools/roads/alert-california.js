// src/cameras/roads/alert-california.json: the cameras that watch for wildfires from the mountains of California (ALERTCalifornia, University
// of California San Diego, CC BY-NC-ND 4.0), for who looks up their own town.
//
// list.json: https://cameras.alertcalifornia.org/public-camera-data/all_cameras-v3.json
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const HOUR_S = 3600;
const PICTURES = "https://cameras.alertcalifornia.org/public-camera-data";
const LONG = [
  [/\bMtn\./g, "Mountain"],
  [/\bMt\./g, "Mount"],
  [/\bPk\.?(?= |$)/g, "Peak"],
];

const getStream = ({ properties }) => properties.stream_ids[0];
// "Bald Mtn. (Yolo) 2" gives "Bald Mountain (Yolo), camera 2".
const nameSpot = (name) =>
  LONG.reduce((text, [short, word]) => text.replace(short, word), name)
    .replace(/ (\d)$/, ", camera $1")
    .trim();

function toRow(camera) {
  const [longitude, latitude] = camera.geometry.coordinates.map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  const spot = nameSpot(camera.properties.name);
  const place = spot.replace(/, camera \d$/, "");
  return [getStream(camera), nameTown({ latitude, longitude }) ?? place, spot, latitude, longitude];
}

export default {
  read: async (folder) => (await readList(folder, "list.json")).features,
  // The ones that sent a picture in the last hour of the list.
  pickCameras(cameras) {
    const getTime = ({ properties }) => properties.last_frame_ts ?? 0;
    const newest = Math.max(...cameras.map(getTime));
    return cameras.filter(
      (camera) =>
        camera.properties.state === "CA" &&
        camera.properties.stream_ids?.length > 0 &&
        newest - getTime(camera) < HOUR_S,
    );
  },
  getId: getStream,
  getAddress: (camera) => `${PICTURES}/${getStream(camera)}/latest-frame.jpg`,
  // Only the logos on black: no picture comes from the mountain. A dark night there still shows some grain.
  isCard: ({ bright }) => bright < 6,
  isNight: true,
  toRow,
};
