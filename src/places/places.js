// The places of the whole world, the most important first (see tools/build-places.js). The big ones load at the start. The small
// ones, 62,000 more, load when someone comes close or searches. What only the search needs loads with the first search.
import { findNearest, joinPoints, toPoints } from "../globe/sphere.js";

// Within so many km a place gets its own name, and further away "Near" it.
const IN_KM = 25;
const NEAR_KM = 250;

// One file as a list of { name, country, latitude, longitude, zone, thousands, isCapital }. country: its two letters.
// thousands: how many thousand people live there.
export function readPlaces(columns) {
  const capitals = new Set(columns.capitals);
  return columns.names.map((name, index) => {
    const [zone, country] = columns.regions[columns.regionNumbers[index]];
    return {
      name,
      country,
      latitude: columns.latitudes[index],
      longitude: columns.longitudes[index],
      zone,
      thousands: columns.thousands[index],
      isCapital: capitals.has(index),
    };
  });
}

// Gives the places what the search needs: secondNames, such as "Cologne" for Köln, and the state of a place that has the name of
// another one in its country. all: the big places, and the small ones behind them when they are here.
function addToPlaces(all, { named, secondNames, states, alike, stateNumbers }) {
  named.forEach((index, at) => {
    if (index < all.length) {
      all[index].secondNames = secondNames[at];
    }
  });
  alike.forEach((index, at) => {
    if (index < all.length) {
      all[index].state = states[stateNumbers[at]];
    }
  });
}

// loadSmall: gives the list of the small places. loadMoreNames: gives the columns of more-names.json. loadLandmarks: gives the list of
// landmarks.js.
export function createPlaces(big, loadSmall, loadMoreNames, loadLandmarks) {
  let loading = null;
  let moreNames = null;
  const places = {
    all: big,
    points: toPoints(big),
    // Santorini and other places that are no town: only the search and an address find them.
    landmarks: [],
    // isAsked(place): only these count.
    findNearest(at, isAsked = () => true) {
      const { index, km } = findNearest(places.points, at, (i) => isAsked(places.all[i]));
      return { place: places.all[index], km };
    },
    // Adds the small places behind the big ones, one time, however often it is asked. Gives true when they are here.
    addSmall() {
      loading ??= loadSmall().then(
        (small) => {
          places.all = [...places.all, ...small];
          places.points = joinPoints(places.points, toPoints(small));
          if (moreNames !== null) {
            addToPlaces(places.all, moreNames);
          }
          return true;
        },
        () => {
          loading = null;
          return false;
        },
      );
      return loading;
    },
    // Gives true when the second names and the states are here, also for the small places that come later.
    async addMoreNames() {
      try {
        moreNames ??= await loadMoreNames();
      } catch {
        return false;
      }
      addToPlaces(places.all, moreNames);
      return true;
    },
    // Gives true when they are here.
    async addLandmarks() {
      try {
        places.landmarks = await loadLandmarks();
        return true;
      } catch {
        return false;
      }
    },
  };
  return places;
}

// The further away, the rounder: "8 km", "160 km", "450 km" and "1,900 km".
const KM_STEPS = [
  { below: 10, step: 1 },
  { below: 200, step: 10 },
  { below: 1000, step: 50 },
  { below: Infinity, step: 100 },
];
export function formatKm(km) {
  const { step } = KM_STEPS.find(({ below }) => km < below);
  return `${(Math.round(km / step) * step).toLocaleString("en")} km`;
}

// "The Eibsee" where the name stands on its own: a title, a row, a link. In a sentence it is "the Eibsee".
export const nameAlone = ({ name }) => name.replace(/^the /, "The ");
export const withoutThe = (name) => name.replace(/^the /, "");

// "Oslo", "Near Oslo" or "1,900 km from Honolulu".
export function describeWay({ name }, km) {
  if (km <= IN_KM) {
    return name;
  }
  if (km <= NEAR_KM) {
    return `Near ${name}`;
  }
  return `${formatKm(km)} from ${name}`;
}

export async function loadPlaces() {
  const { default: big } = await import("./big-places.json");
  const loadSmall = async () => {
    const { default: small } = await import("./small-places.json");
    return readPlaces(small);
  };
  const loadMoreNames = async () => {
    const { default: columns } = await import("./more-names.json");
    return columns;
  };
  const loadLandmarks = async () => (await import("./landmarks.js")).LANDMARKS;
  return createPlaces(readPlaces(big), loadSmall, loadMoreNames, loadLandmarks);
}
