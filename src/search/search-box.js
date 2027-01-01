// The search: one line of text in the row of the buttons, always in the same place. The best matches stand over it while someone
// types, the best one at the top. The arrow keys choose one, Enter goes there, Escape closes it, and "/" begins. An empty line offers what
// people like to see, and the cameras that were open last.
import { renewEntry, toCameraEntry, toCountryEntries, toPlaceEntry } from "./entries.js";
import { followKeyboard } from "./keyboard-room.js";
import { findBest, isOnlyThing, isSureFit } from "./match.js";
import { OFFERS } from "./things.js";
import { onKey } from "../screen/keys.js";
import { getSign } from "../screen/kind-signs.js";
import { takeBreath } from "../take-breath.js";

const MOST_RESULTS = 7;
const MOST_SEEN = 2;
// The small places and the cameras are many: so many at a time, so the page can draw and take keys in between.
const PLACES_AT_ONCE = 5000;
const CAMERAS_AT_ONCE = 2000;

const get = (id) => document.getElementById(id);
const [box, text, clear, list, message] = [
  "search",
  "search-text",
  "search-clear",
  "search-results",
  "search-message",
].map(get);

// The lists make their entries anew when they change, so the same entry can be another object. Two places can share name and country,
// and the detail of one changes when its state comes.
const isSameEntry = (a, b) =>
  a.name === b.name &&
  // A city state has the place of its capital.
  a.isCountry === b.isCountry &&
  a.camera?.id === b.camera?.id &&
  a.place?.latitude === b.place?.latitude &&
  a.place?.longitude === b.place?.longitude;

// A word to tap: it stands in the line then, as if someone typed it.
const toOffer = (word) => ({ name: word, word });
const toSeen = (camera) => ({ ...toCameraEntry(camera), kind: "Opened before" });

// getLists: gives { cameras, places } as far as they have come, else null. cameras: the list of all that it finds.
// goToCamera(camera), goToPlace(entry): where a result leads. windowStep: the step of the open results in the history
// (../screen/window-step.js). getSeen(most): the cameras that were open last.
export function createSearch({ getLists, goToCamera, goToPlace, windowStep, getSeen = () => [] }) {
  let placeEntries = [];
  let cameraEntries = [];
  let results = [];
  let searched = "";
  // The line that Enter opens, and the one that is so before someone chooses: the best one, or none (-1) when all are far guesses.
  let chosen = 0;
  let unchosen = 0;
  let isFilling = false;
  let hasAllPlaces = false;
  let hasCameras = false;
  let cameraRun = 0;
  let frame = 0;
  // While a finger is on a line, a list that comes in waits: the line must not go away under it.
  let isPressed = false;
  let isLate = false;

  function showChosen() {
    [...list.children].forEach((item, index) =>
      item.setAttribute("aria-selected", index === chosen),
    );
    const item = list.children[chosen];
    if (item === undefined) {
      text.removeAttribute("aria-activedescendant");
    } else {
      text.setAttribute("aria-activedescendant", item.id);
      // On a phone on its side the list scrolls.
      item.scrollIntoView({ block: "nearest" });
    }
  }

  function toItem({ name, kind, detail, camera, word }, index) {
    const item = document.createElement("li");
    item.id = `search-result-${index}`;
    item.role = "option";
    if (word !== undefined) {
      item.className = "is-word";
      item.textContent = word;
      return item;
    }
    const words = [name, detail].map((part) => {
      const span = document.createElement("span");
      span.textContent = part;
      return span;
    });
    if (kind !== undefined) {
      // A narrow window shows only the sign of the kind, so the words of the camera have its room.
      words[1].setAttribute("data-kind", `${kind}: `);
      item.ariaLabel = `${name}, ${kind}: ${detail}`;
    }
    const sign = document.createElement("span");
    sign.innerHTML = camera === undefined ? "" : getSign(camera);
    item.append(...words, sign);
    return item;
  }

  // Someone went to a line with the arrow keys, and then a list came in: the line stays the chosen one, also when better ones push it
  // out of the list. The first line is nobody's choice, so there the best one stands.
  function keepChosen(entries, before) {
    if (before === undefined) {
      return unchosen;
    }
    const index = results.findIndex((entry) => isSameEntry(entry, before));
    if (index !== -1) {
      return index;
    }
    const entry = entries.find((one) => isSameEntry(one, before));
    if (entry === undefined) {
      return unchosen;
    }
    results = [...results.slice(0, MOST_RESULTS - 1), entry];
    return results.length - 1;
  }

  const isOpen = () => document.activeElement === text;

  // note: the first line of the box, over guesses.
  function show(next, { first = 0, answer = "", note = "" } = {}) {
    results = next;
    unchosen = first;
    chosen = first;
    clear.hidden = text.value === "";
    message.textContent = answer;
    // Over the guesses the same words stand as the first line of their box (search.css).
    list.setAttribute("data-note", note);
  }

  function draw() {
    list.replaceChildren(...results.map(toItem));
    list.hidden = results.length === 0;
    text.setAttribute("aria-expanded", results.length > 0);
    showChosen();
    // More text in the same search adds no step.
    if (results.length > 0 || message.textContent !== "") {
      windowStep.open("search", searched);
    } else {
      windowStep.leave("search");
    }
  }

  const getAnswer = (areGuesses) =>
    hasAllPlaces && hasCameras
      ? `No place with this name.${areGuesses ? " Did you mean:" : ""}`
      : "Not found yet: not all names have loaded.";

  function search() {
    const isSameText = text.value === searched;
    const before = isSameText && chosen > unchosen ? results[chosen] : undefined;
    searched = text.value;
    if (searched.trim() === "") {
      const offers = isOpen() ? [...OFFERS.map(toOffer), ...getSeen(MOST_SEEN).map(toSeen)] : [];
      show(offers, { first: -1 });
      chosen = Math.max(
        offers.findIndex(({ name }) => name === before?.name),
        -1,
      );
    } else if (cameraEntries.length === 0 && isOnlyThing(searched) && !hasCameras) {
      // Without them only towns would show, and then jump away.
      show([], { answer: "The cameras are on their way." });
    } else {
      const entries = [...placeEntries, ...cameraEntries];
      const found = findBest(entries, searched, MOST_RESULTS);
      const areGuesses = found.length > 0 && !isSureFit(found[0], searched);
      const answer = found.length === 0 || areGuesses ? getAnswer(areGuesses) : "";
      show(found, { first: areGuesses ? -1 : 0, answer, note: areGuesses ? answer : "" });
      chosen = keepChosen(entries, before);
    }
    draw();
  }

  function listsHaveChanged() {
    isLate = isPressed;
    if (!isPressed) {
      search();
    }
  }

  // The old ones stay until all new ones are ready. A change meanwhile begins again.
  async function fillCameras() {
    const mine = ++cameraRun;
    const { cameras } = getLists();
    hasCameras = false;
    // They may still be on their way: then camerasHaveChanged comes back here.
    if (cameras === null) {
      return;
    }
    const next = cameras.slice(0, CAMERAS_AT_ONCE).map(toCameraEntry);
    for (let start = CAMERAS_AT_ONCE; start < cameras.length; start += CAMERAS_AT_ONCE) {
      await takeBreath();
      if (mine !== cameraRun) {
        return;
      }
      next.push(...cameras.slice(start, start + CAMERAS_AT_ONCE).map(toCameraEntry));
    }
    cameraEntries = next;
    hasCameras = true;
    listsHaveChanged();
  }

  // A second try begins with fewer than are here already. Then these stay.
  function takeMorePlaces(next) {
    if (next.length >= placeEntries.length) {
      placeEntries = next;
      listsHaveChanged();
    }
  }

  // The big places can be found at once, the landmarks and the small ones as soon as they are here. When one list does not come, the next
  // key tries again.
  async function fill() {
    const { places } = getLists();
    if (isFilling || hasAllPlaces || places === null) {
      return;
    }
    isFilling = true;
    // The most important ones. The small ones may be here already, because the globe needs them near the ground.
    const first = places.all.slice(0, PLACES_AT_ONCE);
    let next = [...toCountryEntries(places.all), ...first.map(toPlaceEntry)];
    takeMorePlaces(next);
    await takeBreath();
    if (!hasCameras) {
      fillCameras();
    }
    const smallAreComing = places.addSmall();
    const [hasMoreNames, hasLandmarks] = await Promise.all([
      places.addMoreNames(),
      places.addLandmarks(),
    ]);
    next = [...next.map(renewEntry), ...places.landmarks.map(toPlaceEntry)];
    takeMorePlaces(next);
    const hasSmall = await smallAreComing;
    for (let start = first.length; start < places.all.length; start += PLACES_AT_ONCE) {
      await takeBreath();
      next.push(...places.all.slice(start, start + PLACES_AT_ONCE).map(toPlaceEntry));
    }
    isFilling = false;
    hasAllPlaces = hasSmall && hasMoreNames && hasLandmarks;
    placeEntries = next;
    listsHaveChanged();
  }

  // The line loses the focus with it, or lost it already: nothing is offered then.
  function close() {
    text.value = "";
    searched = "";
    show([]);
    draw();
    keepOverKeyboard();
  }

  function leave() {
    text.blur();
    close();
  }

  function write(words) {
    text.value = words;
    text.focus();
    search();
  }

  function go(entry) {
    if (entry.word !== undefined) {
      write(entry.word);
      return;
    }
    leave();
    if (entry.camera === undefined) {
      goToPlace(entry);
    } else {
      goToCamera(entry.camera);
    }
  }

  function choose(step) {
    if (results.length > 0) {
      // From no line at all, the arrow up goes to the last one, as from the first.
      const from = step < 0 ? Math.max(chosen, 0) : chosen;
      chosen = (from + step + results.length) % results.length;
      showChosen();
    }
  }

  function letGo() {
    if (!isPressed) {
      return;
    }
    isPressed = false;
    list.querySelector(".is-pressed")?.classList.remove("is-pressed");
    if (isLate) {
      listsHaveChanged();
    }
  }

  const keepOverKeyboard = followKeyboard(box, isOpen);

  const KEYS = {
    ArrowDown: () => choose(1),
    ArrowUp: () => choose(-1),
    Enter: () => {
      // The search of the last key may still wait for its frame.
      if (text.value !== searched) {
        search();
      }
      if (results[chosen] !== undefined) {
        go(results[chosen]);
      }
    },
    Escape: leave,
  };

  text.addEventListener("keydown", (event) => {
    const act = KEYS[event.key];
    // Enter that ends a Japanese or Chinese word is not for us.
    if (act !== undefined && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      act();
    }
  });
  windowStep.add("search", { open: write, close: leave });
  text.addEventListener("focus", () => {
    fill();
    search();
  });
  text.addEventListener("input", () => {
    fill();
    // Who types fast gets one search for each frame, not one for each key.
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(search);
  });
  // The text keeps the focus, so the click arrives.
  for (const part of [list, clear]) {
    part.addEventListener("pointerdown", (event) => event.preventDefault());
  }
  clear.addEventListener("click", () => write(""));
  // The line answers at once: a finger gets no hover, and an iPhone no :active.
  list.addEventListener("pointerdown", (event) => {
    isPressed = true;
    event.target.closest("li")?.classList.add("is-pressed");
  });
  for (const type of ["pointerup", "pointercancel"]) {
    // After the click, that comes behind it.
    addEventListener(type, () => setTimeout(letGo));
  }
  list.addEventListener("click", (event) => {
    const index = [...list.children].indexOf(event.target.closest("li"));
    if (index !== -1) {
      go(results[index]);
    }
  });
  box.addEventListener("focusout", (event) => {
    // Another window in front changes nothing here.
    if (document.hasFocus() && !box.contains(event.relatedTarget)) {
      close();
    }
  });
  onKey("/", () => text.focus());

  return {
    // For who opened the search before the lists were here.
    listsHaveCome: () => isOpen() && fill(),
    // They came, or more of them.
    camerasHaveChanged() {
      if (placeEntries.length > 0) {
        fillCameras();
      }
    },
  };
}
