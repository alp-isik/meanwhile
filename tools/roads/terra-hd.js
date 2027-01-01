// src/cameras/roads/terra-hd.json: the webcams of terra-hd.com: the lakes and peaks around the Chiemsee, huts, towns and a few nests of storks.
// The open index Argus names them and their places.
//
// The folder holds index.json: its cameras "opencctv_terrahd" as { id, name, latitude, longitude, zone }, only the ones with a picture of today,
// looked at by eye: no nest box, no attic of bats, no pool. id: the name of the camera at the source.
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

function toRow({ id, name, latitude, longitude, zone }) {
  const spot = name.replace("Obersatufen", "Oberstaufen").replace(/-/g, ", ");
  return [id, nameTown({ latitude, longitude }) ?? spot, spot, latitude, longitude, zone];
}

export default { read: (folder) => readList(folder, "index.json"), toRow };
