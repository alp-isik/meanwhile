// What the road offices of the French departments share: their maps come from the same maker, and so do their lists.
//
// list.json: https://<site>/mod_turbolead/mod/inforoute/index.php?action=383, the question of the map for its cameras. For Haute-Savoie:
//   action=367&layer=layer-webcam. A list is of use here only when a camera keeps the name of its picture. Many give each picture a new one.
import { readList } from "../road-pictures.js";

export async function readFrenchList(folder) {
  const { features } = await readList(folder, "list.json");
  return features.map(({ properties, geometry }) => ({
    title: properties.titre.trim(),
    folder: /webcams?\/(.+?)\/$/.exec(properties.url_dossier)[1],
    file: properties.url_distant ? properties.url_distant.split("/").at(-1) : null,
    latitude: Number(geometry.coordinates[1].toFixed(5)),
    longitude: Number(geometry.coordinates[0].toFixed(5)),
  }));
}
