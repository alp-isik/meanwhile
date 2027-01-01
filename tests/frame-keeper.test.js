// The small picture that stays of a saved camera with only a live video, while it plays on the screen.
import { beforeEach, expect, test, vi } from "vitest";
import { createFrameKeeper } from "../src/saved/frame-keeper.js";

const kept = vi.hoisted(() => []);
vi.mock("../src/saved/kept-frames.js", () => ({
  takeFrame: async (video) => `frame of ${video.name}`,
  keepFrame: async (id, frame) => kept.push([id, frame]),
}));

const HIGHWAY = { id: "highway", video: "https://a.example/list.m3u8", fullPicture: null };
let screen;
let isSaved;
let everySecond;

beforeEach(() => {
  kept.length = 0;
  screen = { camera: HIGHWAY, video: { name: "highway" } };
  isSaved = true;
  everySecond = createFrameKeeper({
    isInPanel: () => isSaved,
    getCamera: () => screen.camera,
    getVideo: () => screen.video,
  });
});

async function wait(seconds) {
  for (let i = 0; i < seconds; i++) {
    everySecond();
    await Promise.resolve();
  }
}

test("a saved one is kept once when it plays, and anew the next time", async () => {
  const { video } = screen;
  screen.video = null;
  await wait(3);
  expect(kept).toEqual([]);
  screen.video = video;
  await wait(3);
  expect(kept).toEqual([["highway", "frame of highway"]]);
  screen = { camera: null, video: null };
  await wait(1);
  screen = { camera: HIGHWAY, video: { name: "highway later" } };
  await wait(3);
  expect(kept.at(-1)).toEqual(["highway", "frame of highway later"]);
  expect(kept).toHaveLength(2);
});

test("one that gets saved while it plays is kept then", async () => {
  isSaved = false;
  await wait(3);
  expect(kept).toEqual([]);
  isSaved = true;
  await wait(3);
  expect(kept).toHaveLength(1);
});

test("a camera with a picture of its own needs none", async () => {
  screen.camera = { ...HIGHWAY, fullPicture: "https://a.example/now.jpg" };
  await wait(3);
  expect(kept).toEqual([]);
});
