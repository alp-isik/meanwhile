// "Play these": the tour through the saved cameras, in their order, round and round. The arrows follow that order too.
import { getFullPicture } from "../data/camera-pictures.js";

// getCamera(): the camera on the screen, or null. tour: from createTour(). show(camera, how): goes there as a step of a tour.
export function createSavedTour({ savedList, getCamera, tour, show }) {
  function goTo(camera, how) {
    show(camera, how);
    getFullPicture(savedList.getNext(camera) ?? camera).catch(() => {});
  }

  function goToNext() {
    const camera = savedList.getNext(getCamera());
    // The visitor may have taken cameras out by now. At the only one that is left the tour stays.
    if (camera !== null) {
      goTo(camera);
    } else if (savedList.getCameras().length === 0) {
      tour.stop();
    }
  }

  const isPlaying = () => tour.isPlaying(goToNext);

  return {
    isPlaying,
    play() {
      if (savedList.getNext(getCamera()) !== null) {
        tour.play(goToNext, "Tour of your saved cameras");
      }
    },
    // An arrow led there: this camera has its whole time too.
    takeStep(camera, how) {
      tour.beginStay();
      goTo(camera, how);
    },
    // Where the arrows lead while it plays, or null.
    getSteps() {
      if (!isPlaying()) {
        return null;
      }
      const camera = getCamera();
      return { next: savedList.getNext(camera), back: savedList.getBefore(camera) };
    },
  };
}
