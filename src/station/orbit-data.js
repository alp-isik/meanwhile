// The orbit of the space station, from station.json next to the page. A daily job makes it (tools/build-orbit.js), so no visitor asks
// anyone else for it.
import { readOrbit } from "./orbit.js";

const ANSWER_MS = 15 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
// An old orbit still shows the right way over the Earth, only not how far along it the station is. After a month, with a push of its
// engines in between, that can be thousands of km.
const OLDEST_MS = 30 * DAY_MS;

// Gives the orbit, or null when nobody knows it.
export async function getOrbit() {
  try {
    const answer = await fetch("station.json", { signal: AbortSignal.timeout(ANSWER_MS) });
    const orbit = answer.ok ? readOrbit(await answer.json()) : null;
    return orbit !== null && Math.abs(Date.now() - orbit.atMs) < OLDEST_MS ? orbit : null;
  } catch {
    return null;
  }
}
