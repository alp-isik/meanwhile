// Random and the tour while only webcams show: goes to a far webcam of Windy, that comes a moment later, else to any one that is here.
import { createFarWebcams } from "./far-webcams.js";

// lists: from createCameraLists(). getCamera(): the one on the screen, or null. onNone(): Windy has none right now.
export function createNextWebcam({ windy, lists, globe, getCamera, onNone }) {
  const pickFarWebcam = createFarWebcams(windy, () => lists.getBest("all").cameras.all);
  // The address where someone waits for one, or null.
  let waitsAt = null;

  return {
    // isWanted(): false when the visitor went on to something else in that time. Then nothing shows.
    async take(show, isWanted) {
      const { hash } = location;
      if (hash === waitsAt) {
        return;
      }
      waitsAt = hash;
      const here = getCamera();
      const webcam = (await pickFarWebcam(here ?? globe.view)) ?? lists.pickWebcam(here);
      if (waitsAt === hash) {
        waitsAt = null;
      }
      if (location.hash !== hash || !isWanted()) {
        return;
      }
      if (webcam === null) {
        onNone();
      } else {
        show(webcam);
      }
    },
  };
}
