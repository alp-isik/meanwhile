// All cameras that the visitor opened: what is kept, what is told to the dots, and a second tab.
import { beforeEach, expect, test } from "vitest";
import { createOpenedList } from "../src/saved/opened-list.js";

const KEY = "meanwhile-opened";
let kept;
let told;
const storage = {
  getItem: (key) => kept.get(key) ?? null,
  setItem: (key, text) => kept.set(key, text),
};
const openList = (onChange = () => {}, getStorage = () => storage) =>
  createOpenedList({ getStorage, onChange });

beforeEach(() => {
  kept = new Map();
  told = [];
});

test("one that was opened is still known on the next visit, and only its dot changes", () => {
  const list = openList((ids) => told.push(ids));
  list.add(["teide"]);
  list.add(["paranal"]);
  list.add(["teide"]);
  expect(told).toEqual([["teide"], ["paranal"]]);
  expect(openList().has("teide")).toBe(true);
  expect(openList().has("hilo")).toBe(false);
});

test("it holds 5,000, and the one that was opened longest ago goes", () => {
  const list = openList((ids) => told.push(...ids));
  list.add(Array.from({ length: 5000 }, (_, i) => `camera-${i}`));
  list.add(["camera-0"]);
  told = [];
  list.add(["new"]);
  expect(list.getAddresses()).toHaveLength(5000);
  expect(told).toEqual(["new", "camera-1"]);
  expect(list.has("camera-0")).toBe(true);
});

test("clear forgets all of them, also for the next visit, and add brings them back", () => {
  const list = openList((ids) => told.push(ids));
  list.add(["teide", "paranal"]);
  const old = list.getAddresses();
  list.clear();
  expect(openList().getAddresses()).toEqual([]);
  list.add(old);
  expect(openList().getAddresses()).toEqual(["teide", "paranal"]);
  expect(told).toHaveLength(3);
});

test("a second tab hears what this one opened and forgot, and loses nothing of it", () => {
  const here = openList();
  const there = openList((ids) => told.push(ids));
  here.add(["teide"]);
  there.hearStorage({ key: KEY });
  expect(told).toEqual([["teide"]]);
  here.add(["hilo"]);
  // It opens one before it heard of the last one.
  there.add(["paranal"]);
  expect(openList().getAddresses()).toEqual(["teide", "hilo", "paranal"]);
  here.clear();
  there.hearStorage({ key: KEY });
  expect(there.getAddresses()).toEqual([]);
});

test("a store that is turned off, or broken data: it works until the page closes", () => {
  const list = openList(undefined, () => {
    throw new Error("no store");
  });
  list.add(["teide"]);
  list.add(["paranal"]);
  expect(list.getAddresses()).toEqual(["teide", "paranal"]);
  kept.set(KEY, "{");
  expect(openList().getAddresses()).toEqual([]);
});
