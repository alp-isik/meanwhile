// All cameras that the visitor ever opened, whole or as a small picture that was kept: their dots have the color of a visited link. Only their addresses are kept, in this browser.
import { createIdStore } from "./id-store.js";

const KEY = "meanwhile-opened";
// About 150 kB, far under what a browser keeps for a page. After that the ones that were opened first get their old color back.
const MOST = 5000;

// getStorage: gives the localStorage, and may throw. onChange(ids): these cameras were opened now, or are forgotten.
export function createOpenedList({ getStorage, onChange }) {
  const store = createIdStore(getStorage, KEY);
  // The newest at the end.
  let ids = new Set();

  function take(next) {
    const before = ids;
    ids = next;
    const changed = [
      ...[...next].filter((id) => !before.has(id)),
      ...[...before].filter((id) => !next.has(id)),
    ];
    if (changed.length > 0) {
      onChange(changed);
    }
  }

  // Another tab may have changed it.
  const read = () => store.read((kept) => take(new Set(kept)));

  function set(next) {
    take(new Set(next.slice(-MOST)));
    store.write([...ids]);
  }

  store.read((kept) => (ids = new Set(kept)));

  return {
    has: (id) => ids.has(id),
    getAddresses: () => [...ids],
    // Also the way back after clear().
    add(some) {
      read();
      const more = new Set(some);
      set([...[...ids].filter((id) => !more.has(id)), ...more]);
    },
    clear: () => set([]),
    // Another tab opened or forgot some. key: null when it forgot everything.
    hearStorage({ key }) {
      if (key === KEY || key === null) {
        read();
      }
    },
  };
}
