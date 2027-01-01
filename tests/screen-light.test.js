// The screen of a phone stays on while a tour plays. The lock here is a plain object.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createScreenLight } from "../src/screen/screen-light.js";

let locks;
let page;
let request;

const countOn = () => locks.filter(({ released }) => !released).length;
const settle = () => new Promise((end) => setTimeout(end));

beforeEach(() => {
  locks = [];
  page = Object.assign(new EventTarget(), { hidden: false });
  request = vi.fn(async () => {
    const lock = {
      released: false,
      release: async () => {
        lock.released = true;
      },
    };
    locks.push(lock);
    return lock;
  });
  vi.stubGlobal("document", page);
  vi.stubGlobal("navigator", { wakeLock: { request } });
});

afterEach(() => vi.unstubAllGlobals());

test("the screen stays on from the start of a tour to its end", async () => {
  const light = createScreenLight();
  expect(request).not.toHaveBeenCalled();
  light.keepOn(true);
  await settle();
  expect(countOn()).toBe(1);
  light.keepOn(false);
  await settle();
  expect(countOn()).toBe(0);
});

test("a tour that stops before the answer comes leaves no lock behind", async () => {
  const light = createScreenLight();
  light.keepOn(true);
  light.keepOn(false);
  await settle();
  expect(countOn()).toBe(0);
});

test("who comes back to the page has the light again, and only while a tour plays", async () => {
  const light = createScreenLight();
  light.keepOn(true);
  await settle();
  // The browser takes it when the page is hidden.
  locks[0].released = true;
  page.hidden = true;
  page.dispatchEvent(new Event("visibilitychange"));
  expect(request).toHaveBeenCalledTimes(1);
  page.hidden = false;
  page.dispatchEvent(new Event("visibilitychange"));
  await settle();
  expect(countOn()).toBe(1);
  light.keepOn(false);
  page.dispatchEvent(new Event("visibilitychange"));
  await settle();
  expect(countOn()).toBe(0);
});

test("a no, and a browser without it, are silent", async () => {
  request.mockRejectedValue(new Error("low battery"));
  const light = createScreenLight();
  light.keepOn(true);
  await settle();
  light.keepOn(false);
  vi.stubGlobal("navigator", {});
  light.keepOn(true);
  await settle();
  expect(countOn()).toBe(0);
});
