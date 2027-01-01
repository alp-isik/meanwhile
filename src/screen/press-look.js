// A press shows at once on what was pressed, and stays there long enough to be seen beside a thumb. On a phone with a motor a tiny buzz
// comes with it: Android has that, an iPhone does not. buttons.css draws the look (.is-pressed).
const PRESSABLE = 'button, .button, [role="option"]';
const LEAST_MS = 250;
const BUZZ_MS = 10;

const findPressed = ({ target }) => target.closest(`:is(${PRESSABLE}):not([aria-disabled="true"])`);

// isCalm(): true for who wants less motion. Gives buzz() for a press on something that is no button, such as a dot.
export function startPressLook(isCalm) {
  let release = () => {};
  // By element: the timer that takes its light away.
  const goingOut = new WeakMap();

  function buzz() {
    if (!isCalm()) {
      navigator.vibrate?.(BUZZ_MS);
    }
  }

  // On the document and not on the window: a press that only wakes the quiet screen ends before it (quiet-screen.js).
  const listen = (type, hear) => document.addEventListener(type, hear, { capture: true });
  listen("pointerdown", (event) => {
    const element = findPressed(event);
    release();
    if (element === null) {
      return;
    }
    clearTimeout(goingOut.get(element));
    element.classList.add("is-pressed");
    const atMs = performance.now();
    release = () => {
      release = () => {};
      const leftMs = Math.max(0, LEAST_MS - (performance.now() - atMs));
      const goOut = () => element.classList.remove("is-pressed");
      goingOut.set(element, setTimeout(goOut, leftMs));
    };
  });
  listen("pointerup", () => release());
  listen("pointercancel", () => release());
  listen("click", (event) => {
    if (findPressed(event) !== null) {
      buzz();
    }
  });

  return { buzz };
}
