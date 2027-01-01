// The keyboard of a phone lies over the lower part of the page, where the search stands, and the page does not hear of it: only
// visualViewport does. While it is open, the search stands over it: search.css reads --under, the pixels at the lower edge that nobody
// sees, and --seen, the height of the rest.

// The bars of a browser that come and go are lower than this, and every keyboard is higher.
const LEAST_KEYBOARD = 120;

// box: the search. isOpen(): true while it has the focus.
export function followKeyboard(box, isOpen) {
  const view = globalThis.visualViewport;
  if (view === undefined || view === null) {
    return () => {};
  }
  function update() {
    const under = document.documentElement.clientHeight - view.offsetTop - view.height;
    // Two fingers that zoom in make the view smaller too.
    const isOver = isOpen() && view.scale < 1.05 && under > LEAST_KEYBOARD;
    box.classList.toggle("is-over-keyboard", isOver);
    if (isOver) {
      box.style.setProperty("--under", `${Math.round(under)}px`);
      box.style.setProperty("--seen", `${Math.round(view.height)}px`);
    }
  }
  view.addEventListener("resize", update);
  view.addEventListener("scroll", update);
  return update;
}
