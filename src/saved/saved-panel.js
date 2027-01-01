// The star with the number of saved cameras in the bar, and the list that it opens, on the globe and over an open camera: a click on a
// camera goes there, its star takes it out, and "Play these" starts a tour of them. Under them stand the cameras seen last, that are not
// saved: a star saves one, and "Clear" forgets them all, and the purple dots with them.
import { createWeatherWatchOfAll } from "../data/weather.js";
import { nameAlone } from "../places/places.js";
import { closeOutside } from "../screen/close-outside.js";
import { buttonHasTurned } from "../screen/second-tap.js";
import { forgetOtherFrames } from "./kept-frames.js";
import { createSavedRow, createWaitingRow } from "./saved-row.js";

const get = (id) => document.getElementById(id);
const [box, button, count, panel, list, empty, message, playButton, closeButton, tourButton] = [
  "saved",
  "saved-button",
  "saved-count",
  "saved-panel",
  "saved-list",
  "saved-empty",
  "saved-message",
  "saved-play",
  "saved-close",
  "tour",
].map(get);
const [seenHead, seenNote, seenBox, clearButton] = [
  "seen-head",
  "seen-note",
  "seen-list",
  "seen-clear",
].map(get);

// getCamera(): the camera on the screen, or null. findCamera(id): gives a camera or null. isOnItsWay(id): true while the list of an
// address may still come. describeCountry(camera): "Finland". onOpen(): the list opens now. windowStep: the step of the open list in the
// history (../screen/window-step.js).
export function createSavedPanel({
  savedList,
  seenList,
  openedList,
  getCamera,
  findCamera,
  isOnItsWay,
  describeCountry,
  goToCamera,
  play,
  onOpen,
  windowStep,
}) {
  // What the open list shows, also the cameras that were taken out since it opened, and those on their way.
  let rows = [];
  // The same for those seen last. They are the ones of the moment when it opened, so no row moves.
  let seenRows = [];
  // What "Undo" brings back, or null: { seen, opened }, the addresses of both lists.
  let cleared = null;
  // Where the list stood when it closed, and the camera that somebody opened from it.
  let place = { scrollTop: 0, id: null };
  // Ends what still loads for the rows when the list closes.
  let loading = new AbortController();
  const getRows = () => [...rows, ...seenRows];
  const getRowsHere = () => getRows().filter(({ camera }) => camera !== null);

  // Only the rows in view ask for their picture: some sources have only a large one.
  const pictures = new IntersectionObserver(
    (entries) => {
      for (const { target } of entries.filter(({ isIntersecting }) => isIntersecting)) {
        pictures.unobserve(target);
        getRows()
          .find(({ item }) => item === target)
          ?.loadPicture(loading.signal);
      }
    },
    { root: panel },
  );

  function toggle(camera, isSeen) {
    if (!isSeen) {
      // The star is "Undo" now, or the other way round.
      buttonHasTurned();
    }
    if (savedList.has(camera)) {
      savedList.toggle(camera);
      message.textContent = `${nameAlone(camera)} is not saved any more.`;
    } else {
      // From the saved ones this is "Undo". One of those seen last is a new one.
      (isSeen ? savedList.toggle : savedList.putBack)(camera);
      message.textContent = `${nameAlone(camera)} is saved.`;
    }
  }

  function toRow(camera, isSeen) {
    const row = createSavedRow(camera, {
      isSeen,
      open() {
        place.id = camera.id;
        close();
        // Then the title of the camera gets the focus, and a screen reader says where we are.
        button.blur();
        if (camera !== getCamera()) {
          goToCamera(camera);
        }
      },
      toggle: () => toggle(camera, isSeen),
    });
    pictures.observe(row.item);
    return row;
  }

  function showTimes() {
    const now = new Date();
    getRowsHere().forEach((row) => row.showTime(now));
  }

  // The answers come in the order of the rows: with a new camera the watch starts again.
  const weather = createWeatherWatchOfAll((answers) =>
    getRowsHere().forEach((row, i) => row.showTemperature(answers?.[i]?.degrees ?? null)),
  );

  // One that is gone has no row, but its address stays in case it comes back.
  const isKnown = (id) => findCamera(id) !== null || isOnItsWay(id);
  const getShown = () => savedList.getAddresses().filter(isKnown);

  // The camera takes the place of its quiet row, so no other row moves.
  function fill(row, isSeen) {
    if (row.camera !== null) {
      return row;
    }
    const camera = findCamera(row.id);
    if (camera === null) {
      row.showWait(isOnItsWay(row.id));
      return row;
    }
    const filled = toRow(camera, isSeen);
    row.item.replaceWith(filled.item);
    return filled;
  }

  function show() {
    const numberBefore = getRowsHere().length;
    const added = getShown()
      .filter((id) => getRows().every((row) => row.id !== id))
      .map(createWaitingRow);
    list.prepend(...added.map(({ item }) => item));
    rows = [...added, ...rows].map((row) => fill(row, false));
    seenRows = seenRows.map((row) => fill(row, true));
    const rowsHere = getRowsHere();
    for (const { camera, showDetail, showSaved, showHere } of rowsHere) {
      // Some places have more than one camera: then the line says which one it is.
      const hasTwin = rowsHere.some(
        ({ camera: other }) => other !== camera && other.name === camera.name,
      );
      const isHere = camera === getCamera();
      showHere(isHere);
      showDetail(isHere ? "You are here" : hasTwin ? camera.spot : describeCountry(camera));
      showSaved(savedList.has(camera));
    }
    showTimes();
    if (rowsHere.length > numberBefore) {
      weather.watch(rowsHere.map(({ camera }) => camera));
    }
    list.hidden = rows.length === 0;
    empty.hidden = rows.length > 0;
    playButton.hidden = savedList.getCameras().length < 2;
  }

  function addSeenRows() {
    const saved = savedList.getAddresses();
    const seen = seenList.getAddresses().filter((id) => !saved.includes(id) && isKnown(id));
    seenRows = seen.map(createWaitingRow);
    seenBox.replaceChildren(...seenRows.map(({ item }) => item));
    // Also without a row: "Clear" is the way back to blue dots.
    const hasOpened = openedList.getAddresses().length > 0;
    seenHead.hidden = seenRows.length === 0 && !hasOpened;
    seenNote.hidden = !hasOpened;
    seenBox.hidden = seenRows.length === 0;
    showCleared(null);
  }

  // The rows stay, dimmed, until the list closes, as one that was taken out.
  function showCleared(next) {
    cleared = next;
    seenBox.classList.toggle("is-cleared", next !== null);
    clearButton.textContent = next === null ? "Clear" : "Undo";
    clearButton.setAttribute(
      "aria-label",
      next === null ? "Clear the cameras seen last" : "Undo: keep the cameras seen last",
    );
  }

  function clearSeen() {
    buttonHasTurned();
    if (cleared === null) {
      showCleared({ seen: seenList.getAddresses(), opened: openedList.getAddresses() });
      seenList.clear();
      openedList.clear();
      message.textContent = "The cameras seen last are cleared.";
    } else {
      seenList.putBack(cleared.seen);
      openedList.add(cleared.opened);
      showCleared(null);
      message.textContent = "The cameras seen last are back.";
    }
  }

  const forgetFrames = () =>
    forgetOtherFrames([...savedList.getAddresses(), ...seenList.getAddresses()]);

  function open() {
    onOpen();
    pictures.disconnect();
    loading = new AbortController();
    rows = [];
    list.replaceChildren();
    message.textContent = "";
    addSeenRows();
    show();
    panel.show();
    const here = getRowsHere().find(({ camera }) => camera === getCamera());
    const last = here ?? getRows().find(({ id }) => id === place.id);
    const line =
      last?.item.querySelector("button") ??
      list.querySelector("button") ??
      seenBox.querySelector("button");
    (line ?? closeButton).focus({ preventScroll: true });
    panel.scrollTop = place.scrollTop;
    here?.item.scrollIntoView({ block: "nearest" });
    button.setAttribute("aria-expanded", true);
    windowStep.open("saved");
  }

  // The browser gives the focus back to the button.
  function close() {
    if (!panel.open) {
      return;
    }
    place.scrollTop = panel.scrollTop;
    panel.close();
    pictures.disconnect();
    loading.abort();
    // Until now "Undo" could bring a camera back.
    forgetFrames();
    weather.watch(null);
    button.setAttribute("aria-expanded", false);
    windowStep.leave("saved");
  }

  windowStep.add("saved", { open, close });
  button.addEventListener("click", () => (panel.open ? close() : open()));
  closeButton.addEventListener("click", close);
  clearButton.addEventListener("click", clearSeen);
  playButton.addEventListener("click", () => {
    close();
    // The same button stops it, and it lets the screen go quiet.
    tourButton.focus();
    play();
  });
  // Before the page hears it, wherever the focus is: Escape closes the list, and not the camera behind it.
  addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && panel.open) {
        event.stopImmediatePropagation();
        close();
      }
    },
    { capture: true },
  );
  closeOutside(box, close);

  function showAgain() {
    const number = getShown().length;
    count.textContent = number || "";
    button.classList.toggle("is-filled", number > 0);
    button.setAttribute("aria-label", `Saved cameras: ${number}`);
    if (panel.open) {
      show();
    } else {
      forgetFrames();
    }
  }

  savedList.onChange(showAgain);
  return {
    close,
    isOpen: () => panel.open,
    // For who opened it before the lists were here.
    listsHaveCome: showAgain,
    // Runs each second.
    update() {
      if (panel.open) {
        showTimes();
        weather.update();
      }
    },
  };
}
