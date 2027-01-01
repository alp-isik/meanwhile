// The filter at the top right: a button that says only what shows now, such as "All ~71,300". A press opens the options under it: all,
// photos, live videos and the webcams of Windy, each with its number. It says what the dots, random and the tour know. The
// number of Windy is only about right, so each number with it is round and says so. The quiet screen shows the count of the chosen one.
import { closeOutside } from "./close-outside.js";
import { onKey } from "./keys.js";

const get = (id) => document.getElementById(id);
const [line, liveCount, box, button, shownName, shownCount, options, note] = [
  "yours",
  "live-count",
  "kinds",
  "kinds-button",
  "kinds-name",
  "kinds-count",
  "kinds-options",
  "kinds-note",
].map(get);

const NAMES = {
  all: "All",
  pictures: "Photos",
  films: "Live videos",
  webcams: "Webcams, last 24 h",
};
const QUIET_NAMES = {
  all: "cameras",
  pictures: "photos",
  films: "live videos",
  webcams: "webcams",
};
const ROUND = 100;
const STEPS = {
  ArrowDown: (index, last) => (index === last ? 0 : index + 1),
  ArrowUp: (index, last) => (index <= 0 ? last : index - 1),
  Home: () => 0,
  End: (_, last) => last,
};

// { number, isAbout } of each kind. ours: { all, pictures, films }, counted. webcamCount: about how many Windy has, or 0.
function addWebcams(ours, webcamCount) {
  const exact = (number) => ({ number, isAbout: false });
  const about = (number) => ({ number: Math.round(number / ROUND) * ROUND, isAbout: true });
  return {
    all: webcamCount > 0 ? about(ours.all + webcamCount) : exact(ours.all),
    pictures: exact(ours.pictures),
    films: exact(ours.films),
    webcams: about(webcamCount),
  };
}

const writeShort = ({ number, isAbout }) => `${isAbout ? "~" : ""}${number.toLocaleString("en")}`;
const writeInWords = ({ number, isAbout }) =>
  `${isAbout ? "about " : ""}${number.toLocaleString("en")}`;

// choose(kind): the visitor wants to see "all", only the "pictures" of the cameras, only the "films", or only the "webcams" of Windy.
// windowStep: the step of the open filter in the history (window-step.js). webcamCount: about how many webcams Windy has, 0 without it.
export function createKindSwitch(choose, windowStep, webcamCount) {
  const hasWebcams = webcamCount > 0;
  const KINDS = ["all", "pictures", "films", ...(hasWebcams ? ["webcams"] : [])];
  const optionButtons = KINDS.map((kind) => get(`show-${kind}`));
  let shown = KINDS[0];
  let counts = null;
  get("show-webcams").hidden = !hasWebcams;
  note.textContent = "Webcams come from Windy. More dots come when you zoom in.";
  note.hidden = !hasWebcams;

  const isOpen = () => !options.hidden;

  function setOpen(shouldOpen) {
    if (shouldOpen === isOpen()) {
      return;
    }
    options.hidden = !shouldOpen;
    button.setAttribute("aria-expanded", shouldOpen);
    if (shouldOpen) {
      windowStep.open("filter");
    } else {
      windowStep.leave("filter");
    }
  }

  const close = () => setOpen(false);

  function open() {
    setOpen(true);
    optionButtons[KINDS.indexOf(shown)].focus();
  }

  function closeToButton() {
    setOpen(false);
    button.focus();
  }

  windowStep.add("filter", { open, close });
  button.addEventListener("click", () => (isOpen() ? closeToButton() : open()));
  optionButtons.forEach((option, index) =>
    option.addEventListener("click", () => {
      closeToButton();
      choose(KINDS[index]);
    }),
  );
  box.addEventListener("keydown", (event) => {
    const step = STEPS[event.key];
    if (step === undefined || !isOpen()) {
      return;
    }
    event.preventDefault();
    optionButtons[step(optionButtons.indexOf(document.activeElement), KINDS.length - 1)].focus();
  });
  // From everywhere, and before the globe hears it: there Escape leaves a place.
  addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && isOpen()) {
        event.stopPropagation();
        closeToButton();
      }
    },
    { capture: true },
  );
  closeOutside(box, close);
  onKey("v", () => choose(KINDS[(KINDS.indexOf(shown) + 1) % KINDS.length]));

  function showWords() {
    shownName.textContent = NAMES[shown];
    if (counts === null) {
      return;
    }
    const inWords = writeInWords(counts[shown]);
    shownCount.textContent = writeShort(counts[shown]);
    button.setAttribute("aria-label", `Filter: ${NAMES[shown]} ${inWords}`);
    liveCount.textContent = `${inWords[0].toUpperCase()}${inWords.slice(1)} ${QUIET_NAMES[shown]}`;
  }

  return {
    // ours: { all: 4312, pictures: 3161, films: 1151 }
    showCounts(ours) {
      counts = addWebcams(ours, webcamCount);
      KINDS.forEach((kind, index) => {
        optionButtons[index].querySelector("b").textContent = writeShort(counts[kind]);
      });
      showWords();
      line.classList.add("is-ready");
    },
    show(kind) {
      shown = kind;
      KINDS.forEach((name, index) =>
        optionButtons[index].setAttribute("aria-pressed", name === kind),
      );
      showWords();
    },
  };
}
