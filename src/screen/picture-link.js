// The link that lies over a camera picture, exactly as large as it: foto-webcam.eu asks that a click opens the page of the
// camera. No other source has one: all else plays and stays in the app (../../tests/every-dot.test.js).
const link = document.getElementById("picture-link");

// camera: null, or one without a page, takes the link away. size: the width and the height of the picture.
export function showPictureLink(camera, size) {
  const page = camera?.page;
  link.hidden = page === undefined;
  if (page === undefined) {
    link.removeAttribute("href");
    return;
  }
  link.href = page;
  link.ariaLabel = `Open the page of the camera ${camera.name} at ${camera.source.name}, in a new tab`;
  link.style.setProperty("--ratio", size.width / size.height);
}
