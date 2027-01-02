// The camera on the whole screen. The globe dives to the dot of the camera, and the picture opens out of it (opening.js): the small one
// first, soft and blurred, and the full one takes its place. Nobody waits for the flight: a picture that is here shows. A camera with
// an open video plays it in place of the full picture.
import { getFullPicture, getNewPicture, getSmallPicture } from "../data/camera-pictures.js";
import { isBlackVideo } from "../data/empty-picture.js";
import { createNextAsk } from "../data/next-ask.js";
import { showPictureLink } from "../screen/picture-link.js";
import { isFilm } from "../films/films.js";
import { isWindy } from "../windy/windy.js";
import { getExpectedKind, hasOnlyVideo, hasOwnPlayer } from "./camera-kind.js";
import { areLampsOn, sayWhyNoVideo } from "./lamps.js";
import { LONG_WAIT_MS, createOpenVideo, getStill } from "./open-video.js";
import { CLOSE_MS, createOpening } from "./opening.js";
import { createLookAround } from "./look-around.js";
import { createPictureFrame } from "./picture-frame.js";
import { canPlayStreams } from "./play-stream.js";
import { getMinutesNow } from "./rhythm.js";
import {
  nameHere,
  showCameraWords,
  showGlobeWords,
  showKindOf,
  showNote,
  showPictureTime,
  showSpotOf,
} from "../screen/words.js";

const layer = document.getElementById("camera");
const room = document.getElementById("camera-room");
const title = document.getElementById("title");
const globeCanvas = document.getElementById("globe");
// How near the globe comes to a camera. Who is nearer already still comes nearer, by this part of the height.
const DISTANCE = 1.4;
const NEARER = 0.6;
const MINUTE_MS = 60 * 1000;
const RENEW_AGE_MS = 11 * MINUTE_MS;
const RENEW_WAIT_MS = 5 * MINUTE_MS;
// Who sees no picture for so long gets a word about it.
const LATE_MS = 1500;
const LATE_PLAYER_MS = 3500;
const VERY_LATE_MS = 8000;
const FADE_MS = 400;
// A video that stops keeps its last frame for so long, until the next picture lies over it.
const KEEP_MS = LATE_MS + FADE_MS;
const RETURN_MS = 900;

const hasPlayer = (camera) => isFilm(camera) || isWindy(camera) || hasOwnPlayer(camera);

function nameFilm(camera) {
  if (isWindy(camera)) {
    return "webcam";
  }
  return hasOwnPlayer(camera) ? "video" : "live video";
}

// While it is on, rings open around the dot, and a light runs along the bar (globe.css, bar.css).
const showOnItsWay = (isOn) => document.body.classList.toggle("is-on-its-way", isOn);

// Without the time of the camera, the time of loading is all that is known.
const getTime = ({ takenAtMs, loadedAtMs }) => takenAtMs ?? loadedAtMs;

// So a screen reader says where we are. Who presses random, tour or an arrow stays on that button, to press it again, and who types in the
// search while the tour goes on keeps typing.
function moveFocus(element) {
  if (document.activeElement.closest("#search, #random, #tour, #walk") === null) {
    element.focus();
  }
}

// films: the screen of the players, for a camera that has one in place of pictures. askWebcam(address): the player of a webcam of
// Windy, as in ../windy/windy.js.
export function createCameraView(globe, isCalm, films, askWebcam, onLook) {
  let camera = null;
  // Counts the ways to a camera, so an answer that comes late changes nothing.
  let way = 0;
  // The full picture on the screen, or { player } of the video.
  let shown = null;
  // The video of the camera, from its first try to its end.
  let player = null;
  // The video had its time, and waits for a press.
  let isPaused = false;
  // The globe still flies to a film.
  let isOnItsWay = false;
  let hasFailed = false;
  // The video of a camera with lamps was black.
  let isSeenDark = false;
  const nextAsk = createNextAsk();
  const opening = createOpening(globe, room, isCalm);
  globe.isCovered = () => opening.isOpen() || films.isShown();
  // The globe does not fly, such as at the start with a link.
  let isStill = false;
  // From how far the visitor looked at the globe before. Infinity: the whole Earth, also when the window turns meanwhile.
  let globeDistance = Infinity;
  let isReturning = false;
  // The way came from another camera, and the dark of space lies between them, never the globe.
  let isInPlace = false;
  let endHead = () => {};

  // The first moments belong to the globe, so it is clear where we go. A click or a key ends them.
  function waitForHead(ms) {
    return new Promise((resolve) => {
      endHead = resolve;
      setTimeout(resolve, isCalm() ? 0 : ms);
    });
  }

  const look = createLookAround(layer, document.getElementById("in-view"), isCalm, onLook);
  addEventListener("resize", look.fit);

  // What shows, and what its frame needs to know. The crop of a camera is for its pictures only.
  async function load({ address, player: some }) {
    if (some !== undefined) {
      const { element } = some;
      const size = { width: element.videoWidth, height: element.videoHeight };
      return { content: element, size, backdrop: getStill(element) };
    }
    const image = new Image();
    image.src = address;
    await image.decode();
    const size = { width: image.naturalWidth, height: image.naturalHeight };
    return { content: image, size, backdrop: address, crop: camera?.crop };
  }

  async function put(picture, isStillWanted, isSoft) {
    const { content, ...facts } = await load(picture);
    if (!isStillWanted()) {
      return;
    }
    const old = [...room.children];
    const words = isSoft ? "" : `The view of the camera ${nameHere(camera)}: ${camera.spot}`;
    content[picture.player === undefined ? "alt" : "ariaLabel"] = words;
    // The globe lies behind the picture: a click on the picture is not for it.
    globeCanvas.inert = true;
    const { focus, isWhole = false } = camera;
    const { element, shown: size } = createPictureFrame(content, {
      ...facts,
      focus,
      isWhole,
      isSoft,
    });
    // The first picture comes with the opening, and each next one fades in over the one before.
    element.classList.toggle("is-first", !isStill && old.length === 0);
    look.show(isWhole ? null : { element, content, size, isSoft });
    room.append(element);
    opening.open(camera, isStill);
    layer.dataset.shows = isSoft ? "small" : "full";
    showKindOf(camera, picture.player !== undefined || (isSoft && waitsForVideo()));
    showPictureLink(camera, facts.size);
    showNote("");
    setTimeout(() => old.forEach((one) => one.remove()), FADE_MS);
  }

  // The video is on its way, and it will show something: the lamps of the deep sea are on.
  const waitsForVideo = () => player !== null && getExpectedKind(camera) !== "camera";

  function showWhyNoVideo() {
    showNote(sayWhyNoVideo(camera.lamps, new Date(), isSeenDark));
  }

  // A video is always of now.
  function showTime() {
    if (shown.player !== undefined) {
      return;
    }
    showPictureTime(shown);
    if (camera.lamps !== undefined) {
      showWhyNoVideo();
      nextAsk.asks(MINUTE_MS);
    }
  }

  // The class lets a press through to it, also on the quiet screen (press-to-play.js, quiet-screen.js).
  function setPaused(isOn) {
    isPaused = isOn;
    document.body.classList.toggle("is-video-paused", isOn);
  }

  function stopVideo(leaveMs) {
    player?.stop(leaveMs);
    player = null;
    setPaused(false);
  }

  // Takes the picture away, so the globe shows.
  function clear() {
    films.hide();
    look.start();
    stopVideo(CLOSE_MS);
    opening.close();
    globe.requestDraw();
    delete layer.dataset.shows;
    showPictureLink(null);
  }

  // The picture of the camera before stays until the next one fades in over it.
  function clearFilm() {
    films.hide();
    stopVideo(KEEP_MS);
    showPictureLink(null);
  }

  function fadeOld() {
    for (const picture of room.children) {
      picture.classList.add("is-leaving");
      setTimeout(() => picture.remove(), FADE_MS);
    }
    delete layer.dataset.shows;
  }

  // Without a picture the globe shows, and it is free. Not between two cameras.
  function showWhyNot(text, short) {
    showOnItsWay(false);
    if (isInPlace) {
      clearFilm();
      fadeOld();
    } else {
      clear();
      globeCanvas.inert = false;
    }
    showNote(text, short);
  }

  async function openWebcam(isWanted, flightMs) {
    try {
      const [webcam] = await Promise.all([askWebcam(camera.id), waitForHead(flightMs)]);
      if (!isWanted()) {
        return;
      }
      if (webcam === null) {
        showWhyNot("This webcam is gone from Windy.");
      } else {
        showSpotOf(camera);
        films.show(camera, webcam.player);
      }
    } catch {
      if (isWanted()) {
        showWhyNot("Windy does not answer right now. Try again in a minute.", "No answer now");
      }
    }
    if (isWanted()) {
      isOnItsWay = false;
    }
  }

  // The stream stopped by itself: the picture takes its place, as after a camera that failed. Without a picture, the words say it.
  function loseVideo() {
    player = null;
    shown = null;
    hasFailed = true;
    showOnItsWay(false);
    if (hasOnlyVideo(camera)) {
      nextAsk.fails();
      showWhyNot(...sayWhyNoPicture());
      return;
    }
    showKindOf(camera, false);
    nextAsk.asks(0);
  }

  const mayPlayVideo = () => camera.video !== undefined && !isCalm() && canPlayStreams();

  function startVideo() {
    const waitMs = hasOnlyVideo(camera) ? LONG_WAIT_MS : undefined;
    const { playSeconds } = camera.source;
    const limit =
      playSeconds === undefined ? undefined : { ms: playSeconds * 1000, onPause: waitForPress };
    return createOpenVideo(camera.video, loseVideo, waitMs, limit);
  }

  function waitForPress() {
    setPaused(true);
    showKindOf(camera, true, true);
    showNote("The video has stopped. A press plays it on.", "Press to play");
  }

  async function playOn() {
    if (!isPaused) {
      return;
    }
    const mine = player;
    setPaused(false);
    showKindOf(camera, true);
    showNote("");
    showOnItsWay(true);
    await mine.playOn();
    if (player === mine) {
      showOnItsWay(false);
    }
  }

  // The whole text and its short form.
  function sayWhyNoPicture() {
    if (!hasOnlyVideo(camera)) {
      return ["No picture right now, trying again. The right arrow goes on.", "No picture now"];
    }
    return canPlayStreams()
      ? ["This camera sends nothing right now. The right arrow goes on.", "No video now"]
      : ["This video does not play in this browser.", "Cannot play"];
  }

  // The first frame of the video as a picture, for who wants less motion where the source has no picture.
  async function getFrame({ video }) {
    const mine = createOpenVideo(video, () => {}, LONG_WAIT_MS);
    player = mine;
    try {
      await mine.started;
      return { address: getStill(mine.element), takenAtMs: Date.now(), loadedAtMs: Date.now() };
    } finally {
      mine.stop();
      if (player === mine) {
        player = null;
      }
    }
  }

  const getPictureOf = (itsCamera) =>
    hasOnlyVideo(itsCamera) && isCalm() && canPlayStreams()
      ? getFrame(itsCamera)
      : getFullPicture(itsCamera);

  // What shows after some time: a new picture, and the video again of a camera that has only that.
  function getAgain() {
    if (!hasOnlyVideo(camera)) {
      return getNewPicture(camera);
    }
    if (!mayPlayVideo()) {
      return getPictureOf(camera);
    }
    player = startVideo();
    return getSharp(player, camera);
  }

  // The video as soon as it plays and shows something, and else the full picture.
  async function getSharp(mine, itsCamera) {
    try {
      await mine.started;
      if (itsCamera.lamps === undefined || !isBlackVideo(mine.element)) {
        return { player: mine };
      }
      mine.stop();
      if (player === mine) {
        player = null;
        isSeenDark = true;
      }
      return getFullPicture(itsCamera);
    } catch {
      if (player === mine) {
        player = null;
      }
      return getFullPicture(itsCamera);
    }
  }

  const isWaiting = () =>
    camera !== null && (hasPlayer(camera) ? isOnItsWay || films.isWaiting() : shown === null);

  // A word for who waits long. isNothingHere(): true as long as nothing shows and nothing failed.
  function sayWhenLate(isNothingHere, lateMs, what) {
    const say = (...words) => isNothingHere() && showNote(...words);
    setTimeout(say, lateMs, `The ${what} is on its way.`, "On its way");
    setTimeout(
      say,
      VERY_LATE_MS,
      "Still on its way. The camera or the line is slow.",
      "Still coming",
    );
  }

  async function open(nextCamera, { headMs, flightMs, isInPlace: isNextInPlace = false }) {
    const mine = ++way;
    const isWanted = () => mine === way;
    // On the way back from a camera the globe is not yet as far as the visitor had it.
    if (camera === null && !isReturning) {
      const { distance } = globe.view;
      globeDistance = distance < globe.getHomeDistance() ? distance : Infinity;
    }
    camera = nextCamera;
    isStill = isCalm() || flightMs === 0;
    isInPlace = isNextInPlace;
    layer.classList.toggle("hides-globe", isInPlace);
    // The picture of the camera before goes back into its own dot first.
    const leaveMs = room.children.length > 0 && !isInPlace ? CLOSE_MS : 0;
    shown = null;
    isOnItsWay = true;
    hasFailed = false;
    isSeenDark = false;
    nextAsk.asks(RENEW_WAIT_MS);
    if (isInPlace) {
      clearFilm();
      opening.moveTo(camera);
    } else {
      clear();
    }
    look.start(camera.focus);
    document.body.classList.add("is-in-camera");
    showOnItsWay(true);
    // The next click is for the picture that comes, not for the globe under the mouse.
    globeCanvas.inert = true;
    showCameraWords(camera);
    moveFocus(title);
    const distance = Math.min(DISTANCE, 1 + (globeDistance - 1) * NEARER);
    globe.flyTo({ ...camera, distance }, isCalm() ? 0 : flightMs);

    if (hasPlayer(camera)) {
      await openPlayer(isWanted, flightMs);
    } else {
      await openPicture(isWanted, Math.max(headMs, leaveMs));
    }
  }

  // YouTube, a webcam of Windy, or the player of a source. It plays on the screen of films, so no picture loads here.
  async function openPlayer(isWanted, flightMs) {
    if (isInPlace) {
      fadeOld();
    }
    const isLate = () => isWanted() && isWaiting() && !films.isInAd();
    sayWhenLate(isLate, LATE_PLAYER_MS, nameFilm(camera));
    if (isWindy(camera)) {
      await openWebcam(isWanted, flightMs);
      return;
    }
    await waitForHead(flightMs);
    if (isWanted()) {
      films.show(camera);
      isOnItsWay = false;
    }
  }

  // Asks for the soft first look, and for what takes its place: [small, full]. Until a video plays, the picture of its camera is the
  // soft look.
  function askPictures() {
    if (mayPlayVideo()) {
      player = startVideo();
    }
    // So nobody reads "Photo" first. A camera with only a video has none, and says so too when nothing comes.
    if (waitsForVideo() || (hasOnlyVideo(camera) && !isCalm())) {
      showKindOf(camera, true);
    }
    return player === null
      ? [getSmallPicture(camera), getPictureOf(camera)]
      : [getFullPicture(camera), getSharp(player, camera)];
  }

  // A photo or an open stream, in the room of this view. headMs: the globe has so long before a picture covers it.
  async function openPicture(isWanted, headMs) {
    const [small, full] = askPictures();
    const head = waitForHead(headMs);
    let isFullAnswered = false;
    let hasNews = false;
    const isNothingHere = () => isWanted() && !isFullAnswered && layer.dataset.shows === undefined;
    setTimeout(() => {
      if (!isWanted() || isFullAnswered) {
        return;
      }
      // The old picture must not stand too long over the name of the new place.
      if (isInPlace && !hasNews) {
        fadeOld();
      }
      if (layer.dataset.shows === undefined) {
        globeCanvas.inert = isInPlace;
      }
    }, LATE_MS);
    sayWhenLate(isNothingHere, LATE_MS, "picture");
    small
      .then(async (picture) => {
        await head;
        if (isWanted() && !isFullAnswered) {
          hasNews = true;
          await put(picture, () => isWanted() && !isFullAnswered, true);
        }
      })
      // Without the small picture the full one still comes.
      .catch(() => {});
    try {
      const picture = await full;
      await head;
      isFullAnswered = true;
      if (isWanted()) {
        await put(picture, isWanted, false);
      }
      if (isWanted()) {
        showOnItsWay(false);
        shown = picture;
        showTime();
      }
    } catch {
      if (isWanted()) {
        isFullAnswered = true;
        hasFailed = true;
        nextAsk.fails();
        showWhyNot(...sayWhyNoPicture());
      }
    }
  }

  // A picture is asked again by itself (renew), a player that did not come is not.
  addEventListener("online", () => {
    if (camera !== null && hasPlayer(camera) && !films.isPlaying()) {
      open(camera, { headMs: 0, flightMs: 0, isInPlace });
    }
  });

  function leave() {
    way += 1;
    camera = null;
    layer.classList.remove("hides-globe");
    clear();
    document.body.classList.remove("is-in-camera");
    showOnItsWay(false);
    globeCanvas.inert = false;
    showGlobeWords();
    moveFocus(globeCanvas);
  }

  // landDistance: from there the land around it shows. Who was nearer before comes back to that height.
  function close(landDistance) {
    if (camera === null) {
      return;
    }
    const { latitude, longitude } = camera;
    if (camera.isInSpace) {
      // It flew on while its film played.
      globe.moveTo({ latitude, longitude });
    }
    // The station has no land around it, and the flight itself stops at the whole Earth, also when someone turns the phone on the way.
    const distance = camera.isInSpace ? globeDistance : Math.min(globeDistance, landDistance);
    leave();
    isReturning = true;
    // To the camera, also for who leaves before the way there ended.
    const target = { latitude, longitude, distance };
    globe.flyTo(target, isCalm() ? 0 : RETURN_MS).then(() => {
      isReturning = false;
    });
  }

  // While no picture covers the globe, a press on it is for the globe: the camera closes, and the globe stays where the visitor
  // moves it. Gives true when it closed one.
  function leaveForGlobe() {
    if (camera === null || globeCanvas.inert) {
      return false;
    }
    leave();
    return true;
  }

  // The lamps went out: the picture takes the place of the black video.
  function leaveTheDark() {
    if (shown?.player !== undefined && isBlackVideo(shown.player.element)) {
      shown.player.stop(KEEP_MS);
      loseVideo();
      isSeenDark = true;
    }
  }

  // While the picture shows, the words count the time to the light, and then the video gets a try each minute.
  async function waitForLight() {
    showWhyNoVideo();
    const isTime = areLampsOn(camera.lamps, new Date()) && nextAsk.isDue();
    if (!isTime || player !== null || !mayPlayVideo()) {
      return;
    }
    nextAsk.asks(MINUTE_MS);
    const mine = way;
    const isWanted = () => mine === way;
    player = startVideo();
    const next = await getSharp(player, camera);
    if (!isWanted() || next.player === undefined) {
      return;
    }
    await put(next, isWanted, false);
    if (isWanted()) {
      shown = next;
      isSeenDark = false;
      // The age was that of the picture.
      showPictureTime(null);
    }
  }

  function isTimeToRenew(now) {
    if (camera === null || hasPlayer(camera) || document.hidden || !nextAsk.isDue()) {
      return false;
    }
    if (hasFailed) {
      // A browser that can not play a video learns it no sooner.
      return !hasOnlyVideo(camera) || canPlayStreams();
    }
    if (player !== null) {
      return false;
    }
    const minutes = getMinutesNow(camera, new Date(now)) ?? 0;
    const renewAgeMs = Math.max(RENEW_AGE_MS, minutes * MINUTE_MS);
    return shown !== null && now - getTime(shown) >= renewAgeMs;
  }

  // Most cameras take a new picture about every 10 minutes. Who stays sees it come, also after a camera failed. Runs each second.
  async function renew() {
    if (camera?.lamps !== undefined && !document.hidden) {
      leaveTheDark();
      if (shown !== null && shown.player === undefined) {
        await waitForLight();
        return;
      }
    }
    if (!isTimeToRenew(Date.now())) {
      return;
    }
    nextAsk.asks(RENEW_WAIT_MS);
    const mine = way;
    try {
      const picture = await getAgain();
      const isNews = hasFailed || getTime(picture) > getTime(shown);
      if (mine !== way || !isNews) {
        return;
      }
      await put(picture, () => mine === way, false);
      if (mine === way) {
        shown = picture;
        hasFailed = false;
        showTime();
      }
    } catch {
      // The old picture stays, and its age stands next to it. Without one, the note stays.
      if (mine === way) {
        nextAsk.fails();
      }
    }
  }

  return {
    open,
    close,
    leaveForGlobe,
    renew,
    playOn,
    skip() {
      endHead();
      opening.hurry();
    },
    getCamera: () => camera,
    // The open stream that plays on the screen, or null. Not the player of a film.
    getVideo: () => shown?.player?.element ?? null,
    // True while its film plays.
    isPlaying: films.isPlaying,
    isInAd: films.isInAd,
    // True while the picture is on its way, and when the camera sends none.
    isWaiting,
  };
}
