// The share button in an open camera. A phone opens its own share window. A computer copies the address of the camera, and says so for a
// moment. When that fails, the address shows in a line, so that a person can copy it by hand.
const TELL_MS = 2500;
const COPIED = "Link copied";

const button = document.getElementById("share");
const byHand = document.getElementById("share-by-hand");
const line = document.getElementById("share-link");
const touch = matchMedia("(pointer: coarse)");

// Only the page and the camera: nothing else that stands in the address goes along.
const getLink = ({ id }) => `${location.origin}${location.pathname}#${id}`;

// A browser can say no, and on a page without https there is no clipboard at all.
async function tryToCopy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// getCamera: gives the camera on the screen, or null. moment: from createMoment(), says that the link is copied.
export function createShare(getCamera, moment) {
  let timer;

  function clear() {
    clearTimeout(timer);
    moment.forget(COPIED);
    button.classList.remove("is-done");
    byHand.hidden = true;
  }

  function sayCopied() {
    moment.tell(COPIED, { ms: TELL_MS });
    button.classList.add("is-done");
    timer = setTimeout(clear, TELL_MS);
  }

  function showLine(link) {
    line.value = link;
    byHand.hidden = false;
    line.focus();
    line.select();
  }

  async function copy(camera) {
    const link = getLink(camera);
    const isCopied = await tryToCopy(link);
    // The visitor may be at another camera by now.
    if (getCamera() !== camera) {
      return;
    }
    clear();
    if (isCopied) {
      sayCopied();
    } else {
      showLine(link);
    }
  }

  async function share() {
    const camera = getCamera();
    if (camera === null) {
      return;
    }
    clear();
    if (!touch.matches || navigator.share === undefined) {
      await copy(camera);
      return;
    }
    // Some apps take only the title, others only the text.
    const name = document.title;
    try {
      await navigator.share({ title: name, text: name, url: getLink(camera) });
    } catch (error) {
      // Who closes the share window wants nothing more, and a second quick tap finds it open already.
      if (error.name !== "AbortError" && error.name !== "InvalidStateError") {
        await copy(camera);
      }
    }
  }

  button.addEventListener("click", share);
  line.addEventListener("blur", () => {
    // Another window in front takes no focus away from the line.
    if (document.activeElement !== line) {
      clear();
    }
  });
  line.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      // It closes only the line, and not the camera.
      event.stopPropagation();
      clear();
      button.focus();
    }
  });
  return { clear };
}
