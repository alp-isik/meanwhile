// A saved camera shows in the list and on the globe only when its own list is here, and so does one that was seen last. This asks for
// their lists, and again a minute later for each one that did not come.
import { createNextAsk } from "../data/next-ask.js";

const MINUTE_MS = 60 * 1000;

// savedList: gives getAddresses(), also the list of those seen last (seen-list.js). lists: from createCameraLists(). onAnswer(): all questions of one round have their answer.
export function createSavedAsks({ savedList, lists, onAnswer }) {
  let timer;
  // By address: when its list is asked for the next time.
  const nextAsks = new Map();
  // The addresses whose list came. Windy answers also when it does not have a webcam any more.
  const answered = new Set();

  // Gives true when the list is here. The saved list may change many times while a service is down, and each change comes here.
  async function askListOf(id) {
    const nextAsk = nextAsks.get(id) ?? createNextAsk();
    nextAsks.set(id, nextAsk);
    if (!nextAsk.isDue()) {
      return false;
    }
    nextAsk.asks(MINUTE_MS);
    const isHere = await lists.askListOf(id);
    if (isHere) {
      answered.add(id);
    } else {
      nextAsk.fails();
    }
    return isHere;
  }

  async function ask() {
    clearTimeout(timer);
    const waiting = savedList.getAddresses().filter(lists.isWaitingFor);
    const answers = await Promise.all(waiting.map(askListOf));
    onAnswer();
    if (answers.includes(false)) {
      clearTimeout(timer);
      timer = setTimeout(ask, MINUTE_MS);
    }
  }

  return {
    ask,
    isOnItsWay: (id) =>
      lists.shown.cameras === null || (lists.isWaitingFor(id) && !answered.has(id)),
  };
}
