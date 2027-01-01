// Closes what a button opened when someone presses beside it, or when the keyboard goes on to something else.
// box: holds the button and what it opens. close(): does nothing when it is closed already.
export function closeOutside(box, close) {
  // null: the focus left the page, or it is on nothing.
  box.addEventListener("focusout", ({ relatedTarget }) => {
    if (relatedTarget !== null && !box.contains(relatedTarget)) {
      close();
    }
  });
  addEventListener("pointerdown", ({ target }) => {
    if (!box.contains(target)) {
      close();
    }
  });
}
