// The cameras and live videos that do not work today. A daily check writes their addresses into down.json next to the page:
// { "hidden": ["live-tallinn", "road-norway-0329002-1"], "videos": ["live-tallinn"] }. The page leaves the hidden ones out of all lists.
// videos: which of them are live videos, for the numbers.
import { FILMS } from "../films/films.js";
import { looksLikeMoreFilm } from "../films/more-films.js";
import { isLiveVideo } from "./camera-kind.js";
import { ONLY_VIDEO_COUNTRIES, findRoadCountry } from "./roads/roads.js";

// The first dots wait no longer for the file.
const MOST_WAIT_MS = 1000;

// The dev server answers with a page when a file is not there, and that is no JSON.
async function readDown() {
  const answer = await fetch("down.json");
  if (!answer.ok) {
    throw new Error(`down.json: ${answer.status}`);
  }
  // A file from before the last update of the site has no videos.
  const { hidden, videos = [] } = await answer.json();
  return {
    hidden: new Set(hidden.filter((address) => typeof address === "string")),
    videos: new Set(videos),
  };
}

const NONE = { hidden: new Set(), videos: new Set() };

// Asks for the file at once. Gives a function that waits a moment for the addresses. Without a good answer none is down: a camera that
// shows nothing is better than a globe without cameras.
export function askForDown() {
  const down = readDown().catch(() => NONE);
  return () =>
    Promise.race([down, new Promise((resolve) => setTimeout(() => resolve(NONE), MOST_WAIT_MS))]);
}

// The numbers of all lists without the ones that are down. chosen: the chosen cameras. The other lists are not here yet, so the form
// of an address says if it is one of theirs.
export function countWithoutDown(counts, { hidden, videos }, chosen) {
  const best = new Map([...FILMS, ...chosen].map((camera) => [camera.id, camera]));
  const isVideo = (id) =>
    videos.has(id) || looksLikeMoreFilm(id) || ONLY_VIDEO_COUNTRIES.has(findRoadCountry(id));
  const ours = [...hidden].filter(
    (id) => best.has(id) || looksLikeMoreFilm(id) || findRoadCountry(id) !== null,
  );
  const films = ours.filter((id) => (best.has(id) ? isLiveVideo(best.get(id)) : isVideo(id)));
  return {
    all: counts.all - ours.length,
    pictures: counts.pictures - (ours.length - films.length),
    films: counts.films - films.length,
  };
}
