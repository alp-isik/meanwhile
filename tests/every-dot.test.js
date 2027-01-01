// Every camera of every list: a press on its dot opens exactly this camera, and its address leads back to it. Where it has no dot of its
// own, the press opens a dot beside it. The lists and the dots are the real ones, from the nearest height. Only the globe around them is a stand-in.
import { beforeAll, expect, test, vi } from "vitest";
import { createCameraLists } from "../src/cameras/camera-lists.js";
import { hasOnlyVideo } from "../src/cameras/camera-kind.js";
import { createCameras } from "../src/cameras/cameras.js";
import { isFilm } from "../src/films/films.js";
import { DOT_LOOKS, createCameraDots } from "../src/globe/dots/camera-dots.js";
import { DEGREES } from "../src/globe/sphere.js";
import { NEAREST } from "../src/globe/view.js";
import { createPointing } from "../src/screen/pointing.js";

vi.mock("../src/take-breath.js", () => ({ takeBreath: async () => {}, takeRest: async () => {} }));
vi.mock("../src/cameras/down.js", () => ({
  askForDown: () => async () => ({ hidden: new Set() }),
  countWithoutDown: (counts) => counts,
}));
vi.mock("../src/screen/words.js", () => ({ showGlobeWords() {}, showNote() {} }));
vi.mock("../src/screen/place-label.js", () => ({ hideLabel() {}, showDotLabel() {} }));
vi.mock("../src/screen/key-message.js", () => ({ clearMessage() {}, stopMessage() {} }));

// So much of the ground lies under one pixel in a window of 1080 pixels.
const NEAREST_PIXEL = ((NEAREST - 1) * 0.536) / 1080;
// The lists are cut into squares of so many degrees, each with a belt around it, or each press would look at all cameras.
const SQUARE = 2;
const BELT = 0.5;

const globe = {
  canvas: { classList: { toggle() {}, remove() {} } },
  view: { distance: NEAREST },
  scene: { add() {} },
  onFrame() {},
  requestDraw() {},
  flyTo() {},
  getDegreesPerPixel: () => NEAREST_PIXEL / DEGREES,
  getSteepness: () => 1,
  pick: () => parts.place,
};
const parts = { place: null, opened: null, near: [] };
let lists;

beforeAll(async () => {
  lists = createCameraLists({
    windy: null,
    createDots: (cameras, look, inFront) =>
      createCameraDots(globe, cameras, {
        dotColor: "#fff",
        openedColor: "#f0f",
        isOpened: () => false,
        sun: null,
        look: DOT_LOOKS[look],
        inFront,
      }),
    onDots() {},
    onList() {},
  });
  vi.stubGlobal("addEventListener", () => {});
  vi.stubGlobal("removeEventListener", () => {});
  await lists.start();
  lists.showKind("all");
  await lists.loadAll();
}, 120_000);

const getLists = () => [lists.shown, ...lists.shown.more];
const getAll = () => getLists().flatMap(({ cameras }) => cameras.all);

// The cameras of each list in one square and the belt around it, with their own dots.
function cutOut(list, isInside) {
  const indexes = [];
  list.cameras.all.forEach((camera, i) => isInside(camera) && indexes.push(i));
  return {
    cameras: createCameras(indexes.map((i) => list.cameras.all[i])),
    dots: {
      isShown: (i) => list.dots.isShown(indexes[i]),
      getGap: (i) => list.dots.getGap(indexes[i]),
      choose() {},
    },
  };
}

// The square from this corner, with its belt. Towards a pole the same way is more degrees of longitude.
function isAround(south, west) {
  const beltEast = BELT / Math.cos(Math.min(85, Math.abs(south) + SQUARE) * DEGREES);
  return ({ latitude, longitude }) =>
    latitude > south - BELT &&
    latitude < south + SQUARE + BELT &&
    longitude > west - beltEast &&
    longitude < west + SQUARE + beltEast;
}

test("no two cameras have the same address, and the address of each one leads back to it", () => {
  const all = getAll();
  expect(all.length).toBeGreaterThan(90_000);
  expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
  const isLost = (camera) => {
    const id = new URL(`https://example.org/#${camera.id}`).hash.slice(1);
    return lists.find(id) !== camera || lists.isWaitingFor(id);
  };
  expect(all.filter(isLost).map(({ id }) => id)).toEqual([]);
});

test("each camera has something to show", () => {
  const isEmpty = (camera) =>
    !isFilm(camera) &&
    !hasOnlyVideo(camera) &&
    camera.still === undefined &&
    !URL.canParse(camera.fullPicture, "https://example.org/");
  expect(
    getAll()
      .filter(isEmpty)
      .map(({ id }) => id),
  ).toEqual([]);
});

// Only foto-webcam.eu asks that a click on its picture opens the page of the camera.
test("a press on a picture never opens another site, but for the one source whose terms ask for it", () => {
  const leadsOut = getAll().filter(({ page }) => page !== undefined);
  const hosts = new Set(leadsOut.map(({ page }) => new URL(page).host));
  expect([...hosts]).toEqual(["www.foto-webcam.eu"]);
  expect(leadsOut.every(({ source }) => source.name === "www.foto-webcam.eu")).toBe(true);
});

test("a press on each dot shows its own camera, and at the place of a camera without a dot another one shows", () => {
  const squares = Map.groupBy(getAll(), ({ latitude, longitude }) =>
    [latitude, longitude].map((degrees) => Math.floor(degrees / SQUARE) * SQUARE).join(),
  );
  const pointing = createPointing(globe, {
    getLists: () => ({ ...parts.near[0], more: parts.near.slice(1), places: null, kind: "all" }),
    plus: { putOn() {} },
    mark: { putOn() {} },
    openCamera() {},
    // The small picture that a press shows is the one of the camera that a press on it opens.
    peek: {
      getPinned: () => null,
      getCamera: () => null,
      leave() {},
      press: (camera) => (parts.opened = camera),
    },
    isCalm: () => true,
  });
  const lost = [];
  for (const [square, cameras] of squares) {
    const [south, west] = square.split(",").map(Number);
    parts.near = getLists().map((list) => cutOut(list, isAround(south, west)));
    const shown = new Set(
      parts.near.flatMap(({ cameras: { all }, dots }) => all.filter((_, i) => dots.isShown(i))),
    );
    for (const camera of cameras) {
      parts.place = camera;
      parts.opened = null;
      pointing.press(0, 0);
      const { opened } = parts;
      if (shown.has(camera) ? opened !== camera : !shown.has(opened)) {
        lost.push(`${camera.id} opens ${opened?.id}`);
      }
    }
  }
  expect(lost).toEqual([]);
}, 120_000);
