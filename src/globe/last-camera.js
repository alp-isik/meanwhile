// The mark of the camera that showed last: a ring on its dot with the name beside it, so the way back to the globe never loses it. A press
// on the ring or on the name opens it again. globe.css draws it, and hides it while a camera shows.
const EDGE = 12;

// onPress(camera): opens it again. isAway(): true while a small picture marks another dot, so only one dot stands out.
export function createLastCamera(globe, onPress, isAway) {
  const button = document.getElementById("last-camera");
  const name = button.querySelector("span");
  const ring = button.querySelector("i");
  let camera = null;
  // In pixels, or null until the name showed once. The page is asked for it only then.
  let size = null;
  // The part of the window that it lies on, or null while it does not show.
  let box = null;

  function measure() {
    const { offsetWidth: width, offsetHeight: height } = button;
    const { top } = document.getElementById("bar").getBoundingClientRect();
    // Nothing has a size while a camera shows.
    size = width === 0 ? null : { width, height, toDot: ring.offsetWidth / 2, bottom: top };
  }

  // The station floats over the ground, so its place cannot tell if the Earth hides it.
  const isBehind = () =>
    camera.isInSpace ? globe.isBehindEarth(camera) : globe.getSteepness(camera) < 0;

  function follow() {
    box = null;
    if (camera === null) {
      return;
    }
    const { x, y } = globe.getPoint(camera);
    const { height, seat } = globe.size;
    const isInWindow = x > 0 && x < seat.roomWidth && y > 0 && y < (size?.bottom ?? height);
    button.hidden = !isInWindow || isBehind() || isAway();
    if (button.hidden) {
      return;
    }
    if (size === null) {
      measure();
    }
    if (size === null) {
      return;
    }
    // At the right edge of the window the name goes to the other side.
    const isLeft = x - size.toDot + size.width > seat.roomWidth - EDGE;
    button.classList.toggle("is-left", isLeft);
    const left = isLeft ? x + size.toDot - size.width : x - size.toDot;
    const top = y - size.height / 2;
    button.style.transform = `translate(${left}px, ${top}px)`;
    box = { left, right: left + size.width, top, bottom: top + size.height };
  }

  globe.onFrame(() => {
    if (!globe.isCovered()) {
      follow();
    }
    return false;
  });
  addEventListener("resize", () => (size = null));
  button.addEventListener("click", () => onPress(camera));
  // The wheel over it is for the globe under it.
  button.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      globe.canvas.dispatchEvent(new WheelEvent("wheel", event));
    },
    { passive: false },
  );

  return {
    // camera: { id, name, latitude, longitude }. text: its name on the globe.
    putOn(nextCamera, text) {
      camera = nextCamera;
      name.textContent = text;
      button.setAttribute("aria-label", `Open again: ${text}`);
      size = null;
      globe.requestDraw();
    },
    getBox: () => box,
  };
}
