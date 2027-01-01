// The quiet line about the whole Earth: the time that is the same everywhere. Under the mouse it also says which place has the sun
// straight overhead.
import { getSunPoint } from "../globe/sky/sun.js";
import { splitUtc } from "./clock.js";

const SECOND_MS = 1000;

const formatDegrees = (degrees, [positive, negative]) =>
  `${Math.abs(degrees).toFixed(1)}° ${degrees < 0 ? negative : positive}`;

// "23.4° S, 68.2° W"
export function getSunPlace(date) {
  const { latitude, longitude } = getSunPoint(date);
  return `${formatDegrees(latitude, "NS")}, ${formatDegrees(longitude, "EW")}`;
}

export const getSunWords = (date) => `Sun overhead at ${getSunPlace(date)}`;

// It changes only text, so the globe is not drawn for it.
export function startSunLine() {
  const now = new Date();
  const { day, time } = splitUtc(now);
  document.getElementById("utc-day").textContent = day;
  document.getElementById("utc-time").textContent = time;
  document.getElementById("sun-place").textContent = `${getSunWords(now)} \u00b7`;
  // Always at the full second, so no second is left out.
  setTimeout(startSunLine, SECOND_MS - now.getMilliseconds());
}
