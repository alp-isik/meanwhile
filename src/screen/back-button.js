// The globe button and the Escape key lead out one step at a time: from a camera or a street to the land around it, and from there
// to the whole Earth.
// The button says which step comes next.
const button = document.getElementById("back");
const tip = document.getElementById("back-tip");

// So near to the whole Earth it is the whole Earth.
const ALMOST = 0.99;

const WORDS = {
  camera: "Back to the land around it",
  // It moves while its film plays, and has no land around it.
  station: "Back to the globe",
  place: "Back to the globe",
  street: "Out to the land around it",
  near: "Out to the whole Earth",
  whole: "This is the whole Earth",
};

export const isWholeEarth = ({ view, getHomeDistance }) =>
  view.distance - 1 >= ALMOST * (getHomeDistance() - 1);

// getCamera(): the camera on the screen, or null. isAtPlace(): if a searched place shows. Gives a function that brings the words up to date.
export function createBackButton(globe, { getCamera, isAtPlace }) {
  let step = null;

  function getStep() {
    const camera = getCamera();
    if (camera !== null) {
      return camera.isInSpace ? "station" : "camera";
    }
    if (isAtPlace()) {
      return "place";
    }
    if (globe.isEarthHidden()) {
      return "street";
    }
    return isWholeEarth(globe) ? "whole" : "near";
  }

  return function updateBack() {
    const next = getStep();
    if (next !== step) {
      step = next;
      tip.textContent = WORDS[step];
      button.setAttribute("aria-label", WORDS[step]);
      button.setAttribute("aria-disabled", step === "whole");
    }
  };
}
