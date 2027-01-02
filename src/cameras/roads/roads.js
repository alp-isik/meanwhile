// The road cameras: they fill the globe with smaller dots, and show a town that has no other camera. They are never in random or the
// tour. The lists load one after the other when the app has nothing else to do, or at once when someone needs one.
//
// A list is a country, a part of one, a city, or one kind of place such as ski areas. It stands in sources/, in the file of its part of
// the world or of its kind, by its name. That name stands in the address of its cameras: do not change it.
//   loadRows: its rows.
//   box: it holds all places of the list, or a few boxes hold them together.
//   getZone(place, video): the time zone there.
//   source: who gives the pictures, the same for all of its cameras. Or sources, when each town of a list gives its own: then the number
//   of a camera starts with the name of its source, as in "locana/telessio1".
//   getPictures(id, video): the parts of a camera that say where its picture and its video are, and what of them shows. It may name the
//   source of that one camera too: mountain-views.js has a list where each picture has another owner.
//   hasOnlyVideos: true for a list with no pictures at all: then both pictures are null.
//   hasVideos: true for a list with pictures where some cameras or all have a video too. A camera with a video is a live video.
//
// Its rows are in the file <name>.json, one for each camera: [id, name, spot, latitude, longitude, video]. id: the number of the
// picture at its source. name: the nearest town or place. spot: the road and its direction. video: only for a camera with an open live
// video, the part of its address that is its own. tools/build-roads.js makes them. A list that spans many time zones has the
// zone of each camera there.
// What each part of a camera means stands in ../cameras.js.
import { DEGREES, EARTH_KM } from "../../globe/sphere.js";
import { LOAD_ORDER } from "./load-order.js";
import { CAMERAS_OF_AFRICA } from "./sources/africa.js";
import { ROADS_OF_ASIA } from "./sources/asia.js";
import { VIDEOS_OVER_BROWNRICE } from "./sources/brownrice.js";
import { ROADS_OF_CANADA } from "./sources/canada.js";
import { ROADS_OF_CENTRAL_AMERICA } from "./sources/central-america.js";
import { VIDEOS_OF_THE_BALEARIC_ISLANDS } from "./sources/balearic-islands.js";
import { PLACES_OF_CENTRAL_EUROPE } from "./sources/central-europe.js";
import { ROADS_ON_THE_DANUBE } from "./sources/danube.js";
import { CAMERAS_OF_EAST_EUROPE } from "./sources/east-europe.js";
import { ROADS_OF_ENGLAND_AND_WALES } from "./sources/england-and-wales.js";
import { ROADS_OF_EUROPE } from "./sources/europe.js";
import { ITALIAN_TOWNS } from "./sources/italian-towns.js";
import { ROADS_OF_JAPAN } from "./sources/japan.js";
import { MOUNTAIN_VIEWS } from "./sources/mountain-views.js";
import { CAMERAS_OF_LATIN_AMERICA } from "./sources/latin-america.js";
import { NORDIC_ROADS } from "./sources/nordic.js";
import { PLACES_OF_THE_NORTH } from "./sources/north.js";
import { ROADS_OF_OCEANIA } from "./sources/oceania.js";
import { RESORTS_OF_THE_WORLD } from "./sources/resorts.js";
import { SKI_AREAS_OF_USA } from "./sources/ski-areas.js";
import { PANORAMAS } from "./sources/panoramas.js";
import { VIEWS_FROM_OPEN_MAPS } from "./sources/open-maps.js";
import { ROADS_OF_SOUTH_AMERICA } from "./sources/south-america.js";
import { ROADS_OF_SOUTH_EUROPE } from "./sources/south-europe.js";
import { SINGLE_OWNERS } from "./sources/single-owners.js";
import { CAMERAS_OF_SMALL_COUNTRIES } from "./sources/small-countries.js";
import { SWISS_VALLEYS } from "./sources/swiss-valleys.js";
import { CAMERAS_OF_RUSSIA_AND_CENTRAL_ASIA } from "./sources/russia-and-central-asia.js";
import { CAMERAS_OF_TURKEY } from "./sources/turkey.js";
import { ROADS_OF_USA_EAST } from "./sources/usa-east.js";
import { ROADS_OF_USA_MIDDLE } from "./sources/usa-middle.js";
import { NATURE_OF_USA } from "./sources/usa-nature.js";
import { ROADS_OF_USA_SOUTH } from "./sources/usa-south.js";
import { ROADS_OF_USA_WEST } from "./sources/usa-west.js";
import { GREECE } from "./sources/greece.js";
import { VIEWS_OF_MANY_OWNERS } from "./sources/views-of-many-owners.js";

const LISTS = {
  ...NORDIC_ROADS,
  ...PLACES_OF_THE_NORTH,
  ...ROADS_OF_EUROPE,
  ...ROADS_OF_ENGLAND_AND_WALES,
  ...ROADS_ON_THE_DANUBE,
  ...PLACES_OF_CENTRAL_EUROPE,
  ...ROADS_OF_SOUTH_EUROPE,
  ...ITALIAN_TOWNS,
  ...SWISS_VALLEYS,
  ...ROADS_OF_CANADA,
  ...ROADS_OF_USA_WEST,
  ...ROADS_OF_USA_MIDDLE,
  ...ROADS_OF_USA_EAST,
  ...ROADS_OF_USA_SOUTH,
  ...NATURE_OF_USA,
  ...ROADS_OF_CENTRAL_AMERICA,
  ...ROADS_OF_SOUTH_AMERICA,
  ...ROADS_OF_ASIA,
  ...ROADS_OF_JAPAN,
  ...ROADS_OF_OCEANIA,
  ...RESORTS_OF_THE_WORLD,
  ...VIDEOS_OVER_BROWNRICE,
  ...SKI_AREAS_OF_USA,
  ...MOUNTAIN_VIEWS,
  ...CAMERAS_OF_EAST_EUROPE,
  ...CAMERAS_OF_SMALL_COUNTRIES,
  ...CAMERAS_OF_TURKEY,
  ...CAMERAS_OF_RUSSIA_AND_CENTRAL_ASIA,
  ...CAMERAS_OF_LATIN_AMERICA,
  ...VIDEOS_OF_THE_BALEARIC_ISLANDS,
  ...PANORAMAS,
  ...CAMERAS_OF_AFRICA,
  ...SINGLE_OWNERS,
  ...VIEWS_OF_MANY_OWNERS,
  ...GREECE,
  ...VIEWS_FROM_OPEN_MAPS,
};

const START = "road-";
// Such as "road-british-columbia-", of its address.
const getStart = (listName) => `${START}${listName}-`;

export const ROAD_LIST_NAMES = LOAD_ORDER;
// Who gives the pictures, also before the lists are here.
export const ROAD_SOURCES = LOAD_ORDER.flatMap((listName) => {
  const { source, sources = { source } } = LISTS[listName];
  return Object.values(sources).map((one) => ({ source: one }));
});
export const ONLY_VIDEO_LISTS = new Set(
  ROAD_LIST_NAMES.filter((listName) => LISTS[listName].hasOnlyVideos),
);
export const VIDEO_LISTS = new Set(
  ROAD_LIST_NAMES.filter((listName) => LISTS[listName].hasOnlyVideos || LISTS[listName].hasVideos),
);

// The name of the list of the road camera with this address, or null.
export const findRoadList = (address) =>
  ROAD_LIST_NAMES.find((listName) => address.startsWith(getStart(listName))) ?? null;

const clamp = (number, least, most) => Math.min(most, Math.max(least, number));

// The way over the ground for one degree to the north.
const DEGREE_KM = DEGREES * EARTH_KM;

function isNear({ south, north, west, east }, place, mostKm) {
  const latitude = clamp(place.latitude, south, north);
  // Almost all boxes are too far to the north or the south, and this says it with no work.
  if (Math.abs(latitude - place.latitude) * DEGREE_KM >= mostKm) {
    return false;
  }
  const longitude = clamp(place.longitude, west, east);
  if (latitude === place.latitude && longitude === place.longitude) {
    return true;
  }
  // The haversine formula, with no list of points: the app asks this for every box, and thousands of times in a row.
  const up = Math.sin(((latitude - place.latitude) * DEGREES) / 2) ** 2;
  const aside = Math.sin(((longitude - place.longitude) * DEGREES) / 2) ** 2;
  const away = up + Math.cos(latitude * DEGREES) * Math.cos(place.latitude * DEGREES) * aside;
  return 2 * Math.asin(Math.min(1, Math.sqrt(away))) * EARTH_KM < mostKm;
}

const BOXES = LOAD_ORDER.map((listName) => ({ listName, boxes: [LISTS[listName].box].flat() }));

// The names of the lists that may have a camera so near to a place.
export const findRoadListsNear = (place, mostKm) =>
  BOXES.filter(({ boxes }) => boxes.some((box) => isNear(box, place, mostKm))).map(
    ({ listName }) => listName,
  );

// "0329002_1" of Norway gives "road-norway-0329002-1", "metro/80tv010hd.jpeg" of Iowa "road-iowa-metro-80tv010hd", and
// "02/T62-9K+020" of Taiwan "road-taiwan-02-t62-9k-020".
export function toRoadAddress(listName, id) {
  const name = id.toLowerCase().replace(/\.jpe?g$/, "");
  return getStart(listName) + name.replace(/[^a-z0-9]/g, "-");
}

// The parts of a camera that say where its picture and its video are, from its row in the list.
export const getRoadPictures = (listName, [id, , , , , video]) =>
  LISTS[listName].getPictures(id, video);

// The cameras of one list as plain data.
export async function loadRoads(listName) {
  const { loadRows, getZone, source, sources, getPictures } = LISTS[listName];
  const { default: rows } = await loadRows();
  return rows.map(([id, name, spot, latitude, longitude, video]) => ({
    id: toRoadAddress(listName, id),
    name,
    spot,
    latitude,
    longitude,
    zone: getZone({ latitude, longitude }, video),
    source: source ?? sources[id.split("/")[0]],
    ...getPictures(id, video),
  }));
}
