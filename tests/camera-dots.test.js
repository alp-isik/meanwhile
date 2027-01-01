// The dots of cameras that stand side by side, from the nearest height. Only the globe around them is a stand-in.
import { expect, test } from "vitest";
import { createCameras } from "../src/cameras/cameras.js";
import { DOT_LOOKS, createCameraDots } from "../src/globe/dots/camera-dots.js";
import { createCrowd, createSavedDots } from "../src/globe/dots/dot-gaps.js";
import { DEGREES, EARTH_KM } from "../src/globe/sphere.js";
import { NEAREST } from "../src/globe/view.js";

// So much of the ground lies under one pixel in a window of 800 pixels, as near as anyone can go.
const NEAREST_PIXEL = ((NEAREST - 1) * 0.536) / 800;
const globe = {
  view: { distance: NEAREST },
  getDegreesPerPixel: () => NEAREST_PIXEL / DEGREES,
  scene: { add() {} },
  onFrame() {},
  requestDraw() {},
};

const COLORS = { dotColor: "#fff", openedColor: "#f0f", isOpened: () => false };

// One list for each camera, the most important first.
function addDots(...cameras) {
  const crowd = createCrowd();
  const lists = cameras.map((camera) => {
    const list = createCameras([camera]);
    const options = { ...COLORS, sun: null, look: DOT_LOOKS.road, inFront: crowd.now() };
    const dots = createCameraDots(globe, list, options);
    crowd.add(list.points);
    return dots;
  });
  return {
    save: (...saved) =>
      lists.forEach((dots) =>
        dots.showSaved(
          saved.map(({ id }) => id),
          createSavedDots(saved),
        ),
      ),
    getShown: () => cameras.filter((_, i) => lists[i].isShown(0)),
    getGaps: () => lists.map((dots) => dots.getGap(0) * EARTH_KM),
  };
}

// 111 m from each other, less than the room of a dot.
const best = { id: "best", latitude: 60, longitude: 10, isGood: true };
const road = { id: "road", latitude: 60.001, longitude: 10 };

test("a saved road camera takes over the dot that it shared with a chosen one, and gives it back", () => {
  const dots = addDots(best, road);
  dots.save();
  expect(dots.getShown()).toEqual([best]);
  dots.save(road);
  expect(dots.getShown()).toEqual([road]);
  // Less than the room of a dot (cameras-here.js), so the chosen one belongs to the dot of the saved one.
  expect(dots.getGaps()[0]).toBeLessThan(0.55);
  dots.save();
  expect(dots.getShown()).toEqual([best]);
});

test("of two saved ones side by side, or on the same point, one keeps the dot", () => {
  const dots = addDots(best, road);
  dots.save(best, road);
  expect(dots.getShown()).toHaveLength(1);
  const twin = { ...road, id: "twin" };
  const twins = addDots(best, road, twin);
  twins.save(twin, road);
  expect(twins.getShown()).toHaveLength(1);
  expect(twins.getShown()).not.toContain(best);
});

test("dots that come later join the same drawing, and change nothing about the ones that are here", () => {
  const drawn = [];
  const scene = { add: (mesh) => drawn.push(mesh) };
  const options = { ...COLORS, sun: null, look: DOT_LOOKS.road };
  const crowd = createCrowd();
  const first = createCameras([best]);
  const dots = createCameraDots({ ...globe, scene }, first, { ...options, inFront: crowd.now() });
  crowd.add(first.points);
  const far = { id: "far", latitude: 10, longitude: 10 };
  dots.add(createCameras([road, far]), crowd.now());
  expect(drawn).toHaveLength(1);
  expect(drawn[0].geometry.instanceCount).toBe(3);
  expect([0, 1, 2].map(dots.isShown)).toEqual([true, false, true]);
  dots.showSaved([road.id], createSavedDots([road]));
  expect([0, 1, 2].map(dots.isShown)).toEqual([false, true, true]);
  dots.showSaved([], createSavedDots([]));
  expect([0, 1, 2].map(dots.isShown)).toEqual([true, false, true]);
});

test("a list without a camera draws nothing", () => {
  const drawn = [];
  const scene = { add: (mesh) => drawn.push(mesh) };
  const options = { ...COLORS, sun: null, look: DOT_LOOKS.best };
  createCameraDots({ ...globe, scene }, createCameras([]), options);
  expect(drawn[0].geometry.instanceCount).toBe(0);
});

test("a camera that was opened gets the other color, alone, and also when its dot comes later", () => {
  const drawn = [];
  const scene = { add: (mesh) => drawn.push(mesh) };
  const opened = new Set(["far"]);
  const options = { ...COLORS, isOpened: (id) => opened.has(id), sun: null, look: DOT_LOOKS.road };
  const dots = createCameraDots({ ...globe, scene }, createCameras([best, road]), options);
  const attribute = () => drawn[0].geometry.getAttribute("opened");
  const getOpened = () => [...attribute().array.slice(0, drawn[0].geometry.instanceCount)];
  expect(getOpened()).toEqual([0, 0]);
  dots.add(createCameras([{ id: "far", latitude: 10, longitude: 10 }]), createCrowd().now());
  expect(getOpened()).toEqual([0, 0, 1]);
  attribute().clearUpdateRanges();
  opened.add("road");
  dots.updateOpened(["road", "in-another-list"]);
  expect(getOpened()).toEqual([0, 1, 1]);
  // Only this one number goes to the graphics card.
  expect(attribute().updateRanges).toEqual([{ start: 1, count: 1 }]);
  opened.clear();
  dots.updateOpened(["road", "far"]);
  expect(getOpened()).toEqual([0, 0, 0]);
});
