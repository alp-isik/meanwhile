// Puts a camera into the list of those seen last, once it showed for some seconds: one that the visitor only passed is none.
const LEAST_SECONDS = 3;

// getCamera(): the camera on the screen, or null. isWaiting(): true while it shows nothing yet. Gives a function for each second.
export function createSeenWatch({ seenList, getCamera, isWaiting }) {
  let camera = null;
  let seconds = 0;

  return function watchSeen() {
    const next = isWaiting() ? null : getCamera();
    if (next !== camera) {
      camera = next;
      seconds = 0;
      return;
    }
    seconds += 1;
    if (camera !== null && seconds === LEAST_SECONDS) {
      seenList.add(camera);
    }
  };
}
