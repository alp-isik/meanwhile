// When something that did not come is asked for again.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { askUntilHere, createNextAsk } from "../src/data/next-ask.js";

const MINUTE_MS = 60_000;
let page;
const comeOnline = () => page.dispatchEvent(new Event("online"));

beforeEach(() => {
  vi.useFakeTimers();
  page = new EventTarget();
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  vi.stubGlobal("removeEventListener", page.removeEventListener.bind(page));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("what is here at once is asked one time", async () => {
  const ask = vi.fn(async () => true);
  await askUntilHere(ask);
  comeOnline();
  await vi.advanceTimersByTimeAsync(24 * 60 * MINUTE_MS);
  expect(ask).toHaveBeenCalledTimes(1);
});

test("the rest of the page waits for the first question only, and the next ones come farther and farther apart", async () => {
  const start = Date.now();
  const minutes = [];
  await askUntilHere(async () => {
    minutes.push((Date.now() - start) / MINUTE_MS);
    return false;
  });
  expect(minutes).toEqual([0]);
  await vi.advanceTimersByTimeAsync(183 * MINUTE_MS);
  expect(minutes).toEqual([0, 1, 3, 7, 15, 31, 63, 123, 183]);
});

test("online again, it is asked at once, then after a minute, and no more when it is here", async () => {
  let isHere = false;
  const ask = vi.fn(async () => isHere);
  await askUntilHere(ask);
  await vi.advanceTimersByTimeAsync(20 * MINUTE_MS);
  const before = ask.mock.calls.length;
  comeOnline();
  await vi.advanceTimersByTimeAsync(1000);
  expect(ask).toHaveBeenCalledTimes(before + 1);
  isHere = true;
  await vi.advanceTimersByTimeAsync(MINUTE_MS);
  expect(ask).toHaveBeenCalledTimes(before + 2);
  comeOnline();
  await vi.advanceTimersByTimeAsync(120 * MINUTE_MS);
  expect(ask).toHaveBeenCalledTimes(before + 2);
});

test("online again in the middle of a question, one more follows it at once, never two at a time", async () => {
  let atOnce = 0;
  let most = 0;
  const ask = vi.fn(async () => {
    atOnce += 1;
    most = Math.max(most, atOnce);
    await new Promise((resolve) => setTimeout(resolve, 5000));
    atOnce -= 1;
    return ask.mock.calls.length > 1;
  });
  askUntilHere(ask);
  await vi.advanceTimersByTimeAsync(2000);
  comeOnline();
  comeOnline();
  await vi.advanceTimersByTimeAsync(3001);
  expect(ask).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(120 * MINUTE_MS);
  expect(ask).toHaveBeenCalledTimes(2);
  expect(most).toBe(1);
});

test("online again while a question still hangs, the next one is due as soon as it fails, and only that one", async () => {
  const nextAsk = createNextAsk();
  nextAsk.asks(10 * MINUTE_MS);
  comeOnline();
  expect(nextAsk.isDue()).toBe(false);
  await vi.advanceTimersByTimeAsync(7000);
  nextAsk.fails();
  expect(nextAsk.isDue()).toBe(true);
  nextAsk.asks(10 * MINUTE_MS);
  nextAsk.fails();
  expect(nextAsk.isDue()).toBe(false);
  await vi.advanceTimersByTimeAsync(MINUTE_MS);
  expect(nextAsk.isDue()).toBe(true);
});

test("online again after a question failed, the next one is due at once", () => {
  const nextAsk = createNextAsk();
  nextAsk.asks(10 * MINUTE_MS);
  nextAsk.fails();
  expect(nextAsk.isDue()).toBe(false);
  comeOnline();
  expect(nextAsk.isDue()).toBe(true);
});
