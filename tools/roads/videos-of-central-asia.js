// src/cameras/roads/videos-of-central-asia.json: the live videos of the streets of Astrakhan and Aktau, and of the towns and passes of
// Kyrgyzstan. Out: Boris Alexeyev Street in Astrakhan, which looks at a block of flats.
//
// index.json: the cameras as { id, town, name, latitude, longitude, zone }, from Argus, an open index of public cameras
// (https://github.com/GoSlowPoke168/Argus, MIT). It gives the place and the address, the names are put in by hand, and the owner gives the
// picture. ElCat has a list of its own with places and names: https://kg.camera/
import { readList } from "../road-pictures.js";

export default {
  read: (folder) => readList(folder, "index.json"),
  toRow: ({ id, town, name, latitude, longitude, zone }) => [
    id,
    town,
    name,
    latitude,
    longitude,
    zone,
  ],
};
