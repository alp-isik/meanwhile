// src/cameras/roads/north-east-england.json: the streets of Newcastle, Gateshead, Sunderland and Durham, from the open data service of
// their traffic offices (NETRAVEL). The open index Argus names the cameras and their places.
//
// The folder holds index.json: its cameras "opencctv_netravel" as { id, name, latitude, longitude }, only the ones that sent a picture of the
// street. id: the name of the picture, such as "NC_A189C1".
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// The council, before or after the street.
const COUNCIL =
  /^(?:Newcastle|Gateshead|Sunderland|(?:North|South) Tyneside|Northumberland|Durham|Darlington|Stockton-on-Tees) - |, (?:Durham|Bishop Auckland)$/g;
const SHORT_WORDS = [
  [/\bRbt\b/g, "Roundabout"],
  [/\bRd\b/g, "Road"],
  [/\bLa\b/g, "Lane"],
  [/\bNeville's X\b/g, "Neville's Cross"],
  [/\bP&R\b/g, "Park and Ride"],
  [/ {2,}/g, " "],
];

const nameSpot = (name) =>
  SHORT_WORDS.reduce(
    (text, [short, plain]) => text.replace(short, plain),
    name.replace(COUNCIL, ""),
  );

function toRow({ id, name, latitude, longitude }) {
  const spot = nameSpot(name);
  return [id, nameTown({ latitude, longitude }) ?? spot, spot, latitude, longitude];
}

export default { read: (folder) => readList(folder, "index.json"), toRow };
