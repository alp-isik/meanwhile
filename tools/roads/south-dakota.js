// src/cameras/roads/south-dakota.json: the road cameras of the South Dakota Department of Transportation, for who looks up their own
// town. The state lets anyone view, copy and distribute it, see docs/sources.md.
//
// list.json: https://sd.cdn.iteris-atis.com/geojson/icons/metadata/icons.cameras.geojson, the list of the map on https://sd511.org
import { readList } from "../road-pictures.js";

const PICTURES = "https://sd.cdn.iteris-atis.com/camera_images/";
// The picture of a camera that is down.
const CARD = /camera_unavailable\.jpg$/;
// A few pictures are 3840 wide, and have no smaller size. One over 2 MB is too heavy for a phone.
const MOST_BYTES = 2_000_000;

// Stations with the name of a street, a creek or a crossing.
const PLACES = {
  "Elk Vale Rd": ["Rapid City", "Elk Vale Rd"],
  "Keystone Wye": ["Keystone", "Keystone Wye"],
  "Sioux Falls 41st St": ["Sioux Falls", "41st St"],
  "Spring Creek": ["Rapid City", "Spring Creek"],
  "Vivian Rest Area": ["Vivian", "rest area"],
};

const getId = ({ address }) => address.replace(PICTURES, "").replace(/\/latest\.jpg$/, "");

// "Camera Looking South Zoom" gives "looking south, from near".
function nameView(name) {
  const way = /looking (\w+)/i.exec(name)?.[1].toLowerCase();
  if (/surface/i.test(name)) {
    return "the road from above";
  }
  if (!way) {
    return /bridge/i.test(name) ? "the bridge" : "";
  }
  return /zoom/i.test(name) ? `looking ${way}, from near` : `looking ${way}`;
}

function toRow(camera) {
  const { station, road, mile, view, latitude, longitude } = camera;
  // "Watertown North" stands north of Watertown.
  const [town, street] = PLACES[station] ?? [station.replace(/ (North|East|South|West)$/, "")];
  const spot = [road, mile && `mile ${Math.round(mile)}`, street, nameView(view)];
  return [getId(camera), town, spot.filter(Boolean).join(", "), latitude, longitude];
}

export default {
  async read(folder) {
    const { features } = await readList(folder, "list.json");
    return features.flatMap(({ geometry, properties }) => {
      const [longitude, latitude] = geometry.coordinates.map((degrees) =>
        Number(degrees.toFixed(4)),
      );
      return properties.cameras.map(({ name, image }) => ({
        station: properties.name,
        road: properties.route,
        mile: properties.mrm,
        view: name,
        address: image,
        latitude,
        longitude,
      }));
    });
  },
  pickCameras: (cameras) => cameras.filter(({ address }) => !CARD.test(address)),
  isCard: ({ bytes }) => bytes > MOST_BYTES,
  getId,
  getAddress: ({ address }) => address,
  toRow,
};
