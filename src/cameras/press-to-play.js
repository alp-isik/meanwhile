// A video that waits for a press (open-video.js) plays on after one on its picture or on the words about it, and after Enter or the
// space bar.
const PLAY_KEYS = ["Enter", " "];
// What does something else with these keys.
const HAS_OWN_KEYS = "a, button, input, #about";
// A hand that went further looked around in the picture.
const PRESS_PIXELS = 10;

// playOn(): does nothing while no video waits.
export function hearPressToPlay(playOn) {
  const picture = document.getElementById("camera");
  let start = null;

  picture.addEventListener("pointerdown", ({ clientX, clientY }) => {
    start = { x: clientX, y: clientY };
  });
  picture.addEventListener("click", ({ clientX, clientY }) => {
    if (start !== null && Math.hypot(clientX - start.x, clientY - start.y) < PRESS_PIXELS) {
      playOn();
    }
  });
  document.getElementById("note").addEventListener("click", playOn);
  addEventListener("keydown", ({ key, repeat, target }) => {
    if (PLAY_KEYS.includes(key) && !repeat && !target.closest(HAS_OWN_KEYS)) {
      playOn();
    }
  });
}
