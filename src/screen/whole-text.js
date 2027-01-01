// A text of the bar that is cut, or that has a longer form, shows whole under the mouse, a finger or the keyboard. It lies over its
// neighbors and stays inside of the bar, so nothing moves. The line of the sources stays as it is, and the rest (.more) shows over it: a
// person may be on the way to one of its links. The look is in whole-text.css (.whole, .is-all).
const bar = document.getElementById("bar");
const words = document.getElementById("words");
const starButton = document.getElementById("star");

const isTouched = matchMedia("(hover: none)");

// To the edges of the bar.
const AIR = 4;

let open = null;

// A wide bar may show the longer form already (the weather).
const isCut = (text) =>
  [text, ...text.children].some(({ scrollWidth, clientWidth }) => scrollWidth > clientWidth);
const hasMore = (text) =>
  text.querySelector(".long:not(:empty)")?.checkVisibility() === false || isCut(text);

function close() {
  open?.classList.remove("is-all", "is-over-all", "is-cut");
  ["--wide", "--move", "--above", "--below", "margin-right"].forEach((name) =>
    open?.style.removeProperty(name),
  );
  open = null;
}

// Where a text of the two lines of words may open: over these lines and over no button. The name ends before the two buttons in its line,
// so a mouse can go from one to the other.
function getRoomOfWords(text) {
  const { left, right, bottom } = words.getBoundingClientRect();
  const isBeforeStar = text.id === "where" && starButton.checkVisibility();
  return {
    first: left,
    end: isBeforeStar ? starButton.getBoundingClientRect().left - AIR : right,
    floor: bottom,
  };
}

// How far something from `start` to `end` has to go, so that it lies between `first` and `last`.
const getMove = (start, end, first, last) => Math.max(first - start, Math.min(0, last - end));

function show(text) {
  if (text === open) {
    return;
  }
  close();
  if (text === null || !hasMore(text)) {
    return;
  }
  open = text;
  const { style } = text;
  const room = bar.getBoundingClientRect();
  const edge = parseFloat(getComputedStyle(bar).paddingLeft);
  const start = room.left + edge;
  const more = text.querySelector(".more");
  // The rest of the sources stands right over their line, where a mouse gets to its links. For a finger it stands over the words, because
  // the round buttons are there.
  const isOverWords = words.contains(text) || (more !== null && isTouched.matches);
  const { first, end, floor } = isOverWords
    ? getRoomOfWords(text)
    : { first: start, end: room.right - edge, floor: room.bottom - AIR };
  const { width } = text.getBoundingClientRect();
  if (isCut(text)) {
    text.classList.add("is-cut");
  }
  text.classList.add("is-all");
  const opened = more ?? text;
  const lowest = more === null || isOverWords ? floor : more.getBoundingClientRect().bottom;
  // Only a text that is too high there goes over the buttons at its left, and when that is too high as well, over the whole bar.
  const from = [first, start].find((edgeOfText) => {
    style.setProperty("--wide", `${end - edgeOfText}px`);
    return opened.getBoundingClientRect().height <= lowest - room.top - AIR;
  });
  const hasRoom = from !== undefined;
  if (!hasRoom) {
    style.removeProperty("--wide");
    text.classList.add("is-over-all");
  }
  const { left, right, top, bottom } = opened.getBoundingClientRect();
  const x = getMove(left, right, from ?? start, hasRoom ? end : room.right - edge);
  const y = getMove(top, bottom, room.top + AIR, lowest);
  style.setProperty("--move", `${x}px ${y}px`);
  style.setProperty("--above", `${top + y - room.top}px`);
  style.setProperty("--below", `${room.bottom - bottom - y}px`);
  if (text.id === "where") {
    // The buttons after the name stay where they are.
    style.marginRight = `${width - (right - left)}px`;
  }
}

export function startWholeTexts() {
  // The words under the mouse, and also those of the open text that lie over its neighbors.
  // A finger on the way to the nearest camera goes there: the longer text would take the link away from under it.
  const hear = ({ target, pointerType }) =>
    show(pointerType === "touch" && target.closest("#note a") ? null : target.closest(".whole"));
  bar.addEventListener("pointerover", hear);
  // The quiet screen closes a text, and the mouse may still rest on it.
  bar.addEventListener("pointermove", hear);
  bar.addEventListener("pointerdown", hear);
  bar.addEventListener("pointerleave", ({ pointerType }) => {
    // A finger that goes up leaves the text open, until it presses somewhere else.
    if (pointerType === "mouse") {
      close();
    }
  });
  addEventListener("pointerdown", ({ target }) => {
    if (!bar.contains(target)) {
      close();
    }
  });
  // Not the focus that a script gives to the title.
  bar.addEventListener("focusin", (event) => {
    if (event.target.tabIndex >= 0 && event.target.matches(":focus-visible")) {
      hear(event);
    }
  });
  bar.addEventListener("focusout", () => {
    if (!open?.matches(":hover")) {
      close();
    }
  });
  return { close };
}
