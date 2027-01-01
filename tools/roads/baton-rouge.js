// src/cameras/roads/baton-rouge.json: the traffic cameras around Baton Rouge of the Louisiana road office, from the open data of the city
// (public domain), for who looks up their own street.
//
// list.json: https://data.brla.gov/resource/6z6u-ts44.json?$limit=1000
// state.json, with the name and the live video of each one: list.json of louisiana.js
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";
import { getLouisianaId, getLouisianaVideo, nameSpotOfLouisiana } from "./louisiana.js";

// "Image currently unavailable" is as wide as a real picture, and always has the same size. The other notice is 540 wide.
const CARD_BYTES = 45270;

const getId = ({ image_view: address }) => address.split("/").pop();

function toRow(camera) {
  const [longitude, latitude] = camera.the_geom.coordinates.map((degrees) =>
    Number(degrees.toFixed(4)),
  );
  const town = nameTown({ latitude, longitude }) ?? "Louisiana";
  return [getId(camera), town, camera.spot, latitude, longitude];
}

async function read(folder) {
  const { features } = await readList(folder, "state.json");
  const ofState = new Map(features.map((camera) => [getLouisianaId(camera), camera]));
  const cameras = await readList(folder, "list.json");
  return cameras.map((camera) => {
    const same = ofState.get(getId(camera));
    // The list of the city has no names of streets.
    const spot = same ? nameSpotOfLouisiana(same.properties.Name) : "traffic camera";
    return { ...camera, spot, video: same ? getLouisianaVideo(same) : null };
  });
}

export default {
  read,
  isNight: true,
  isCard: ({ bytes, width }) => width === 540 || bytes === CARD_BYTES,
  getId,
  getAddress: ({ image_view: address }) => address,
  getVideo: ({ video }) => video,
  toRow,
};
