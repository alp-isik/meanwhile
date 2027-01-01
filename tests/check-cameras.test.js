// The daily check of the cameras and live videos, with saved answers in place of the sources and YouTube.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadRoads } from "../src/cameras/roads/roads.js";
import { checkCameras, readLast } from "../tools/camera-check.js";
import { isOpen } from "../tools/open-hours.js";
import { isPicture, readWidth } from "../tools/picture-size.js";
import { pickToday } from "../tools/picture-state.js";
import { DEAD_VIDEO_DAYS, findLongDead } from "../tools/refresh/long-dead.js";

const DAY_1 = new Date("2026-12-25T04:23:00Z");
const DAY_2 = new Date("2026-12-26T04:23:00Z");
const DAY_3 = new Date("2026-12-27T04:23:00Z");
const EMPTY = { checkedAt: null, hidden: [], failing: {}, sourcesOut: {} };

// The first bytes of a GIF hold its width. count makes the bytes of each one different.
let count = 0;
function makePicture(width = 640) {
  const bytes = Buffer.alloc(20);
  bytes.write("GIF89a");
  bytes.writeUInt16LE(width, 6);
  bytes.writeUInt32LE((count += 1), 12);
  return new Response(bytes, { headers: { "last-modified": "Fri, 25 Dec 2026 04:00:00 GMT" } });
}

const makeCamera = (id, more) => ({
  id,
  source: { name: "Roads" },
  smallPicture: null,
  fullPicture: `https://roads.test/${id}.jpg`,
  isImageOnly: true,
  ...more,
});
const makeCameras = (length, name = "n") =>
  Array.from({ length }, (_, i) => makeCamera(`${name}${i}`));
const CAMERAS = ["a", "b", "c", "d", "e"].map((id) => makeCamera(id));
// They always work, so a few that fail are no large part of everything.
const OTHERS = makeCameras(100, "other").map((camera) => ({
  ...camera,
  source: { name: "Rivers" },
  fullPicture: `https://rivers.test/${camera.id}.jpg`,
}));

const FILMS = Array.from({ length: 60 }, (_, i) => ({
  id: `live-v${i}`,
  youtube: `v${i}`,
  source: { name: "A channel" },
}));
const makeVideo = (id, live = "live", embeddable = true) => ({
  id,
  snippet: { liveBroadcastContent: live, channelId: "UCabc", title: `Video ${id}` },
  status: { embeddable },
});

const failWith = (status) => () => new Response("", { status });
// answers: { address: () => Response }. Every other picture works.
let answers;
let videos;
let asked;
function answerYouTube(url) {
  if (url.pathname.endsWith("/playlistItems")) {
    return Response.json({ items: [{ contentDetails: { videoId: "new" } }] });
  }
  const ids = url.searchParams.get("id").split(",");
  expect(ids.length).toBeLessThanOrEqual(50);
  return Response.json({ items: videos.filter(({ id }) => ids.includes(id)) });
}
function answer(input) {
  const url = new URL(input);
  asked.push(String(input));
  if (answers[input]) {
    return answers[input]();
  }
  return url.host === "www.googleapis.com" ? answerYouTube(url) : makePicture();
}
const fail = (...ids) => {
  answers = Object.fromEntries(ids.map((id) => [`https://roads.test/${id}.jpg`, failWith(404)]));
};
// Every picture of the roads comes from answerRoad.
const answerRoads = (answerRoad) =>
  fetch.mockImplementation(async (address) =>
    String(address).includes("roads.test") ? answerRoad() : answer(address),
  );

let lines;
beforeEach(() => {
  answers = {};
  asked = [];
  lines = [];
  videos = [...FILMS.map(({ youtube }) => makeVideo(youtube)), makeVideo("new")];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (address) => answer(address)),
  );
  vi.stubEnv("YOUTUBE_KEY", "a-secret");
  vi.spyOn(console, "log").mockImplementation((line) => lines.push(line));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const check = (last, now, cameras = CAMERAS, options) =>
  checkCameras({ pictures: [...cameras, ...OTHERS], films: FILMS }, last, now, options);

describe("the live videos", () => {
  it("hides one that is gone and one that is not live at once, and shows them when they play again", async () => {
    const all = videos;
    videos = [makeVideo("v1", "none"), ...all.slice(2)];
    const down = await check(EMPTY, DAY_1);
    expect(down).toEqual({
      checkedAt: "2026-12-25T04:23:00Z",
      hidden: ["live-v0", "live-v1"],
      failing: { "live-v0": "2026-12-25", "live-v1": "2026-12-25" },
      sourcesOut: {},
    });
    expect(lines).toContain("live-v0 (v0, A channel) is gone");
    expect(lines).toContain("  live now: new Video new");
    videos = all;
    expect((await check(down, DAY_2)).hidden).toEqual([]);
  });

  it("names the new id of a stream that came back, and keeps it while the old one is dead", async () => {
    const films = [
      ...FILMS,
      { ...FILMS[0], id: "live-old", youtube: "old", name: "Bergen", spot: "The harbor" },
    ];
    const makeStream = (id, live) => {
      const video = makeVideo(id, live);
      return { ...video, snippet: { ...video.snippet, title: "Bergen harbor live" } };
    };
    const ask = (last, now) => checkCameras({ pictures: OTHERS, films }, last, now);
    const others = videos.filter(({ id }) => id !== "new");
    videos = [...others, makeStream("old", "none"), makeStream("new", "live")];
    const down = await ask(EMPTY, DAY_1);
    expect(down.moved).toEqual({ old: "new" });
    // YouTube does not know the old one any more.
    videos = [...others, makeStream("new", "live")];
    expect((await ask(down, DAY_2)).moved).toEqual({ old: "new" });
  });

  it("hides one that may not be shown on other pages", async () => {
    videos[0] = makeVideo("v0", "live", false);
    expect((await check(EMPTY, DAY_1)).hidden).toEqual(["live-v0"]);
  });

  it("keeps the last state without a key, and asks YouTube nothing", async () => {
    vi.stubEnv("YOUTUBE_KEY", "");
    const last = { ...EMPTY, hidden: ["live-v0"], failing: { "live-v0": "2026-12-20" } };
    expect(await check(last, DAY_1)).toMatchObject({ hidden: last.hidden, failing: last.failing });
    expect(asked.some((address) => address.includes("googleapis"))).toBe(false);
  });

  it("takes no video out of the lists for days on which nobody could ask YouTube", async () => {
    const DAY_90 = new Date("2027-03-25T04:23:00Z");
    const lists = { films: FILMS.map(({ id }) => id) };
    const findLeaving = (down) => findLongDead(down, lists, DAY_90, DEAD_VIDEO_DAYS).leaving;
    videos = videos.slice(1);
    const first = await check(EMPTY, DAY_1);
    vi.stubEnv("YOUTUBE_KEY", "");
    const withoutKey = await check(first, DAY_90);
    expect(withoutKey.hidden).toEqual(["live-v0"]);
    expect(findLeaving(withoutKey)).toEqual({});
    // With a new key it still does not play.
    vi.stubEnv("YOUTUBE_KEY", "a-secret");
    expect(findLeaving(await check(withoutKey, DAY_90))).toEqual({ films: ["live-v0"] });
  });

  it("asks no channel for a new id when the time is over", async () => {
    videos = videos.slice(1).with(0, makeVideo("v1", "none"));
    const down = await check(EMPTY, DAY_1, CAMERAS, { endsAt: 0 });
    expect(down.hidden).toEqual(["live-v0", "live-v1"]);
    expect(asked.filter((address) => address.includes("playlistItems"))).toEqual([]);
  });

  it("keeps the last state when YouTube refuses the question, and never prints the key", async () => {
    fetch.mockImplementation(async (address) =>
      String(address).includes("googleapis")
        ? Response.json({ error: { message: "quota" } }, { status: 403 })
        : answer(address),
    );
    expect((await check({ ...EMPTY, hidden: ["live-v2"] }, DAY_1)).hidden).toEqual(["live-v2"]);
    expect(lines.join("\n")).toContain("quota");
    expect(lines.join("\n")).not.toContain("a-secret");
  });
});

describe("the pictures", () => {
  it("hides a camera on the second day it fails, and shows it when it works again", async () => {
    fail("a");
    const first = await check(EMPTY, DAY_1);
    expect(first).toMatchObject({ hidden: [], failing: { a: "2026-12-25" } });
    // A second check on the same day proves nothing new.
    expect((await check(first, DAY_1)).hidden).toEqual([]);
    const second = await check(first, DAY_2);
    expect(second).toMatchObject({ hidden: ["a"], failing: { a: "2026-12-25" } });
    fail();
    const third = await check(second, DAY_2);
    expect(third.hidden).toEqual([]);
    expect(third.failing).toEqual({});
  });

  it("asks a camera that failed a second time", async () => {
    const replies = [failWith(500), makePicture];
    answers["https://roads.test/a.jpg"] = () => replies.shift()();
    expect((await check(EMPTY, DAY_1)).failing).toEqual({});
  });

  it("changes nothing of a source when more than half of it fails", async () => {
    fail("b", "c", "d");
    const last = { ...EMPTY, hidden: ["a"], failing: { a: "2026-12-20", b: "2026-12-24" } };
    const down = await check(last, DAY_2);
    expect(down.hidden).toEqual(["a"]);
    expect(down.failing).toEqual(last.failing);
    expect(lines.join("\n")).toContain("Roads: 3 of 5 fail. Too many");
  });

  it("forgets a camera that is in no list any more", async () => {
    const last = { ...EMPTY, hidden: ["old"], failing: { old: "2026-12-20" } };
    const down = await check(last, DAY_2);
    expect(down.hidden).toEqual([]);
    expect(down.failing).toEqual({});
  });

  it("knows the notice of a source by its width, and one that three cameras share", async () => {
    const cameras = makeCameras(9).map((camera) => ({ ...camera, cardWidth: 320 }));
    answers["https://roads.test/n0.jpg"] = () => makePicture(320);
    for (const id of ["n1", "n2", "n3"]) {
      answers[`https://roads.test/${id}.jpg`] = () => new Response("GIF89a, the same bytes");
    }
    const { failing } = await check(EMPTY, DAY_1, cameras);
    expect(Object.keys(failing)).toEqual(["n0", "n1", "n2", "n3"]);
  });

  it("wants the time of a picture only when the app wants it, and not when a video shows in its place", async () => {
    const noTime = () => new Response("GIF89a without a time");
    answers = { "https://roads.test/a.jpg": noTime, "https://roads.test/b.jpg": noTime };
    answers["https://roads.test/c.jpg"] = () => new Response("GIF89a from the video");
    const video = "https://roads.test/c.m3u8";
    const cameras = CAMERAS.with(1, makeCamera("b", { isImageOnly: false })).with(
      2,
      makeCamera("c", { isImageOnly: false, video }),
    );
    expect((await check(EMPTY, DAY_1, cameras)).failing).toEqual({ b: "2026-12-25" });
  });

  it("asks a camera with only a video for its playlist, and leaves out one with a saved picture", async () => {
    const makeVideoCamera = (id, more) =>
      makeCamera(id, {
        fullPicture: null,
        isImageOnly: undefined,
        video: `https://roads.test/${id}.m3u8`,
        ...more,
      });
    const cameras = ["v1", "v2", "v3", "v4", "v5", "v6", "v7"].map((id) => makeVideoCamera(id));
    const still = { address: "stills/v.webp", takenAt: "2026-12-26T21:15:40Z" };
    for (const { video } of cameras) {
      answers[video] = () => new Response("#EXTM3U\n#EXT-X-VERSION:3\n");
    }
    answers["https://roads.test/v1.m3u8"] = failWith(404);
    answers["https://roads.test/v2.m3u8"] = () => new Response("<html>Not found</html>");
    // The host does not send all of its certificates, so only a browser can tell.
    answers["https://roads.test/v3.m3u8"] = () => {
      throw new TypeError("fetch failed", { cause: { code: "UNABLE_TO_GET_ISSUER_CERT_LOCALLY" } });
    };
    const down = await check(EMPTY, DAY_1, [...cameras, makeVideoCamera("v8", { still })]);
    expect(down.failing).toEqual({ v1: "2026-12-25", v2: "2026-12-25" });
    expect(asked).not.toContain("https://roads.test/v8.m3u8");
  });

  it("asks nothing of a source that wants no tools, and hides none of its cameras", async () => {
    const closed = makeCamera("closed", { isClosedToTools: true });
    answers[closed.fullPicture] = failWith(403);
    const first = await check(EMPTY, DAY_1, [...CAMERAS, closed]);
    const down = await check(first, DAY_2, [...CAMERAS, closed]);
    expect(asked).not.toContain(closed.fullPicture);
    expect(down.failing).toEqual({});
    expect(down.hidden).toEqual([]);
  });

  it("asks the open list of Norway once, and not for each camera", async () => {
    const list = "https://norway.test/ows?request=GetFeature";
    const cameras = ["1", "2", "3"].map((id) =>
      makeCamera(id, {
        downSign: { page: `${list}&CQL_FILTER=cameraId='${id}'`, words: "Unavailable" },
      }),
    );
    answers[list] = () =>
      Response.json({
        features: [
          { properties: { cameraId: "1", still: "Unavailable" } },
          { properties: { cameraId: "2", still: "Available" } },
        ],
      });
    expect((await check(EMPTY, DAY_1, cameras)).failing).toEqual({ 1: "2026-12-25" });
    expect(asked.filter((address) => address.includes("norway"))).toEqual([list]);
  });

  it("asks for the last three pictures of a camera that names them by the clock", async () => {
    const pictures = {
      a: ["20261225_0410"],
      b: ["20261225_0410", "20261225_0400", "20261225_0350"],
    };
    vi.spyOn(Date, "now").mockReturnValue(DAY_1.getTime() - 5 * 60 * 1000);
    const cameras = CAMERAS.map((camera) => ({
      ...camera,
      fullPicture: `https://roads.test/${camera.id}/{time}.jpg`,
      clock: { everyMinutes: 10, atMinute: 0 },
    }));
    for (const [id, times] of Object.entries(pictures)) {
      times.forEach((time) => (answers[`https://roads.test/${id}/${time}.jpg`] = failWith(404)));
    }
    expect((await check(EMPTY, DAY_1, cameras)).failing).toEqual({ b: "2026-12-25" });
    expect(lines).toContain("  1 answers 404: b");
  });

  it("reads the open list of British Columbia, also next to a camera with only a video", async () => {
    const cameras = ["7", "8"].map((id) =>
      makeCamera(id, { fullPicture: `https://www.drivebc.ca/images/${id}.jpg` }),
    );
    const video = "https://roads.test/v.m3u8";
    answers[video] = () => new Response("#EXTM3U\n");
    answers["https://www.drivebc.ca/api/webcams/"] = () =>
      Response.json([
        { id: 7, is_on: false },
        { id: 8, is_on: true },
      ]);
    const all = [...cameras, makeCamera("v", { fullPicture: null, video })];
    expect((await check(EMPTY, DAY_1, all)).failing).toEqual({ 7: "2026-12-25" });
  });

  it("judges no camera by the silence of a host that has had enough", async () => {
    let questions = 0;
    answerRoads(() => ((questions += 1) > 70 ? failWith(429)() : makePicture()));
    expect((await check(EMPTY, DAY_1, makeCameras(200))).failing).toEqual({});
    expect(questions).toBeLessThan(100);
  });

  it("never asks one host more than four things at once", async () => {
    let open = 0;
    let most = 0;
    answerRoads(async () => {
      most = Math.max(most, (open += 1));
      await new Promise((resolve) => setTimeout(resolve, 1));
      open -= 1;
      return makePicture();
    });
    await check(EMPTY, DAY_1, makeCameras(30));
    expect(most).toBe(4);
  });
});

describe("a check without time for all cameras", () => {
  it("judges the ones that had their turn, and the others keep their last state", async () => {
    let questions = 0;
    let time = 0;
    vi.spyOn(Date, "now").mockImplementation(() => time);
    answerRoads(() => {
      questions += 1;
      // The time is over with the tenth question.
      time = questions < 10 ? 0 : 1000;
      return makePicture();
    });
    const cameras = makeCameras(200);
    const ids = cameras.map(({ id }) => id);
    const failing = Object.fromEntries(ids.map((id) => [id, "2026-12-20"]));
    const down = await check({ ...EMPTY, failing }, DAY_1, cameras, { endsAt: 1000 });
    expect(questions).toBeLessThan(20);
    expect(Object.keys(down.failing)).toHaveLength(200 - questions);
    expect(down.hidden).toEqual([]);
    expect(lines.join("\n")).toMatch(/::warning::The time was over with \d+ of 300 cameras judged/);
  });
});

describe("a check of very many hosts", () => {
  it("asks only some hosts at the same time, the largest first, and still judges all", async () => {
    const open = new Map();
    let most = 0;
    const askedHosts = [];
    vi.stubGlobal("fetch", async (input) => {
      const { host } = new URL(input);
      if (host === "www.googleapis.com") {
        return answer(input);
      }
      askedHosts.push(host);
      open.set(host, (open.get(host) ?? 0) + 1);
      most = Math.max(most, [...open.values()].filter((questions) => questions > 0).length);
      await new Promise((resolve) => setTimeout(resolve, 1));
      open.set(host, open.get(host) - 1);
      return host === "h7.test" ? new Response("", { status: 404 }) : makePicture();
    });
    const small = makeCameras(500).map((camera, i) => ({
      ...camera,
      source: { name: `Source ${i}` },
      fullPicture: `https://h${i}.test/a.jpg`,
    }));
    const large = makeCameras(30, "large").map((camera) => ({
      ...camera,
      source: { name: "The largest" },
      fullPicture: `https://large.test/${camera.id}.jpg`,
    }));
    const down = await check(EMPTY, DAY_1, [...small, ...large]);
    expect(most).toBeLessThanOrEqual(100);
    expect(askedHosts.indexOf("large.test")).toBeLessThan(askedHosts.indexOf("h0.test"));
    expect(new Set(askedHosts).size).toBe(502);
    expect(down.sourcesOut).toEqual({ "Source 7": "2026-12-25" });
  });
});

describe("a source that fails as a whole", () => {
  const IDS = CAMERAS.map(({ id }) => id);
  const ONTARIO =
    "Ontario 511. Contains information licensed under the Open Government Licence – Ontario";
  const failAll = (status) => {
    answers = Object.fromEntries(
      IDS.map((id) => [`https://roads.test/${id}.jpg`, failWith(status)]),
    );
  };
  const findWarnings = () => lines.filter((line) => line.startsWith("::warning::"));

  it("brings a warning on the third day, and keeps its dots", async () => {
    failAll(404);
    const first = await check(EMPTY, DAY_1);
    expect(first.sourcesOut).toEqual({ Roads: "2026-12-25" });
    const second = await check(first, DAY_2);
    expect(findWarnings()).toEqual([]);
    const third = await check(second, DAY_3);
    expect(findWarnings()).toEqual([
      "::warning::Roads may be gone (day 3, 5 of 5: answers 404). Its dots stay. Look for its new address, or take it out of the lists.",
    ]);
    expect(third).toMatchObject({ hidden: [], sourcesOut: { Roads: "2026-12-25" } });
  });

  it("begins to count again after a day on which it works", async () => {
    failAll(404);
    const first = await check(EMPTY, DAY_1);
    fail();
    const second = await check(first, DAY_2);
    expect(second.sourcesOut).toEqual({});
    failAll(404);
    expect((await check(second, DAY_3)).sourcesOut).toEqual({ Roads: "2026-12-27" });
    expect(findWarnings()).toEqual([]);
  });

  it("says in other words that it refuses the job", async () => {
    failAll(403);
    await check({ ...EMPTY, sourcesOut: { Roads: "2026-12-25" } }, DAY_3);
    expect(findWarnings()).toHaveLength(1);
    expect(findWarnings()[0]).toContain("Roads refuses this job (day 3, 5 of 5: answers 403).");
  });

  it("brings no warning for a refusal that is known, but one when its answer changes", async () => {
    const cameras = CAMERAS.map((camera) => ({ ...camera, source: { name: ONTARIO } }));
    const last = { ...EMPTY, sourcesOut: { [ONTARIO]: "2026-12-01" } };
    failAll(403);
    await check(last, DAY_3, cameras);
    expect(findWarnings()).toEqual([]);
    expect(lines).toContain(`${ONTARIO} refuses this job, as we know.`);
    failAll(404);
    await check(last, DAY_3, cameras);
    expect(findWarnings()[0]).toContain("may be gone (day 27, 5 of 5: answers 404)");
  });
});

describe("a source that shows its pictures only at some hours", () => {
  const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const cameras = CAMERAS.map((camera) => ({
    ...camera,
    zone: "Europe/London",
    openHours: [
      { days: WEEKDAYS, from: 7, to: 18 },
      { days: ["Sat"], from: 7, to: 13 },
    ],
  }));
  const sendNotices = () => answerRoads(() => new Response("GIF89a, the same notice"));
  const findRoads = () => asked.filter((address) => address.includes("roads.test"));

  it("is not asked at night, keeps the state of its cameras, and is not out any more", async () => {
    sendNotices();
    const last = {
      ...EMPTY,
      hidden: ["a"],
      failing: { a: "2026-12-20", b: "2026-12-24" },
      sourcesOut: { Roads: "2026-12-23" },
    };
    const down = await check(last, DAY_1, cameras);
    expect(findRoads()).toEqual([]);
    expect(down).toMatchObject({ hidden: ["a"], failing: last.failing });
    expect(down.sourcesOut).toEqual({});
    expect(lines.filter((line) => line.startsWith("::warning::"))).toEqual([]);
    expect(lines).toContain("Roads: not asked outside its hours. All keep their last state");
  });

  it("is judged as every other source by day", async () => {
    fail("a");
    const byDay = await check(EMPTY, new Date("2026-12-28T12:00:00Z"), cameras);
    expect(byDay.failing).toEqual({ a: "2026-12-28" });
    sendNotices();
    const allDown = await check(EMPTY, new Date("2026-12-28T12:00:00Z"), cameras);
    expect(allDown.sourcesOut).toEqual({ Roads: "2026-12-28" });
  });

  it.each([
    ["2026-12-28T06:59:00Z", false, "a Monday before it opens"],
    ["2026-12-28T07:00:00Z", true, "a Monday when it opens"],
    ["2026-12-28T17:59:00Z", true, "a Monday before it closes"],
    ["2026-12-28T18:00:00Z", false, "a Monday when it closes"],
    ["2026-07-06T06:30:00Z", true, "a Monday at 7:30 in summer time"],
    ["2026-07-06T17:30:00Z", false, "a Monday at 18:30 in summer time"],
    ["2026-12-26T12:59:00Z", true, "a Saturday before it closes"],
    ["2026-12-26T13:00:00Z", false, "a Saturday when it closes"],
    ["2026-12-27T10:00:00Z", false, "a Sunday"],
  ])("at %s its hours say %s: %s", (now, open) => {
    expect(isOpen(cameras[0], new Date(now))).toBe(open);
  });

  it("stands with its hours in the list of Nottinghamshire", async () => {
    const [camera] = await loadRoads("nottinghamshire");
    expect(isOpen(camera, DAY_1)).toBe(false);
    expect(isOpen(camera, new Date("2026-12-28T12:00:00Z"))).toBe(true);
  });
});

describe("a check that cannot be right", () => {
  const LAST = {
    checkedAt: "2026-12-24T04:23:00Z",
    hidden: ["live-v9"],
    failing: {},
    sourcesOut: {},
  };

  it("hides nothing new when more than 10% of the videos would go, and says so in the job", async () => {
    videos = videos.slice(6);
    expect((await check(LAST, DAY_1)).hidden).toHaveLength(6);
    // Seven new ones, and one that is hidden already.
    videos = videos.slice(2);
    const last = { ...LAST, hidden: ["live-v3"], failing: { "live-v3": "2026-12-20" } };
    expect(await check(last, DAY_1)).toEqual({ ...last, checkedAt: "2026-12-25T04:23:00Z" });
    expect(lines.at(-1)).toBe(
      "::warning::The check would hide 8: that is too much, so it hides nothing new. 1 stay hidden, 0 show again.",
    );
  });

  it("goes on when many videos ended over the months", async () => {
    videos = videos.slice(12);
    const hidden = Array.from({ length: 11 }, (_, i) => `live-v${i}`);
    const failing = Object.fromEntries(hidden.map((id) => [id, "2026-12-20"]));
    expect((await check({ ...LAST, hidden, failing }, DAY_1)).hidden).toHaveLength(12);
  });

  it("still shows again what works when too much would go", async () => {
    videos = videos.slice(8);
    const days = { "live-v3": "2026-12-20", "live-v9": "2026-12-20", a: "2026-12-20" };
    const last = { ...LAST, hidden: ["live-v3", "live-v9", "a"], failing: days };
    const down = await check(last, DAY_1);
    expect(down.hidden).toEqual(["live-v3"]);
    expect(down.failing).toEqual({ "live-v3": "2026-12-20" });
    expect(lines.at(-1)).toMatch(/^::warning::.* 1 stay hidden, 2 show again\.$/);
  });

  it("hides nothing new when more than 5% of everything would go", async () => {
    // 60 videos, 100 rivers and 40 roads: 5% are 10.
    const roads = makeCameras(40);
    const days = Object.fromEntries(roads.map(({ id }) => [id, "2026-12-24"]));
    const last = { ...LAST, hidden: [], failing: days };
    fail(...roads.slice(0, 10).map(({ id }) => id));
    expect((await check(last, DAY_1, roads)).hidden).toHaveLength(10);
    fail(...roads.slice(0, 11).map(({ id }) => id));
    const down = await check(last, DAY_1, roads);
    expect(down.hidden).toEqual([]);
    // The first day of those that still fail stays, and a check that may be wrong begins no new one.
    expect(Object.keys(down.failing)).toHaveLength(11);
  });
});

describe("the last down.json", () => {
  const write = async (text) => {
    const folder = await fs.promises.mkdtemp(path.join(os.tmpdir(), "down-test-"));
    await fs.promises.writeFile(path.join(folder, "down.json"), text);
    return path.join(folder, "down.json");
  };

  it("is read from the file that the job took from the site", async () => {
    const last = { checkedAt: "2026-12-25T04:23:00Z", hidden: ["a"], failing: { a: "2026-12-24" } };
    // A file from before the sources had their days.
    expect(await readLast(await write(JSON.stringify(last)))).toEqual({ ...last, sourcesOut: {} });
    const withSources = { ...last, sourcesOut: { Roads: "2026-12-24" } };
    expect(await readLast(await write(JSON.stringify(withSources)))).toEqual(withSources);
    expect(asked).toEqual([]);
  });

  it("is empty when there is none, or a page in its place", async () => {
    expect(await readLast("no-such-folder/down.json")).toEqual(EMPTY);
    expect(await readLast(await write("<h1>Not found</h1>"))).toEqual(EMPTY);
  });
});

describe("the pictures that we copy next to the page", () => {
  const COPIES = ["1", "2", "3"].map((number) =>
    makeCamera(`park${number}`, {
      source: { name: "Parks" },
      fullPicture: `parks/${number}.jpg`,
      timesFile: "parks/parks.json",
    }),
  );
  const fresh = () => new Date().toISOString();
  const check = (last, now, copyTimes) =>
    checkCameras({ pictures: [...OTHERS, ...COPIES], films: [] }, last, now, { copyTimes });

  it("are judged by their times, and nobody is asked for them", async () => {
    const times = { "parks/1.jpg": fresh(), "parks/2.jpg": fresh(), "parks/3.jpg": DAY_1 };
    const first = await check(EMPTY, DAY_1, times);
    expect(first.hidden).toEqual([]);
    expect((await check(first, DAY_2, times)).hidden).toEqual(["park3"]);
    expect(asked.filter((address) => address.includes("parks"))).toEqual([]);
  });

  it("keep their last state without the file of the times", async () => {
    const last = { ...EMPTY, hidden: ["park3"], failing: { park3: "2026-12-24" } };
    expect((await check(last, DAY_2, null)).hidden).toEqual(["park3"]);
  });
});

it("the job checks the cameras in the daily run, and not in the hourly one", () => {
  const job = fs.readFileSync(
    new URL("../.github/workflows/deploy-pages.yml", import.meta.url),
    "utf8",
  );
  const [daily, hourly] = [...job.matchAll(/- cron: "(.+)"/g)].map(([, time]) => time);
  expect(job).toContain(
    `if: github.event_name == 'workflow_dispatch' || github.event.schedule == '${daily}'`,
  );
  expect(job).not.toContain(`'${hourly}'`);
});

describe("the bytes of a picture", () => {
  it("tell the width of a JPEG behind its other parts", () => {
    const bytes = Buffer.from("ffd8ffe000040000ffc400041111ffc0000b0801e00280", "hex");
    expect(isPicture(bytes)).toBe(true);
    expect(readWidth(bytes)).toBe(640);
  });

  it("tell a page of text from a picture", () => {
    expect(isPicture(Buffer.from("<html>Page not found</html>"))).toBe(false);
  });
});

describe("the turns of the days", () => {
  const DAY_MS = 24 * 60 * 60 * 1000;

  it("asks all cameras of a host of normal size each day", () => {
    expect(pickToday(CAMERAS, DAY_3.getTime())).toEqual(CAMERAS);
  });

  it("asks a very large host in parts, and each camera in two days", () => {
    const many = Array.from({ length: 3835 }, (_, i) => i);
    const days = [0, 1].map((day) => pickToday(many, DAY_3.getTime() + day * DAY_MS));
    expect(days.map(({ length }) => length).sort()).toEqual([1917, 1918]);
    expect(new Set(days.flat()).size).toBe(3835);
  });
});
