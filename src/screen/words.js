// The words at the bottom of the page: what this is, or a place with its clock and its weather, and for a camera the age of its
// picture. Everything has its room from the start, so nothing moves when an answer comes.
import { createWeatherWatch, shortenWeather } from "../data/weather.js";
import { KIND_WORDS, getKind, isLiveVideo } from "../cameras/camera-kind.js";
import { formatKm, nameAlone } from "../places/places.js";
import { formatAge, formatTime, shortenAge } from "./clock.js";
import { showCameraCredit, showCreditKind } from "./credits.js";
import { createTemperature } from "./temperature.js";

const get = (id) => document.getElementById(id);
const [title, spot, note, hint] = ["title", "spot", "note", "hint"].map(get);
const [factTime, factWeather, factAge] = ["fact-time", "fact-weather", "fact-age"].map(get);
const factKind = get("fact-kind");
const [ageShort, ageLong] = factAge.querySelectorAll("span");
const [kindShort, kindLong] = factKind.querySelectorAll("span");

const HINT_NO_ANSWER = "Windy does not answer. New try in a minute.";
const HOUR_MS = 60 * 60 * 1000;
// Some cameras take a picture each hour.
const OLD_MS = 2 * HOUR_MS;
const FADE_MS = 260;
// The name answers a press, so it can be read from its first moment on.
const NAME_FROM = 0.5;
const HERE_KM = 1;
// So long a new note with a short form shows whole on a phone too.
const NEWS_MS = 5000;
const NO_NETWORK = [
  createWords("short", "No network"),
  createWords("long", "No network. It goes on by itself."),
];

// { camera, way } of a camera that stands for a searched town, or null: "Nearest to Oslo, 18 km" comes before its spot.
let searched = null;
// The first words of the page (index.html), in a short and a long form.
const firstHint = [...hint.childNodes];
let isHintNoAnswer = false;
// The camera or the place that the words tell about, or null for the whole globe.
let here = null;
// { takenAtMs, loadedAtMs } of the picture on the screen, or null. A video and the last day of a webcam have no age.
let picture = null;
// What the note says as long as there is a network: texts and links. noteText: the same, as showNote got it.
let noteParts = [];
let noteText = "";
let shownParts = [];
let newsTimer;
// The camera that the way of a place leads to.
let shownNearest;

// Words that show only while a text is cut ("short"), or only while all of it shows ("long").
function createWords(className, words) {
  const element = document.createElement("span");
  element.className = className;
  element.textContent = words;
  return element;
}

// "in Rovaniemi", or "at Kilauea" for a camera that has its own word.
export const nameHere = ({ before = "in", name }) => `${before} ${name}`;

function setText(element, text) {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

// The new words come softly, all of them together.
function showTitle(name, titleOfPage) {
  if (document.title !== titleOfPage) {
    title.textContent = name;
    document.title = titleOfPage;
    get("words").animate({ opacity: [NAME_FROM, 1] }, FADE_MS);
  }
}

// Many owners do not say when a photo was taken. Then no age shows, and the whole text of the kind says why.
const isAgeUnknown = () => picture !== null && picture.takenAtMs === null;

// { short: "4 min ago", long: "taken 4 minutes ago" }: the long one shows under the mouse.
function getAgeWords(now) {
  const { takenAtMs } = picture;
  const age = formatAge(now - takenAtMs);
  return now - takenAtMs > OLD_MS
    ? { short: `old, ${shortenAge(age)}`, long: `an old picture, taken ${age}` }
    : { short: shortenAge(age), long: `taken ${age}` };
}

// Each fact in a frame and at a place of its own: 07:13 | 14 °C mostly clear | 2 min ago.
function showFacts() {
  const now = new Date();
  setText(factTime, formatTime(now, here.zone));
  factTime.hidden = factTime.textContent === "";
  factAge.hidden = picture === null || isAgeUnknown();
  if (!factAge.hidden) {
    const { short, long } = getAgeWords(now.getTime());
    setText(ageShort, short);
    setText(ageLong, long);
  }
}

// "clear" where the bar has little room, and "mostly clear" where it has more, and in the whole text.
function createWeatherWords(words) {
  const short = shortenWeather(words);
  return short === words ? [words] : [createWords("short", short), createWords("long", words)];
}

// The first weather of a place comes softly.
function showWeather(answer) {
  const isFirst = factWeather.hidden && answer !== null;
  factWeather.hidden = answer === null;
  factWeather.replaceChildren(
    ...(answer === null
      ? []
      : [createTemperature(answer.degrees), " ", ...createWeatherWords(answer.words)]),
  );
  if (isFirst) {
    factWeather.animate({ opacity: [0, 1] }, FADE_MS);
  }
}

const weather = createWeatherWatch(showWeather);

// Runs each second. Who stays for hours sees the weather of now too.
export function updateWords() {
  if (here !== null) {
    showFacts();
    weather.update();
  }
}

// At a camera or a place nothing new can come without a network, so that stands there in place of the note.
function updateNote() {
  const isCutOff = here !== null && navigator.onLine === false;
  const parts = isCutOff ? NO_NETWORK : noteParts;
  if (parts !== shownParts) {
    shownParts = parts;
    note.replaceChildren(...parts);
    // The keyboard and a finger reach a text that has a longer form. The way to a camera is a link, so they reach it already.
    note.tabIndex = parts === NO_NETWORK || parts[0]?.className === "short error" ? 0 : -1;
  }
}

// { camera, playsVideo, isPaused } of the open view, or null. Without a network no video is live.
let view = null;

for (const type of ["online", "offline"]) {
  addEventListener(type, () => {
    updateNote();
    updateKind();
  });
}

// short: the same in two or three words, for the slot beside the facts. The same words again change nothing, so a note can be told each
// second.
export function showNote(text, short) {
  if (text === noteText) {
    // The way to a camera or to the globe says something else about the network.
    updateNote();
    return;
  }
  noteText = text;
  if (short === undefined) {
    noteParts = text === "" ? [] : [text];
  } else {
    noteParts = [createWords("short error", short), createWords("long error", text)];
  }
  clearTimeout(newsTimer);
  note.classList.toggle("is-news", short !== undefined);
  newsTimer = setTimeout(() => note.classList.remove("is-news"), NEWS_MS);
  updateNote();
}

const describeSpot = (camera) =>
  searched === null ? camera.spot : `${searched.way}: ${camera.spot}`;

export function showSpotOf(camera) {
  setText(spot, describeSpot(camera));
}

// way: what the camera says about the town that someone searched, or "". It may be on the screen already, or come next.
export function showWayToTown(camera, way) {
  searched = way === "" ? null : { camera, way };
  if (here === camera) {
    showSpotOf(camera);
  }
}

// isWaitingForWindy: only webcams may show, and none come. The words of the globe say it, and a note still stands over them.
export function showHint(isWaitingForWindy) {
  if (isWaitingForWindy !== isHintNoAnswer) {
    isHintNoAnswer = isWaitingForWindy;
    hint.replaceChildren(...(isWaitingForWindy ? [HINT_NO_ANSWER] : firstHint));
  }
}

// What stands there, in the first slot of the facts. Its explanation shows with the whole text (whole-text.js).
function showKind(kind) {
  const { name, explains } = KIND_WORDS[kind];
  setText(kindShort, name);
  setText(
    kindLong,
    kind === "camera" && isAgeUnknown()
      ? `${explains}. The owner does not say when it was taken.`
      : explains,
  );
  showCreditKind(kind);
  factKind.dataset.kind = kind;
  factKind.hidden = false;
}

function updateKind() {
  if (view !== null) {
    showKind(getKind(view.camera, view.playsVideo, view.isPaused));
  }
}

// playsVideo: the open stream of the camera plays now or is on its way, and not only its picture. isPaused: its last picture
// waits for a press.
export function showKindOf(camera, playsVideo, isPaused = false) {
  view = { camera, playsVideo, isPaused };
  updateKind();
}

export function showGlobeWords() {
  here = null;
  view = null;
  weather.watch(null);
  document.body.classList.remove("is-at-place");
  showTitle("Meanwhile", "Meanwhile");
  showNote("");
}

// The words wait for the camera of a shared address (index.html). When it cannot show, they say why.
const stopWaiting = () => document.documentElement.classList.remove("is-opening");

export function showNoCameras() {
  stopWaiting();
  showNote("The cameras did not load. Reload to try again.");
}

// For a browser that cannot draw on the graphics card.
export function showNoGlobe() {
  stopWaiting();
  document.body.classList.add("has-no-globe");
  setText(
    hint,
    "This browser cannot draw the globe. Turn on graphics acceleration (WebGL) in its settings, or try another browser.",
  );
}

function showHere(place, spotText) {
  here = place;
  picture = null;
  factWeather.hidden = true;
  showTitle(nameAlone(place), `Meanwhile ${nameHere(place)}`);
  setText(spot, spotText);
  showNote("");
  weather.watch(place);
  showFacts();
}

export function showCameraWords(camera) {
  document.body.classList.remove("is-at-place");
  showCameraCredit(camera);
  if (searched?.camera !== camera) {
    searched = null;
  }
  showHere(camera, describeSpot(camera));
  showKindOf(camera, false);
}

function createLink(address, words) {
  const link = document.createElement("a");
  link.href = address;
  link.textContent = words;
  return link;
}

// A place without a camera of its own, and the way to the nearest one: "Next: 1,900 km" fits the smallest phone, and all of it is
// "Nearest camera: Hanko, 1,900 km away."
// nearest: { camera, km }, or undefined without the list of the cameras.
// kind: "place" or "country", of ../cameras/camera-kind.js.
export function showPlaceWords(place, spotText, nearest, kind = "place") {
  document.body.classList.add("is-at-place");
  view = null;
  showKind(kind);
  showHere(place, spotText);
  shownNearest = undefined;
  showNearest(nearest);
}

// A list that comes later may have a nearer one.
export function showNearest(nearest) {
  if (nearest === undefined || nearest.camera === shownNearest) {
    return;
  }
  shownNearest = nearest.camera;
  const { camera, km } = nearest;
  const address = `#${camera.id}`;
  const way = km < HERE_KM ? "here" : formatKm(km);
  const short = createWords("short", "");
  short.replaceChildren(createLink(address, `Next: ${way}`));
  const long = createWords("long", "");
  long.replaceChildren(
    isLiveVideo(camera) ? "Nearest live video: " : "Nearest camera: ",
    createLink(address, nameAlone(camera)),
    km < HERE_KM ? ", here." : `, ${way} away.`,
  );
  noteText = null;
  noteParts = [short, long];
  updateNote();
}

export function showPictureTime(nextPicture) {
  picture = nextPicture;
  updateWords();
  updateKind();
}
