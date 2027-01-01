// Opens the small box of a button (.tip in tips.css) for a mouse that rests on it and for the focus of the keyboard, never for a finger.
// Only one is open at a time. Escape and a press close it until the mouse or the focus comes back.
const WAIT_MS = 150;
// From one button to the next the box comes at once.
const NEIGHBOR_MS = 300;
const GAP = 7;
// To the edges of the window.
const AIR = 8;
const LEAST_AIR = 2;

const words = document.getElementById("words");

const findButton = (target) => target?.closest("button, a, search") ?? null;
const findTip = (button) => button?.querySelector(":scope > .tip") ?? null;

// Over its button. Under it at the top of the window, and where it would hide the words of the bar.
function place(tip, button) {
  const { left, width, top, bottom } = button.getBoundingClientRect();
  const { offsetWidth, offsetHeight } = tip;
  const middle = left + width / 2;
  const over = top - GAP - offsetHeight;
  const line = words.getBoundingClientRect();
  const isOnWords = !words.contains(button) && over < line.bottom && top - GAP > line.top;
  const isBelow = over < AIR || isOnWords;
  const lastLeft = innerWidth - AIR - offsetWidth;
  // On a small window the room under the buttons is a bit shorter than the box.
  const under = Math.min(bottom + GAP, innerHeight - LEAST_AIR - offsetHeight);
  const start = Math.max(AIR, Math.min(middle - offsetWidth / 2, lastLeft));
  tip.classList.toggle("is-below", isBelow);
  tip.style.setProperty("--left", `${start}px`);
  tip.style.setProperty("--top", `${isBelow ? under : over}px`);
  tip.style.setProperty("--origin", `${middle - start}px`);
}

export function startTips() {
  let open = null;
  let underMouse = null;
  let closedAtMs = -Infinity;
  let waiting;
  // Its words may change while it is open: another camera is the next one, or a key saves this one.
  const sizes = new ResizeObserver(() => open !== null && place(open, open.parentElement));

  function close() {
    clearTimeout(waiting);
    if (open !== null) {
      sizes.disconnect();
      open.classList.remove("is-open");
      open = null;
      closedAtMs = performance.now();
    }
  }

  function show(button) {
    close();
    open = findTip(button);
    if (open !== null) {
      place(open, button);
      open.classList.add("is-open");
      sizes.observe(open);
    }
  }

  document.addEventListener("pointerover", ({ target, pointerType }) => {
    const button = pointerType === "touch" ? null : findButton(target);
    if (button === underMouse) {
      return;
    }
    underMouse = button;
    close();
    if (findTip(button) !== null) {
      const isNeighbor = performance.now() - closedAtMs < NEIGHBOR_MS;
      waiting = setTimeout(() => show(button), isNeighbor ? 0 : WAIT_MS);
    }
  });
  document.documentElement.addEventListener("pointerleave", () => {
    underMouse = null;
    close();
  });
  document.addEventListener("focusin", ({ target }) => {
    if (target.matches(":focus-visible")) {
      show(findButton(target));
    }
  });
  document.addEventListener("focusout", close);
  // On the window, before a part that keeps the event for itself.
  const listen = (type, hear) => addEventListener(type, hear, { capture: true });
  listen("pointerdown", close);
  listen("click", close);
  listen("resize", close);
  listen("keydown", ({ key }) => key === "Escape" && close());
}
