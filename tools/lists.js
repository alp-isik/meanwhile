// All cameras and live videos of the app, and how many it has for each part of the filter.
import { isOfKind } from "../src/cameras/camera-kind.js";
import { loadCameras } from "../src/cameras/cameras.js";
import { ROAD_COUNTRY_NAMES, loadRoads } from "../src/cameras/roads/roads.js";
import { FILMS } from "../src/films/films.js";
import { loadMoreFilms } from "../src/films/more-films.js";

// { pictures, films }: the cameras of all other sources, and the live videos of YouTube.
export async function loadAllLists() {
  const [cameras, moreFilms, ...roads] = await Promise.all([
    loadCameras(),
    loadMoreFilms(),
    ...ROAD_COUNTRY_NAMES.map(loadRoads),
  ]);
  return { pictures: [...cameras.all, ...roads.flat()], films: [...FILMS, ...moreFilms] };
}

// { all, pictures, films }: how many cameras each part of the filter shows.
export async function countLists() {
  const all = Object.values(await loadAllLists()).flat();
  const count = (kind) => all.filter((camera) => isOfKind(camera, kind)).length;
  return { all: count("all"), pictures: count("pictures"), films: count("films") };
}
