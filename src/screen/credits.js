// The line that says who made what is on the screen. The license, the kind and the day of the clouds show over it (whole-text.js).
import { isWindy } from "../windy/windy.js";

const get = (id) => document.getElementById(id);

const KIND_NAMES = { camera: "Picture", clip: "Video" };
const FADE_MS = 260;
// The line waits so long for the day of the clouds, which stands in it.
const WAIT_MS = 3000;

// The line comes with the day of the clouds. When that is late the line comes without it, and the day follows with a short fade.
export function startGlobeCredit() {
  const [line, dayText] = [get("globe-credit"), get("cloud-day")];
  const show = () => line.classList.add("is-ready");
  const timer = setTimeout(show, WAIT_MS);
  // day: "2026-12-24", or "2026-12-24 and 25" for two days. null without clouds.
  return function showCloudDay(day) {
    clearTimeout(timer);
    dayText.textContent = day === null ? "" : ` and clouds of ${day}`;
    // From near nobody sees the clouds, nor their day.
    const isLate = line.classList.contains("is-ready");
    if (isLate && dayText.offsetWidth > 0) {
      dayText.animate({ opacity: [0, 1] }, FADE_MS);
    }
    show();
  };
}

function setLink(element, text, address) {
  element.textContent = text;
  element.href = address;
}

// kind: as in ../cameras/camera-kind.js.
export function showCreditKind(kind) {
  get("picture-kind").textContent = KIND_NAMES[kind] ?? "Live video";
  // The crop of a camera is for its pictures only.
  get("picture-crop").hidden = kind !== "camera";
}

// Names the source of a camera, and says it when the app does not show the whole picture: the license asks for that. The link goes to
// the page of the camera itself when the source asks for that.
export function showCameraCredit(camera) {
  const { source, page, crop } = camera;
  // Windy asks for words of its own.
  get("picture-credit").hidden = isWindy(camera);
  get("windy-picture-credit").hidden = !isWindy(camera);
  // The bar has room for a short name. The full one shows over it when it is another one, or when the bar cuts it.
  setLink(get("picture-source"), source.shortName ?? source.name, page ?? source.link);
  get("source-long").textContent = `${source.name}, `;
  get("source-long").classList.toggle("if-cut", source.shortName === undefined);
  setLink(get("picture-license"), source.license, source.licenseLink);
  get("picture-crop").textContent = crop === undefined ? "" : ", cropped";
}
