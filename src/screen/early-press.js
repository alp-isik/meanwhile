// A press of a button that came before the page could do it: on a slow line the buttons show seconds before their code. The last such
// press waits here, and the button is pressed again when it works. Before any code is here, a line in index.html keeps the press.

const WAITS = "The cameras are on their way.";
const WAIT_MS = 10 * 1000;

// needCameras: the ids of the buttons that can do nothing before the first list of cameras. moment: from createMoment(), says that the press
// waits. Call it when all buttons have their code.
export function createEarlyPress(needCameras, moment) {
  let areCamerasHere = false;
  let waiting = null;

  const mustWait = (button) => needCameras.includes(button.id) && !areCamerasHere;

  // A button can be gone by now: with only webcams there is no sunrise tour.
  function press(button) {
    waiting = null;
    if (!button?.hidden) {
      button?.click();
    }
  }

  // It hears each click before the button does.
  addEventListener(
    "click",
    (event) => {
      const button = event.target.closest("button");
      // Another press takes the place of the one that waits.
      waiting = null;
      if (button !== null && mustWait(button)) {
        waiting = button;
        moment.tell(WAITS, { ms: WAIT_MS });
        event.stopImmediatePropagation();
      }
    },
    { capture: true },
  );
  removeEventListener("click", globalThis.keepPress, { capture: true });
  press(globalThis.earlyPress);

  return {
    // Someone went on to something else.
    forget: () => (waiting = null),
    camerasAreHere() {
      areCamerasHere = true;
      moment.forget(WAITS);
      press(waiting);
    },
  };
}
