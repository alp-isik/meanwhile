// Checks that each part of the screen stands at the same place everywhere, to the pixel: on the globe, at a place and over every kind of
// camera, while one loads, when one fails, with the shortest and the longest text in each part, and on the quiet screen. There only the words and UTC with its sources move, by
// their slide to the lower corners, and all of it is back on the same pixel after it. It opens the app with saved answers in a hidden
// Chrome, so it asks no live service.
//
//   npm run dev:saved
//   node tools/check-places.js http://localhost:5173/
//
// It prints a list for each window, and ends with 1 when a part moves, when the bar lies over a live video, or when words run out
// of the window.
import { openPage, sleep, startChrome } from "./chrome.js";

/* global document, DOMMatrix, getComputedStyle, innerWidth, innerHeight, PointerEvent -- measure() runs in the page */

const address = process.argv[2];
const ALL_SIZES = ["1440x900", "1024x700", "390x844", "360x640", "844x390", "320x568", "568x320"];
// After the address: only these windows.
const SIZES = process.argv.length > 3 ? process.argv.slice(3) : ALL_SIZES;
const PHONE_SIDE = 500;
// On a phone the quiet screen comes after 30 seconds.
const WAIT_MS = 45 * 1000;
// On a phone a new note lies over the facts for 5 seconds. Its place after that counts.
const END_NEWS = `{
  const note = document.getElementById("note");
  // Each change of the class calls this again, so it changes only what is there.
  const end = () => note.matches(".is-news") && note.classList.remove("is-news");
  end();
  new MutationObserver(end).observe(note, { attributes: true });
}`;
// What fades is at its end then.
const SETTLE_MS = 1500;
// The slide to the corners, and the way back (quiet-screen.css).
const SLIDE_MS = 1600;
// On a busy computer it may end later.
const HAS_SLID = `!document.getAnimations().some((one) => one.transitionProperty === "transform")`;
const BACK_MS = 400;
const AT_ONCE = 6;
// Only what the browser rounds.
const SAME_PIXELS = 0.05;

const ALL_SIDES = ["left", "top", "right", "bottom"];
// A selector with more than one takes the one that shows. isLetters: the visible words count, not their box.
const PARTS = {
  back: { selector: "#back", sides: ALL_SIDES },
  saved: { selector: "#saved-button", sides: ALL_SIDES },
  "saved icon": { selector: "#saved-button svg", sides: ALL_SIDES },
  filter: { selector: "#kinds-button", sides: ALL_SIDES },
  "filter word": { selector: "#kinds-name", sides: ["left", "top"], isLetters: true },
  search: { selector: "#search", sides: ALL_SIDES },
  random: { selector: "#random", sides: ALL_SIDES },
  tour: { selector: "#tour", sides: ALL_SIDES },
  "arrow back": { selector: "#walk-back", sides: ALL_SIDES },
  "arrow next": { selector: "#walk-next", sides: ALL_SIDES },
  bar: { selector: "#bar", sides: ALL_SIDES },
  words: { selector: "#words", sides: ALL_SIDES },
  name: { selector: "#title", sides: ["left", "top", "bottom"], isLetters: true },
  // It goes on after the name, in the same line.
  spot: { selector: "#spot", sides: ["top", "bottom"], isLetters: true },
  // They stand right after the name, so another name may only move them along its line. BESIDE_NAME holds them still in one camera.
  star: { selector: "#star", sides: ["top", "bottom"] },
  "star icon": { selector: "#star svg", sides: ["top", "bottom"] },
  share: { selector: "#share", sides: ["top", "bottom"] },
  "share icon": { selector: "#share svg", sides: ["top", "bottom"] },
  hint: { selector: "#hint", sides: ["left", "top", "bottom"], isLetters: true },
  kind: { selector: "#fact-kind", sides: ALL_SIDES },
  time: { selector: "#fact-time", sides: ALL_SIDES },
  weather: { selector: "#fact-weather", sides: ALL_SIDES },
  age: { selector: "#fact-age", sides: ["left", "top", "bottom"] },
  "next place": { selector: "#tour-next", sides: ["left", "top", "bottom"] },
  note: {
    selector: ":is(.is-in-camera, .is-at-place) #note",
    sides: ["left", "top"],
    isLetters: true,
  },
  "note on the globe": {
    selector: "body:not(.is-in-camera, .is-at-place) #note",
    sides: ["left", "top"],
    isLetters: true,
  },
  UTC: { selector: "#utc", sides: ALL_SIDES, isLetters: true },
  sources: { selector: "#corner > .credits", sides: ["top", "bottom"] },
  About: { selector: "#about-open", sides: ALL_SIDES },
  // It stays when a list opens over it.
  player: { selector: "#film iframe", sides: ALL_SIDES },
};
// These never go away.
const ALWAYS = [
  ...["bar", "back", "search", "random", "tour", "arrow back", "arrow next"],
  ...["words", "saved", "UTC", "sources", "About"],
];
const IN_CAMERA = [...ALWAYS, "name", "star", "share"];
const BESIDE_NAME = Object.fromEntries(
  ["star", "star icon", "share", "share icon"].map((name) => [
    name,
    { ...PARTS[name], sides: ALL_SIDES },
  ]),
);
// What slides on the quiet screen: the words with all that is in them, and what stays of the corner. Nothing else may.
const WITH_WORDS = [
  ...[
    "words",
    "name",
    "spot",
    "star",
    "star icon",
    "share",
    "share icon",
    "hint",
    "kind",
    "time",
    "weather",
    "age",
  ],
  ...["next place", "note", "note on the globe"],
];
const SLIDES = [...WITH_WORDS, "UTC", "sources"];
// The three margins of the corners are whole pixels, and the places of the parts are not.
const SAME_MARGIN = 1;
// The picture or the film: each has a size of its own, and it only has to keep it.
const VIEWS = {
  film: { selector: "#film iframe, #film video", sides: ALL_SIDES },
  picture: { selector: "#camera .picture > *", sides: ALL_SIDES },
};
// The shortest and the longest text that each part can get.
const TEXTS = {
  name: ["#title", "Å", "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch by the sea"],
  spot: [
    "#spot",
    "Pier",
    "The road from the old harbor over the long bridge to the lighthouse, road 4, looking north",
  ],
  weather: ["#fact-weather", "4 °C fog", "−44 °C freezing rain"],
  kind: ["#fact-kind .short", "Photo", "Live video"],
  age: ["#fact-age .short", "just now", "old, 23 h ago"],
  "whole age": ["#fact-age .long", "taken just now", "an old picture, taken 23 hours ago"],
  "time left": ["#tour-left", "0:01", "2:00"],
  note: [
    "#note",
    "Gone.",
    "Nearest live video: Llanfairpwllgwyngyllgogerychwyrndrobwll, 19,900 km away.",
  ],
  source: [
    "#picture-source",
    "Vy",
    "The Ministry of Transportation and Infrastructure of British Columbia and its many partners",
  ],
  license: ["#picture-license", "CC0", "Open Government Licence - British Columbia"],
  "cloud day": ["#cloud-day", "", " and clouds of 2026-12-24 and 25"],
  filter: ["#kinds-name", "All", "Webcams, last 24 h"],
  count: ["#kinds-count", "1", "~100,000"],
  saved: ["#saved-count", "1", "100,000"],
};

const ALL_LONG = "all long";
// Only these may move what stands after the name.
const NEW_NAMES = ["short name", "long name", "short spot", "long spot", ALL_LONG];

const isIn = `document.body.classList.contains("is-in-camera")`;
const hasFilm = `document.querySelector("#film iframe") !== null`;
const hasResults = `!document.getElementById("search-results").hidden`;
const isQuiet = `document.body.classList.contains("is-resting")`;
// As when someone does something, but nothing else in the page hears it.
const WAKE = `document.body.dispatchEvent(new Event("input", { bubbles: true }))`;
const shows = (what) => `document.getElementById("camera").dataset.shows === "${what}"`;
const noteSays = (words) => `document.getElementById("note").textContent.includes("${words}")`;
const press = (id) => `document.getElementById("${id}").click()`;
const type = (words) => `{
  const line = document.getElementById("search-text");
  line.focus();
  line.value = "${words}";
  line.dispatchEvent(new Event("input", { bubbles: true }));
}`;
const LOSE_NETWORK = `Object.defineProperty(navigator, "onLine", { value: false }); dispatchEvent(new Event("offline"))`;
const isAtPlace = `document.body.classList.contains("is-at-place")`;
// Types until the search knows its places.
const hasEntries = (words) => `(${hasResults} || (() => ${type(words)})())`;
const ENTER = `document.getElementById("search-text").dispatchEvent(
  new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))`;
// The rows show before their cameras are here, and the button only with them.
const hasSavedRows = `document.getElementById("saved-panel").open
  ? !document.getElementById("saved-play").hidden && document.querySelectorAll("#saved-list li").length === 3
  : (${press("saved-button")}, false)`;
const hasOpenList = `document.getElementById("saved-panel").open`;
// As on a computer whose browser copies the link, or says no to it.
const shareWith = (copy) => `{
  Object.defineProperty(navigator, "share", { value: undefined });
  Object.defineProperty(navigator, "clipboard", { value: { writeText: ${copy} } });
  ${press("share")};
}`;
// The player of YouTube tells the page how it goes. 1: it plays.
const tellFromPlayer = (message) => `dispatchEvent(new MessageEvent("message", {
  source: document.querySelector("#film iframe").contentWindow,
  origin: "https://www.youtube-nocookie.com",
  data: JSON.stringify(${JSON.stringify(message)}),
}))`;
const PLAYS = tellFromPlayer({ event: "onStateChange", info: 1 });
const FAILS = tellFromPlayer({ event: "onError", info: 150 });

// The saved answers have no street map, so only its words come in, with the ones of Windy.
// The globe takes them away again when it draws, so each change brings them back.
const SHOW_STREET_CREDIT = `{
  const [page, body] = [document.documentElement, document.body];
  const credit = document.getElementById("street-credit");
  const show = () => {
    page.classList.contains("shows-street") || page.classList.add("shows-street");
    body.classList.contains("has-windy") || body.classList.add("has-windy");
    credit.hidden && (credit.hidden = false);
  };
  show();
  const observer = new MutationObserver(show);
  [page, body, credit].forEach((one) => observer.observe(one, { attributes: true }));
}`;

// hash: the address in the app. until: what must be true before act runs, and then: after it. hides: what gives its room to something else there.
// The first one is the measure for the rest.
const STATES = [
  { name: "picture", hash: "rovaniemi-napapiiri", until: shows("full") },
  { name: "picture that shows whole", hash: "three-peaks", until: shows("full") },
  { name: "small picture", hash: "parainen-prostvik", until: shows("full") },
  { name: "plain live video", hash: "road-mississippi-hat1-030101", until: isIn },
  { name: "YouTube", hash: "live-tromso", until: hasFilm, act: PLAYS },
  { name: "Windy", hash: "windy-1793912935", until: hasFilm, hides: ["UTC", "sources"] },
  { name: "sea floor in the dark", hash: "axial-seamount", until: shows("full") },
  { name: "loading", hash: "paranal", query: "?line=slow", until: isIn, settleMs: 100 },
  {
    name: "picture does not come",
    hash: "paranal",
    query: "?broken=pictures",
    until: noteSays("No picture"),
  },
  { name: "camera is down", hash: "muonio", until: noteSays("No picture") },
  {
    name: "Windy does not answer",
    hash: "windy-1793912935",
    hides: ["UTC", "sources"],
    query: "?broken=windy",
    until: noteSays("Windy"),
  },
  {
    name: "YouTube does not play",
    hash: "live-tromso",
    until: hasFilm,
    act: FAILS,
    then: noteSays("does not play"),
  },
  {
    name: "no network",
    hash: "live-tromso",
    until: hasFilm,
    act: LOSE_NETWORK,
    then: noteSays("No network"),
  },
  {
    name: "tour of saved ones",
    hash: "",
    until: hasSavedRows,
    act: press("saved-play"),
    then: isIn,
  },
  {
    name: "tour at a stop",
    hash: "",
    until: hasSavedRows,
    act: press("saved-play"),
    then: `document.getElementById("moment").textContent === "" && !document.getElementById("tour-next").hidden`,
  },
  {
    name: "tour at its start",
    hash: "",
    until: `document.getElementById("yours").classList.contains("is-ready")`,
    act: press("tour"),
    then: `document.getElementById("moment").textContent !== "" && ${isIn}`,
  },
  {
    name: "search open, picture",
    hash: "rovaniemi-napapiiri",
    until: shows("full"),
    act: type("paris"),
    then: hasResults,
  },
  {
    name: "search open, YouTube",
    hash: "live-tromso",
    until: hasFilm,
    act: type("paris"),
    then: hasResults,
  },
  {
    name: "About open, YouTube",
    hash: "live-tromso",
    until: hasFilm,
    act: press("about-open"),
  },
  {
    // Else the town opens the webcam that the saved answers have near every place.
    name: "place",
    hash: "",
    query: "?broken=windy",
    until: hasEntries("timbuktu"),
    act: ENTER,
    then: isAtPlace,
  },
  {
    name: "link copied",
    hash: "rovaniemi-napapiiri",
    until: shows("full"),
    act: shareWith("async () => {}"),
    then: `document.getElementById("moment").textContent === "Link copied"`,
  },
  {
    name: "link to copy by hand",
    hash: "live-tromso",
    until: hasFilm,
    act: shareWith("() => Promise.reject(new Error())"),
    then: `document.getElementById("share-by-hand").checkVisibility()`,
  },
  {
    name: "saved list open, picture",
    hash: "rovaniemi-napapiiri",
    until: shows("full"),
    act: press("saved-button"),
    then: hasOpenList,
  },
  {
    name: "saved list open, YouTube",
    hash: "live-tromso",
    until: hasFilm,
    act: press("saved-button"),
    then: hasOpenList,
  },
  {
    name: "saved list open, Windy",
    hash: "windy-1793912935",
    hides: ["UTC", "sources"],
    until: hasFilm,
    act: press("saved-button"),
    then: hasOpenList,
  },
  { name: "road picture", hash: "muonio", until: isIn },
  { name: "sea floor", hash: "live-kona-reef", until: isIn },
  { name: "quiet, picture", hash: "rovaniemi-napapiiri", until: isQuiet },
  { name: "quiet, YouTube", hash: "live-tromso", until: hasFilm, act: PLAYS, then: isQuiet },
  {
    name: "after an arrow",
    hash: "rovaniemi-napapiiri",
    until: `document.getElementById("walk-next").ariaDisabled === "false"`,
    act: press("walk-next"),
    then: `!location.hash.includes("napapiiri")`,
  },
  {
    name: "globe",
    hash: "",
    until: `document.getElementById("yours").classList.contains("is-ready")`,
  },
  {
    name: "street map with Windy",
    hash: "",
    hides: ["UTC", "sources"],
    until: `document.getElementById("street-credit") !== null`,
    act: SHOW_STREET_CREDIT,
    then: `document.getElementById("street-credit").checkVisibility()`,
  },
  { name: "wrong address", hash: "live-nothing-here", until: noteSays("no camera") },
  {
    name: "no space station",
    hash: "live-space-station",
    query: "?broken=station",
    until: noteSays("space station"),
  },
];

// What the browser of a visitor holds who saved some cameras.
const KEPT = {
  "meanwhile-saved": JSON.stringify(["paranal", "three-peaks", "teide"]),
};

// Runs in the page: where each part stands, and what is wrong there.
function measure(parts) {
  const boxes = {};
  for (const [name, { selector, isLetters }] of Object.entries(parts)) {
    const element = [...document.querySelectorAll(selector)].find((one) =>
      one.checkVisibility({ visibilityProperty: true }),
    );
    // A text that shows whole lies over its neighbors: it is larger, and they stay.
    let box = element?.closest(".is-all") ? undefined : element?.getBoundingClientRect();
    if (isLetters && box !== undefined) {
      const range = document.createRange();
      range.selectNodeContents(element);
      box = range.getClientRects()[0];
    }
    boxes[name] =
      box?.width > 0
        ? { left: box.left, top: box.top, right: box.right, bottom: box.bottom }
        : null;
  }
  const problems = [];
  const nameOf = ({ id, className }) => id || className;
  const player = document.querySelector("#film iframe")?.getBoundingClientRect();
  if (player !== undefined) {
    if (Math.min(player.width, player.height) < 199.5) {
      problems.push(`the player is only ${player.width} x ${player.height}`);
    }
    const ours =
      "#bar, #bar :not(#search-results, #search-results *, #search-message, #saved-panel, #saved-panel *)";
    for (const element of document.querySelectorAll(ours)) {
      const box = element.getBoundingClientRect();
      const width = Math.min(box.right, player.right) - Math.max(box.left, player.left);
      const height = Math.min(box.bottom, player.bottom) - Math.max(box.top, player.top);
      if (width > 1 && height > 1 && element.checkVisibility({ visibilityProperty: true })) {
        problems.push(`${nameOf(element)} lies over the player`);
      }
    }
  }
  // The filter brings a shade of its own, that would lie on the picture like a stain.
  const isInCamera = document.body.classList.contains("is-in-camera");
  if (isInCamera && document.getElementById("yours").checkVisibility()) {
    problems.push("the shade of the filter lies over the picture");
  }
  const says = (id) => document.getElementById(id).checkVisibility({ visibilityProperty: true });
  if (isInCamera && !["fact-kind", "fact-age", "note"].some(says)) {
    problems.push("nothing says what this view is");
  }
  // The weather may end with dots on a small window, these never.
  for (const id of ["fact-kind", "fact-time", "fact-age", "utc"]) {
    const element = document.getElementById(id);
    const { scrollWidth, clientWidth } = element;
    if (!element.matches(".is-all") && scrollWidth > clientWidth && clientWidth > 0) {
      problems.push(`${id} is cut by ${scrollWidth - clientWidth}`);
    }
  }
  const next = document.getElementById("tour-next");
  const beyond =
    next.getBoundingClientRect().right -
    document.getElementById("words").getBoundingClientRect().right;
  if (next.checkVisibility({ visibilityProperty: true }) && beyond > 0.5) {
    problems.push(`the time until the next place is cut by ${beyond}`);
  }
  const way = document.querySelector(".is-at-place #note .short a");
  const note = document.getElementById("note");
  if (way?.checkVisibility() && note.scrollWidth > note.clientWidth) {
    problems.push("the way to the nearest camera is cut");
  }
  // A press that misses a link or a button in the bar never goes to the globe.
  const { x, y } = document.getElementById("words").getBoundingClientRect();
  if (document.elementFromPoint(x + 1, y + 1)?.closest("#globe, #picture-link")) {
    problems.push("a press on the words goes to what lies under them");
  }
  const isResting = document.body.classList.contains("is-resting");
  // The terms of Windy and the license of the street map ask that all of their words show.
  const mustShow = ".credits:not(.is-all) > :is(.windy-words, #street-credit)";
  for (const words of document.querySelectorAll(mustShow)) {
    const line = words.closest("#corner").getBoundingClientRect();
    // On the quiet screen the sources slide out of the corner, and measureCorners() looks if they fit.
    const slide = new DOMMatrix(getComputedStyle(words.closest(".credits")).transform).e;
    for (const link of words.checkVisibility() ? words.querySelectorAll("a") : []) {
      const box = link.getBoundingClientRect();
      const isCut = words.scrollWidth > words.clientWidth && words.clientWidth > 0;
      if (isCut || box.left - slide < line.left - 0.5 || box.right - slide > line.right + 0.5) {
        problems.push(`the words of a source are cut: ${link.textContent}`);
      }
      const tour = document.getElementById("tour").getBoundingClientRect();
      if (!isResting && box.left - slide < tour.right && box.right - slide > tour.left) {
        if (box.top < tour.bottom - 1 && box.bottom > tour.top + 1) {
          problems.push(`${link.textContent} lies over the tour`);
        }
      }
    }
  }
  const [where, star, share, words] = ["where", "star", "share", "words"].map((id) =>
    document.getElementById(id),
  );
  if (star.checkVisibility()) {
    const [name, save, send, line] = [where, star, share, words].map((one) =>
      one.getBoundingClientRect(),
    );
    // Only a name that needs the whole bar goes over them, as over all its neighbors.
    if (!where.matches(".is-over-all") && name.right > save.left) {
      problems.push("the name lies under the star");
    }
    const gaps = [save.left - name.right, send.left - save.right];
    if (!where.matches(".is-all") && gaps.some((gap) => Math.abs(gap - 8) > 0.5)) {
      problems.push(`the name, the star and share have gaps of ${gaps.join(" and ")}`);
    }
    if (send.right > line.right + 0.5) {
      problems.push("the share button runs out of the words");
    }
  }
  const corner = document.getElementById("corner").getBoundingClientRect();
  for (const element of document.querySelectorAll("#words .whole, #facts > span, #corner .whole")) {
    if (!element.checkVisibility({ visibilityProperty: true })) {
      continue;
    }
    const { left, right, top, bottom, width } = element.getBoundingClientRect();
    const isWord = element.closest("#corner, .is-all") === null;
    // On the quiet screen the corner is empty there, and measureCorners() looks what lies over what.
    const isBesideCorner = !isResting && top < corner.bottom - 1 && bottom > corner.top + 1;
    if (isWord && isBesideCorner && right > corner.left + 1) {
      problems.push(`${nameOf(element)} lies over the corner`);
    }
    if (width > 0 && (left < 0 || right > innerWidth + 0.5 || bottom > innerHeight + 0.5)) {
      problems.push(`${nameOf(element)} runs out of the window`);
    }
  }
  return { boxes, problems, isInCamera };
}

// Runs in the page: puts the shortest and the longest text into each part, opens each one that is cut, and measures all
// of them each time.
function tryTexts(measure, parts, texts) {
  const results = [];
  const look = (name) => results.push({ name, ...measure(parts) });
  for (const [name, [selector, short, long]] of Object.entries(texts)) {
    const element = document.querySelector(selector);
    const before = [...element.childNodes];
    for (const [kind, text] of Object.entries({ short, long })) {
      element.replaceChildren(text);
      look(`${kind} ${name}`);
    }
    element.replaceChildren(...before);
  }
  for (const id of ["fact-time", "fact-weather", "fact-age"]) {
    const element = document.getElementById(id);
    const { hidden } = element;
    element.hidden = true;
    look(`no ${id}`);
    element.hidden = hidden;
  }
  const elements = Object.values(texts).map(([selector]) => document.querySelector(selector));
  const before = elements.map((element) => [...element.childNodes]);
  elements.forEach((element, i) => element.replaceChildren(Object.values(texts)[i][2]));
  look("all long");
  const bar = document.getElementById("bar");
  // A person who aims at a link opens its text on the way, and must still hit it.
  const placeLinks = (element) =>
    [...element.querySelectorAll("a")].map((link) => {
      const { left, top, width } = link.getBoundingClientRect();
      return { name: link.textContent, left, top, width };
    });
  for (const element of document.querySelectorAll(".whole")) {
    const links = placeLinks(element);
    element.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
    look(`all of ${element.id} shows`);
    placeLinks(element).forEach(({ name, left, top }, i) => {
      const [x, y] = [left - links[i].left, top - links[i].top].map(Math.round);
      if (links[i].width > 0 && element.matches(".credits") && (x !== 0 || y !== 0)) {
        results.at(-1).problems.push(`the link ${name} runs away by ${x} ${y}`);
      }
    });
    bar.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
  }
  elements.forEach((element, i) => element.replaceChildren(...before[i]));
  return results;
}

// Runs in the page, on the quiet screen: what is wrong with the corners.
function measureCorners(sameMargin) {
  const problems = [];
  const isSeen = (element) =>
    element.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
    element.getBoundingClientRect().width > 0;
  const find = (selector) => [...document.querySelectorAll(selector)].filter(isSeen);
  const boxOf = (element) => element.getBoundingClientRect();
  const [words] = find("#words").map(boxOf);
  const corner = find("#utc, #corner > .credits").map(boxOf);
  const right = Math.max(...corner.map((box) => box.right));
  const cornerTop = Math.min(...corner.map((box) => box.top));
  const cornerBottom = Math.max(...corner.map((box) => box.bottom));
  const hasUtc = find("#utc").length > 0;
  const margins = {
    left: words.left,
    bottom: innerHeight - Math.max(words.bottom, cornerBottom),
    // On a narrow window the words of Windy begin at the left, and UTC is not there.
    ...(hasUtc || innerWidth > 768 ? { right: innerWidth - right } : {}),
  };
  const sizes = Object.values(margins);
  if (Math.max(...sizes) - Math.min(...sizes) > sameMargin || Math.min(...sizes) < 0) {
    problems.push(`the margins are not the same: ${JSON.stringify(margins)}`);
  }
  const isOnOneLine = Math.abs(words.bottom - cornerBottom) <= sameMargin;
  if (!isOnOneLine && words.bottom > cornerTop) {
    problems.push("the words and the corner do not end on one line");
  }
  if (Math.min(words.top, cornerTop) < boxOf(document.getElementById("bar")).top) {
    problems.push("a text lies over the picture");
  }
  if (find(".credits:not(#globe-credit)").length === 0 && find(".is-in-camera").length > 0) {
    problems.push("the credit of the picture is gone");
  }
  const texts = find("#where, #hint, #facts > span, #note:not(:empty), #utc, #corner > .credits");
  texts.forEach((text, i) => {
    for (const other of texts.slice(i + 1)) {
      const [a, b] = [boxOf(text), boxOf(other)];
      const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (width > 1 && height > 1) {
        problems.push(`${text.id} lies over ${other.id}`);
      }
    }
  });
  for (const button of find("#bar .button, #search, #sunrise, #share, #about-open")) {
    if (getComputedStyle(button).opacity !== "0") {
      problems.push(`${button.id} is still there`);
    }
  }
  return problems;
}

// Opens one state in a page of its own, with a storage of its own, and measures it.
async function look(chrome, size, state) {
  const [width, height] = size.split("x").map(Number);
  const isPhone = Math.min(width, height) < PHONE_SIDE;
  const page = await openPage(chrome);
  const { send, run } = page;

  const setLessMotion = (isLess) =>
    send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: isLess ? "reduce" : "" }],
    });

  async function waitFor(expression) {
    const end = Date.now() + WAIT_MS;
    while ((await run(expression)) !== true) {
      if (Date.now() > end) {
        throw new Error(`this state did not come: ${expression}`);
      }
      await sleep(100);
    }
  }

  try {
    const kept = JSON.stringify(KEPT);
    await send("Page.enable");
    await send("Emulation.setFocusEmulationEnabled", { enabled: true });
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: isPhone,
    });
    await send("Emulation.setTouchEmulationEnabled", { enabled: isPhone });
    // With less motion the first wide photo on a phone does not move to show that there is more (look-around.js).
    await setLessMotion(isPhone);
    await send("Page.addScriptToEvaluateOnNewDocument", {
      source: `if (location.protocol === "http:") {
        Object.entries(${kept}).forEach(([key, value]) => localStorage.setItem(key, value));
      }`,
    });
    await send("Page.navigate", { url: `${address}${state.query ?? ""}#${state.hash}` });
    await waitFor(state.until);
    await run(state.act ?? "");
    await waitFor(state.then ?? "true");
    await sleep(state.settleMs ?? SETTLE_MS);
    await run(END_NEWS);
    const parts = JSON.stringify({ ...PARTS, ...VIEWS });
    const corners = `(${measureCorners})(${SAME_MARGIN})`;
    // In some states the screen is quiet by itself. On a phone nothing slides then: it has less motion here.
    const cornersBefore = [];
    if (!isPhone && (await run(isQuiet))) {
      await sleep(SLIDE_MS);
      await waitFor(HAS_SLID);
      cornersBefore.push(...(await run(corners)));
    }
    await run(WAKE);
    await sleep(BACK_MS);
    const place = await run("location.hash");
    const awake = await run(`(${measure})(${parts})`);
    const texts = await run(`(${tryTexts})(${measure}, ${parts}, ${JSON.stringify(TEXTS)})`);
    const measureAll = () => run(`(${measure})(${parts})`);
    await setLessMotion(true);
    await run(`document.body.classList.toggle("is-resting", true)`);
    const calm = await measureAll();
    await setLessMotion(false);
    await sleep(SLIDE_MS);
    await waitFor(HAS_SLID);
    const quiet = await measureAll();
    quiet.problems.push(...cornersBefore, ...(await run(corners)));
    // A place of the tour with other words: they stay in the corner.
    await run(`globalThis.putBackTexts = ${JSON.stringify(Object.values(TEXTS))}.map(([selector, , long]) => {
      const element = document.querySelector(selector);
      const before = [...element.childNodes];
      element.replaceChildren(long);
      return () => element.replaceChildren(...before);
    })`);
    await sleep(SLIDE_MS);
    await waitFor(HAS_SLID);
    const quietLong = await measureAll();
    quietLong.problems.push(...(await run(corners)));
    await run(`globalThis.putBackTexts.forEach((putBack) => putBack())`);
    await run(WAKE);
    await sleep(BACK_MS);
    await waitFor(HAS_SLID);
    const woken = await measureAll();
    // The tour went on: the next picture has a size of its own.
    if ((await run("location.hash")) !== place) {
      Object.keys(VIEWS).forEach((name) => delete woken.boxes[name]);
    }
    return { ...awake, texts, calm, quiet, quietLong, woken };
  } catch (error) {
    return {
      hasNotCome: true,
      boxes: {},
      problems: [error.message],
      isInCamera: false,
      texts: [],
    };
  } finally {
    await page.close();
  }
}

// "same", or how far its sides moved: "+4 -10".
function compare(sides, box, first) {
  const moves = sides.map((side) => box[side] - first[side]);
  if (moves.every((move) => Math.abs(move) < SAME_PIXELS)) {
    return "same";
  }
  return [...new Set(moves.map((move) => (move > 0 ? "+" : "") + Math.round(move)))].join(" ");
}

// The parts of `result` that stand somewhere else than in `first`: "name +4, UTC -18". Only what shows in both.
function listMoves(parts, result, first) {
  return Object.entries(parts)
    .filter(([name]) => result.boxes[name] && first.boxes[name])
    .map(([name, { sides }]) => [name, compare(sides, result.boxes[name], first.boxes[name])])
    .filter(([, move]) => move !== "same")
    .map((words) => words.join(" "));
}

// Where each part stands the first time that it shows: the measure for all states.
function findFirst(results) {
  const find = (name) => results.find(({ boxes }) => boxes[name])?.boxes[name] ?? null;
  return { boxes: Object.fromEntries(Object.keys(PARTS).map((name) => [name, find(name)])) };
}

// On the quiet screen: what moves by itself, or stands in another way in the words than before.
function listQuietMoves(parts, quiet, awake) {
  const rest = Object.fromEntries(Object.entries(parts).filter(([name]) => !SLIDES.includes(name)));
  const inWords = Object.fromEntries(WITH_WORDS.map((name) => [name, parts[name]]));
  const [from, to] = [awake.boxes.words, quiet.boxes.words];
  const [x, y] = [to.left - from.left, to.top - from.top];
  const slideBack = (box) =>
    box && { left: box.left - x, right: box.right - x, top: box.top - y, bottom: box.bottom - y };
  const boxes = Object.fromEntries(
    Object.entries(quiet.boxes).map(([name, box]) => [name, slideBack(box)]),
  );
  return [...listMoves(rest, quiet, awake), ...listMoves(inWords, { boxes }, awake)];
}

// What is wrong in one state, as lines of text. On a narrow globe a long note lifts the words over the line of UTC, in a camera nothing does.
function listFaults(state, result, first) {
  const { hasNotCome, boxes, problems, isInCamera, texts, calm, quiet, quietLong, woken } = result;
  if (hasNotCome) {
    return problems;
  }
  const gone = Object.keys(PARTS).filter(
    (name) =>
      (isInCamera ? IN_CAMERA : ALWAYS).includes(name) &&
      !boxes[name] &&
      !state.hides?.includes(name),
  );
  const all = { ...PARTS, ...VIEWS, ...BESIDE_NAME };
  const allLong = texts.find(({ name }) => name === ALL_LONG);
  // While each text opens, all of them are long.
  const listMovesOf = (text) => {
    if (NEW_NAMES.includes(text.name)) {
      return listMoves({ ...PARTS, ...VIEWS }, text, result);
    }
    return text.name.startsWith("all of ")
      ? [
          ...listMoves({ ...PARTS, ...VIEWS }, text, result),
          ...listMoves(BESIDE_NAME, text, allLong),
        ]
      : listMoves(all, text, result);
  };
  const seen = Object.fromEntries(
    Object.entries(PARTS).filter(([name]) => !state.hides?.includes(name)),
  );
  return [
    ...problems,
    ...gone.map((name) => `${name} is gone`),
    ...listMoves(seen, result, first).map((move) => `against the other states: ${move}`),
    ...listMoves(all, calm, result).map((move) => `quiet, with less motion: ${move}`),
    ...listQuietMoves(all, quiet, result).map((move) => `on the quiet screen: ${move}`),
    ...quiet.problems.map((problem) => `on the quiet screen: ${problem}`),
    ...listMoves({ words: { sides: isInCamera ? ALL_SIDES : ["left"] } }, quietLong, quiet).map(
      (move) => `quiet, all long: ${move}`,
    ),
    ...quietLong.problems.map((problem) => `quiet, all long: ${problem}`),
    ...listMoves(all, woken, result).map((move) => `after the quiet screen: ${move}`),
    ...texts.flatMap((text) => [
      ...listMovesOf(text).map((move) => `${text.name}: ${move}`),
      ...text.problems.map((problem) => `${text.name}: ${problem}`),
    ]),
  ];
}

if (address === undefined) {
  throw new Error("Say where the app runs: node tools/check-places.js http://localhost:5173/");
}
// Without them a state such as "no space station" never comes, and the pages ask the live services.
if (!(await (await fetch(address)).text()).includes("saved-answers.js")) {
  throw new Error("The app runs without its saved answers. Start it with: npm run dev:saved");
}
const chrome = await startChrome();
let faultCount = 0;
try {
  for (const size of SIZES) {
    const results = [];
    // Only a few at once, or the drawings of the globe hold each other up.
    for (let i = 0; i < STATES.length; i += AT_ONCE) {
      const some = STATES.slice(i, i + AT_ONCE);
      results.push(...(await Promise.all(some.map((state) => look(chrome, size, state)))));
    }
    const first = findFirst(results);
    console.log(`\n${size}`);
    results.forEach((result, i) => {
      const faults = listFaults(STATES[i], result, first);
      faultCount += faults.length;
      console.log(`  ${STATES[i].name}: ${faults.length === 0 ? "0 pixels" : ""}`);
      faults.forEach((fault) => console.log(`    ${fault}`));
    });
  }
} finally {
  await chrome.close();
}
console.log(
  faultCount === 0
    ? "\nNothing moves, and the quiet screen ends in its corners."
    : `\n${faultCount} faults: see the lists.`,
);
process.exitCode = faultCount === 0 ? 0 : 1;
