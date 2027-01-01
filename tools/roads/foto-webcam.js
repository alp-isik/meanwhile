// src/cameras/roads/foto-webcam.json: the cameras of foto-webcam.eu and its partners that nobody picked for src/cameras/alps/: huts, peaks,
// glaciers and towns. The open index Argus names them and their places.
//
// The folder holds index.json: its cameras "opencctv_fotowebcam" as { id, name, latitude, longitude, zone }, only the ones with a picture of
// today, looked at by eye: no hotel pool, no house close by, no notice. id: the name of the camera at the source.
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const DIRECTIONS = {
  Norden: "north",
  Nordosten: "north-east",
  Osten: "east",
  Südosten: "south-east",
  Süden: "south",
  Südwesten: "south-west",
  Westen: "west",
  Nordwesten: "north-west",
};

// "Berliner Hütte - Blick nach Südwesten zum Waxeggkees" is "Berliner Hütte, to the south-west".
function nameSpot(name) {
  const place = name
    .split(/[\s–/-]+Blick\b/)[0]
    .split(" | ")[0]
    .replace(/ \/ /g, ", ")
    .replace(/[\s,–/-]+$/, "");
  const direction = DIRECTIONS[/(?:nach|Richtung) (\p{L}+)/u.exec(name)?.[1]];
  return direction ? `${place}, to the ${direction}` : place;
}

function toRow({ id, name, latitude, longitude, zone }) {
  const spot = nameSpot(name);
  const town = nameTown({ latitude, longitude }) ?? spot.split(",")[0];
  return [id, town, spot, latitude, longitude, zone];
}

export default { read: (folder) => readList(folder, "index.json"), toRow };
