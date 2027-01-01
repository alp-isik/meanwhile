// The small picture of a row in the saved list, for each kind of camera: with a fake web, a fake video and a fake store of the browser.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const HIGHWAY = {
  id: "highway",
  video: "https://a.example/highway.m3u8",
  smallPicture: null,
  fullPicture: null,
};
const HARBOR = { ...HIGHWAY, id: "harbor", video: "https://a.example/harbor.m3u8" };
const PIXELS = { real: 320, card: 120 };

// The videos that were asked to play: { address, showFirst, start, fail, isStopped }.
let videos;
// The store of the browser by its web address, and the pictures that loaded.
let store;
let loaded;
// The width of each picture on the web. One that is not here does not load.
let web;
let canRead;

vi.mock("../src/cameras/play-stream.js", () => ({ canPlayStreams: () => true }));
vi.mock("../src/cameras/open-video.js", () => ({
  createOpenVideo(address) {
    const video = { address, isStopped: false };
    const element = {
      videoWidth: 1920,
      videoHeight: 1080,
      requestVideoFrameCallback: (tell) => (element.showFrame = tell),
    };
    const started = new Promise((resolve, reject) => {
      video.start = resolve;
      video.showFirst = () => element.showFrame();
      video.fail = () => reject(new Error("does not play"));
    });
    videos.push(video);
    return {
      element,
      started,
      stop: () => (video.isStopped = true),
    };
  },
}));
vi.mock("../src/data/camera-pictures.js", () => ({
  getTilePicture: async ({ fullPicture }) => ({ address: fullPicture }),
}));

class FakeImage {
  async decode() {
    loaded.push(this);
    if (!this.src.startsWith("blob:") && web[this.src] === undefined) {
      throw new Error("no picture");
    }
    this.naturalWidth = web[this.src];
  }
}

const makeCanvas = () => ({
  getContext: () => ({ drawImage() {} }),
  toBlob(tell) {
    if (!canRead) {
      throw new Error("The canvas is tainted");
    }
    tell(new Blob([`${this.width} x ${this.height}`]));
  },
});

const makeStore = () => ({
  put: async (address, answer) => store.set(address, answer),
  match: async (address) => store.get(address)?.clone(),
  keys: async () => [...store.keys()].map((url) => ({ url })),
  delete: async ({ url }) => store.delete(url),
});

const settle = () => new Promise((resolve) => setTimeout(resolve));

let getRowPicture;
let frames;
let list;

beforeEach(async () => {
  vi.resetModules();
  videos = [];
  store = new Map();
  loaded = [];
  web = {};
  canRead = true;
  list = new AbortController();
  vi.stubGlobal("Image", FakeImage);
  vi.stubGlobal("document", { createElement: makeCanvas });
  vi.stubGlobal("location", { href: "https://meanwhile.example/" });
  vi.stubGlobal("caches", { open: async () => makeStore() });
  vi.stubGlobal("navigator", {});
  ({ getRowPicture } = await import("../src/saved/row-picture.js"));
  frames = await import("../src/saved/kept-frames.js");
});

afterEach(() => vi.unstubAllGlobals());

const ask = (camera) => getRowPicture(camera, list.signal);

test("a video of YouTube shows its still of now, and tells YouTube nothing about our page", async () => {
  web["https://i.ytimg.com/vi/abc/mqdefault_live.jpg"] = PIXELS.real;
  const image = await ask({ youtube: "abc" });
  expect(image.src).toBe("https://i.ytimg.com/vi/abc/mqdefault_live.jpg");
  expect(loaded.map(({ referrerPolicy }) => referrerPolicy)).toEqual(["no-referrer"]);
});

test("without a still of now it shows the usual one", async () => {
  web["https://i.ytimg.com/vi/abc/mqdefault_live.jpg"] = PIXELS.card;
  web["https://i.ytimg.com/vi/abc/mqdefault.jpg"] = PIXELS.real;
  expect((await ask({ youtube: "abc" })).src).toBe("https://i.ytimg.com/vi/abc/mqdefault.jpg");
});

test("the gray card of a video that is gone is no picture", async () => {
  web["https://i.ytimg.com/vi/abc/mqdefault_live.jpg"] = PIXELS.card;
  web["https://i.ytimg.com/vi/abc/mqdefault.jpg"] = PIXELS.card;
  await expect(ask({ youtube: "abc" })).rejects.toThrow("gone");
});

test("a camera whose picture leads to a page of its own shows it like any other", async () => {
  const fullPicture = "https://a.example/720.jpg";
  web[fullPicture] = PIXELS.real;
  const image = await ask({ id: "hut", fullPicture, page: "https://a.example/" });
  expect(image.src).toBe(fullPicture);
});

test("a plain video plays until its first picture, stops, and never loads again", async () => {
  const first = ask(HIGHWAY);
  await settle();
  expect(videos.map(({ address }) => address)).toEqual([HIGHWAY.video]);
  // Before it moves.
  videos[0].showFirst();
  expect((await first).src).toMatch(/^blob:/);
  expect(videos[0].isStopped).toBe(true);
  expect(await (await frames.readFrame("highway")).text()).toBe("240 x 135");

  expect((await ask(HIGHWAY)).src).toMatch(/^blob:/);
  expect(videos).toHaveLength(1);
});

test("the videos load one after the other, also behind one that does not start", async () => {
  const first = ask(HIGHWAY);
  const second = ask(HARBOR);
  await settle();
  expect(videos).toHaveLength(1);
  videos[0].fail();
  await expect(first).rejects.toThrow("does not play");
  await settle();
  expect(videos.map(({ address }) => address)).toEqual([HIGHWAY.video, HARBOR.video]);
  videos[1].start();
  expect((await second).src).toMatch(/^blob:/);
  // The one that failed is not asked again.
  await expect(ask(HIGHWAY)).rejects.toThrow();
  expect(videos).toHaveLength(2);
});

test("a list that closes stops the video on its way and those behind it, and they load the next time", async () => {
  const both = Promise.allSettled([ask(HIGHWAY), ask(HARBOR)]);
  await settle();
  list.abort();
  expect((await both).map(({ status }) => status)).toEqual(["rejected", "rejected"]);
  expect(videos.map(({ isStopped }) => isStopped)).toEqual([true]);

  list = new AbortController();
  const again = ask(HIGHWAY);
  await settle();
  videos[1].start();
  expect((await again).src).toMatch(/^blob:/);
});

test("a browser that saves data loads no video, and still shows a kept picture", async () => {
  vi.stubGlobal("navigator", { connection: { saveData: true } });
  await expect(ask(HIGHWAY)).rejects.toThrow();
  await frames.keepFrame("highway", new Blob(["kept"]));
  expect((await ask(HIGHWAY)).src).toMatch(/^blob:/);
  expect(videos).toHaveLength(0);
});

test("a video that the page may not read gives no picture and is stopped", async () => {
  canRead = false;
  const picture = ask(HIGHWAY);
  await settle();
  videos[0].start();
  await expect(picture).rejects.toThrow("tainted");
  expect(videos[0].isStopped).toBe(true);
  expect(store.size).toBe(0);
});

test("a full store, or one that is turned off, still shows the picture", async () => {
  vi.stubGlobal("caches", {
    open: async () => {
      throw new Error("full");
    },
  });
  const picture = ask(HIGHWAY);
  await settle();
  videos[0].start();
  expect((await picture).src).toMatch(/^blob:/);
  await frames.forgetOtherFrames([]);
});

test("only the pictures of the saved cameras stay", async () => {
  await frames.keepFrame("highway", new Blob(["1"]));
  await frames.keepFrame("harbor", new Blob(["2"]));
  await frames.forgetOtherFrames(["harbor", "teide"]);
  expect(await frames.readFrame("highway")).toBeNull();
  expect(await (await frames.readFrame("harbor")).text()).toBe("2");
});
