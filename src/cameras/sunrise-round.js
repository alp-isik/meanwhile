// The round of the sunrise tour: which camera comes next. Each one stands where the sun comes up right now. The
// ones that look toward the sunrise come first (sunrise-views.js), and of these the nearest to it. It answers the same questions as
// round.js, so next-camera.js passes by the empty pictures here too.
import { getSunHeight } from "../globe/sky/sun.js";
import { getWayToSunrise } from "../globe/sky/sunrise.js";
import { getHappening } from "./happenings.js";
import { LITTLE_SKY, MUCH_SKY, TOWARD_SUNRISE } from "./sunrise-views.js";

// With fewer places than this the next rank of cameras comes in too.
const ENOUGH_PLACES = 5;
// The next one is any of so many that are the nearest to their sunrise, so two tours are not the same.
const NEAREST = 3;

// In the winter of the north the sun stands low until noon. So long after it came up, it is no sunrise any more.
const FRESH_MS = 90 * 60 * 1000;

function getWay(date, camera) {
  const wasDown = getSunHeight(new Date(date.getTime() - FRESH_MS), camera) < 0;
  return wasDown ? getWayToSunrise(date, camera) : null;
}

const canShowSky = ({ id, isUnderSea, isInSpace }) =>
  !isUnderSea && !isInSpace && !LITTLE_SKY.has(id);
const isPlain = ({ id, isGood }) => !isGood && getHappening(id) === null;

// Best first: 0 looks toward the sunrise, 1 and 2 have much sky, and at 3 and 4 nobody looked yet. A plain camera comes after a pretty view
// and a place where something happens.
function getRank(camera) {
  if (TOWARD_SUNRISE.has(camera.id)) {
    return 0;
  }
  return (MUCH_SKY.has(camera.id) ? 1 : 3) + (isPlain(camera) ? 1 : 0);
}
const RANKS = [0, 1, 2, 3, 4];

// getAll(): the cameras that may come, as they are here now.
export function createSunriseRound(getAll) {
  let given = new Set();
  // The one that was given last, and the one before it.
  let last = null;
  let before = null;

  // { camera, way, rank } of each one that sees a sunrise now, with the next rank only while there are few places.
  function listSunrises(date) {
    const all = getAll()
      .filter(canShowSky)
      .map((camera) => ({ camera, way: getWay(date, camera), rank: getRank(camera) }))
      .filter(({ way }) => way !== null);
    let found = [];
    for (const next of RANKS) {
      if (new Set(found.map(({ camera }) => camera.name)).size < ENOUGH_PLACES) {
        found = [...found, ...all.filter(({ rank }) => rank === next)];
      }
    }
    return found;
  }

  const isElsewhere = ({ camera }) => camera.name !== before?.name;
  const isOtherSource = ({ camera }) => camera.source.name !== before?.source.name;

  // Each one has its turn before one comes again. Never the same place twice in a row, as long as there is another one.
  function choose(date) {
    const all = listSunrises(date);
    let open = all.filter(({ camera }) => !given.has(camera));
    if (!open.some(isElsewhere)) {
      given = new Set();
      open = all;
    }
    const elsewhere = open.some(isElsewhere) ? open.filter(isElsewhere) : open;
    if (elsewhere.length === 0) {
      // The last sunrise ended a moment ago.
      return last ?? before;
    }
    const best = Math.min(...elsewhere.map(({ rank }) => rank));
    const bestOnes = elsewhere.filter(({ rank }) => rank === best);
    const others = bestOnes.some(isOtherSource) ? bestOnes.filter(isOtherSource) : bestOnes;
    const nearest = others.toSorted((a, b) => a.way - b.way).slice(0, NEAREST);
    return nearest[Math.floor(Math.random() * nearest.length)].camera;
  }

  function getNextGood(date) {
    before = last;
    last = choose(date);
    given.add(last);
    return last;
  }

  return {
    hasAny: (date) => listSunrises(date).length > 0,
    // Only while hasAny() is true.
    getNextGood,
    // When the last one shows nothing: another one in its place.
    getAnotherGood(date) {
      last = before;
      return getNextGood(date);
    },
    isStillNext: (camera, here, date) => camera !== here && getWay(date, camera) !== null,
  };
}
