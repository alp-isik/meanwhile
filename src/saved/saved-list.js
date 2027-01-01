// The cameras that the visitor saved, the newest first. Only their addresses are kept, in this browser (id-store.js).
import { createIdStore } from "./id-store.js";

const KEY = "meanwhile-saved";

// getStorage: gives the localStorage, and may throw. findCamera(id): gives a camera or null. details: what the browser keeps of the
// saved cameras besides their addresses (../windy/windy.js), or null.
export function createSavedList({ getStorage, findCamera, details = null }) {
  const store = createIdStore(getStorage, KEY);
  const listeners = [];
  let ids = [];
  // The same with those that were taken out since the page opened, each one in its old place.
  let order = [];

  const getBehind = (id) => (order.includes(id) ? order.slice(order.indexOf(id) + 1) : []);

  function putInPlace(list, id) {
    const behind = getBehind(id);
    const at = list.findIndex((one) => behind.includes(one));
    return list.toSpliced(at === -1 ? list.length : at, 0, id);
  }

  function setIds(next) {
    // One that is new, or saved again, has left its old place.
    order = order.filter((id) => ids.includes(id) || !next.includes(id));
    // The last one first, so each one finds those that stood behind it.
    order = order.filter((id) => !next.includes(id)).reduceRight(putInPlace, next);
    ids = next;
  }

  const read = () => store.read(setIds);
  // The details come first: another tab that hears of the new list finds them there.
  function write() {
    details?.keep(ids);
    store.write(ids);
  }
  const tell = () => listeners.forEach((listener) => listener());

  // A camera that is gone keeps its address here, in case it comes back, but nobody sees it.
  const getCameras = () => ids.map(findCamera).filter((camera) => camera !== null);

  // The others in the order of the tour, that begins behind this camera, also when this one was just taken out.
  function getRound(camera) {
    const cameras = getCameras();
    const behind = getBehind(camera?.id);
    const start = cameras.includes(camera)
      ? cameras.indexOf(camera) + 1
      : Math.max(
          0,
          cameras.findIndex(({ id }) => behind.includes(id)),
        );
    return [...cameras.slice(start), ...cameras.slice(0, start)].filter((one) => one !== camera);
  }

  read();
  return {
    getCameras,
    has: ({ id }) => ids.includes(id),
    // Also those that no list knows yet.
    getAddresses: () => ids,
    toggle({ id }) {
      // Another tab may have changed it.
      read();
      setIds(ids.includes(id) ? ids.filter((one) => one !== id) : [id, ...ids]);
      write();
      tell();
    },
    // Undo: it goes back to its old place, which the order still has.
    putBack({ id }) {
      read();
      if (!ids.includes(id)) {
        ids = putInPlace(ids, id);
      }
      write();
      tell();
    },
    // The ones that the tour shows after and before this camera, round and round. null: there is no other one.
    getNext: (camera) => getRound(camera)[0] ?? null,
    getBefore: (camera) => getRound(camera).at(-1) ?? null,
    onChange: (listener) => listeners.push(listener),
    // The event "storage": another tab changed something. key: null when it cleared the store. This never writes, or two tabs would
    // wake each other for ever.
    hearStorage({ key }) {
      if (key === KEY || key === null) {
        details?.readSaved();
        read();
        tell();
      }
    },
  };
}
