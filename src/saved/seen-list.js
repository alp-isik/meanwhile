// The cameras that the visitor saw last, the newest first. Only their addresses are kept, in this browser, as those of the saved ones.
import { createIdStore } from "./id-store.js";

const KEY = "meanwhile-seen";
const MOST = 20;

// getStorage: gives the localStorage, and may throw.
export function createSeenList({ getStorage }) {
  const store = createIdStore(getStorage, KEY);
  let ids = [];

  // Another tab may have changed it.
  const read = () => store.read((kept) => (ids = kept));

  function set(next) {
    ids = next.slice(0, MOST);
    store.write(ids);
  }

  return {
    // Also those that no list knows yet, or that are gone.
    getAddresses() {
      read();
      return ids;
    },
    add({ id }) {
      read();
      set([id, ...ids.filter((one) => one !== id)]);
    },
    clear: () => set([]),
    // Undo, after clear(). What was seen since then stays in front.
    putBack(old) {
      read();
      set([...ids, ...old.filter((id) => !ids.includes(id))]);
    },
  };
}
