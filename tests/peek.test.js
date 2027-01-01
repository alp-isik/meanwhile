// The small picture of a dot. The page only keeps what it is told, and nothing is asked from a service.
import { beforeEach, expect, test, vi } from "vitest";

const asked = vi.hoisted(() => []);
vi.mock("../src/saved/row-picture.js", () => ({
  getRowPicture: async ({ id }) => {
    asked.push(id);
    return { of: id, style: {}, remove() {} };
  },
}));
vi.mock("../src/data/camera-pictures.js", () => ({
  getFullPicture: async () => ({}),
  getSmallPicture: async () => ({}),
}));
vi.mock("../src/cameras/play-stream.js", () => ({ canPlayStreams: () => true }));
const streams = vi.hoisted(() => []);
vi.mock("../src/cameras/open-video.js", () => ({
  createOpenVideo(address) {
    const stream = { element: { of: address, style: {}, remove() {} }, started: Promise.resolve() };
    stream.stop = vi.fn();
    streams.push(stream);
    return stream;
  },
}));
vi.mock("../src/screen/place-label.js", async () => ({
  describeDot: () => "Photo",
  hideLabel() {},
  // Right of its dot, or left of it at the edge.
  findLabelSpot: ({ width, height }, dot, _, room) => ({
    left: dot.x + 14 + width < room.width ? dot.x + 14 : dot.x - 14 - width,
    top: Math.min(room.height - 12 - height, Math.max(12, dot.y - height / 2)),
  }),
}));
vi.mock("../src/places/places.js", () => ({ nameAlone: ({ id }) => id }));
const { createPeek } = await import("../src/screen/peek.js");

const camera = (id, more) => ({
  id,
  spot: "",
  latitude: 0,
  longitude: 0,
  zone: "Asia/Tokyo",
  ...more,
});
const [A, B, C] = [camera("a"), camera("b"), camera("c")];
const BAR_TOP = 740;
const AT = { x: 300, y: 300 };

let card;
let time;
let shown;
let peek;
let dot;
let steepness;
let frame;
let opened;
let kept;
let closed;
let words;
let flight;
let flights;

beforeEach(() => {
  vi.useFakeTimers();
  asked.length = 0;
  streams.length = 0;
  opened = [];
  kept = [];
  closed = 0;
  words = [{}, {}, {}];
  flight = null;
  flights = [];
  dot = { ...AT };
  steepness = 1;
  shown = [];
  const listeners = {};
  const room = {
    dataset: {},
    children: shown,
    append: (one) => shown.push(one),
    replaceChildren: () => (shown.length = 0),
  };
  time = {};
  card = {
    hidden: true,
    offsetWidth: 280,
    offsetHeight: 210,
    style: {},
    classList: { add() {}, remove() {}, toggle() {} },
    querySelector: (name) => (name === "time" ? time : room),
    querySelectorAll: () => words,
    getBoundingClientRect: () => ({ left: getSpot()[0], top: getSpot()[1] }),
    setAttribute() {},
    animate() {},
    addEventListener: (type, hear) => (listeners[type] = hear),
    fire: (type) => listeners[type](),
  };
  const parts = {
    peek: card,
    bar: { offsetTop: BAR_TOP },
    yours: { offsetTop: 20, offsetHeight: 40 },
  };
  vi.stubGlobal("document", { getElementById: (id) => parts[id], activeElement: null });
  vi.stubGlobal("addEventListener", () => {});
  const globe = {
    size: { width: 1200, height: 800, seat: { roomWidth: 1200 } },
    view: { latitude: 0, longitude: 0, distance: 2 },
    getMiddle: () => ({ x: 600, y: 400 }),
    getTarget: () => flight,
    getNearest: () => 1.03,
    getDegreesPerPixel: () => 0.03,
    flyTo: (target) => flights.push((flight = target)),
    getPoint: () => dot,
    getSteepness: () => steepness,
    onFrame: (run) => (frame = run),
  };
  peek = createPeek(globe, {
    isCalm: () => false,
    openCamera: (one) => opened.push(one.id),
    onKeep: (one) => kept.push(one.id),
    onClose: () => (closed += 1),
  });
});

const getSpot = () => card.style.translate.split(" ").map(parseFloat);
const press = (one) => peek.press(one, [one], AT, false);

test("a mouse that only passes loads nothing, and one that rests sees one picture", async () => {
  peek.watch(A, [A], AT);
  await vi.advanceTimersByTimeAsync(100);
  peek.watch(B, [B], AT);
  await vi.advanceTimersByTimeAsync(300);
  expect(asked).toEqual(["b"]);
  expect(card.hidden).toBe(false);
  peek.leave();
  await vi.advanceTimersByTimeAsync(300);
  expect(card.hidden).toBe(true);
});

test("a press keeps it, and the second press on the dot is for the camera", async () => {
  expect(press(A)).toBe(true);
  peek.leave();
  await vi.advanceTimersByTimeAsync(1000);
  expect(peek.getPinned()).toBe(A);
  expect(press(B)).toBe(true);
  expect(peek.getPinned()).toBe(B);
  expect(press(B)).toBe(false);
  card.fire("click");
  expect(opened).toEqual(["b"]);
});

test("while one is kept, a mouse over other dots loads nothing", async () => {
  press(A);
  peek.watch(B, [B], AT);
  await vi.advanceTimersByTimeAsync(1000);
  expect(asked).toEqual(["a"]);
  expect(peek.getCamera()).toBe(A);
});

test("it goes along with its dot, and never over the bar, out of the window or on the dot", () => {
  press(A);
  const [left, top] = getSpot();
  dot = { x: 340, y: 320 };
  frame();
  expect(getSpot()).toEqual([left + 40, top + 20]);
  for (const [x, y] of [
    [340, 735],
    [1190, 400],
    [1190, 5],
    [5, 5],
    [5, 735],
  ]) {
    dot = { x, y };
    frame();
    const [cardLeft, cardTop] = getSpot();
    const [right, bottom] = [cardLeft + 280, cardTop + 210];
    expect(cardLeft).toBeGreaterThanOrEqual(0);
    expect(cardTop).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(1200);
    expect(bottom).toBeLessThanOrEqual(BAR_TOP);
    expect(x > cardLeft && x < right && y > cardTop && y < bottom).toBe(false);
  }
});

test("it goes when its dot leaves the window, or goes behind the Earth", () => {
  press(A);
  dot = { x: 300, y: BAR_TOP + 1 };
  frame();
  expect(card.hidden).toBe(true);
  dot = { ...AT };
  press(A);
  steepness = 0;
  frame();
  expect(card.hidden).toBe(true);
});

test("an open video plays in it, and stops when it closes", async () => {
  const film = camera("film", { video: "https://example.com/a.m3u8" });
  press(film);
  await vi.advanceTimersByTimeAsync(10);
  expect(shown.at(-1).of).toBe(film.video);
  expect(peek.closeByKey()).toBe(true);
  expect(streams[0].stop).toHaveBeenCalled();
  expect(peek.closeByKey()).toBe(false);
});

test("it says the name, what it is and the time there", () => {
  vi.setSystemTime(new Date("2026-12-28T03:05:00Z"));
  press(A);
  expect([words[0].textContent, words[2].textContent, time.textContent]).toEqual([
    "a",
    "Photo",
    "12:05",
  ]);
  vi.setSystemTime(new Date("2026-12-28T03:06:00Z"));
  peek.updateTime();
  expect(time.textContent).toBe("12:06");
});

test("only a press or an arrow keeps one, and the end of a kept one is told once", async () => {
  peek.watch(A, [A], AT);
  await vi.advanceTimersByTimeAsync(300);
  peek.leave();
  await vi.advanceTimersByTimeAsync(300);
  expect([kept, closed]).toEqual([[], 0]);
  press(A);
  peek.step(B, [B], Infinity);
  expect([kept, closed]).toEqual([["a", "b"], 0]);
  peek.closeByKey();
  expect(closed).toBe(1);
});

test("who presses the arrow again and again loads only the last picture", async () => {
  press(A);
  asked.length = 0;
  for (const one of [B, C, A, B]) {
    peek.step(one, [one], Infinity);
    await vi.advanceTimersByTimeAsync(100);
  }
  expect(card.hidden).toBe(false);
  expect(peek.isWaiting()).toBe(true);
  await vi.advanceTimersByTimeAsync(300);
  expect(asked).toEqual(["b"]);
  expect(peek.isWaiting()).toBe(false);
});

test("the next dot that is in good view already moves no globe", () => {
  press(A);
  dot = { x: 700, y: 350 };
  peek.step(B, [B], Infinity);
  expect(flights).toEqual([]);
  expect(getSpot()[0]).toBeGreaterThan(700);
});

test("to a dot out of view the globe turns at the same height, and the picture stays in the window until it is beside it", () => {
  press(A);
  dot = { x: 4000, y: 300 };
  steepness = -0.5;
  peek.step({ ...B, longitude: 90 }, [B], Infinity);
  expect(flights).toEqual([{ latitude: 0, longitude: 90, distance: 2 }]);
  for (const x of [4000, 1500, 900, 600]) {
    dot = { x, y: 400 };
    steepness = x > 1000 ? -0.5 : 1;
    if (x === 600) {
      flight = null;
    }
    frame();
    expect(card.hidden).toBe(false);
    const [left] = getSpot();
    expect(left).toBeGreaterThanOrEqual(0);
    expect(left + 280).toBeLessThanOrEqual(1200);
  }
  expect(getSpot()).toEqual([614, 295]);
  // From here on it is as any other: out of view it goes.
  dot = { x: 1300, y: 400 };
  frame();
  expect(card.hidden).toBe(true);
});
