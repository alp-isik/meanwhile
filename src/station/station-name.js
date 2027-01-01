// The name next to the dot of the space station. It shows by itself for a moment, once in each visit, so people find the dot and know that
// it is no camera on the ground. After that the label of the mouse says it.
const NAME_MS = 12 * 1000;
// From the middle of the dot, in pixels.
const BESIDE = 14;
const EDGE = 12;

export function createStationName() {
  const label = document.getElementById("station-name");
  let size = null;
  // Where it lies in the window, or null while it does not show.
  let box = null;
  let isOver = false;
  let isVisible = true;

  function end() {
    isOver = true;
    box = null;
    label.classList.remove("is-on");
  }

  return {
    // dot: its point in the window. isInSight: it shows there. The first time starts the clock.
    put(dot, isInSight) {
      if (isOver || !isVisible) {
        return;
      }
      if (isInSight && size === null) {
        size = { width: label.offsetWidth, height: label.offsetHeight };
        setTimeout(end, NAME_MS);
      }
      label.classList.toggle("is-on", isInSight);
      if (size !== null) {
        const isLeft = dot.x + BESIDE + size.width + EDGE > innerWidth;
        const left = isLeft ? dot.x - BESIDE - size.width : dot.x + BESIDE;
        const top = dot.y - size.height / 2;
        label.style.transform = `translate(${left}px, ${top}px)`;
        box = isInSight ? { left, right: left + size.width, top, bottom: top + size.height } : null;
      }
    },
    setVisible(nextIsVisible) {
      isVisible = nextIsVisible;
      label.classList.toggle("is-on", isVisible && !isOver && size !== null);
    },
    getBox: () => (isVisible ? box : null),
    end,
  };
}
