// The slow tour: from one good camera to the next. It runs only after its button, and the same button stops it. While it runs, the
// button fills until the next place comes, and the bar counts the time down.
const STEP_MS = 1000;
// How long the bar says at the start what the tour does.
const ABOUT_MS = 6000;

// "1:05"
function toClock(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// moment: from createMoment(), says at each start what happens. Of the bar: stopped tells a screen reader the end, next holds the words about the next place,
// and left in it the time until then. about: the words of the message.
// onChange(): it started or stopped. goToNext: goes to the next camera. getPlace(): the camera on the screen, or null while it loads.
// getStayMs: how long the tour stays there.
// play(goTo, words) starts a tour that chooses its cameras in another way. words: what the bar says then, or none for the usual ones.
export function createTour(
  button,
  { moment, stopped, next, left, about, onChange, goToNext, getPlace, getStayMs },
) {
  const label = button.querySelector(".tip span");
  let timer = null;
  let saidWords = about;
  let cameAtMs = 0;
  // The camera that the tour leaves, as long as it still shows.
  let leaving = null;
  let goOn = goToNext;

  function show(isOn) {
    button.classList.toggle("is-on", isOn);
    const name = isOn ? "Stop tour" : "Tour of the world";
    label.textContent = name;
    button.setAttribute("aria-label", name);
  }

  function showTimeLeft() {
    const place = getPlace();
    const isAtPlace = timer !== null && place !== null && place !== leaving;
    const stayMs = getStayMs();
    const leftMs = stayMs - (performance.now() - cameAtMs);
    next.hidden = !isAtPlace;
    left.textContent = isAtPlace ? toClock(leftMs) : "";
    button.style.setProperty("--tour-done", `${isAtPlace ? 100 * (1 - leftMs / stayMs) : 0}%`);
  }

  function stop() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
      show(false);
      showTimeLeft();
      moment.forget(saidWords);
      stopped.textContent = "The tour has stopped.";
      onChange();
    }
  }

  // Another camera came in another way than by the tour: it has its whole time too.
  function beginStay() {
    cameAtMs = performance.now();
    leaving = null;
  }

  // Also for a camera that shows nothing.
  function skip() {
    beginStay();
    leaving = getPlace();
    goOn();
  }

  function step() {
    // Who made a film as large as the screen stays with it. The next place would close that.
    if (document.fullscreenElement) {
      beginStay();
    }
    if (!document.hidden && performance.now() - cameAtMs >= getStayMs()) {
      skip();
    }
    showTimeLeft();
  }

  function play(goTo, words = about) {
    stop();
    goOn = goTo;
    timer = setInterval(step, STEP_MS);
    show(true);
    stopped.textContent = "";
    saidWords = words;
    moment.tell(words, { ms: ABOUT_MS });
    onChange();
    skip();
  }

  button.addEventListener("click", () => (timer === null ? play(goToNext) : stop()));
  return {
    play,
    skip,
    beginStay,
    stop,
    isOn: () => timer !== null,
    // If it runs with this choice of cameras.
    isPlaying: (goTo) => timer !== null && goOn === goTo,
  };
}
