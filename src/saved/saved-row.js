// One row of the list of the saved cameras, or of those seen last: its picture, its name, the time and the temperature there, and a star. In
// the saved list the star takes the camera out, and its row stays, dimmed, with "Undo" in place of the star, so nothing jumps under the
// finger. Among those seen last the star is an outline until it saves the camera. One whose list is on its way has a quiet row.
import { cutOut } from "./cut-out.js";
import { nameAlone } from "../places/places.js";
import { formatTime } from "../screen/clock.js";
import { getSign } from "../screen/kind-signs.js";
import { createTemperature } from "../screen/temperature.js";
import { getRowPicture } from "./row-picture.js";

const STAR =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.0 3.6L14.4 9.3L20.6 9.8L15.9 13.9L17.3 19.9L12.0 16.7L6.7 19.9L8.1 13.9L3.4 9.8L9.6 9.3z"/></svg>';

function make(tag, className, ...children) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

function makeButton(className, ...children) {
  const button = make("button", className, ...children);
  button.type = "button";
  return button;
}

// The row of an address as long as nobody knows its camera, as high as the others.
export function createWaitingRow(id) {
  const words = make("span", "saved-words");
  const item = make("li", "is-waiting", make("span", "saved-picture"), words);
  return {
    id,
    camera: null,
    item,
    // isOnItsWay: false when its list is here without it.
    showWait: (isOnItsWay) =>
      (words.textContent = isOnItsWay ? "On its way" : "This camera is gone."),
  };
}

// open(): goes to the camera. toggle(): saves it, or takes it out. isSeen: the row stands among those seen last.
// showHere(isHere): marks the camera on the screen.
export function createSavedRow(camera, { open, toggle, isSeen = false }) {
  const tile = make("span", "saved-picture");
  tile.innerHTML = getSign(camera);
  const detail = make("span", "saved-detail");
  const words = make("span", "saved-words", make("span", "", nameAlone(camera)), detail);
  const time = make("span", "saved-time");
  const warmth = make("span", "saved-warmth");
  const now = make("span", "saved-now", time, warmth);
  const line = makeButton("saved-line", tile, words, now);
  const star = makeButton("saved-star");
  const item = make("li", "", line, star);
  line.addEventListener("click", open);
  star.addEventListener("click", toggle);

  function showStar(isSaved, label) {
    star.innerHTML = STAR;
    star.classList.toggle("is-empty", !isSaved);
    star.setAttribute("aria-label", label);
  }

  return {
    id: camera.id,
    camera,
    item,
    showDetail: (text) => (detail.textContent = text),
    showTime: (date) => (time.textContent = formatTime(date, camera.zone)),
    showHere: (isHere) => line.setAttribute("aria-current", isHere),
    // degrees: null when nobody knows.
    showTemperature: (degrees) =>
      warmth.replaceChildren(...(degrees === null ? [] : [createTemperature(degrees)])),
    showSaved(isSaved) {
      if (isSaved) {
        showStar(true, `Take ${camera.name} out of the saved cameras`);
      } else if (isSeen) {
        showStar(false, `Save ${camera.name}`);
      } else {
        star.textContent = "Undo";
        star.setAttribute("aria-label", `Undo: keep ${camera.name}`);
      }
      item.classList.toggle("is-out", !isSaved && !isSeen);
    },
    // Until the picture is there, and when none comes, the tile shows the sign of the kind. signal: the list has closed.
    async loadPicture(signal) {
      const { crop, focus = 0.5, isWhole } = camera;
      try {
        const image = await getRowPicture(camera, signal);
        image.alt = "";
        const picture = crop === undefined ? image : cutOut(image, crop);
        picture.classList.toggle("is-whole", isWhole === true);
        picture.style.objectPosition = `${focus * 100}% 50%`;
        tile.replaceChildren(picture);
      } catch {
        // The source is down, sends a card in place of a picture, or has none that a page may show.
      }
    },
  };
}
