// A hand looks around in the picture of a camera: a drag moves it, a pinch or a double tap shows it whole and back. The view belongs to
// the camera, so a new picture of it comes in the same place. picture-view.js does the math, camera-view.css draws the line that says
// which part is in view.
import {
  drag,
  getFirstView,
  getFrame,
  getPart,
  getShift,
  pinch,
  settle,
  zoomTo,
} from "./picture-view.js";

const TAP_PIXELS = 10;
const TAP_MS = 300;
// The view glides to its goal: after so many ms about a third of the way is left.
const GLIDE_MS = 130;
const THROW_MS = 80;
// So near its goal it is there.
const NEAR = 0.0005;
const LINE_MS = 1400;
// The first photo with more at its sides moves a little and comes back, once in a visit.
const HINT = { waitMs: 700, ms: 2400, pixels: 56 };
const NOTHING = { x: 0, y: 0 };

// layer: the element over the whole window that hears the hand. line: the thin line, with one child that shows the part. onLook(): a hand
// moves the picture.
export function createLookAround(layer, line, isCalm, onLook) {
  const bar = document.getElementById("bar");
  const finger = matchMedia("(pointer: coarse)");
  const fingers = new Map();
  // { element, content, size, isSoft } of the picture on the screen, or null.
  let picture = null;
  let focus;
  let frame = null;
  let view = null;
  let goal = null;
  // Until a hand moved the picture, it stands at its focus, also when the window turns.
  let isTouched = false;
  // Where the hand left it: a phone on its side may have no room for that, and gets it back upright.
  let place = null;
  let isDrawing = false;
  let lastMs = null;
  let hint = null;
  let hintTimer;
  let isHintDone = false;
  let lineTimer;
  // What the fingers do now: { isPinch, startZoom, pixels: how far they went, startMs, trail: their last moves }.
  let press = null;
  let lastTap = null;

  function draw() {
    const { x, y } = getShift(frame, view, focus);
    picture.content.style.translate = `${x}px ${y}px`;
    picture.content.style.scale = view.zoom;
    picture.element.classList.toggle("is-small", view.zoom < 1 - NEAR);
    const { from, share } = getPart(frame, view);
    line.firstElementChild.style.left = `${from * 100}%`;
    line.firstElementChild.style.width = `${share * 100}%`;
    if (share > 1 - NEAR) {
      line.classList.remove("is-shown");
    }
  }

  function showLine() {
    clearTimeout(lineTimer);
    line.classList.add("is-shown");
    lineTimer = setTimeout(() => line.classList.remove("is-shown"), LINE_MS);
  }

  function step(nowMs) {
    isDrawing = false;
    const ms = Math.min(50, nowMs - (lastMs ?? nowMs));
    lastMs = nowMs;
    if (picture === null) {
      return;
    }
    if (hint !== null) {
      moveHint(nowMs);
    } else if (goal !== null) {
      const share = isCalm() ? 1 : 1 - Math.exp(-ms / GLIDE_MS);
      let isThere = true;
      for (const name of ["zoom", "x", "y"]) {
        const way = goal[name] - view[name];
        isThere &&= Math.abs(way) * (1 - share) < NEAR;
        view = { ...view, [name]: view[name] + way * share };
      }
      if (isThere) {
        view = goal;
        goal = null;
      }
      showLine();
    }
    draw();
    if (goal !== null || hint !== null) {
      requestStep();
    } else {
      lastMs = null;
    }
  }

  function requestStep() {
    if (!isDrawing) {
      isDrawing = true;
      requestAnimationFrame(step);
    }
  }

  function goTo(next) {
    goal = settle(frame, next);
    requestStep();
  }

  function moveHint(nowMs) {
    hint.startMs ??= nowMs;
    const passed = Math.min(1, (nowMs - hint.startMs) / HINT.ms);
    view = { ...view, x: hint.x + hint.way * Math.sin(Math.PI * passed) ** 2 };
    showLine();
    if (passed === 1) {
      hint = null;
    }
  }

  function endHint() {
    clearTimeout(hintTimer);
    hint = null;
  }

  function startHint() {
    if (picture === null || !finger.matches || getPart(frame, view).share > 0.9) {
      return;
    }
    isHintDone = true;
    showLine();
    if (!isCalm()) {
      // To the side with more of the picture.
      const way = (view.x > 0.5 ? -1 : 1) * (HINT.pixels / frame.width);
      hint = { x: view.x, way };
      requestStep();
    }
  }

  function measure() {
    const { clientWidth: width, clientHeight: height } = layer;
    const open = { width, height: height - bar.offsetHeight };
    // For a finger a picture ends over the bar, so nothing of it lies behind.
    const room = finger.matches ? open : { width, height };
    frame = getFrame(picture.size, room, open, picture.isSoft);
  }

  // The window has another size.
  function fit() {
    if (picture === null) {
      return;
    }
    const isWhole = view.zoom === frame.whole;
    measure();
    endHint();
    goal = null;
    view = isTouched
      ? settle(frame, { ...(place ?? view), zoom: isWhole ? frame.whole : view.zoom })
      : getFirstView(frame, focus);
    draw();
  }

  // The fingers as one: their middle from the middle of the room, and how far they are apart.
  function getHand() {
    const all = [...fingers.values()];
    const x = all.reduce((sum, one) => sum + one.x, 0) / all.length;
    const y = all.reduce((sum, one) => sum + one.y, 0) / all.length;
    const apart = all.length < 2 ? 0 : Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y);
    const { width, height } = frame.room;
    return { x: x - width / 2, y: y - height / 2, apart };
  }

  function putDown(event) {
    if (picture === null || event.button > 0 || fingers.size === 2) {
      return;
    }
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    layer.setPointerCapture(event.pointerId);
    endHint();
    goal = null;
    press ??= { isPinch: false, startZoom: view.zoom, pixels: 0, startMs: event.timeStamp };
    press.isPinch ||= fingers.size === 2;
    press.trail = [];
  }

  function move(event) {
    if (!fingers.has(event.pointerId)) {
      // The press that woke the quiet screen comes here only as a move. A pen moves also in the air, with nothing pressed.
      if (event.pointerType === "mouse" || event.buttons === 0) {
        return;
      }
      putDown(event);
    }
    if (press === null || !fingers.has(event.pointerId)) {
      return;
    }
    const before = getHand();
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const hand = getHand();
    const pixels = { x: hand.x - before.x, y: hand.y - before.y };
    press.pixels += Math.hypot(pixels.x, pixels.y);
    if (!press.isPinch && press.pixels < TAP_PIXELS) {
      return;
    }
    isTouched = true;
    isHintDone = true;
    onLook();
    view = drag(frame, view, pixels);
    if (before.apart > 0) {
      view = pinch(frame, view, hand.apart / before.apart, hand);
    }
    // A mouse feels no edge, so its picture just stops there.
    if (event.pointerType === "mouse") {
      view = settle(frame, view);
    }
    const fresh = press.trail.filter(({ ms }) => event.timeStamp - ms < THROW_MS);
    press.trail = [...fresh, { ...pixels, ms: event.timeStamp }];
    showLine();
    requestStep();
  }

  // How far the picture still glides after the hand let go.
  function getThrow(nowMs) {
    const trail = press.trail.filter(({ ms }) => nowMs - ms < THROW_MS);
    if (trail.length < 2) {
      return NOTHING;
    }
    const passedMs = Math.max(1, trail.at(-1).ms - trail[0].ms);
    const sum = (name) => trail.slice(1).reduce((all, one) => all + one[name], 0);
    return { x: (sum("x") / passedMs) * GLIDE_MS, y: (sum("y") / passedMs) * GLIDE_MS };
  }

  function letGo(event) {
    if (!fingers.has(event.pointerId)) {
      return;
    }
    const at = getHand();
    fingers.delete(event.pointerId);
    if (fingers.size > 0) {
      press.trail = [];
      return;
    }
    const { isPinch, startZoom, pixels, startMs } = press;
    const isTap = !isPinch && pixels < TAP_PIXELS && event.timeStamp - startMs < TAP_MS;
    if (isTap && event.type === "pointerup" && event.pointerType !== "mouse") {
      tap({ ...at, ms: event.timeStamp });
    } else if (isPinch && view.zoom < 1) {
      // Between whole and full there is no rest: it goes on where the fingers went.
      goTo(view.zoom < startZoom ? { ...view, zoom: frame.whole } : zoomTo(frame, view, 1, at));
    } else {
      goTo(drag(frame, view, isPinch ? NOTHING : getThrow(event.timeStamp)));
    }
    place = goal;
    press = null;
  }

  function tap(at) {
    const isDouble =
      lastTap !== null &&
      at.ms - lastTap.ms < TAP_MS &&
      Math.hypot(at.x - lastTap.x, at.y - lastTap.y) < 3 * TAP_PIXELS;
    lastTap = isDouble ? null : at;
    if (!isDouble) {
      goTo(view);
      return;
    }
    isTouched = true;
    isHintDone = true;
    const isWhole = view.zoom < 1 - NEAR;
    goTo(isWhole ? zoomTo(frame, view, 1, at) : { ...view, zoom: frame.whole });
  }

  layer.addEventListener("pointerdown", putDown);
  layer.addEventListener("pointermove", move);
  layer.addEventListener("pointerup", letGo);
  layer.addEventListener("pointercancel", letGo);

  return {
    // Another camera: its first picture stands at its focus.
    start(nextFocus) {
      endHint();
      picture = null;
      frame = null;
      view = null;
      goal = null;
      focus = nextFocus;
      isTouched = false;
      place = null;
      fingers.clear();
      press = null;
      line.classList.remove("is-shown");
    },
    // next: { element, content, size, isSoft }, or null for a picture that nobody may move.
    show(next) {
      picture = next;
      if (picture === null) {
        return;
      }
      measure();
      if (!isTouched && hint === null) {
        view = getFirstView(frame, focus);
      } else if (fingers.size === 0 && hint === null) {
        goTo(goal ?? view);
      }
      draw();
      if (!picture.isSoft && !isHintDone) {
        clearTimeout(hintTimer);
        hintTimer = setTimeout(startHint, HINT.waitMs);
      }
    },
    fit,
  };
}
