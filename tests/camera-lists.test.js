// How the lists come in: a few dots in each frame, one country after the other, and Windy after all of ours. What a visitor sees of it
// is in main.test.js.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createCameraLists } from "../src/cameras/camera-lists.js";

const parts = vi.hoisted(() => ({}));

vi.mock("../src/take-breath.js", () => ({
  takeBreath: async () => (parts.frame += 1),
  takeRest: async () => {},
}));
vi.mock("../src/cameras/cameras.js", async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, loadCameras: async () => real.createCameras([]) };
});
vi.mock("../src/cameras/roads/roads.js", () => ({
  ROAD_COUNTRY_NAMES: ["norway", "iowa"],
  ONLY_VIDEO_COUNTRIES: new Set(["delaware"]),
  findRoadCountry: (id) => /^road-(norway|iowa|alaska|delaware|seattle)-/.exec(id)?.[1] ?? null,
  async loadRoads(country) {
    parts.asked.push(country);
    if (parts.isCut) {
      throw new Error("no line");
    }
    return ROADS[country] ?? makeCameras(`road-${country}`, 400);
  },
}));
vi.mock("../src/films/more-films.js", async (importOriginal) => ({
  ...(await importOriginal()),
  loadMoreFilms: async () => makeCameras("live-more", 2),
}));
vi.mock("../src/windy/windy-dots.js", () => ({
  NEAR: 3,
  createWindyDots(_, __, options) {
    parts.windyDots.push(options);
    return {
      cameras: { all: parts.webcams },
      hasDots: () => true,
      isSilent: () => false,
      giveWay() {},
      dots: { setVisible() {} },
    };
  },
}));

const mayWindyShow = () => parts.windyDots.some(({ mayShow }) => mayShow());

const makeCameras = (start, count) =>
  Array.from({ length: count }, (_, i) => ({
    id: `${start}-${i}`,
    latitude: i / 10,
    longitude: 0,
  }));

// They have no picture, and stand far from all others.
const VIDEO_ROADS = [
  {
    id: "road-delaware-a",
    latitude: 60,
    longitude: 100,
    fullPicture: null,
    video: "https://a.example/a.m3u8",
  },
];

// The first two have a video and a photo.
const MIXED_ROADS = makeCameras("road-seattle", 4).map((camera, i) => ({
  ...camera,
  longitude: 50,
  fullPicture: `https://a.example/${i}.jpg`,
  ...(i < 2 && { video: `https://a.example/${i}.m3u8` }),
}));
// A photo 11 km from the video of Delaware.
const NEAR_ROADS = [{ id: "road-alaska-a", latitude: 60.1, longitude: 100, fullPicture: "a.jpg" }];
const ROADS = { alaska: NEAR_ROADS, delaware: VIDEO_ROADS, seattle: MIXED_ROADS };

let onList;
let page;

async function start() {
  onList = vi.fn();
  const lists = createCameraLists({
    windy: { find: () => null },
    createDots(cameras, look) {
      const add = ({ all }) => parts.dots.push({ frame: parts.frame, look, first: all[0]?.id });
      add(cameras);
      return { add, setVisible() {}, showSaved() {} };
    },
    onDots() {},
    onList,
  });
  await lists.start();
  lists.showKind("all");
  Object.assign(parts, { bestDots: parts.dots, dots: [], frame: 0 });
  return lists;
}

beforeEach(() => {
  Object.assign(parts, {
    frame: 0,
    dots: [],
    windyDots: [],
    webcams: [],
    asked: [],
    isCut: false,
  });
  page = new EventTarget();
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  vi.stubGlobal("removeEventListener", page.removeEventListener.bind(page));
  vi.stubGlobal("navigator", {});
  vi.stubGlobal("fetch", async () => new Response("", { status: 404 }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("the best ones come in one frame for each kind, so none is long", async () => {
  await start();
  expect(parts.bestDots.map(({ frame }) => frame)).toEqual([1, 2, 3, 4]);
});

test("the videos come before the roads, and each frame gets one part of one country", async () => {
  const lists = await start();
  await lists.askRoads(["norway", "iowa"]);
  expect(parts.dots).toEqual([
    { frame: 1, look: "film", first: "live-more-0" },
    { frame: 2, look: "film", first: "live-more-0" },
    { frame: 3, look: "road", first: "road-norway-0" },
    { frame: 4, look: "road", first: "road-norway-300" },
    { frame: 5, look: "road", first: "road-iowa-0" },
    { frame: 6, look: "road", first: "road-iowa-300" },
  ]);
  expect(onList.mock.calls).toEqual([["films"], ["roads"], ["roads"]]);
});

test("a road camera that has its dot opens at once, also while the rest of its list is on the way", async () => {
  const lists = await start();
  const all = lists.askRoads(["norway"]);
  while (lists.find("road-norway-0") === null) {
    await Promise.resolve();
  }
  expect(lists.find("road-norway-399")).toBeNull();
  expect(lists.isWaitingFor("road-norway-0")).toBe(false);
  expect(lists.isWaitingFor("road-norway-399")).toBe(true);
  await all;
  expect(lists.isWaitingFor("road-norway-399")).toBe(false);
});

test("Windy shows only after our last list, and never in a camera or beside only live videos", async () => {
  const lists = await start();
  let isOnGlobe = true;
  lists.startWindy({}, () => isOnGlobe);
  expect(mayWindyShow()).toBe(false);
  await lists.loadAll();
  expect(mayWindyShow()).toBe(true);
  expect(lists.showsWindy()).toBe(true);
  isOnGlobe = false;
  expect(mayWindyShow()).toBe(false);
  isOnGlobe = true;
  lists.showKind("films");
  expect(mayWindyShow()).toBe(false);
  expect(lists.showsWindy()).toBe(false);
});

test("who saves data gets no list ahead, and Windy waits for none", async () => {
  vi.stubGlobal("navigator", { connection: { saveData: true } });
  const lists = await start();
  lists.startWindy({}, () => true);
  await lists.loadAll();
  expect(parts.dots).toEqual([]);
  expect(mayWindyShow()).toBe(true);
});

test("under webcams they show from any height, wait for no list of ours and give way to none", async () => {
  const lists = await start();
  lists.startWindy({}, () => true);
  lists.showKind("webcams");
  const [{ farthest, getPointsBefore }] = parts.windyDots.filter(({ mayShow }) => mayShow());
  expect(farthest).toBe(Infinity);
  expect(getPointsBefore()).toHaveLength(0);
  await lists.loadAll();
  lists.showKind("all");
  expect(parts.windyDots.filter(({ mayShow }) => mayShow())).toMatchObject([{ farthest: 3 }]);
});

test("the webcams of Windy show under all and under webcams, and there random finds them", async () => {
  const lists = await start();
  lists.startWindy({}, () => true);
  await lists.loadAll();
  const mayShow = ["all", "pictures", "films", "webcams"].filter((kind) => {
    lists.showKind(kind);
    return mayWindyShow();
  });
  expect(mayShow).toEqual(["all", "webcams"]);
  // Nobody knows all webcams, so the nearest one of ours counts.
  const here = { latitude: 0, longitude: 0 };
  expect(lists.findNearest(here, "webcams")).toEqual(lists.findNearest(here, "all"));
  expect(lists.pickWebcam(null)).toBe(null);
  parts.webcams.push(...makeCameras("windy", 2));
  expect(lists.pickWebcam(parts.webcams[0])).toBe(parts.webcams[1]);
});

test("the sunrise tour goes only to the chosen kind, and the search finds all of them", async () => {
  const lists = await start();
  await lists.askMoreFilms();
  const hasFilm = (list) => list.some(({ id }) => id.startsWith("live-more"));
  expect(hasFilm(lists.getNamedShown())).toBe(true);
  lists.showKind("pictures");
  expect(hasFilm(lists.getNamedShown())).toBe(false);
  expect(hasFilm(lists.getNamed())).toBe(true);
});

describe("the road cameras with only a video", () => {
  const PLACE = { latitude: 60, longitude: 100 };
  const canPlay = (answer) =>
    vi.stubGlobal("document", { createElement: () => ({ canPlayType: () => answer }) });
  const listShown = (lists) =>
    lists.shown.more.flatMap(({ cameras }) => cameras.all).map(({ id }) => id);

  test("show under all and under live videos, not under cameras", async () => {
    canPlay("maybe");
    const lists = await start();
    await lists.askRoads(["delaware"]);
    expect(listShown(lists)).toContain("road-delaware-a");
    lists.showKind("films");
    expect(listShown(lists)).toContain("road-delaware-a");
    lists.showKind("pictures");
    expect(listShown(lists)).not.toContain("road-delaware-a");
  });

  test("a town leads to its own one, and not to a photo of a road further away", async () => {
    canPlay("maybe");
    const lists = await start();
    await lists.askRoads(["alaska", "delaware"]);
    expect(lists.findMoreInTown(PLACE, "all", 25).id).toBe("road-delaware-a");
    expect(lists.findMoreInTown(PLACE, "pictures", 25)).toBe(null);
    lists.showKind("pictures");
    await lists.askRoads(["alaska"]);
    expect(lists.findMoreInTown(PLACE, "pictures", 25).id).toBe("road-alaska-a");
  });

  test("are the nearest one, and a step of the walk, only where they play", async () => {
    const lists = await start();
    await lists.askRoads(["norway", "delaware"]);
    const listVisited = () =>
      lists.getShownToVisit().flatMap(({ cameras }) => cameras.all.map(({ id }) => id));
    canPlay("maybe");
    expect(lists.findNearest(PLACE, "all").camera.id).toBe("road-delaware-a");
    expect(listVisited()).toContain("road-delaware-a");
    canPlay("");
    expect(lists.findNearest(PLACE, "all").camera.id).not.toBe("road-delaware-a");
    expect(listVisited()).not.toContain("road-delaware-a");
    // A link to it still opens it, and its dot stays.
    expect(lists.find("road-delaware-a")).toMatchObject({ id: "road-delaware-a" });
    expect(listShown(lists)).toContain("road-delaware-a");
  });
});

describe("the road cameras with a video and a photo", () => {
  const listRoads = (lists) =>
    lists.shown.more
      .flatMap(({ cameras }) => cameras.all)
      .map(({ id }) => id)
      .filter((id) => id.startsWith("road-seattle"));
  const VIDEOS = ["road-seattle-0", "road-seattle-1"];
  const PHOTOS = ["road-seattle-2", "road-seattle-3"];

  test("show under live videos, and the others under photos, when the filter comes after them", async () => {
    const lists = await start();
    await lists.askRoads(["seattle"]);
    expect(listRoads(lists)).toEqual([...VIDEOS, ...PHOTOS]);
    for (const [kind, ids] of Object.entries({ films: VIDEOS, pictures: PHOTOS })) {
      lists.showKind(kind);
      await lists.askRoads(["seattle"]);
      expect(listRoads(lists)).toEqual(ids);
      lists.showKind("all");
      lists.showKind(kind);
      await lists.askRoads(["seattle"]);
      expect(listRoads(lists)).toEqual(ids);
    }
  });

  test("show there too when they come after the filter, each one once", async () => {
    const lists = await start();
    const coming = lists.askRoads(["seattle"]);
    lists.showKind("films");
    await coming;
    await lists.askRoads(["seattle"]);
    expect(listRoads(lists)).toEqual(VIDEOS);
  });

  test("a place leads to one also in a browser that shows only its photo", async () => {
    vi.stubGlobal("document", { createElement: () => ({ canPlayType: () => "" }) });
    const lists = await start();
    lists.showKind("films");
    await lists.askRoads(["seattle"]);
    const { camera } = lists.findNearest({ latitude: 0.1, longitude: 50 }, "films");
    expect(camera.id).toBe("road-seattle-1");
  });
});

test("the lists that a cut of the network took come when it is back, and those that are here are not asked again", async () => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
  const lists = await start();
  const norway = lists.askRoads(["norway"]);
  await vi.advanceTimersByTimeAsync(100);
  await norway;
  parts.isCut = true;
  parts.asked = [];
  await lists.loadAll();
  expect(parts.asked).toEqual(["iowa"]);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(parts.asked).toEqual(["iowa"]);
  parts.isCut = false;
  page.dispatchEvent(new Event("online"));
  await vi.advanceTimersByTimeAsync(100);
  expect(parts.asked).toEqual(["iowa", "iowa"]);
  expect(parts.dots.at(-1).first).toBe("road-iowa-300");
  await vi.advanceTimersByTimeAsync(3 * 60 * 60_000);
  expect(parts.asked).toEqual(["iowa", "iowa"]);
});
