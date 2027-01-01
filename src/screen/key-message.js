// What a screen reader hears of the globe: the camera or the place that the keys led to. The label shows the same words, but only to the
// eye, and it also follows the mouse.
const message = document.getElementById("key-message");
// Who holds a key hears only where it ends.
const SETTLE_MS = 500;
let timer;

// Words that are not said yet are not true any more.
export const stopMessage = () => clearTimeout(timer);

// The same words again say nothing.
export function sayForKey(words) {
  stopMessage();
  timer = setTimeout(() => {
    if (message.textContent !== words) {
      message.textContent = words;
    }
  }, SETTLE_MS);
}

export function clearMessage() {
  stopMessage();
  message.textContent = "";
}
