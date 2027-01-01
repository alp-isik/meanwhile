// The player of an open stream, with a video that does only what the test says.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createOpenVideo } from "../src/cameras/open-video.js";

const ADDRESS = "https://a.example/list.m3u8";
let video;
let page;

class FakeVideo extends EventTarget {
  currentTime = 0;
  // A browser that plays a stream by itself.
  canPlayType = () => "maybe";
  pause = vi.fn();
  load = vi.fn();
  play = vi.fn(async () => {});
  removeAttribute(name) {
    delete this[name];
  }
  moveTo(time) {
    this.currentTime = time;
    this.dispatchEvent(new Event("timeupdate"));
  }
}

function setHidden(isHidden) {
  page.hidden = isHidden;
  page.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  vi.useFakeTimers();
  video = new FakeVideo();
  page = Object.assign(new EventTarget(), {
    hidden: false,
    createElement: (name) => (name === "video" ? video : {}),
  });
  vi.stubGlobal("document", page);
  vi.stubGlobal("location", { href: "https://meanwhile.example/" });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test("plays by itself without sound, and has started when its time moves on", async () => {
  const onStart = vi.fn();
  createOpenVideo(ADDRESS, () => {}).started.then(onStart);
  expect(video).toMatchObject({ src: ADDRESS, muted: true, playsInline: true });
  expect(video.controls).toBeUndefined();
  expect(video.play).toHaveBeenCalled();
  video.moveTo(0);
  await Promise.resolve();
  expect(onStart).not.toHaveBeenCalled();
  video.moveTo(0.2);
  await Promise.resolve();
  expect(onStart).toHaveBeenCalled();
});

test("gives up after 8 seconds without a picture, and loads nothing more", async () => {
  const onFail = vi.fn();
  createOpenVideo(ADDRESS, () => {}).started.catch(onFail);
  await vi.advanceTimersByTimeAsync(7_900);
  expect(onFail).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(200);
  expect(onFail).toHaveBeenCalled();
  expect(video.src).toBeUndefined();
});

test("waits longer at the start and in the middle when it is told to, and keeps asking", async () => {
  const onEnd = vi.fn();
  const onStart = vi.fn();
  createOpenVideo(ADDRESS, onEnd, 30_000).started.then(onStart);
  await vi.advanceTimersByTimeAsync(29_000);
  video.moveTo(0);
  video.moveTo(1);
  await vi.advanceTimersByTimeAsync(20_000);
  expect(onStart).toHaveBeenCalled();
  video.dispatchEvent(new Event("error"));
  await vi.advanceTimersByTimeAsync(9_900);
  expect(video.play).toHaveBeenCalledTimes(2);
  expect(onEnd).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(200);
  expect(onEnd).toHaveBeenCalledTimes(1);
});

test("asks again a second after a broken answer, but not longer than the 8 seconds", async () => {
  const onFail = vi.fn();
  createOpenVideo(ADDRESS, () => {}).started.catch(onFail);
  for (let seconds = 0; seconds < 7; seconds += 1) {
    video.dispatchEvent(new Event("error"));
    await vi.advanceTimersByTimeAsync(1_000);
  }
  expect(video.play).toHaveBeenCalledTimes(8);
  await vi.advanceTimersByTimeAsync(1_000);
  expect(onFail).toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(10_000);
  expect(video.play).toHaveBeenCalledTimes(8);
});

test("tells when a video that played stands still for 8 seconds", () => {
  const onEnd = vi.fn();
  createOpenVideo(ADDRESS, onEnd);
  for (const time of [0, 1, 2]) {
    video.moveTo(time);
    vi.advanceTimersByTime(5_000);
  }
  expect(onEnd).not.toHaveBeenCalled();
  vi.advanceTimersByTime(3_000);
  expect(onEnd).toHaveBeenCalledTimes(1);
});

test("loads nothing while the tab is hidden, and starts again at now", () => {
  const onEnd = vi.fn();
  createOpenVideo(ADDRESS, onEnd);
  video.moveTo(0);
  video.moveTo(1);
  setHidden(true);
  expect(video.src).toBeUndefined();
  vi.advanceTimersByTime(60_000);
  expect(onEnd).not.toHaveBeenCalled();
  setHidden(false);
  expect(video.src).toMatch(/^https:\/\/a\.example\/list\.m3u8\?at=\d+$/);
});

test("a source with a limit stops loading after its 30 seconds, also in a tab that comes back, until it plays on", async () => {
  const onPause = vi.fn();
  const onEnd = vi.fn();
  const { playOn } = createOpenVideo(ADDRESS, onEnd, 30_000, { ms: 30_000, onPause });
  await vi.advanceTimersByTimeAsync(5_000);
  const playFor = async (seconds) => {
    for (let passed = 0; passed < seconds; passed += 1) {
      video.moveTo(passed + 1);
      await vi.advanceTimersByTimeAsync(1_000);
    }
  };
  video.moveTo(0);
  await playFor(29);
  expect(onPause).not.toHaveBeenCalled();
  await playFor(2);
  expect(onPause).toHaveBeenCalledTimes(1);
  expect(video.src).toBeUndefined();
  setHidden(true);
  setHidden(false);
  await vi.advanceTimersByTimeAsync(10 * 60_000);
  expect(video.src).toBeUndefined();
  expect(onEnd).not.toHaveBeenCalled();

  const onPlaysOn = vi.fn();
  playOn().then(onPlaysOn);
  expect(video.src).toContain(ADDRESS);
  await vi.advanceTimersByTimeAsync(2_000);
  expect(onPlaysOn).not.toHaveBeenCalled();
  video.moveTo(0);
  await playFor(28);
  expect(onPlaysOn).toHaveBeenCalled();
  expect(onPause).toHaveBeenCalledTimes(1);
  await playFor(4);
  expect(onPause).toHaveBeenCalledTimes(2);
});

test("a video that closes within its limit never says that it stopped", async () => {
  const onPause = vi.fn();
  const { stop } = createOpenVideo(ADDRESS, () => {}, 30_000, { ms: 30_000, onPause });
  video.moveTo(0);
  video.moveTo(1);
  await vi.advanceTimersByTimeAsync(29_500);
  stop(2_000);
  await vi.advanceTimersByTimeAsync(60_000);
  expect(onPause).not.toHaveBeenCalled();
});

test("a stopped one stays stopped when the tab comes back", () => {
  createOpenVideo(ADDRESS, () => {}).stop();
  vi.advanceTimersByTime(0);
  setHidden(true);
  setHidden(false);
  expect(video.pause).toHaveBeenCalled();
  expect(video.src).toBeUndefined();
});

test("in a tab that opened in the background it waits, and plays when someone looks", async () => {
  page.hidden = true;
  const onStart = vi.fn();
  const onFail = vi.fn();
  createOpenVideo(ADDRESS, () => {}).started.then(onStart, onFail);
  await vi.advanceTimersByTimeAsync(60_000);
  expect(video.play).not.toHaveBeenCalled();
  expect(onFail).not.toHaveBeenCalled();

  setHidden(false);
  expect(video.src).toBe(ADDRESS);
  video.moveTo(0);
  video.moveTo(0.2);
  await vi.advanceTimersByTimeAsync(0);
  expect(onStart).toHaveBeenCalled();
});
