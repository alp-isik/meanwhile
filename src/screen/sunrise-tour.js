// The sunrise tour and its button: from one camera to the next where the sun comes up right now.
import { createNextCamera } from "../cameras/next-camera.js";
import { createSunriseRound } from "../cameras/sunrise-round.js";
import { showNote } from "./words.js";

// getCamera(): the camera on the screen, or null. tour: from createTour(). show(camera): goes there as a step of a tour.
export function createSunriseTour({ lists, getCamera, tour, show }) {
  const button = document.getElementById("sunrise");
  const round = createSunriseRound(lists.getNamedShown);
  const next = createNextCamera({ getCameras: () => round, getHere: getCamera });

  function goToNext() {
    if (round.hasAny(new Date())) {
      next.take(show, true);
    } else {
      tour.stop();
      showNote("No camera sees a sunrise right now. Try again in half an hour.");
    }
  }

  button.addEventListener("click", () => {
    // The same button stops it, and it lets the screen go quiet.
    document.getElementById("tour").focus();
    tour.play(goToNext, "Sunrise tour: the sun comes up here right now");
  });

  return {
    setHidden: (isHidden) => (button.hidden = isHidden),
    // The kind of cameras has changed.
    forget: next.forget,
  };
}
