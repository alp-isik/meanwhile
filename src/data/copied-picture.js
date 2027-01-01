// The pictures that a job of our own copies next to the page (tools/copy-parks.js), and the file with their times:
// { "parks/43.jpg": "2026-12-27T08:00:02.000Z" }.
const DAY_MS = 24 * 60 * 60 * 1000;

// When the copy was taken, in milliseconds, or null without a picture of the last day: then the camera is down.
export function getCopyTime(times, { fullPicture }, nowMs) {
  const takenAtMs = Date.parse(times[fullPicture]);
  return nowMs - takenAtMs < DAY_MS ? takenAtMs : null;
}
