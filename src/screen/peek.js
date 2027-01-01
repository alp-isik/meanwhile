// The small picture of a camera that comes out of its dot, while the globe stays free. The mouse rests on a dot and it shows, until the
// mouse goes. A press on the dot keeps it: then it goes along with its dot, until the dot leaves the view, the next dot, Escape, or a
// press beside it. The arrows of the bar lead from one that is kept to the next one. One at a time. A camera with an open video plays it
// there. A press on the picture opens the camera, and so does a second press on the dot.
import { hasOnlyVideo } from "../cameras/camera-kind.js";
import { createOpenVideo } from "../cameras/open-video.js";
import { canPlayStreams } from "../cameras/play-stream.js";
import { getFullPicture, getSmallPicture } from "../data/camera-pictures.js";
import { getWayTo } from "../globe/land-around.js";
import { toHalfTurn } from "../globe/sphere.js";
import { nameAlone } from "../places/places.js";
import { cutOut } from "../saved/cut-out.js";
import { getRowPicture } from "../saved/row-picture.js";
import { formatTime } from "./clock.js";
import { describeDot, findLabelSpot, hideLabel } from "./place-label.js";

const REST_MS = 250;
// So long the mouse may take from the dot to the picture.
const WAY_MS = 220;
const PICTURE_MS = 15 * 1000;
const HAND = { mouse: 16, finger: 44 };
// So far the picture keeps from its dot, and from the edges.
const BESIDE = 12;
const EDGE = 12;
// Closer to the edge of the Earth nobody sees the dot any more. 1 is the middle.
const FLATTEST = 0.12;
// To the other side of its dot, and to another dot.
const SWAP_MS = 180;
const SLIDE_MS = 320;
// Who presses an arrow again and again loads only the last picture.
const STEP_REST_MS = 220;
// The turn of the globe to the next camera, so much more for a way around half of the Earth, and so much for each time that the globe
// comes about 3 times (e) closer.
const TURN_MS = 700;
const LONG_TURN_MS = 1400;
const CLOSER_MS = 280;
// A window that is not so many times wider than the picture has no room beside the filter.
const NARROW = 2;

const clamp = (value, least, most) => Math.max(least, Math.min(most, value));

// Some sources give the small picture no time, so it counts as a card. Then the full one shows.
async function loadPicture(camera) {
  try {
    return await getRowPicture(camera, AbortSignal.timeout(PICTURE_MS));
  } catch {
    const image = new Image();
    image.src = (await getFullPicture(camera)).address;
    await image.decode();
    return image;
  }
}

// How long the globe turns from its view to another one.
function getTurnMs(from, to) {
  const degrees = Math.hypot(
    to.latitude - from.latitude,
    toHalfTurn(to.longitude - from.longitude),
  );
  const closer = Math.max(0, Math.log((from.distance - 1) / (to.distance - 1)));
  return TURN_MS + LONG_TURN_MS * Math.min(1, degrees / 180) + CLOSER_MS * closer;
}

// openCamera(camera): opens it whole. onKeep(camera): a press or an arrow keeps its small picture now. onClose(): a kept one is gone, and
// nothing took its place.
export function createPeek(globe, { isCalm, openCamera, onKeep, onClose }) {
  const card = document.getElementById("peek");
  const room = card.querySelector("div");
  const [name, , kind] = card.querySelectorAll("span");
  const time = card.querySelector("time");
  const bar = document.getElementById("bar");
  const filter = document.getElementById("yours");
  let camera = null;
  // The one that the mouse rests on, before its picture shows.
  let next = null;
  let isPinned = false;
  let video = null;
  let timer;
  let closeTimer;
  // The size of the card, its spot { left, top }, and the point of its dot, in the window.
  let size = null;
  let spot = null;
  let dot = null;
  // While the globe turns to the next camera: where the picture stands beside its dot at the end.
  let beside = null;
  let slide = null;

  function stopLoading() {
    clearTimeout(timer);
    clearTimeout(closeTimer);
    video?.stop();
    video = null;
  }

  // Without a word to the others: the camera itself opens now.
  function giveWay() {
    stopLoading();
    camera = null;
    next = null;
    beside = null;
    isPinned = false;
    if (document.activeElement === card) {
      globe.canvas.focus();
    }
    card.classList.remove("is-pinned");
    card.hidden = true;
  }

  function close() {
    const wasPinned = isPinned;
    giveWay();
    if (wasPinned) {
      onClose();
    }
  }

  function put(element) {
    element.style.objectPosition = `${(camera.focus ?? 0.5) * 100}% 50%`;
    room.append(element);
    [...room.children].slice(0, -1).forEach((old) => old.remove());
  }

  // The picture first, and the open video over it as soon as it plays.
  async function load(mine) {
    const isMine = () => camera === mine;
    const playsVideo = mine.video !== undefined && !isCalm() && canPlayStreams();
    const stream = playsVideo ? createOpenVideo(mine.video, () => {}) : null;
    video = stream;
    const showPicture = async () => {
      const image = await loadPicture(mine);
      if (isMine() && room.children.length === 0) {
        put(mine.crop === undefined ? image : cutOut(image, mine.crop));
      }
    };
    const showVideo = async () => {
      await stream.started;
      if (isMine()) {
        put(stream.element);
      }
    };
    await Promise.allSettled([
      playsVideo && hasOnlyVideo(mine) ? null : showPicture(),
      playsVideo ? showVideo() : null,
    ]);
    if (isMine() && room.children.length === 0) {
      room.dataset.says = "No picture right now";
    }
  }

  // The part of the window where the dot shows: the globe over the bar.
  function getGlobeRoom() {
    return { left: 0, top: 0, right: globe.size.seat.roomWidth, bottom: bar.offsetTop };
  }

  // The part where the picture may stand. On a phone it leaves the row of the filter free.
  function getRoom() {
    const globeRoom = getGlobeRoom();
    const isNarrow = globeRoom.right - globeRoom.left < size.width * NARROW;
    return isNarrow
      ? { ...globeRoom, top: Math.max(globeRoom.top, filter.offsetTop + filter.offsetHeight) }
      : globeRoom;
  }

  function draw() {
    card.style.translate = `${Math.round(spot.left)}px ${Math.round(spot.top)}px`;
    card.style.transformOrigin = `${dot.x - spot.left}px ${dot.y - spot.top}px`;
  }

  // Beside its dot, and never on it or under the hand.
  function findSpot(hand) {
    const { left, top, right, bottom } = getRoom();
    const toRoom = ({ x, y, ...rest }) => ({ ...rest, x: x - left, y: y - top });
    const inRoom = { width: right - left, height: bottom - top };
    const found = findLabelSpot(size, toRoom(dot), toRoom(hand), inRoom);
    return { left: found.left + left, top: found.top + top };
  }

  const keepInRoom = ({ left: x, top: y }) => {
    const { left, top, right, bottom } = getRoom();
    return {
      left: clamp(x, left + EDGE, right - EDGE - size.width),
      top: clamp(y, top + EDGE, bottom - EDGE - size.height),
    };
  };

  // from: { left, top } in the window, where the picture stood a moment ago.
  function slideFrom({ left, top }, ms) {
    slide?.cancel();
    if (!isCalm()) {
      const from = `translate(${left - spot.left}px, ${top - spot.top}px)`;
      slide = card.animate({ transform: [from, "none"] }, { duration: ms, easing: "ease-out" });
    }
  }

  const coversDot = ({ left, top }) =>
    dot.x > left - BESIDE &&
    dot.x < left + size.width + BESIDE &&
    dot.y > top - BESIDE &&
    dot.y < top + size.height + BESIDE;

  // The globe moved: the picture goes along with its dot, and slides at an edge of the window. Where it would come over the dot, it
  // changes to another side.
  function follow() {
    const before = dot;
    dot = globe.getPoint(camera);
    if (beside !== null) {
      // On its way the dot may still be out of the window.
      spot = keepInRoom({ left: dot.x + beside.left, top: dot.y + beside.top });
      beside = globe.getTarget() === null ? null : beside;
      draw();
      return;
    }
    const seen = getGlobeRoom();
    const isInRoom =
      dot.x > seen.left && dot.x < seen.right && dot.y > seen.top && dot.y < seen.bottom;
    const isBehind = camera.isInSpace
      ? globe.isBehindEarth(camera)
      : globe.getSteepness(camera) < FLATTEST;
    if (!isInRoom || isBehind) {
      close();
      return;
    }
    if (dot.x === before.x && dot.y === before.y) {
      return;
    }
    const old = spot;
    spot = keepInRoom({ left: old.left + dot.x - before.x, top: old.top + dot.y - before.y });
    if (coversDot(spot)) {
      spot = findSpot({ ...dot, reach: BESIDE });
      slideFrom(old, SWAP_MS);
    }
    draw();
  }

  // The time at the camera.
  function updateTime() {
    const text = camera === null ? "" : formatTime(new Date(), camera.zone);
    if (camera !== null && time.textContent !== text) {
      time.textContent = text;
    }
  }

  // The words of a camera, and the room of its picture.
  function write(nextCamera, here) {
    stopLoading();
    camera = nextCamera;
    next = nextCamera;
    room.replaceChildren();
    room.dataset.says = "";
    name.textContent = [nameAlone(camera), camera.spot].filter(Boolean).join(" - ");
    kind.textContent = describeDot(camera, here);
    updateTime();
    card.setAttribute("aria-label", `Open ${name.textContent}. ${kind.textContent}`);
    // Some sources ask that nothing of their picture is cut off.
    card.classList.toggle("is-whole", camera.isWhole === true);
    card.hidden = false;
    size = { width: card.offsetWidth, height: card.offsetHeight };
    hideLabel();
  }

  // Where the picture stands in the window now, or null when none shows.
  const getOldSpot = () => (camera === null ? null : card.getBoundingClientRect());

  function moveFrom(old) {
    draw();
    if (old !== null) {
      slideFrom(old, SLIDE_MS);
    }
  }

  function show(nextCamera, here, hand) {
    const old = getOldSpot();
    write(nextCamera, here);
    beside = null;
    dot = globe.getPoint(camera);
    spot = findSpot(hand);
    moveFrom(old);
    load(camera);
  }

  function keep() {
    isPinned = true;
    card.classList.add("is-pinned");
    onKeep(camera);
  }

  // An arrow led to this camera: the globe turns to it when its dot is not in good view, and the picture goes along. gap: how far the
  // next more important dot is, as in land-around.js.
  function step(nextCamera, here, gap) {
    const old = getOldSpot();
    write(nextCamera, here);
    const way = getWayTo(globe, camera, gap, getGlobeRoom());
    dot = way === null ? globe.getPoint(camera) : globe.getMiddle();
    spot = findSpot({ ...dot, reach: BESIDE });
    if (way !== null) {
      beside = { left: spot.left - dot.x, top: spot.top - dot.y };
      globe.flyTo(way, isCalm() ? 0 : getTurnMs(globe.view, way));
      dot = globe.getPoint(camera);
      spot = keepInRoom({ left: dot.x + beside.left, top: dot.y + beside.top });
    } else {
      beside = null;
    }
    moveFrom(old);
    const mine = camera;
    timer = setTimeout(() => load(mine), STEP_REST_MS);
    keep();
  }

  // The mouse is on this dot. here: all cameras that share it.
  function watch(nextCamera, here, { x, y }) {
    clearTimeout(closeTimer);
    if (isPinned || nextCamera === next) {
      return;
    }
    clearTimeout(timer);
    next = nextCamera;
    timer = setTimeout(() => show(nextCamera, here, { x, y, reach: HAND.mouse }), REST_MS);
  }

  // The mouse left the dot, or the picture.
  function leave() {
    if (isPinned) {
      return;
    }
    clearTimeout(timer);
    if (camera === null) {
      next = null;
    } else {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(close, WAY_MS);
    }
  }

  // A press on a dot: the picture shows and stays, and this gives true. The second press on the same dot is for the camera.
  function press(nextCamera, here, { x, y }, isFinger) {
    if (isPinned && camera === nextCamera) {
      return false;
    }
    if (camera !== nextCamera) {
      show(nextCamera, here, { x, y, reach: isFinger ? HAND.finger : HAND.mouse });
    }
    clearTimeout(closeTimer);
    keep();
    return true;
  }

  // Who is about to open it has the large picture at the press.
  function loadLarge() {
    getSmallPicture(camera).catch(() => {});
    getFullPicture(camera).catch(() => {});
  }

  card.addEventListener("pointerenter", () => {
    clearTimeout(closeTimer);
    loadLarge();
  });
  card.addEventListener("focus", loadLarge);
  card.addEventListener("pointerleave", leave);
  card.addEventListener("click", () => openCamera(camera));
  // The wheel over it is for the globe under it.
  card.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      globe.canvas.dispatchEvent(new WheelEvent("wheel", event));
    },
    { passive: false },
  );
  addEventListener("resize", close);

  globe.onFrame(() => {
    if (camera !== null) {
      follow();
    }
  });

  return {
    watch,
    leave,
    press,
    step,
    close,
    giveWay,
    updateTime,
    // Gives true when there was one to close.
    closeByKey() {
      const isShown = camera !== null;
      close();
      return isShown;
    },
    getCamera: () => camera,
    getPinned: () => (isPinned ? camera : null),
    // The part of the window that it lies on, or null.
    getBox: () =>
      camera === null
        ? null
        : { ...spot, right: spot.left + size.width, bottom: spot.top + size.height },
    // True until the picture is here, and when none came.
    isWaiting: () => room.children.length === 0,
  };
}
