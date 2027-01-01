// A place that someone searched or opened by a link: its mark on the globe, its words, and the way out of it.
import { showGlobeWords, showNearest, showPlaceWords } from "../screen/words.js";
import { findPlaceEntry, getPlaceAddress } from "./place-address.js";

const PLACE_DISTANCE = 1.9;
const COUNTRY_DISTANCE = 2.6;

// mark: the plus that stands on the place. askPlaces(): a promise with the names of the world. fly(view): takes the globe there.
// hasDotInView(top): if a dot shows over this height of the window.
export function createSearchedPlace({ globe, mark, lists, askPlaces, fly, hasDotInView }) {
  // The address of the one that shows, or null.
  let here = null;
  // By address, the entries (../search/entries.js) of all that someone searched or opened.
  const known = new Map();

  // Gives its address.
  function remember(entry) {
    const address = getPlaceAddress(entry);
    known.set(address, entry);
    return address;
  }

  const findNearestHere = () => lists.findNearest(known.get(here).place, lists.shown.kind);

  function show(entry) {
    const { place, spot, isCountry } = entry;
    here = remember(entry);
    fly({ ...place, distance: isCountry ? COUNTRY_DISTANCE : PLACE_DISTANCE });
    mark.putOn(place);
    showPlaceWords(place, spot, findNearestHere(), isCountry ? "country" : "place");
    document.getElementById("title").focus();
  }

  function clear() {
    here = null;
    mark.putOn(null);
  }

  return {
    getAddress: () => here,
    isKnown: (address) => known.has(address),
    remember,
    show,
    // address: of a known one. The one that shows already stays as it is.
    open(address) {
      if (here !== address) {
        show(known.get(address));
      }
    },
    // Gives true when the place of an address is known now. The landmarks and the small ones are in lists of their own.
    async ask(address) {
      try {
        const places = await askPlaces();
        const entry =
          findPlaceEntry(address, places.all) ??
          ((await places.addLandmarks()) ? findPlaceEntry(address, places.landmarks) : null) ??
          ((await places.addSmall()) ? findPlaceEntry(address, places.all) : null);
        if (entry !== null) {
          known.set(address, entry);
        }
        return entry !== null;
      } catch {
        return false;
      }
    },
    // More cameras are here.
    updateNearest() {
      if (here !== null) {
        showNearest(findNearestHere());
      }
    },
    // A camera takes its place.
    clear,
    // Around some places there is no dot to press, and at night only the dark. The whole Earth always has some.
    // isStayingNear: the globe does not go out to it.
    leave(isStayingNear) {
      if (here === null) {
        return;
      }
      clear();
      showGlobeWords();
      const { top } = document.getElementById("bar").getBoundingClientRect();
      if (!isStayingNear && !hasDotInView(top)) {
        // The flight itself stops at the whole Earth, also when someone turns the phone on the way.
        fly({ ...globe.view, distance: Infinity });
      }
    },
  };
}
