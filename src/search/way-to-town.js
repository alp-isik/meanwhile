// Someone searched a town, and the nearest camera stands in another one: the words that say so, "Nearest to Oslo, 18 km".
import { findNearest, toPoints } from "../globe/sphere.js";
import { withoutThe } from "../places/places.js";
import { fold } from "./match.js";

// So near, a camera with another name still stands in the town. A landmark says how far it reaches (../places/landmarks.js).
const IN_TOWN_KM = 5;

// Gives "" for a camera in the town.
export function describeWayToTown(place, camera) {
  const { km } = findNearest(toPoints([camera]), place);
  const names = [withoutThe(place.name), ...(place.secondNames ?? [])].map(fold);
  // Only as whole words: Xico is another town than Mexico City.
  const hasItsName = names.some((name) => ` ${fold(camera.name)} `.includes(` ${name} `));
  return km < (place.reachKm ?? IN_TOWN_KM) || hasItsName
    ? ""
    : `Nearest to ${place.name}, ${Math.round(km)} km`;
}
