// src/cameras/roads/namibia.json: lodges of Namibia and one circle of Windhoek, by Namibia Weather. The index has the camps on the Zambezi
// and the circle at wrong places: they stand where the live videos of the same spots stand.
//
// index.json: the cameras as { id, town, name, latitude, longitude }, from Argus, an open index of public cameras
// (https://github.com/GoSlowPoke168/Argus, MIT). It gives the place and the address, the names are put in by hand, and the owner gives the
// picture.
import { readList } from "../road-pictures.js";

export default {
  read: (folder) => readList(folder, "index.json"),
  toRow: ({ id, town, name, latitude, longitude }) => [id, town, name, latitude, longitude],
};
