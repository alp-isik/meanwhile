// The address of the page may lead to a camera or a place whose list is not here yet. This asks for the list, says it when that takes
// long, and then lets the app go there. It also says why nothing comes.
import { isPlaceAddress } from "../places/place-address.js";
import { isStation } from "../station/station.js";
import { isWindyAddress } from "../windy/windy.js";
import { showNote } from "./words.js";

// The way back out of an open window can lead over an old address, that is replaced before this event of it comes.
const isReplaced = (event) =>
  event?.newURL !== undefined && new URL(event.newURL).hash !== location.hash;

// quickMs: a list that is here so soon needs no word. places: from createSearchedPlace(). windowStep: from createWindowStep().
// follow(): shows what the address says. onLate(): the globe is free now, until the list is here.
export function createAddressWait({ quickMs, lists, places, windowStep, follow, onLate }) {
  // The address that waits, or null.
  let waitingHash = null;

  // A promise, or null when all that the address needs is here.
  function askFor(id) {
    if (isPlaceAddress(id)) {
      return places.isKnown(id) ? null : places.ask(id);
    }
    return lists.isWaitingFor(id) ? lists.askListOf(id) : null;
  }

  function showWait(id) {
    onLate();
    showNote(`The ${isPlaceAddress(id) ? "place" : "camera"} is on its way.`);
    document.documentElement.classList.remove("is-opening");
  }

  return {
    isWaiting: () => waitingHash !== null,
    // Another camera took the place of the address.
    end: () => (waitingHash = null),
    // Who goes on to something else stays there: what comes later does not open any more.
    forget() {
      if (waitingHash !== null && location.hash === waitingHash) {
        waitingHash = null;
        showNote("");
        windowStep.forgetAddress();
      }
    },
    // The address is new. event: null at the start.
    async hear(event = null) {
      if (isReplaced(event)) {
        return;
      }
      const { hash } = location;
      const id = hash.slice(1);
      waitingHash = null;
      const waiting = askFor(id);
      if (waiting === null) {
        follow();
        return;
      }
      waitingHash = hash;
      const late = setTimeout(() => {
        // The visitor may be somewhere else by now.
        if (waitingHash === hash) {
          showWait(id);
        }
      }, quickMs);
      const isHere = await waiting;
      clearTimeout(late);
      if (location.hash !== hash) {
        return;
      }
      waitingHash = null;
      follow();
      if (isWindyAddress(id) && lists.find(id) === null) {
        showNote(isHere ? "This webcam is gone from Windy." : "Windy does not answer right now.");
      } else if (isStation(id) && !isHere) {
        showNote("Nobody can say where the space station is right now. Try again later.");
      }
    },
  };
}
