// The star beside the name of an open camera: a click or the S key saves the camera on the screen, or takes it out. A filled star is a saved
// one.
import { nameAlone } from "../places/places.js";
import { onKey } from "../screen/keys.js";

const button = document.getElementById("star");
const label = document.getElementById("star-word");
const message = document.getElementById("star-message");

// getCamera: gives the camera on the screen, or null. moment: from createMoment(), says for the eye what the press did.
export function createStar(savedList, getCamera, moment) {
  function show() {
    const camera = getCamera();
    const isSaved = camera !== null && savedList.has(camera);
    button.setAttribute("aria-pressed", isSaved);
    label.textContent = isSaved ? "Saved" : "Save this camera";
    message.textContent = "";
  }

  function toggle() {
    const camera = getCamera();
    if (camera !== null) {
      savedList.toggle(camera);
      const isSaved = savedList.has(camera);
      message.textContent = `${nameAlone(camera)} is ${isSaved ? "saved" : "not saved any more"}.`;
      moment.tell(isSaved ? "Saved" : "Not saved any more", { isHeard: false });
    }
  }

  savedList.onChange(show);
  button.addEventListener("click", toggle);
  onKey("s", toggle);
  return { show };
}
