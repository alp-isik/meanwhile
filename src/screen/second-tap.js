// The second tap of a double tap is meant for what stood there at the first one. When that one closed a window, a dot or another button can
// be under the finger now: a double tap on the cross of "About" opened the filter. So a quick next tap inside the place of the button that
// was pressed does nothing when something else is there. All other taps go through at once, also each one on the same button.
// The time and the place decide, and not event.detail: an iPhone can say 1 for each tap.
const PRESSABLE = 'a, button, [role="option"]';
const SOON_MS = 500;
// Who still taps after this time wants what is there now.
const LONGEST_MS = 2000;

// The last press of a button that went through: { part, place, firstMs, lastMs }. part: null when it became another button.
let last = null;

function isInside({ left, right, top, bottom }, { clientX, clientY }) {
  return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;
}

function isSecondTap(event, part) {
  return (
    last !== null &&
    (part === null || part !== last.part) &&
    event.timeStamp - last.lastMs < SOON_MS &&
    event.timeStamp - last.firstMs < LONGEST_MS &&
    isInside(last.place, event)
  );
}

// Call it in the press of a button that becomes another one, such as "Clear" and then "Undo".
export function buttonHasTurned() {
  if (last !== null) {
    last.part = null;
  }
}

// Call it before all other parts listen: it hears each press first.
export function stopSecondTaps() {
  let press = null;
  let isStopped = false;

  const stop = (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  const listen = (type, hear) => addEventListener(type, hear, { capture: true });

  listen("pointerdown", (event) => {
    if (!event.isPrimary) {
      return;
    }
    const part = event.target.closest(PRESSABLE);
    isStopped = isSecondTap(event, part);
    if (isStopped) {
      last.lastMs = event.timeStamp;
      stop(event);
      return;
    }
    // The place from before the press: the button may be gone after it.
    const { timeStamp: firstMs } = event;
    press = part && { part, place: part.getBoundingClientRect(), firstMs, lastMs: firstMs };
  });
  listen("pointerup", (event) => {
    if (isStopped && event.isPrimary) {
      stop(event);
    }
  });
  listen("click", (event) => {
    // A key or the code pressed it.
    if (event.detail === 0) {
      return;
    }
    if (isStopped) {
      stop(event);
      return;
    }
    last = press;
  });
}
