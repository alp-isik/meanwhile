// Keeps a list of camera addresses in this browser. When the browser keeps nothing (a full store, or one that is turned off), it stops
// trying, and the list lives until the page closes.
function parse(text) {
  try {
    const list = JSON.parse(text);
    return Array.isArray(list) ? [...new Set(list.filter((id) => typeof id === "string"))] : [];
  } catch {
    return [];
  }
}

// getStorage: gives the localStorage, and may throw.
export function createIdStore(getStorage, key) {
  let canKeep = true;

  function tryToKeep(act) {
    if (canKeep) {
      try {
        act(getStorage());
      } catch {
        canKeep = false;
      }
    }
  }

  return {
    // use(ids): called only when the store works.
    read: (use) => tryToKeep((storage) => use(parse(storage.getItem(key)))),
    write: (ids) => tryToKeep((storage) => storage.setItem(key, JSON.stringify(ids))),
  };
}
