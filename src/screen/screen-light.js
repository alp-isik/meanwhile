// Keeps the screen of a phone on while a tour plays. The browser takes that back when the page is hidden, so it is asked again when
// someone looks. A browser that has no such lock, or says no (such as to save power), leaves the screen as it is.
export function createScreenLight() {
  let isWanted = false;
  let lock = null;

  async function ask() {
    if (!isWanted || document.hidden || navigator.wakeLock === undefined) {
      return;
    }
    try {
      const next = await navigator.wakeLock.request("screen");
      // The tour may have stopped by now, or two asks came at the same time.
      if (!isWanted || lock?.released === false) {
        await next.release();
      } else {
        lock = next;
      }
    } catch {
      // The screen goes dark as always.
    }
  }

  document.addEventListener("visibilitychange", ask);

  return {
    keepOn(isOn) {
      if (isOn === isWanted) {
        return;
      }
      isWanted = isOn;
      if (isOn) {
        ask();
      } else {
        lock?.release().catch(() => {});
        lock = null;
      }
    },
  };
}
