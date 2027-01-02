// The small places, the plain live videos and the road cameras, for who comes close to them before their lists came by themselves.
import { DEGREES, EARTH_KM } from "../globe/sphere.js";
import { ROAD_LIST_NAMES, VIDEO_LISTS, findRoadListsNear } from "./roads/roads.js";

// From so near, the globe has room for the names of small places too.
const NEAR_DISTANCE = 3;
// Who is so near needs the lists of this place at once, and around a place that someone searched already from a bit further.
const ROADS_DISTANCE = 1.5;
const ROADS_AT_PLACE_DISTANCE = 2;
const RETRY_MS = 60 * 1000;

// The names of the road lists with a camera so near. Nobody waits for a list of roads that the filter leaves out in full.
export const findRoadListsOfKind = (kind, place, km) =>
  findRoadListsNear(place, km).filter((listName) => kind !== "films" || VIDEO_LISTS.has(listName));

// getPlaces(): the names of the world, or null. isOnGlobe(): false in a camera. Gives a function for each frame.
export function createNearLists(globe, { lists, getPlaces, isOnGlobe }) {
  // ask: gives true when its list is here. Gives a function for each frame, that asks one time when the visitor is near. When nothing
  // comes, the next one asks a minute later.
  function createNearAsk(ask) {
    let isAsked = false;
    return (isNear) => {
      if (!isNear || isAsked) {
        return;
      }
      isAsked = true;
      ask().then((isHere) => {
        globe.requestDraw();
        if (!isHere) {
          setTimeout(() => {
            isAsked = false;
            globe.requestDraw();
          }, RETRY_MS);
        }
      });
    };
  }

  const askSmallPlaces = createNearAsk(() => getPlaces().addSmall());
  const askFilms = createNearAsk(lists.askMoreFilms);
  const roadAsks = ROAD_LIST_NAMES.map((listName) => [
    listName,
    createNearAsk(() => lists.askRoads([listName])),
  ]);

  // The names of the road lists that the window shows a part of.
  function findRoadListsInView() {
    const kmPerPixel = globe.getDegreesPerPixel() * DEGREES * EARTH_KM;
    const km = (Math.max(innerWidth, innerHeight) / 2) * kmPerPixel;
    return findRoadListsOfKind(lists.shown.kind, globe.view, km);
  }

  return function askWhatIsNear() {
    const { distance } = globe.view;
    const isAtPlace = document.body.classList.contains("is-at-place");
    const isNearRoads = distance < (isAtPlace ? ROADS_AT_PLACE_DISTANCE : ROADS_DISTANCE);
    askSmallPlaces(isOnGlobe() && distance < NEAR_DISTANCE && getPlaces() !== null);
    const mayAsk = isOnGlobe() && isNearRoads && lists.shown.cameras !== null;
    askFilms(mayAsk);
    const listNames = mayAsk ? findRoadListsInView() : [];
    for (const [listName, askRoads] of roadAsks) {
      askRoads(listNames.includes(listName));
    }
  };
}
