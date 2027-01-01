// src/cameras/roads/wallonia.json: the motorways of Wallonia in Belgium, from its road office. Its map opens only with a session, so the open
// index Argus names the cameras and their places. The pictures are open.
//
// The folder holds index.json: its cameras "opencctv_trafiroutes" as { id, name, latitude, longitude }, only the ones that sent a picture of the
// road. id: the number of the picture.
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

const SHORT_TOWNS = {
  Bx: "Bruxelles",
  Lg: "Liège",
  Lux: "Luxembourg",
  Aix: "Aachen",
  AIX: "Aachen",
  NE: "Neufchâteau",
};
const SMALL_WORDS = /(?<= )(?:le|la|sur)(?= )/gi;

// "A15 BOIS D'HAINE (> Lg)" is "A15, Bois d'Haine, to Liège".
function nameSpot(name) {
  const [place, town] = name.split(/ ?\( ?[<>]/);
  const words = place
    .replace(/ PTZ$| \(bk \d+\)$|\.+$/g, "")
    .replace(/\p{Lu}{2,}/gu, (word) => word[0] + word.slice(1).toLowerCase())
    .replace(SMALL_WORDS, (word) => word.toLowerCase())
    .replace(/ D[ '](?=\p{Lu})/gu, " d'")
    .replace(/^([ANR]\d+) /, "$1, ")
    .trim();
  const end = town?.replace(/ ?\).*$/, "").trim();
  return end ? `${words}, to ${SHORT_TOWNS[end] ?? end}` : words;
}

function toRow({ id, name, latitude, longitude }) {
  const spot = nameSpot(name);
  return [id, nameTown({ latitude, longitude }) ?? spot, spot, latitude, longitude];
}

export default { read: (folder) => readList(folder, "index.json"), toRow };
