// The start: it puts the parts together. The address says what shows: "#rovaniemi-napapiiri" is a camera, "#timbuktu@16.77,-3.01" a
// searched place, and no name is the globe. So the buttons of the browser and a shared link work as on any page.
//
// It reads from top to bottom: the parts, then what each part does to the others (the address, the filter, the search, "About", the
// tours, the keys, the saved cameras, the time), and at the end what loads first. What one part does alone stands in its own file.
import { isOfKind } from "./cameras/camera-kind.js";
import { createCameraLists } from "./cameras/camera-lists.js";
import { createCameraView } from "./cameras/camera-view.js";
import { createNearLists } from "./cameras/near-lists.js";
import { createNextCamera } from "./cameras/next-camera.js";
import { hearPressToPlay } from "./cameras/press-to-play.js";
import { loadUntilHere } from "./data/next-ask.js";
import { createFilmScreen } from "./films/film-screen.js";
import { isFilm } from "./films/films.js";
import { DOT_LOOKS, createCameraDots } from "./globe/dots/camera-dots.js";
import { createSavedDots } from "./globe/dots/dot-gaps.js";
import { createBorders } from "./globe/earth/borders.js";
import { keepCloudsNew } from "./globe/earth/cloud-day.js";
import { createEarth } from "./globe/earth/earth.js";
import { getFirstView } from "./globe/first-view.js";
import { createGlobe } from "./globe/globe.js";
import { addHands } from "./globe/hands.js";
import { createLastCamera } from "./globe/last-camera.js";
import { LAND_DISTANCE, getLandDistance } from "./globe/land-around.js";
import { getLook } from "./globe/looks.js";
import { createPlus } from "./globe/plus.js";
import { createPressRing } from "./globe/press-ring.js";
import { createSpace } from "./globe/sky/space.js";
import { createTurn } from "./globe/turn.js";
import { createNames } from "./places/names.js";
import { isPlaceAddress } from "./places/place-address.js";
import { loadPlaces, nameAlone } from "./places/places.js";
import { createSearchedPlace } from "./places/searched-place.js";
import { createFrameKeeper } from "./saved/frame-keeper.js";
import { createOpenedList } from "./saved/opened-list.js";
import { createSavedAsks } from "./saved/saved-asks.js";
import { createSavedList } from "./saved/saved-list.js";
import { createSavedPanel } from "./saved/saved-panel.js";
import { createSavedTour } from "./saved/saved-tour.js";
import { createSeenList } from "./saved/seen-list.js";
import { createSeenWatch } from "./saved/seen-watch.js";
import { createStar } from "./saved/star.js";
import { getOrbit } from "./station/orbit-data.js";
import { createStation } from "./station/station.js";
import { createStationDot } from "./station/station-dot.js";
import { createStationName } from "./station/station-name.js";
import { createTail } from "./station/tail.js";
import { createAddressWait } from "./screen/address-wait.js";
import { createBackButton, isWholeEarth } from "./screen/back-button.js";
import { createAbout } from "./screen/about/about.js";
import { createEarlyPress } from "./screen/early-press.js";
import { startGlobeCredit } from "./screen/credits.js";
import { getLabelBox, updateLabel } from "./screen/place-label.js";
import { keepKind, readKind } from "./screen/kept-kind.js";
import { onKey } from "./screen/keys.js";
import { createKindSwitch } from "./screen/kind-switch.js";
import { createMoment } from "./screen/moment.js";
import { createPeek } from "./screen/peek.js";
import { createPointing } from "./screen/pointing.js";
import { startPressLook } from "./screen/press-look.js";
import { createQuietScreen } from "./screen/quiet-screen.js";
import { createScreenLight } from "./screen/screen-light.js";
import { stopSecondTaps } from "./screen/second-tap.js";
import { createSearch } from "./search/search-box.js";
import { createTownCamera } from "./search/town-camera.js";
import { describeWayToTown } from "./search/way-to-town.js";
import { createSunriseTour } from "./screen/sunrise-tour.js";
import { startSunLine } from "./screen/sun-line.js";
import { startTips } from "./screen/tips.js";
import { startWholeTexts } from "./screen/whole-text.js";
import { followFixedBoxes } from "./screen/fixed-boxes.js";
import { createTour } from "./screen/tour.js";
import { createShare } from "./screen/share.js";
import { createWalkButtons } from "./screen/walk-buttons.js";
import { createWindowStep } from "./screen/window-step.js";
import { describeCountryOf } from "./search/countries.js";
import { createNextWebcam } from "./windy/next-webcam.js";
import { WINDY_COUNT, WINDY_SERVICE, createWindy } from "./windy/windy.js";
import {
  showGlobeWords,
  showHint,
  showNoCameras,
  showNoGlobe,
  showNote,
  showWayToTown,
  updateWords,
} from "./screen/words.js";

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
// How the globe goes to a camera. headMs: how long the globe shows before the picture may cover it.
const FROM_CLICK = { headMs: 160, flightMs: 900 };
const FROM_FAR = { headMs: 1000, flightMs: 1700 };
const AT_ONCE = { headMs: 0, flightMs: 0 };
// From camera to camera: the globe never shows between them.
const IN_PLACE = { ...AT_ONCE, isInPlace: true };
// How long the Earth takes to move aside for a window.
const ASIDE_MS = 700;
// The camera of an address opens at once when its list is here so soon. Else the globe shows, and a line says what it waits for.
const QUICK_LIST_MS = 400;
// How long the tour stays at one place. At its first film shorter, so who just started it soon sees that it goes on.
const STAY_MS = { picture: 14 * SECOND_MS, firstFilm: 30 * SECOND_MS, film: 2 * MINUTE_MS };
// Longer than that the tour watches no ads.
const AD_MS = MINUTE_MS;
// In the tour the line about a film that does not play can be read for so long.
const DEAD_FILM_MS = 3 * SECOND_MS;

// ---------- The parts ----------

stopSecondTaps();
const canvas = document.getElementById("globe");
const randomButton = document.getElementById("random");
const calmMotion = matchMedia("(prefers-reduced-motion: reduce)");
const isCalm = () => calmMotion.matches;

// The names of the world, or null until they are here.
let places = null;
let placesLoading = null;

function askPlaces() {
  placesLoading ??= loadPlaces().then(
    (loaded) => (places = loaded),
    (error) => {
      // The next one asks again.
      placesLoading = null;
      throw error;
    },
  );
  return placesLoading;
}

// The webcams of Windy, asked for only around the view. null: this app has no way to ask them.
const windy =
  WINDY_SERVICE === ""
    ? null
    : createWindy({
        service: WINDY_SERVICE,
        getZone: (place) => places?.findNearest(place).place.zone ?? "",
        getStorage: () => localStorage,
      });

const getColor = (name) => getComputedStyle(canvas).getPropertyValue(name);

// Everything here stands on the globe. Without it the page says why, and stops.
function startGlobe() {
  try {
    return createGlobe(canvas, getFirstView(new Date(), location.search));
  } catch (error) {
    showNoGlobe();
    throw error;
  }
}

const globe = startGlobe();
// From far, or at once for who wants no motion.
const fly = (view) => globe.flyTo(view, isCalm() ? 0 : FROM_FAR.flightMs);
const stationName = createStationName();
const station = createStation(globe, {
  getOrbit,
  addDot: (point) => createStationDot(globe, point, getColor("--station-dot")),
  addTail: (way) => createTail(globe, way, getColor("--station-dot")),
  name: stationName,
});
// The globe works before the lists are here.
const lists = createCameraLists({
  windy,
  station,
  createDots,
  onDots: hearDots,
  onList: hearList,
});
const earth = createEarth(globe);
const space = createSpace(globe, earth);
const moment = createMoment(document.getElementById("moment"));
const pressLook = startPressLook(isCalm);
const pressRing = createPressRing(document.getElementById("press-ring"), globe);
const lastCamera = createLastCamera(
  globe,
  (camera) => goTo(camera, FROM_CLICK),
  () => peek.getPinned() !== null,
);
const plus = createPlus(globe);
// A second one, for a place that someone searched.
const mark = createPlus(globe);
const cameraView = createCameraView(
  globe,
  isCalm,
  createFilmScreen({
    onNews: hearFilm,
    // A press on the player closes the open list, as a press on a picture does.
    onTouch() {
      quietScreen.wake();
      savedPanel.close();
    },
  }),
  (address) => windy.askWebcam(address),
  // Who looks around in a picture has it as long as the hand moves it.
  () => tour.beginStay(),
);
const isOnGlobe = () => cameraView.getCamera() === null;
const getHashHere = () => {
  const address = cameraView.getCamera()?.id ?? searchedPlace.getAddress();
  return address === null ? "" : `#${address}`;
};
const windowStep = createWindowStep(getHashHere);
const openCamera = (camera) => {
  pressLook.buzz();
  goTo(camera, FROM_CLICK);
};
const peek = createPeek(globe, {
  isCalm,
  openCamera,
  onKeep(camera) {
    openedList.add([camera.id]);
    about.close();
    walk.show();
  },
  onClose() {
    pointing.peekHasClosed();
    walk.show();
  },
});
// The camera that the visitor looks at: the open one, or the small picture that is kept.
const getSeenNow = () => cameraView.getCamera() ?? peek.getPinned();
const isSmall = () => cameraView.getCamera() === null && peek.getPinned() !== null;
const isWaiting = () => (isSmall() ? peek.isWaiting() : cameraView.isWaiting());
const pointing = createPointing(globe, {
  getLists: () => ({ ...lists.shown, places, station: station.getShown() }),
  plus,
  mark,
  openCamera,
  moment,
  isCalm,
  peek,
});
const searchedPlace = createSearchedPlace({
  globe,
  mark,
  lists,
  askPlaces,
  fly,
  hasDotInView: pointing.hasDotInView,
});
const savedList = createSavedList({
  getStorage: () => localStorage,
  findCamera: lists.find,
  details: windy,
});
const seenList = createSeenList({ getStorage: () => localStorage });
const openedList = createOpenedList({
  getStorage: () => localStorage,
  onChange: lists.updateOpened,
});
// Who saw some before there were purple dots.
openedList.add(seenList.getAddresses());
const watchSeen = createSeenWatch({
  seenList,
  getCamera: getSeenNow,
  isWaiting,
});
const updateBack = createBackButton(globe, {
  getCamera: cameraView.getCamera,
  isAtPlace: () => searchedPlace.getAddress() !== null,
});
const star = createStar(savedList, cameraView.getCamera, moment);
const share = createShare(cameraView.getCamera, moment);
const screenLight = createScreenLight();
const tour = createTour(document.getElementById("tour"), {
  moment,
  stopped: document.getElementById("tour-stopped"),
  next: document.getElementById("tour-next"),
  left: document.getElementById("tour-left"),
  onChange() {
    filmsInTour = 0;
    walk.update();
    screenLight.keepOn(tour.isOn());
  },
  about: `Tour of the world: a new place every ${STAY_MS.picture / SECOND_MS} s to ${STAY_MS.film / MINUTE_MS} min`,
  goToNext: goToNextOfTour,
  getPlace: () => (cameraView.isWaiting() ? null : cameraView.getCamera()),
  getStayMs,
});
const savedTour = createSavedTour({
  savedList,
  getCamera: cameraView.getCamera,
  tour,
  show: showInTour,
});
const walk = createWalkButtons({
  getLists: lists.getShownToVisit,
  getCamera: getSeenNow,
  isSmall,
  getListSteps: savedTour.getSteps,
  goTo: takeStep,
  isWaiting,
  moment,
});
const turn = createTurn(globe, mayTurn);
// Someone asked for the sun or another thing in "About": the Earth waits, or it would turn it out of the window.
let isAtLook = false;
addHands(canvas, globe, pointing, isCalm, turn.isTurning);
for (const type of ["pointerdown", "wheel", "keydown", "input"]) {
  addEventListener(type, turn.wait, { passive: true });
  addEventListener(type, leaveLook, { passive: true });
}
canvas.addEventListener("pointermove", ({ clientX, clientY }) => {
  if (globe.pick(clientX, clientY) !== null) {
    turn.wait();
  }
});

// A press in the window itself, such as on its cross, moves no Earth.
function leaveLook({ target }) {
  if (!document.getElementById("about").contains(target)) {
    isAtLook = false;
  }
}

// The Earth turns by itself only while its own words show, and nobody reads "About", types or looks at a dot.
function mayTurn() {
  const { classList } = document.body;
  const hasOwnWords = classList.contains("is-in-camera") || classList.contains("is-at-place");
  const isTyping = document.activeElement?.id === "search-text";
  return (
    !isCalm() &&
    !isAtLook &&
    !hasOwnWords &&
    !about.isOpen() &&
    !isTyping &&
    !pointing.isOnDot() &&
    peek.getCamera() === null
  );
}

const wholeTexts = startWholeTexts();
startTips();
const quietScreen = createQuietScreen({
  isTour: tour.isOn,
  isLoading: () =>
    addressWait.isWaiting() || cameraView.isWaiting() || !canvas.classList.contains("is-ready"),
  onRest() {
    pointing.leave();
    wholeTexts.close();
  },
});

// ---------- Where we are ----------

// How the globe goes to the next camera, and if the tour leads to it.
let howToGo = AT_ONCE;
let isTourStep = false;
let filmsInTour = 0;
// Who leaves a place for a filter or a thing in "About" does not go out to the whole Earth.
let isStayingNear = false;
// The place that someone searched, as long as it waits for a list. Who goes on to something else in that time stays there.
let placeOnItsWay = null;

function followAddress() {
  placeOnItsWay = null;
  const id = location.hash.slice(1);
  const camera = lists.find(id);
  // Who closes a window while the tour goes on: what shows stays as it is.
  const isHere = camera !== null && camera === cameraView.getCamera();
  if (!isTourStep && !isHere) {
    tour.stop();
    // Also for Back of the browser, that no other part hears.
    quietScreen.wake();
  }
  isTourStep = false;
  if (camera !== null) {
    // The search, a link or a saved one may lead out of the kind that shows. Then all show, with the dot of this one.
    if (!isOfKind(camera, lists.shown.kind)) {
      showKind("all");
    }
    pointing.hold(camera);
    // It shows when the globe does.
    lastCamera.putOn(camera, nameAlone(camera));
    searchedPlace.clear();
    savedPanel.close();
    if (!isHere) {
      pressRing.putOn(camera);
      cameraView.open(camera, howToGo);
      openedList.add([camera.id]);
    }
  } else {
    const left = cameraView.getCamera();
    if (left !== null) {
      cameraView.close(getLandDistance(globe, lists.getGap(left)));
    }
    pointing.letGo();
    if (searchedPlace.isKnown(id)) {
      searchedPlace.open(id);
    } else {
      searchedPlace.leave(isStayingNear);
      const needsCameras = lists.shown.cameras === null && !isPlaceAddress(id);
      if (needsCameras || lists.isWaitingFor(id)) {
        showNoCameras();
      } else if (id !== "") {
        showNote(`There is no ${isPlaceAddress(id) ? "place" : "camera"} at this address.`);
      } else {
        showNote("");
      }
    }
  }
  updateBack();
  star.show();
  share.clear();
  walk.show();
  isStayingNear = false;
  howToGo = FROM_CLICK;
  document.documentElement.classList.remove("is-opening");
}

const addressWait = createAddressWait({
  quickMs: QUICK_LIST_MS,
  lists,
  places: searchedPlace,
  windowStep,
  follow: followAddress,
  // The camera then comes from far.
  onLate() {
    if (howToGo === AT_ONCE) {
      howToGo = FROM_FAR;
    }
  },
});

// Who goes on to something else stays there: a searched place or an address that still waits for its list does not open any more.
function forgetWaiting() {
  placeOnItsWay = null;
  earlyPress.forget();
  addressWait.forget();
}

function goTo(camera, how) {
  howToGo = how;
  windowStep.goTo(camera.id);
}

// ---------- All, pictures, live video or webcams ----------

function showKind(kind) {
  const before = lists.shown.cameras;
  kindSwitch.show(kind);
  lists.showKind(kind);
  sunriseTour.setHidden(showsOnlyWebcams());
  if (lists.shown.cameras === before) {
    return;
  }
  nextCamera.forget();
  sunriseTour.forget();
  showSavedDots();
}

const showsOnlyWebcams = () => lists.shown.kind === "webcams";

function chooseKind(nextKind) {
  if (lists.shown.cameras === null || nextKind === lists.shown.kind) {
    return;
  }
  forgetWaiting();
  keepKind(nextKind);
  showKind(nextKind);
  isStayingNear = searchedPlace.getAddress() !== null;
  if (getHashHere() === "") {
    showGlobeWords();
  } else {
    windowStep.goTo("");
  }
}

const FILM_NOTES = {
  plays: [""],
  "shows-ad": ["YouTube shows an ad first. Then the video comes.", "An ad first"],
  "is-dead": ["This live video does not play now. The right arrow goes on.", "No video now"],
  "is-late": ["Not started yet. A press on it may help.", "Not started"],
};

function hearFilm(news, hadAd) {
  showNote(...FILM_NOTES[news]);
  if (news === "plays" && hadAd) {
    // The film has its whole time in the tour.
    tour.beginStay();
  }
  if (news === "plays" || news === "shows-ad" || !tour.isOn()) {
    return;
  }
  const film = cameraView.getCamera();
  setTimeout(() => {
    // It may play by now.
    if (tour.isOn() && cameraView.getCamera() === film && !cameraView.isPlaying()) {
      tour.skip();
    }
  }, DEAD_FILM_MS);
}

const kindSwitch = createKindSwitch(chooseKind, windowStep, windy === null ? 0 : WINDY_COUNT);

// ---------- What happens when the lists change ----------

function hearDots() {
  pointing.listsHaveChanged();
  walk.update();
  // As long as one of their dots shows, Windy asks for its words.
  document.body.classList.toggle("has-windy", lists.showsWindy());
  showHint(lists.isWaitingForWindy());
}

function hearList(name) {
  showSavedDots();
  if (name === "films" || name === "station") {
    search.camerasHaveChanged();
  }
  savedPanel.listsHaveCome();
  searchedPlace.updateNearest();
}

// ---------- The search ----------

const findCameraInTown = createTownCamera({ lists, windy });

async function goToPlace(entry) {
  const inKind = lists.shown.kind;
  // Its next step would lead away from the place.
  tour.stop();
  forgetWaiting();
  placeOnItsWay = entry;
  // The cameras may still be on their way, or never come. Then the place shows at once.
  const canFind = !entry.isCountry && lists.getBest(inKind) !== null;
  const camera = canFind ? await findCameraInTown(entry.place, inKind) : null;
  if (placeOnItsWay !== entry) {
    return;
  }
  placeOnItsWay = null;
  if (camera !== null) {
    showWayToTown(camera, describeWayToTown(entry.place, camera));
    goTo(camera, FROM_FAR);
  } else {
    const address = searchedPlace.remember(entry);
    // It does not wait for the event of the address, that nobody hears before the cameras are here.
    if (cameraView.getCamera() === null) {
      searchedPlace.show(entry);
    }
    windowStep.goTo(address);
  }
}

const search = createSearch({
  getLists: () => ({ cameras: lists.getNamed(), places }),
  goToCamera: (camera) => goTo(camera, FROM_FAR),
  goToPlace,
  windowStep,
  getSeen: walk.getSeen,
});

// ---------- The window About, and the way to what it tells about ----------

// Gives true when it closes a camera for it.
function lookAt(what) {
  const look = () => {
    forgetWaiting();
    mark.putOn(null);
    showGlobeWords();
    fly(getLook(what, new Date(), globe));
    isAtLook = true;
  };
  if (getHashHere() === "") {
    look();
    return false;
  }
  // followAddress hears it first, and closes the camera or the place.
  isStayingNear = true;
  addEventListener("hashchange", look, { once: true });
  windowStep.goTo("");
  return true;
}

const about = createAbout({
  getCameras: () => (lists.getBest("all")?.cameras.all ?? []).filter((one) => !isFilm(one)),
  getCounts: lists.getCounts,
  lookAt,
  windowStep,
  setCover: (cover) => globe.setCover(cover, isCalm() ? 0 : ASIDE_MS),
});

// ---------- Random, the tours and the arrows ----------

// Loaded before it is needed.
const nextCamera = createNextCamera({
  // The webcams of Windy have no picture to load before.
  getCameras: () => (showsOnlyWebcams() ? null : lists.shown.cameras),
  getHere: cameraView.getCamera,
});

function getStayMs() {
  const camera = cameraView.getCamera();
  if (camera === null || !isFilm(camera)) {
    return STAY_MS.picture;
  }
  if (cameraView.isInAd()) {
    return AD_MS;
  }
  return filmsInTour === 1 ? STAY_MS.firstFilm : STAY_MS.film;
}

const nextWebcam = createNextWebcam({
  windy,
  lists,
  globe,
  getCamera: cameraView.getCamera,
  onNone() {
    tour.stop();
    showNote("Windy does not answer right now.");
  },
});

// show(camera): goes to the next one of random or the tour.
function takeNext(show, isTour) {
  if (showsOnlyWebcams()) {
    nextWebcam.take(show, () => showsOnlyWebcams() && (!isTour || tour.isOn()));
  } else {
    nextCamera.take(show, isTour);
  }
}

function goToRandom() {
  takeNext((camera) => goTo(camera, FROM_FAR), false);
}

// Takes the place of the camera on the screen, also in the history.
function goInPlace(camera, how) {
  howToGo = how;
  addressWait.end();
  windowStep.takePlace(`#${camera.id}`, followAddress);
}

// The whole tour is one step in the history too.
function showInTour(camera, how = FROM_FAR) {
  isTourStep = true;
  if (isFilm(camera)) {
    filmsInTour += 1;
  }
  if (cameraView.getCamera() === null) {
    goTo(camera, FROM_FAR);
  } else {
    goInPlace(camera, how);
  }
}

// An arrow. The whole walk is one step in the history, so Back leaves it with one press. From the globe it begins a new one, and from a
// small picture it leads to the next small one, and adds nothing to the history.
function takeStep(camera) {
  if (savedTour.isPlaying()) {
    savedTour.takeStep(camera, IN_PLACE);
  } else if (isSmall()) {
    stepOnGlobe(camera);
  } else if (cameraView.getCamera() === null) {
    goTo(camera, FROM_FAR);
  } else {
    goInPlace(camera, IN_PLACE);
  }
}

function stepOnGlobe(camera) {
  // The way back may lead out of the kind that shows.
  if (!isOfKind(camera, lists.shown.kind)) {
    showKind("all");
  }
  pointing.stepTo(camera, lists.getGap(camera));
}

function goToNextOfTour() {
  takeNext(showInTour, true);
}

const sunriseTour = createSunriseTour({
  lists,
  getCamera: cameraView.getCamera,
  tour,
  show: showInTour,
});

// ---------- The buttons and the keys ----------

randomButton.addEventListener("click", () => {
  moment.tell("A random place");
  goToRandom();
});
randomButton.addEventListener("pointerenter", nextCamera.loadFully);
randomButton.addEventListener("focus", nextCamera.loadFully);
onKey("r", () => randomButton.click());
onKey("t", () => document.getElementById("tour").click());
for (const [key, id] of [
  ["arrowright", "walk-next"],
  ["n", "walk-next"],
  ["arrowleft", "walk-back"],
]) {
  onKey(key, () => document.getElementById(id).click());
}

// ---------- The saved cameras ----------

function showSavedDots() {
  const saved = savedList.getAddresses().map(lists.find);
  // The station flies over the others, and takes no room from them. One that the filter hides takes none either.
  const onGround = saved.filter(
    (camera) => camera !== null && !camera.isInSpace && isOfKind(camera, lists.shown.kind),
  );
  lists.showSaved(savedList.getAddresses(), createSavedDots(onGround));
  // A saved one keeps its dot, and the others beside it share that one.
  pointing.listsHaveChanged();
  walk.update();
}

const savedAsks = createSavedAsks({
  savedList,
  lists,
  onAnswer: () => savedPanel.listsHaveCome(),
});

// The lists of those seen last are asked for only when somebody opens the panel.
const seenAsks = createSavedAsks({
  savedList: seenList,
  lists,
  onAnswer: () => savedPanel.listsHaveCome(),
});

const savedPanel = createSavedPanel({
  savedList,
  seenList,
  openedList,
  getCamera: cameraView.getCamera,
  findCamera: lists.find,
  isOnItsWay: (id) => savedAsks.isOnItsWay(id) && seenAsks.isOnItsWay(id),
  describeCountry: (camera) => describeCountryOf(camera, places),
  goToCamera: (camera) => goTo(camera, FROM_FAR),
  play: savedTour.play,
  // "About" stands at the same edge, and would lie over the list.
  onOpen() {
    about.close();
    seenAsks.ask();
  },
  windowStep,
});
addEventListener("storage", savedList.hearStorage);
addEventListener("storage", openedList.hearStorage);
const keepFrameOfNow = createFrameKeeper({
  isInPanel: (camera) => savedList.has(camera) || seenList.getAddresses().includes(camera.id),
  getCamera: cameraView.getCamera,
  getVideo: cameraView.getVideo,
});

// Who moves the globe wants to stay there. A camera that sends no picture never holds it.
for (const type of ["pointerdown", "wheel"]) {
  canvas.addEventListener(
    type,
    () => {
      placeOnItsWay = null;
      earlyPress.forget();
      if (cameraView.leaveForGlobe()) {
        windowStep.goTo("");
      }
    },
    { passive: true },
  );
}

hearPressToPlay(cameraView.playOn);
addEventListener("pointerdown", cameraView.skip);
addEventListener("keydown", (event) => {
  cameraView.skip();
  if (event.key !== "Escape" || peek.closeByKey()) {
    return;
  }
  goBack();
});

// Out of a camera to the land around it, or away from a place that someone searched. On the globe itself out to the whole Earth.
function goBack() {
  forgetWaiting();
  if (getHashHere() !== "") {
    windowStep.goTo("");
    return;
  }
  showGlobeWords();
  if (globe.isEarthHidden()) {
    fly({ ...globe.view, distance: LAND_DISTANCE });
  } else if (!isWholeEarth(globe)) {
    // The flight itself stops at the whole Earth.
    fly({ ...globe.view, distance: Infinity });
  }
}

document.getElementById("back").addEventListener("click", (event) => {
  event.preventDefault();
  if (getHashHere() === "" && isWholeEarth(globe)) {
    moment.tell("This is the whole Earth already");
  }
  goBack();
});

// All buttons have their code now.
const earlyPress = createEarlyPress(["random", "tour", "sunrise"], moment);

// ---------- Small places and road cameras, for who comes close ----------

const askWhatIsNear = createNearLists(globe, {
  lists,
  getPlaces: () => places,
  isOnGlobe,
});

globe.onFrame(() => {
  askWhatIsNear();
  updateBack();
});

// ---------- The space station ----------

// While its film plays, the station flies from the day into the night and back.
const DARK_STATION = "It is night down there now.";

function moveStation() {
  const camera = cameraView.getCamera();
  if (camera === null && station.step()) {
    pointing.stationHasMoved();
  }
  if (camera?.isInSpace && cameraView.isPlaying()) {
    station.move();
    showNote(station.isInTheDark() ? DARK_STATION : "");
  }
}

// ---------- The time ----------

function setTime() {
  const now = new Date();
  earth.setTime(now);
  space.setTime(now);
}

setTime();
startSunLine();
setInterval(setTime, MINUTE_MS);
setInterval(() => {
  updateWords();
  updateLabel();
  peek.updateTime();
  savedPanel.update();
  watchSeen();
  keepFrameOfNow();
  // The next place would close the list under the hand.
  if (savedPanel.isOpen()) {
    tour.beginStay();
  }
  cameraView.renew();
  walk.loadAhead();
  moveStation();
}, SECOND_MS);

// ---------- What loads, in the order that a visitor needs it ----------

// look: "best", "film" or "road". inFront: the points of the dots that the new ones give way to.
function createDots(cameras, look, inFront) {
  const sun = earth.uniforms.uSun.value;
  const options = {
    dotColor: getColor("--camera-dot"),
    openedColor: getColor("--opened-dot"),
    isOpened: openedList.has,
    sun,
    look: DOT_LOOKS[look],
    inFront,
  };
  return createCameraDots(globe, cameras, options);
}

async function startCameras() {
  await lists.start();
  // Of all lists, also of those that come later, so the number never jumps.
  kindSwitch.showCounts(lists.getCounts());
  showKind(readKind(windy !== null));
  search.listsHaveCome();
  search.camerasHaveChanged();
  savedPanel.listsHaveCome();
  savedList.onChange(showSavedDots);
  // Another tab may save one.
  savedList.onChange(savedAsks.ask);
  addEventListener("hashchange", addressWait.hear);
  // Nobody waits for these.
  savedAsks.ask();
  // The first Earth waits only a moment for an address whose list is slow.
  await Promise.race([addressWait.hear(), new Promise((end) => setTimeout(end, QUICK_LIST_MS))]);
  earlyPress.camerasAreHere();
}

async function startPlaces() {
  await askPlaces();
  search.listsHaveCome();
  savedPanel.listsHaveCome();
  if (windy !== null) {
    lists.startWindy(globe, isOnGlobe);
    showSavedDots();
  }
  await document.fonts.ready;
  const getFixedBoxes = followFixedBoxes(document.querySelectorAll("#bar, #yours, #about"));
  const getTaken = () =>
    [
      ...getFixedBoxes(),
      getLabelBox(),
      peek.getBox(),
      stationName.getBox(),
      lastCamera.getBox(),
    ].filter((box) => box !== null);
  createNames(document.getElementById("names"), globe, places, getTaken, lists.getCameraWay);
}

// A part that does not come never stops the others.
const goOn = (part) => part.catch((error) => console.error(error));
const showCloudDay = startGlobeCredit();

// Without the list of the cameras the globe still turns, and one line says what is missing until the list is here.
const goOnWithCameras = () =>
  loadUntilHere(() =>
    startCameras().catch((error) => {
      // The places have an address too.
      addEventListener("hashchange", addressWait.hear);
      addressWait.hear();
      throw error;
    }),
  );

const hasCamera = location.hash.length > 1;
if (hasCamera) {
  await goOnWithCameras();
}
await goOn(earth.showFirst());
canvas.classList.add("is-ready");
performance.mark("globe-first");
const camerasAreHere = hasCamera ? Promise.resolve() : goOnWithCameras();
camerasAreHere.then(lists.loadAll).then(globe.requestDraw);
await Promise.all([camerasAreHere, loadUntilHere(startPlaces), loadUntilHere(earth.showFine)]);
performance.mark("globe-fine");
nextCamera.prepare();
createBorders(globe, earth.uniforms.uSun.value).load();

goOn(
  import("./street/street.js").then(({ startStreets }) =>
    startStreets(globe, {
      isCalm,
      sun: earth.uniforms.uSun.value,
      getLists: () => (lists.shown.cameras === null ? [] : [lists.shown, ...lists.shown.more]),
      say: moment.tell,
    }),
  ),
);

await keepCloudsNew(earth, (day) => {
  showCloudDay(day);
  about.setCloudDay(day);
});
