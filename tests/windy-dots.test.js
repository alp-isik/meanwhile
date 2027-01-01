// The dots of Windy: what comes from far, while the visitor goes on to something else, and the room for our own dots that come later.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { MOST_BOXES_FROM_FAR } from "../src/windy/boxes.js";
import { NEAR, createWindyDots } from "../src/windy/windy-dots.js";
import { toHalfTurn, toPoints } from "../src/globe/sphere.js";

const LYON = { id: "windy-1", latitude: 45.8, longitude: 4.8 };
const QUITO = { id: "windy-2", latitude: -0.2, longitude: -78.5 };
const REST_MS = 400;

let frame;
let ours;
let answer;
let made;
let globe;
// The place in the middle of the window.
let middle;

const askWindy = () => new Promise((resolve) => (answer = resolve));

function createDots(askBox = askWindy, farthest = NEAR) {
  return createWindyDots(
    globe,
    { askBox },
    {
      farthest,
      mayShow: () => true,
      getPointsBefore: () => toPoints(ours),
      onChange() {},
      addDots({ all }, inFront) {
        // Two places on a ball of size 1 are never farther apart than 2.
        const givesWay = inFront(...toPoints(all)) <= 2 ** 2;
        const one = { ids: all.map(({ id }) => id), givesWay, isVisible: true };
        made.push({ ...one, isThere: true });
        const mine = made.at(-1);
        return {
          showSaved() {},
          setOn() {},
          setVisible: (isVisible) => (mine.isVisible = isVisible),
          remove: () => (mine.isThere = false),
        };
      },
    },
  );
}

async function rest(...webcams) {
  frame();
  await vi.advanceTimersByTimeAsync(REST_MS);
  answer(webcams);
  await vi.advanceTimersByTimeAsync(0);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("document", { hidden: false });
  made = [];
  ours = [];
  middle = LYON;
  globe = {
    view: { distance: 1.3, latitude: 0, longitude: 0 },
    size: { width: 900, height: 600 },
    onFrame: (next) => (frame = next),
    requestDraw() {},
    pick: () => middle,
    getDegreesPerPixel: () => 0.01,
  };
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("an answer that comes after the visitor chose the live videos shows no dots, until they show again", async () => {
  const { dots } = createDots();
  dots.setVisible(false);
  await rest(LYON);
  expect(made.map(({ isVisible }) => isVisible)).toEqual([false]);
  dots.setVisible(true);
  expect(made[0].isVisible).toBe(true);
});

test("a dot of ours that comes later gets its room, and only the dots of Windy around it are built again", async () => {
  const windyDots = createDots();
  await rest(LYON);
  middle = QUITO;
  await rest(QUITO);
  windyDots.dots.setVisible(false);
  ours = [{ latitude: 45.8, longitude: 4.81 }];
  windyDots.giveWay();
  expect(made.filter(({ isThere }) => isThere)).toEqual([
    { ids: ["windy-2"], givesWay: false, isVisible: false, isThere: true },
    { ids: ["windy-1"], givesWay: true, isVisible: false, isThere: true },
  ]);
  expect(windyDots.cameras.all.map(({ id }) => id)).toEqual(["windy-1", "windy-2"]);
  windyDots.giveWay();
  expect(made).toHaveLength(3);
});

describe("from far", () => {
  // The globe fills the window, and longitude 0 or the one it turned to is in the middle.
  function showWholeEarth() {
    globe.view.distance = 4;
    globe.pick = (x, y) => ({
      latitude: 80 - (y / globe.size.height) * 160,
      longitude: toHalfTurn(globe.view.longitude - 80 + (x / globe.size.width) * 160),
    });
  }

  // One webcam in each box.
  const answerAll = () =>
    vi.fn(async (path) => {
      const [row, column] = path.split("/").slice(3).map(Number);
      return [{ id: path, latitude: row * 22.5 - 80, longitude: column * 45 - 160 }];
    });

  async function look() {
    frame();
    await vi.advanceTimersByTimeAsync(REST_MS);
  }

  test("dots come at once for who sees only webcams, with few questions, and none for the others", async () => {
    showWholeEarth();
    const askBox = answerAll();
    createDots(askBox);
    await look();
    expect(askBox).not.toHaveBeenCalled();
    const { cameras, hasDots } = createDots(askBox, Infinity);
    expect(cameras.all).toEqual([]);
    await look();
    expect(made.flatMap(({ ids }) => ids).length).toBeGreaterThan(8);
    expect(askBox.mock.calls.length).toBeLessThanOrEqual(MOST_BOXES_FROM_FAR);
    expect(hasDots()).toBe(true);
  });

  test("a whole slow turn asks for each box once, and a second turn for none", async () => {
    showWholeEarth();
    const askBox = answerAll();
    createDots(askBox, Infinity);
    async function turn() {
      for (let step = 0; step < 180; step++) {
        await look();
        globe.view.longitude = toHalfTurn(globe.view.longitude - 2);
      }
    }
    await turn();
    const paths = askBox.mock.calls.map(([path]) => path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.length).toBeGreaterThan(MOST_BOXES_FROM_FAR);
    expect(paths.length).toBeLessThanOrEqual(40);
    await turn();
    expect(askBox).toHaveBeenCalledTimes(paths.length);
  });

  test("no answer is known, and asked again only after a minute", async () => {
    showWholeEarth();
    let isDown = true;
    const askWell = answerAll();
    const askBox = vi.fn((path) => (isDown ? Promise.reject(new Error("down")) : askWell(path)));
    const windyDots = createDots(askBox, Infinity);
    await look();
    expect(windyDots.isSilent()).toBe(true);
    const { length } = askBox.mock.calls;
    for (let looks = 0; looks < 10; looks++) {
      await look();
    }
    expect(askBox).toHaveBeenCalledTimes(length);
    isDown = false;
    await vi.advanceTimersByTimeAsync(60_000);
    await look();
    expect(windyDots.isSilent()).toBe(false);
    expect(windyDots.hasDots()).toBe(true);
  });

  test("the webcams that came do not wait for a slow box", async () => {
    showWholeEarth();
    const askWell = answerAll();
    let isFirst = true;
    createDots((path) => {
      const answered = isFirst ? new Promise(() => {}) : askWell(path);
      isFirst = false;
      return answered;
    }, Infinity);
    await look();
    expect(made).toEqual([]);
    await vi.advanceTimersByTimeAsync(800);
    expect(made).toHaveLength(1);
  });
});
