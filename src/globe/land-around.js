// From how far a camera shows with its dot apart from the others: with the land around it, and for the walk over the globe.
import { DEGREES } from "./sphere.js";
import { NEAREST } from "./view.js";

// Never higher than this over the ground, in radii of the Earth. Then the window is about 700 km high, as a country.
const LAND_HEIGHT = 0.2;
export const LAND_DISTANCE = 1 + LAND_HEIGHT;
// With so many pixels to the next dot this one has its full size (dots/dot-size.js), and with the other number it just stands alone.
const ROOM_PIXELS = 10;
const LEAST_PIXELS = 5.4;
// A dot closer to the edge of the window has no room for its small picture, and one flatter on the Earth is hard to see. 1 is the middle.
const EDGE_PIXELS = 72;
const FLATTEST = 0.35;

// The distance from which so many pixels lie between a dot and the next one.
function getDistance(globe, gap, pixels) {
  const pixelPerHeight = (globe.getDegreesPerPixel() * DEGREES) / (globe.view.distance - 1);
  return 1 + gap / pixels / pixelPerHeight;
}

// gap: how far the next more important dot is, on a ball of size 1. Never lower than where our own Earth is sharp: among the streets
// nobody sees the land.
export const getLandDistance = (globe, gap) =>
  Math.min(LAND_DISTANCE, Math.max(NEAREST, getDistance(globe, gap, ROOM_PIXELS)));

function isInGoodView(globe, camera, { left, top, right, bottom }) {
  const { x, y } = globe.getPoint(camera);
  return (
    x > left + EDGE_PIXELS &&
    x < right - EDGE_PIXELS &&
    y > top + EDGE_PIXELS &&
    y < bottom - EDGE_PIXELS &&
    globe.getSteepness(camera) > FLATTEST
  );
}

// Where the globe goes to show this camera: { latitude, longitude, distance }, or null when its dot is in good view already. It comes
// closer only for a dot that does not stand alone, and not when no height can part it from the next one.
// room: the part of the window where the globe shows, { left, top, right, bottom }.
export function getWayTo(globe, camera, gap, room) {
  const flight = globe.getTarget();
  const { distance } = flight ?? globe.view;
  const farthest = getDistance(globe, gap, LEAST_PIXELS);
  // Who looks from above the land stays there, and only who is among the streets already goes down to a street.
  const lowest = distance > NEAREST ? NEAREST : globe.getNearest();
  const mustComeCloser = distance > farthest && farthest > lowest;
  if (!mustComeCloser && flight === null && isInGoodView(globe, camera, room)) {
    return null;
  }
  const { latitude, longitude } = camera;
  const nearer = Math.max(lowest, getDistance(globe, gap, ROOM_PIXELS));
  return { latitude, longitude, distance: mustComeCloser ? nearer : distance };
}
