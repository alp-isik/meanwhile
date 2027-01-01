// src/cameras/roads/livespotting.json: harbors, beaches and towns of Germany, from the webcam company livespotting.
//
// The open index Argus names them (https://github.com/GoSlowPoke168/Argus, MIT), each in the middle of its town. The folder holds
// index.json: its cameras "opencctv_livespotting" as { id, town, view, latitude, longitude }, only the ones with a picture of today.
// view: our words, by eye. id: the folder and the name of the picture.
import { readList } from "../road-pictures.js";

export default {
  read: (folder) => readList(folder, "index.json"),
  toRow: ({ id, town, view, latitude, longitude }) => [id, town, view, latitude, longitude],
};
