// A stream in a browser that cannot play it by itself, such as Firefox, with a package that does only what the test says.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { canPlayStreams } from "../src/cameras/play-stream.js";
import { createOpenVideo } from "../src/cameras/open-video.js";

const ADDRESS = "https://a.example/list.m3u8";
const hls = vi.hoisted(() => ({ players: [], hasLoaded: false }));
vi.mock("hls.js/light", () => {
  hls.hasLoaded = true;
  class FakeHls {
    static Events = { MANIFEST_PARSED: "parsed", ERROR: "error" };
    listeners = {};
    loadSource = vi.fn();
    attachMedia = vi.fn();
    destroy = vi.fn();
    constructor() {
      hls.players.push(this);
    }
    on(type, listener) {
      this.listeners[type] = listener;
    }
    tell(type, facts = {}) {
      this.listeners[type](type, facts);
    }
  }
  return { default: FakeHls };
});

let video;
let page;
let playsAlone;

class FakeVideo extends EventTarget {
  currentTime = 0;
  canPlayType = () => (playsAlone ? "maybe" : "");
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

const waitForPackage = () => vi.dynamicImportSettled();

beforeEach(() => {
  vi.useFakeTimers();
  hls.players = [];
  playsAlone = false;
  video = new FakeVideo();
  page = Object.assign(new EventTarget(), {
    hidden: false,
    createElement: (name) => (name === "video" ? video : {}),
  });
  vi.stubGlobal("document", page);
  vi.stubGlobal("location", { href: "https://meanwhile.example/" });
  vi.stubGlobal("MediaSource", { isTypeSupported: () => true });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// First: the package loads once for all tests.
test("a browser that plays a stream by itself never loads the package", async () => {
  playsAlone = true;
  createOpenVideo(ADDRESS, () => {});
  await waitForPackage();
  expect(video.src).toBe(ADDRESS);
  expect(hls.hasLoaded).toBe(false);
});

test("without that the package plays it, in the same video", async () => {
  const onStart = vi.fn();
  createOpenVideo(ADDRESS, () => {}).started.then(onStart);
  await waitForPackage();
  const [player] = hls.players;
  expect(player.loadSource).toHaveBeenCalledWith(ADDRESS);
  expect(player.attachMedia).toHaveBeenCalledWith(video);
  expect(video.src).toBeUndefined();
  player.tell("parsed");
  expect(video.play).toHaveBeenCalled();
  video.moveTo(0);
  video.moveTo(0.2);
  await vi.advanceTimersByTimeAsync(0);
  expect(onStart).toHaveBeenCalled();
});

test("a server that does not answer the package ends as one that does not play", async () => {
  const onFail = vi.fn();
  createOpenVideo(ADDRESS, () => {}).started.catch(onFail);
  await waitForPackage();
  hls.players[0].tell("error", { fatal: false });
  await vi.advanceTimersByTimeAsync(1_000);
  expect(hls.players).toHaveLength(1);

  hls.players[0].tell("error", { fatal: true });
  await vi.advanceTimersByTimeAsync(1_000);
  await waitForPackage();
  expect(hls.players[0].destroy).toHaveBeenCalled();
  expect(hls.players[1].loadSource.mock.calls[0][0]).toMatch(/list\.m3u8\?at=\d+$/);

  await vi.advanceTimersByTimeAsync(8_000);
  expect(onFail).toHaveBeenCalled();
  expect(hls.players.at(-1).destroy).toHaveBeenCalled();
});

test("a camera that closes stops the package, also one that is still on its way", async () => {
  const open = createOpenVideo(ADDRESS, () => {});
  await waitForPackage();
  open.stop();
  await vi.advanceTimersByTimeAsync(0);
  expect(hls.players[0].destroy).toHaveBeenCalled();

  createOpenVideo(ADDRESS, () => {}).stop();
  vi.advanceTimersByTime(0);
  await waitForPackage();
  expect(hls.players).toHaveLength(1);
});

test("a hidden tab loads nothing, and the package starts anew when someone looks", async () => {
  createOpenVideo(ADDRESS, () => {});
  await waitForPackage();
  page.hidden = true;
  page.dispatchEvent(new Event("visibilitychange"));
  expect(hls.players[0].destroy).toHaveBeenCalled();
  page.hidden = false;
  page.dispatchEvent(new Event("visibilitychange"));
  await waitForPackage();
  expect(hls.players).toHaveLength(2);
});

test("a browser with neither way plays no streams", () => {
  expect(canPlayStreams()).toBe(true);
  vi.stubGlobal("MediaSource", undefined);
  expect(canPlayStreams()).toBe(false);
  playsAlone = true;
  expect(canPlayStreams()).toBe(true);
});
