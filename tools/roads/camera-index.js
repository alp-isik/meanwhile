// The rows of the lists that come from Argus, an open index of public cameras (https://github.com/GoSlowPoke168/Argus, MIT). It gives the
// name, the place and the address of a camera, and its owner gives the picture.
//
// index.json in the folder of a list: the cameras of its owners in public/cameras.*.json of Argus, as { id, name, latitude, longitude, zone, town },
// each with the number of our row. town: only when the nearest town of our places is not the name that the owner gives. Only the ones that answered with a new picture or with a video that plays, and a view outside.
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// The words of the owners that say nothing about the view: "new", "live" and the number of a camera.
const EMPTY_WORDS =
  /\s*(?:- )?(?:NOWOŚĆ|LIVE!?|DiGi Live|na żywo|4K|kamera obrotowa|\(#\d+\)|\((?:izlaz|Entry|Exit)\))/giu;
const POLISH_VIEWS = [
  [/^widok na plażę$/i, "The beach"],
  [/^plaża$/i, "The beach"],
  [/^widok na (?:rynek|stary rynek)$/i, "The market square"],
  [/^widok na morze$/i, "The sea"],
  [/^widok na molo$/i, "The pier"],
  [/^widok na (?:port|marinę)$/i, "The harbor"],
  [/^widok na (?:stok|trasy|trasę)$/i, "The ski slope"],
  [/^widok na promenadę$/i, "The promenade"],
  [/^widok na deptak$/i, "The pedestrian street"],
  [/^(?:widok panoramiczny|panorama miasta|widok na panoramę miasta)$/i, "The town from above"],
];

// "JASTARNIA" is Jastarnia. PTTK is a club.
const CAPITALS = /(?<!\p{L})(?!PTTK)\p{Lu}{4,}(?!\p{L})/gu;

const cleanName = (name) =>
  name
    .replace(EMPTY_WORDS, "")
    .replace(CAPITALS, (word) => word[0] + word.slice(1).toLowerCase())
    .replace(/\s+/g, " ")
    .replace(/^[\s-]+|[\s-]+$/g, "");

// "DARŁOWO - widok na plażę NOWOŚĆ" in Darłowo is "The beach".
function nameSpot(name, town) {
  const words = cleanName(name);
  const [start, ...rest] = words.split(" - ");
  const isTown = rest.length > 0 && start.toLowerCase() === town.toLowerCase();
  const spot = isTown ? rest.join(" - ") : words;
  const view = POLISH_VIEWS.find(([polish]) => polish.test(rest.join(" - ") || spot))?.[1];
  if (view) {
    return isTown || rest.length === 0 ? view : `${view} at ${start}`;
  }
  return spot[0].toUpperCase() + spot.slice(1);
}

function toRow({ id, name, latitude, longitude, zone, town: ownTown }) {
  const town = ownTown ?? nameTown({ latitude, longitude }) ?? cleanName(name);
  return [id, town, nameSpot(name, town), latitude, longitude, ...(zone ? [zone] : [])];
}

export default { read: (folder) => readList(folder, "index.json"), toRow };
