// The places of our dots in and around the window, so the names of the street map can stay off them.
import { DEGREES, toSpherePoint } from "../globe/sphere.js";

// Some more than the window, so a short way to the side finds them ready.
const WINDOWS = 1.5;

// lists: { cameras, dots } of each list that shows. Gives a longitude and a latitude for each dot.
export function listDotsAround(globe, lists) {
  const { view, size } = globe;
  const [x, y, z] = toSpherePoint(view.latitude, view.longitude);
  const reach =
    (WINDOWS * Math.max(size.width, size.height) * globe.getDegreesPerPixel() * DEGREES) / 2;
  return lists.flatMap(({ cameras: { all, points }, dots }) => {
    const around = [];
    const { length } = all;
    for (let i = 0; i < length; i++) {
      const isNear =
        Math.abs(points[i * 3] - x) < reach &&
        Math.abs(points[i * 3 + 1] - y) < reach &&
        Math.abs(points[i * 3 + 2] - z) < reach;
      if (isNear && dots.isShown(i)) {
        around.push([all[i].longitude, all[i].latitude]);
      }
    }
    return around;
  });
}
