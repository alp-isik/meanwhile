// The small places, the plain live videos and the road cameras, for who comes close to them before their lists came by themselves.
import { DEGREES, EARTH_KM } from "../globe/sphere.js";
import { ROAD_COUNTRY_NAMES, VIDEO_COUNTRIES, listRoadCountries } from "./roads/roads.js";

// From so near, the globe has room for the names of small places too.
const NEAR_DISTANCE = 3;
// Who is so near needs the lists of this place at once, and around a place that someone searched already from a bit further.
const ROADS_DISTANCE = 1.5;
const ROADS_AT_PLACE_DISTANCE = 2;
const RETRY_MS = 60 * 1000;

// The countries with a road camera so near. Nobody waits for a list of roads that the filter leaves out in full.
export const listCountriesOfKind = (kind, place, km) =>
  listRoadCountries(place, km).filter(
    (country) => kind !== "films" || VIDEO_COUNTRIES.has(country),
  );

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
  const roadAsks = ROAD_COUNTRY_NAMES.map((country) => [
    country,
    createNearAsk(() => lists.askRoads([country])),
  ]);

  // The countries that the window shows a part of.
  function listCountriesInView() {
    const kmPerPixel = globe.getDegreesPerPixel() * DEGREES * EARTH_KM;
    const km = (Math.max(innerWidth, innerHeight) / 2) * kmPerPixel;
    return listCountriesOfKind(lists.shown.kind, globe.view, km);
  }

  return function askWhatIsNear() {
    const { distance } = globe.view;
    const isAtPlace = document.body.classList.contains("is-at-place");
    const isNearRoads = distance < (isAtPlace ? ROADS_AT_PLACE_DISTANCE : ROADS_DISTANCE);
    askSmallPlaces(isOnGlobe() && distance < NEAR_DISTANCE && getPlaces() !== null);
    const mayAsk = isOnGlobe() && isNearRoads && lists.shown.cameras !== null;
    askFilms(mayAsk);
    const countries = mayAsk ? listCountriesInView() : [];
    for (const [country, askRoads] of roadAsks) {
      askRoads(countries.includes(country));
    }
  };
}
