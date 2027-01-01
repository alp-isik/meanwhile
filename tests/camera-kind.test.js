// What a camera shows, as its chip and the label of its dot say it.
import { afterEach, expect, test, vi } from "vitest";
import { getExpectedKind, getKind, isOfKind } from "../src/cameras/camera-kind.js";

const PICTURE = { id: "hanko" };
const FILM = { id: "live-tromso", youtube: "abc" };
const STATION = { id: "live-space-station", youtube: "def", isInSpace: true };
const WEBCAM = { id: "windy-7", windy: 7 };
const STREAM = { id: "pier", video: "https://a.example/pier.m3u8" };
const CLIP = { id: "peak", fullPicture: "a.jpg", ownPlayer: "https://a.example/player" };
// Light for 10 minutes at the start of every second hour.
const DEEP_SEA = {
  ...STREAM,
  lamps: { everyHours: 2, atMinute: 0, forMinutes: 10, wholeDays: [] },
};

afterEach(() => vi.useRealTimers());

test("a stream is live, a picture is a camera, and Windy has webcams", () => {
  expect([PICTURE, FILM, STATION, WEBCAM].map((camera) => getKind(camera, false))).toEqual([
    "camera",
    "live",
    "live",
    "webcam",
  ]);
});

test("a short video in the player of its source is never called live, and stands with the photos", () => {
  expect([getKind(CLIP, false), getExpectedKind(CLIP)]).toEqual(["clip", "clip"]);
  expect(["pictures", "films", "webcams"].filter((kind) => isOfKind(CLIP, kind))).toEqual([
    "pictures",
  ]);
});

test("a camera with a stream is live only while the stream plays", () => {
  expect(getKind(STREAM, true)).toBe("live");
  expect(getKind(STREAM, false)).toBe("camera");
  expect(getKind(STREAM, true, true)).toBe("paused");
});

test("the filter shows a camera with a video under live videos, also when it has a photo too", () => {
  const listKinds = (camera) =>
    ["all", "pictures", "films", "webcams"].filter((kind) => isOfKind(camera, kind));
  expect(listKinds(PICTURE)).toEqual(["all", "pictures"]);
  expect(listKinds(FILM)).toEqual(["all", "films"]);
  expect(listKinds({ ...STREAM, fullPicture: "https://a.example/pier.jpg" })).toEqual([
    "all",
    "films",
  ]);
  expect(listKinds(DEEP_SEA)).toEqual(["all", "films"]);
  expect(listKinds(WEBCAM)).toEqual(["all", "webcams"]);
});

test("before a press the lamps say what the deep sea shows", () => {
  expect(getExpectedKind(STREAM)).toBe("live");
  expect(getExpectedKind(PICTURE)).toBe("camera");
  vi.useFakeTimers({ now: Date.parse("2026-12-25T12:05:00Z") });
  expect(getExpectedKind(DEEP_SEA)).toBe("live");
  vi.setSystemTime(Date.parse("2026-12-25T12:30:00Z"));
  expect(getExpectedKind(DEEP_SEA)).toBe("camera");
});
