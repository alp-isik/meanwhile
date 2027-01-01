// src/cameras/roads/new-brunswick.json: the highway and ferry cameras of 511 New Brunswick, for who looks up their own town. No license
// is written.
//
// list.json: https://services.arcgis.com/wjcPoefzjpzCgffS/arcgis/rest/services/New_Brunswick_511/FeatureServer/2/query
//   ?where=1%3D1&outFields=*&outSR=4326&f=geojson, the open copy of the list of https://511.gnb.ca
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// One place can have a few pictures, with a comma between their addresses.
async function read(folder) {
  const { features } = await readList(folder, "list.json");
  return features.flatMap(({ geometry, properties }) => {
    const [longitude, latitude] = geometry.coordinates.map((degrees) => Number(degrees.toFixed(4)));
    return properties.Url.split(",").map((address) => ({
      id: address.split("/").pop(),
      address,
      spot: properties.Location.trim(),
      latitude,
      longitude,
    }));
  });
}

export default {
  read,
  isNight: true,
  // A camera with a line through it.
  isCard: ({ width }) => width === 320,
  getId: ({ id }) => id,
  getAddress: ({ address }) => address,
  toRow: ({ id, spot, latitude, longitude }) => [
    id,
    nameTown({ latitude, longitude }) ?? "New Brunswick",
    spot,
    latitude,
    longitude,
  ],
};
