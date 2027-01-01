// Which dots have room, checked with places whose way apart is known.
import { expect, test } from "vitest";
import { createCameras, loadCameras } from "../src/cameras/cameras.js";
import { findCamerasHere } from "../src/cameras/cameras-here.js";
import { ROAD_COUNTRY_NAMES, loadRoads } from "../src/cameras/roads/roads.js";
import { FILMS } from "../src/films/films.js";
import { loadMoreFilms } from "../src/films/more-films.js";
import { DOT_LOOKS } from "../src/globe/dots/camera-dots.js";
import { createCrowd, createSavedDots, getGaps, getWays } from "../src/globe/dots/dot-gaps.js";
import { createDotParts } from "../src/globe/dots/dot-parts.js";
import {
  CHOSEN_RADIUS,
  CHOSEN_RING,
  LARGEST_RADIUS,
  getFullRadius,
  getRadius,
  getRadiusBeside,
  getRoom,
} from "../src/globe/dots/dot-size.js";
import { LIGHT, RING } from "../src/globe/dots/dot-style.js";
import { toPoints, toSpherePoint } from "../src/globe/sphere.js";

const at = (longitude) => ({ latitude: 0, longitude });
// On a ball of size 1, places so many degrees apart are so far from each other in a straight line.
const apart = (degrees) => 2 * Math.sin((degrees * Math.PI) / 360);

test("an important dot keeps its room, and the one beside it waits", () => {
  const gaps = getGaps(toPoints([at(0), at(1), at(40)]), [0, 1, 0]);
  expect(gaps[1]).toBeGreaterThan(2);
  expect(gaps[2]).toBeCloseTo(apart(39), 4);
  expect(gaps[0]).toBeCloseTo(apart(1), 4);
});

test("the dots that show from any height are never closer than the gap", () => {
  const places = Array.from({ length: 60 }, (_, i) => at(i * 1.7));
  const points = toPoints(places);
  const gaps = getGaps(points, new Array(60).fill(0));
  for (const least of [apart(2), apart(5), apart(20)]) {
    const shown = places.filter((_, i) => gaps[i] >= least).map(({ longitude }) => longitude);
    const steps = shown.slice(1).map((longitude, i) => apart(longitude - shown[i]));
    expect(shown.length).toBeGreaterThan(1);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(least - 0.0001);
  }
});

test("the ring of a saved camera stays inside of the light of its dot", () => {
  // One pixel is almost half of the radius of the smallest dot, and the ring is so wide to each side.
  expect(RING + 0.5).toBeLessThan(LIGHT);
});

test("two cameras at the same place: one of them has a dot", () => {
  const gaps = getGaps(toPoints([at(10), at(10)]), [0, 0]);
  expect([...gaps].sort()).toEqual([0, 9]);
});

// The nearest dot as the ways to every one of them say it.
const findLeastWay = (point, others) =>
  Math.min(...others.map((other) => Math.hypot(...point.map((value, i) => value - other[i]))));

test("a dot finds the nearest one of a crowd, near or far, over the date line and at the poles", () => {
  // Many around both poles and the date line, side by side in a town, and one alone in the sea. More than the few that are looked at one
  // by one.
  const near = (latitude, longitude, step) =>
    Array.from({ length: 143 }, (_, i) => ({
      latitude: latitude + ((i * 7) % 11) * step,
      longitude: longitude + ((i * 5) % 13) * step,
    }));
  const crowd = [
    ...near(88.5, 100, 0.13),
    ...near(-89.9, -20, 0.2),
    ...near(-17, 179.4, 0.1),
    ...near(-17, -180, 0.1),
    ...near(59.9, 10.7, 0.004),
    { latitude: 0, longitude: -30 },
  ];
  const asked = [
    ...[90, 89.7, -90, -88].flatMap((latitude) =>
      [-170, 0, 95].map((longitude) => ({ latitude, longitude })),
    ),
    ...[179.95, -179.95, 178, -177].map((longitude) => ({ latitude: -16.5, longitude })),
    ...[10.69, 10.72, 11.5, 14].map((longitude) => ({ latitude: 59.91, longitude })),
    ...[-29, -31.79, -31.8, -40, 100].map(at),
  ];
  expect(crowd.length).toBeGreaterThan(500);
  const points = toPoints(asked);
  const others = crowd.map(({ latitude, longitude }) => toSpherePoint(latitude, longitude));
  asked.forEach(({ latitude, longitude }, i) => {
    const [gap] = getGaps(
      points.subarray(i * 3, i * 3 + 3),
      [0],
      createCrowd(toPoints(crowd)).now(),
    );
    expect(gap).toBeCloseTo(findLeastWay(toSpherePoint(latitude, longitude), others), 6);
  });
});

// The rule with no short way: of the most important dots that wait, the one with the most room is next, and all others give way to it.
function findGapsSlowly(points, ranks, inFront) {
  const waiting = new Set(ranks.keys());
  const pointOf = (i) => points.subarray(i * 3, i * 3 + 3);
  const squares = Float32Array.from(ranks, (_, i) => inFront(...pointOf(i)));
  while (waiting.size > 0) {
    const [next] = [...waiting].sort((a, b) => ranks[b] - ranks[a] || squares[b] - squares[a]);
    waiting.delete(next);
    const [x, y, z] = pointOf(next);
    for (const i of waiting) {
      const [otherX, otherY, otherZ] = pointOf(i);
      const away = (otherX - x) ** 2 + (otherY - y) ** 2 + (otherZ - z) ** 2;
      squares[i] = Math.min(squares[i], away);
    }
  }
  return squares.map(Math.sqrt);
}

test("the short way to the room of each dot gives the same as the long one", () => {
  // Towns with many dots, some of them on the same point, and dots all over the world. A few of each rank.
  const places = Array.from({ length: 400 }, (_, i) =>
    i % 2 === 0
      ? { latitude: 59 + (i % 7) * 0.01, longitude: 10 + (i % 26) * 0.02 }
      : { latitude: ((i * 37) % 179) - 89, longitude: ((i * 101) % 360) - 180 },
  );
  const points = toPoints(places);
  const ranks = places.map((_, i) => (i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0));
  const inFront = createCrowd(toPoints([at(3), { latitude: 59, longitude: 10.1 }])).now();
  expect(getGaps(points, ranks, inFront)).toEqual(findGapsSlowly(points, ranks, inFront));
});

test("dots that come later take no room from the ones that are here", () => {
  const crowd = createCrowd(toPoints([at(5)]));
  const early = crowd.now();
  crowd.add(toPoints([at(1), at(30)]));
  const points = toPoints([at(0)]);
  expect(getGaps(points, [0], early)[0]).toBeCloseTo(apart(5), 6);
  expect(getGaps(points, [0], crowd.now())[0]).toBeCloseTo(apart(1), 6);
});

// All real lists, in the order of the app. Loaded once for all tests.
const REAL_LISTS = [
  [...FILMS, ...(await loadCameras()).all],
  ...(await Promise.all([loadMoreFilms(), ...ROAD_COUNTRY_NAMES.map(loadRoads)])),
].map((all) => createCameras(all));

// Each dot of the real lists with its gaps and the cameras that share it, one list after the other as in the app. savedStep: every so
// many is saved.
function getRealDots(savedStep) {
  const looks = [DOT_LOOKS.best, DOT_LOOKS.film, ...ROAD_COUNTRY_NAMES.map(() => DOT_LOOKS.road)];
  const isSaved = (i) => i % savedStep === savedStep - 1;
  const savedDots = createSavedDots(
    REAL_LISTS.flatMap(({ all }) => all.filter((_, i) => isSaved(i))),
  );
  const crowd = createCrowd();
  const seen = [];
  const dots = REAL_LISTS.flatMap((cameras, list) => {
    const { all, points } = cameras;
    const ranks = all.map(({ isGood }, i) => (isGood ? 1 : 0) + (isSaved(i) ? 2 : 0));
    const unsaved = getGaps(points, ranks, crowd.now());
    const gaps = all.map((camera, i) => (isSaved(i) ? savedDots.getGap(camera) : unsaved[i]));
    const ways = getWays(points, savedDots.points);
    crowd.add(points);
    seen.push({ cameras, dots: { getGap: (index) => Math.min(gaps[index], ways[index]) } });
    return all.map((camera, i) => ({
      camera,
      point: points.subarray(i * 3, i * 3 + 3),
      full: getFullRadius(looks[list].size, camera.isGood),
      gap: gaps[i],
      ringGap: isSaved(i) ? gaps[i] : ways[i],
      isSaved: isSaved(i),
    }));
  });
  return { dots, seen };
}

// Dots so many pixels apart never touch.
const NEAR_PIXELS = 14;

// Asked for each pair of dots, so it makes no list on the way: that took half of the test.
const getWay = ({ point: a }, { point: b }) =>
  Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

// How long one pixel is on the ground, for a window of 900 pixels: from the whole Earth to very near.
const PIXELS = [4.6, 3, 1.55, 1.2, 1.03].map((distance) => ((distance - 1) * 0.536) / 900);

// findCamerasHere() looks at every camera of the lists, for each one that it is asked. So it gets only the cameras near that one: the
// lists cut into squares, seen from the side of the Earth, each with some room over its edge.
const SQUARE = 0.02;
const EDGE = 0.001;
const toSquare = (value) => Math.floor(value / SQUARE);
function createSquares(seen) {
  const squares = new Map();
  const put = (name, list, index) => {
    if (!squares.has(name)) {
      squares.set(name, new Map());
    }
    const lists = squares.get(name);
    if (!lists.has(list)) {
      lists.set(list, []);
    }
    lists.get(list).push(index);
  };
  seen.forEach(({ cameras: { all, points } }, list) =>
    all.forEach((_, i) => {
      const [x, y] = [points[i * 3], points[i * 3 + 1]];
      for (let column = toSquare(x - EDGE); column <= toSquare(x + EDGE); column++) {
        for (let row = toSquare(y - EDGE); row <= toSquare(y + EDGE); row++) {
          put(`${column} ${row}`, list, i);
        }
      }
    }),
  );
  const cut = ([list, there]) => {
    const { cameras, dots } = seen[list];
    return {
      cameras: {
        all: there.map((i) => cameras.all[i]),
        points: there.flatMap((i) => [...cameras.points.subarray(i * 3, i * 3 + 3)]),
      },
      dots: { getGap: (index) => dots.getGap(there[index]) },
    };
  };
  // Only the squares that someone asks for are cut.
  const ready = new Map();
  return ([x, y]) => {
    const name = `${toSquare(x)} ${toSquare(y)}`;
    if (!ready.has(name)) {
      ready.set(name, [...squares.get(name)].map(cut));
    }
    return ready.get(name);
  };
}

test.each([
  ["nobody saved a camera", Infinity],
  ["some are saved", 61],
])("no two dots touch, at five heights, with all the real cameras: %s", (_, savedStep) => {
  const { dots, seen } = getRealDots(savedStep);
  expect(dots.length).toBeGreaterThan(7000);
  let withDot;
  const counts = PIXELS.map((pixel) => {
    const shown = dots
      .flatMap(({ camera, point, full, gap, ringGap, isSaved }) => {
        const radius = getRadius(getRoom(gap / pixel, ringGap / pixel), full);
        const [x, y, z] = point;
        return radius > 0 ? [{ camera, point, isSaved, x, y, z, radius }] : [];
      })
      .toSorted((a, b) => a.y - b.y);
    const near = NEAR_PIXELS * pixel;
    const outer = (dot) => dot.radius * (dot.isSaved ? RING : 1);
    let least = Infinity;
    shown.forEach((a, i) => {
      // They stand in the order of their latitude, so only the next ones can be near, and most of these are far to the side.
      for (let k = i + 1; k < shown.length && shown[k].y - a.y < near; k++) {
        const b = shown[k];
        if (Math.abs(a.x - b.x) > near || Math.abs(a.z - b.z) > near) {
          continue;
        }
        const [large, small] = a.isSaved ? [a, b] : [b, a];
        const free = getWay(a, b) / pixel - outer(large) - small.radius;
        least = Math.min(least, free);
      }
    });
    expect(least).toBeGreaterThan(0.4);
    withDot = new Set(shown.map(({ camera }) => camera));
    return shown.length;
  });
  // Nearer, more of them show. In the end almost every camera has a dot of its own, or shares one that shows with others of its spot.
  expect(counts).toEqual([...counts].sort((a, b) => a - b));
  const getSquare = createSquares(seen);
  const reached = dots.filter(
    ({ camera, point }) =>
      withDot.has(camera) ||
      findCamerasHere(getSquare(point), camera).some((one) => withDot.has(one)),
  );
  // The squares change nothing: the whole lists give the same.
  for (const { camera, point } of dots.filter((_, i) => i % 997 === 0)) {
    expect(findCamerasHere(getSquare(point), camera)).toEqual(findCamerasHere(seen, camera));
  }
  expect(reached.length).toBeGreaterThan(dots.length * 0.98);
});

test("a dot only grows on the way in, from a fine point to its full size", () => {
  const full = getFullRadius(1, true);
  const sizes = [4, 4.5, 6, 8, 12, 40].map((room) => getRadius(room, full));
  expect(sizes[0]).toBe(0);
  expect(sizes[1]).toBeGreaterThan(1);
  expect(sizes[1]).toBeLessThan(1.3);
  expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
  expect(sizes.at(-1)).toBe(LARGEST_RADIUS);
});

test("the dots beside the chosen one stay out of its ring", () => {
  expect(CHOSEN_RING).toBeGreaterThan(CHOSEN_RADIUS + 1);
  for (let away = 0; away < 30; away += 0.5) {
    const radius = getRadiusBeside(LARGEST_RADIUS, away);
    expect(radius === 0 || radius + CHOSEN_RING < away - 1).toBe(true);
  }
  expect(getRadiusBeside(LARGEST_RADIUS, 30)).toBe(LARGEST_RADIUS);
});

test("a list that comes in parts is one list of dots, and each part gives way to all before it", () => {
  const ways = [];
  const hear = ({ points }, inFront) => ways.push(Math.sqrt(inFront(...points)));
  const dots = createDotParts(toPoints([at(0)]), (cameras, inFront) => {
    hear(cameras, inFront);
    return { add: hear, isShown: (index) => index === 3 };
  });
  dots.add(createCameras([at(1), at(2)]));
  dots.add(createCameras([at(5), at(4)]));
  expect(ways[0]).toBeCloseTo(apart(1), 4);
  expect(ways[1]).toBeCloseTo(apart(3), 4);
  expect(dots.isShown(3)).toBe(true);
});
