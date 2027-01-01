// The list of the cameras seen last, with a store that works and one that is turned off, and when a camera comes into it.
import { beforeEach, expect, test } from "vitest";
import { createSeenList } from "../src/saved/seen-list.js";
import { createSeenWatch } from "../src/saved/seen-watch.js";

const KEY = "meanwhile-seen";
const [teide, paranal] = ["teide", "paranal"].map((id) => ({ id }));
let kept;
const storage = {
  getItem: (key) => kept.get(key) ?? null,
  setItem: (key, text) => kept.set(key, text),
};
const openList = (getStorage = () => storage) => createSeenList({ getStorage });

beforeEach(() => {
  kept = new Map();
});

test("the newest is first, also on the next visit, and only the addresses are kept", () => {
  const list = openList();
  list.add(teide);
  list.add({ ...paranal, name: "Paranal" });
  expect(openList().getAddresses()).toEqual(["paranal", "teide"]);
  expect(kept.get(KEY)).toBe('["paranal","teide"]');
});

test("one that was seen again stands there once, in front", () => {
  const list = openList();
  [teide, paranal, teide].forEach(list.add);
  expect(list.getAddresses()).toEqual(["teide", "paranal"]);
});

test("the list holds 20, and the oldest goes", () => {
  const list = openList();
  for (let i = 1; i <= 21; i++) {
    list.add({ id: `camera-${i}` });
  }
  expect(list.getAddresses()).toHaveLength(20);
  expect(list.getAddresses()[0]).toBe("camera-21");
  expect(list.getAddresses().at(-1)).toBe("camera-2");
});

test("clear empties it, also for the next visit, and undo brings all back", () => {
  const list = openList();
  [teide, paranal].forEach(list.add);
  const old = list.getAddresses();
  list.clear();
  expect(openList().getAddresses()).toEqual([]);
  list.putBack(old);
  expect(openList().getAddresses()).toEqual(["paranal", "teide"]);
});

test("what another tab saw stays", () => {
  const [here, there] = [openList(), openList()];
  there.add(teide);
  here.add(paranal);
  expect(there.getAddresses()).toEqual(["paranal", "teide"]);
});

test("a store that is turned off or full, or broken data: the list works until the page closes", () => {
  const fail = () => {
    throw new Error("no store");
  };
  for (const getStorage of [fail, () => ({ ...storage, setItem: fail })]) {
    const list = openList(getStorage);
    [teide, paranal].forEach(list.add);
    expect(list.getAddresses()).toEqual(["paranal", "teide"]);
  }
  kept.set(KEY, '{"teide":');
  expect(openList().getAddresses()).toEqual([]);
});

test("a camera counts after 3 seconds on the screen, once, and not while it is on its way", () => {
  const added = [];
  let screen = { camera: teide, isWaiting: true };
  const everySecond = createSeenWatch({
    seenList: { add: ({ id }) => added.push(id) },
    getCamera: () => screen.camera,
    isWaiting: () => screen.isWaiting,
  });
  const wait = (seconds) => Array.from({ length: seconds }, everySecond);
  wait(10);
  expect(added).toEqual([]);
  screen = { camera: teide, isWaiting: false };
  wait(3);
  screen = { camera: paranal, isWaiting: false };
  wait(3);
  expect(added).toEqual([]);
  wait(10);
  expect(added).toEqual(["paranal"]);
  screen = { camera: null, isWaiting: false };
  wait(10);
  expect(added).toEqual(["paranal"]);
});
