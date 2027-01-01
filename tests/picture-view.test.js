// Which part of a picture is in view: how large it starts, how far a hand moves it, and that it stays under the fingers.
import { expect, test } from "vitest";
import {
  drag,
  getFirstView,
  getFrame,
  getPart,
  pinch,
  settle,
} from "../src/cameras/picture-view.js";

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const frameOf = (size, room, isSoft) => getFrame(size, room, room, isSoft);

test.each([
  { size: { width: 320, height: 180 }, room: DESKTOP, isSmall: true },
  { size: { width: 320, height: 260 }, room: DESKTOP, isSmall: true },
  // Upright, the height decides: 844 / 260 is 3.2.
  { size: { width: 320, height: 260 }, room: PHONE, isSmall: true },
  { size: { width: 896, height: 504 }, room: DESKTOP, isSmall: false },
  { size: { width: 640, height: 480 }, room: DESKTOP, isSmall: false },
  { size: { width: 640, height: 480 }, room: PHONE, isSmall: false },
  { size: { width: 640, height: 480 }, room: { width: 1920, height: 1080 }, isSmall: true },
])(
  "$size.width x $size.height in $room.width x $room.height shows whole: $isSmall",
  ({ size, room, isSmall }) => {
    expect(getFirstView(frameOf(size, room)).zoom < 1).toBe(isSmall);
  },
);

test("a small picture that shows whole grows 2.5 times at most", () => {
  const frame = frameOf({ width: 320, height: 180 }, DESKTOP);
  expect(frame.width * frame.first).toBeCloseTo(800);
});

test("a soft first look fills the room, however small it is", () => {
  const frame = frameOf({ width: 160, height: 90 }, PHONE, true);
  expect(getFirstView(frame).zoom).toBe(1);
});

// 1600 x 800 in 400 x 800: a quarter of the width shows, and one pixel of the picture is one of the room.
const ROOM = { width: 400, height: 800 };
const WIDE = frameOf({ width: 1600, height: 800 }, ROOM);

test.each([
  { focus: 0, from: 0 },
  { focus: undefined, from: 0.375 },
  { focus: 1, from: 0.75 },
])("with the focus $focus the view starts at $from of the width", ({ focus, from }) => {
  const part = getPart(WIDE, getFirstView(WIDE, focus));
  expect(part.from).toBeCloseTo(from);
  expect(part.share).toBeCloseTo(0.25);
});

test("the picture moves as far as the finger", () => {
  const view = drag(WIDE, getFirstView(WIDE), { x: -160, y: 0 });
  expect(getPart(WIDE, view).from).toBeCloseTo(0.375 + 0.1);
});

test("beyond its edge it follows less, and comes back to the edge", () => {
  const atEdge = getFirstView(WIDE, 0);
  const pulled = drag(WIDE, atEdge, { x: 100, y: 0 });
  expect(atEdge.x - pulled.x).toBeCloseTo(30 / 1600);
  expect(settle(WIDE, pulled)).toEqual(atEdge);
});

test("two fingers show it whole, in the middle", () => {
  const view = settle(WIDE, pinch(WIDE, getFirstView(WIDE, 0), 0.1, { x: 50, y: 50 }));
  expect(view).toEqual({ zoom: 0.25, x: 0.5, y: 0.5 });
});

test("two fingers make it larger up to its real pixels", () => {
  const frame = frameOf({ width: 3200, height: 1600 }, ROOM);
  expect(settle(frame, pinch(frame, getFirstView(frame), 9, { x: 0, y: 0 })).zoom).toBe(2);
  expect(settle(WIDE, pinch(WIDE, getFirstView(WIDE), 9, { x: 0, y: 0 })).zoom).toBe(1);
});

test("what lies between the fingers stays there while they zoom", () => {
  const frame = frameOf({ width: 3200, height: 1600 }, ROOM);
  const at = { x: 100, y: -200 };
  const getUnder = ({ zoom, x, y }) => ({
    x: x + at.x / (frame.width * zoom),
    y: y + at.y / (frame.height * zoom),
  });
  const view = getFirstView(frame);
  const after = getUnder(pinch(frame, view, 1.5, at));
  expect(after.x).toBeCloseTo(getUnder(view).x);
  expect(after.y).toBeCloseTo(getUnder(view).y);
});
