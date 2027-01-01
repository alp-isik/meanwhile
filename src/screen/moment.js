// What a press did, in a few words for a moment, over the second line of the bar: "A random place", or what the tour does.
const TELL_MS = 2500;

export function createMoment(element) {
  let timer;

  function clear() {
    clearTimeout(timer);
    element.textContent = "";
  }

  return {
    // isHeard: false when a screen reader hears it in other words.
    tell(text, { ms = TELL_MS, isHeard = true } = {}) {
      clearTimeout(timer);
      element.ariaHidden = String(!isHeard);
      element.textContent = text;
      timer = setTimeout(clear, ms);
    },
    // Takes these words away, and no others that came after them.
    forget(text) {
      if (element.textContent === text) {
        clear();
      }
    },
  };
}
