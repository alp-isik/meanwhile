// The walk from camera to camera: which one comes next, and the way back. The places stand on the equator, so many km from the start.
import { expect, test } from "vitest";
import { createCameras } from "../src/cameras/cameras.js";
import { createWalk } from "../src/cameras/walk.js";

const at = (id, km) => ({ id, latitude: 0, longitude: (km * 360) / 40030 });
const [START, WEST, EAST, FAR] = [at("start", 0), at("west", -2), at("east", 3), at("far", 40)];
const toLists = (...lists) => lists.map((all) => ({ cameras: createCameras(all) }));

let lists;

function startAt(camera) {
  const walk = createWalk(() => lists);
  walk.arrive(camera);
  return walk;
}

// Presses an arrow, and gives the address of the camera that shows then, or null.
function press(walk, step) {
  const camera = step === 1 ? walk.findNext() : walk.getBefore();
  if (camera === null) {
    return null;
  }
  walk.ask(camera, step);
  walk.arrive(camera);
  return camera.id;
}
const goRight = (walk) => press(walk, 1);
const goLeft = (walk) => press(walk, -1);

test("the next one is the nearest to the start, not to the camera on the screen, and none comes twice", () => {
  // From "west" on, "beyond" is nearer than "east". But it is farther from the start.
  lists = toLists([START, FAR, at("beyond", -4)], [EAST, WEST]);
  const walk = startAt(START);
  const stops = Array.from({ length: 5 }, () => goRight(walk));
  expect(stops).toEqual(["west", "east", "beyond", "far", null]);
  expect(goLeft(walk)).toBe("beyond");
});

test("cameras on the same spot come first, each one time", () => {
  lists = toLists([EAST, START], [at("same a", 0), at("same b", 0)]);
  const walk = startAt(START);
  expect([goRight(walk), goRight(walk), goRight(walk)]).toEqual(["same a", "same b", "east"]);
});

test("back and forward go along the same trail, and there is no way back from the start", () => {
  lists = toLists([START, WEST, EAST, FAR]);
  const walk = startAt(START);
  expect(goLeft(walk)).toBeNull();
  [1, 2, 3].forEach(() => goRight(walk));
  expect([goLeft(walk), goLeft(walk), goLeft(walk), goLeft(walk)]).toEqual([
    "east",
    "west",
    "start",
    null,
  ]);
  expect([goRight(walk), goRight(walk), goRight(walk)]).toEqual(["west", "east", "far"]);
});

test("a list that comes late does not change the trail, only what lies after it", () => {
  lists = toLists([START, WEST, FAR]);
  const walk = startAt(START);
  goRight(walk);
  goRight(walk);
  goLeft(walk);
  lists = toLists([START, WEST, FAR], [EAST, at("near", 1)]);
  expect([goRight(walk), goRight(walk), goRight(walk)]).toEqual(["far", "near", "east"]);
});

test("left goes back through the cameras that showed, however they came, and right goes forward again", () => {
  lists = toLists([START, WEST, EAST, FAR, at("beside far", 41)]);
  const walk = startAt(START);
  goRight(walk);
  // Asked for, and then somebody opened another one.
  walk.ask(EAST, 1);
  expect(walk.arrive(FAR)).toBe("new");
  expect([goLeft(walk), goLeft(walk), goLeft(walk)]).toEqual(["west", "start", null]);
  expect([goRight(walk), goRight(walk)]).toEqual(["west", "far"]);
  // At the end of the trail the nearest one counts from the camera that came last in another way.
  expect([goRight(walk), goRight(walk), goRight(walk)]).toEqual(["beside far", "east", null]);
});

test("the globe keeps the trail, also when the same camera opens again", () => {
  lists = toLists([START, WEST, EAST, FAR]);
  const walk = startAt(START);
  walk.arrive(null);
  walk.arrive(FAR);
  walk.arrive(null);
  expect(walk.arrive(FAR)).toBe("new");
  expect(goLeft(walk)).toBe("start");
});

test("on the globe left opens the camera that showed last, and the trail goes on from it", () => {
  lists = toLists([START, WEST, EAST, FAR]);
  const walk = createWalk(() => lists);
  expect(walk.getBefore()).toBeNull();
  walk.arrive(START);
  goRight(walk);
  goRight(walk);
  goLeft(walk);
  walk.arrive(null);
  expect(goLeft(walk)).toBe("west");
  expect(walk.arrive({ ...WEST })).toBe("same");
  expect(goRight(walk)).toBe("east");
  walk.arrive(null);
  expect([goLeft(walk), goLeft(walk), goLeft(walk)]).toEqual(["east", "west", "start"]);
});

test("another camera from the middle of the trail takes the place of what came after it", () => {
  lists = toLists([START, WEST, EAST, FAR]);
  const walk = startAt(START);
  goRight(walk);
  goLeft(walk);
  walk.arrive(FAR);
  expect(goLeft(walk)).toBe("start");
  expect(goRight(walk)).toBe("far");
});

test("the button Back of the browser goes back along the trail", () => {
  lists = toLists([START, WEST, EAST, FAR]);
  const walk = startAt(START);
  walk.arrive(EAST);
  walk.arrive(FAR);
  walk.arrive(EAST);
  expect(goRight(walk)).toBe("far");
  expect([goLeft(walk), goLeft(walk)]).toEqual(["east", "start"]);
});

test("only an arrow counts as a step, so nothing loads ahead for who presses random", () => {
  lists = toLists([START, WEST, EAST, FAR]);
  const walk = startAt(START);
  walk.arrive(FAR);
  expect(walk.hasSteps()).toBe(false);
  goLeft(walk);
  expect(walk.hasSteps()).toBe(true);
});

test("the same camera again, such as after a window closed, leaves the walk as it is", () => {
  lists = toLists([START, WEST, EAST]);
  const walk = startAt(START);
  goRight(walk);
  walk.ask(EAST, 1);
  expect(walk.arrive({ ...WEST })).toBe("same");
  expect(walk.getBefore()).toBe(START);
});

test("a walk without lists, or with only its own camera, leads nowhere", () => {
  lists = [];
  expect(startAt(START).findNext()).toBeNull();
  lists = toLists([START], []);
  expect(startAt(START).findNext()).toBeNull();
});
