// The player of feratel: the newest short video of a camera, again and again, with the time it was taken. It shows its own logo and
// buttons, and the links of the owner of the camera.

// It runs and opens a link in a new tab, and may never put another page in the place of ours.
const MAY = "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox";

export function createFeratelPlayer({ name, ownPlayer }, onNews) {
  const element = document.createElement("iframe");
  element.className = "is-feratel";
  element.title = `The newest short video of the camera in ${name}`;
  element.sandbox = MAY;
  element.allow = "autoplay; fullscreen";
  element.referrerPolicy = "strict-origin-when-cross-origin";
  element.src = ownPlayer;
  // The player says nothing to the page. More than that it is here nobody knows.
  element.addEventListener("load", () => onNews("plays"));
  return { element, stop: () => element.remove() };
}
