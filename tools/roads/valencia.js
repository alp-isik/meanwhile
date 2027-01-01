// src/cameras/roads/valencia.json: the weather cameras of AVAMET, an association of weather watchers in the Valencian Community: villages,
// church towers, harbors and mountains. The open index Argus names them and their places.
//
// The folder holds index.json: its cameras "opencctv_avamet" as { id, name, latitude, longitude }, only the ones with a picture of today and
// of 2 MB at most, looked at by eye: no wall, no broken lens. id: the folder and the name of the picture,
// with its server when it is not www.avametnuvol.es.
import { readList } from "../road-pictures.js";

// "Castellfort - els Ports" is the town and its region.
function toRow({ id, name, latitude, longitude }) {
  const [town, region] = name.split(" - ");
  return [id, town, region, latitude, longitude];
}

export default { read: (folder) => readList(folder, "index.json"), toRow };
