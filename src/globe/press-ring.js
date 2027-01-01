// The rings that open around the dot of a camera while it is on its way, so a press on a dot shows at once. They stay on the dot while the
// globe flies, and go when the picture comes. globe.css draws them, and shows them only under .is-on-its-way.
export function createPressRing(element, globe) {
  let camera = null;

  function follow() {
    if (camera === null) {
      return;
    }
    const { x, y } = globe.getPoint(camera);
    // The station floats over the ground, so its place cannot tell if the Earth hides it.
    const isHidden = camera.isInSpace
      ? globe.isBehindEarth(camera)
      : globe.getSteepness(camera) < 0;
    element.hidden = isHidden;
    element.style.transform = `translate(${x}px, ${y}px)`;
  }

  globe.onFrame(() => {
    follow();
    return false;
  });

  return {
    // The camera that is on its way, or null.
    putOn(nextCamera) {
      camera = nextCamera;
      element.hidden = camera === null;
      follow();
    },
  };
}
