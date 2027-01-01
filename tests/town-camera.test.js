// Which camera opens for a place that someone searched, with the real lists around a few cameras of the test.
import { beforeEach, expect, test, vi } from "vitest";
import { createCameraLists } from "../src/cameras/camera-lists.js";
import { LANDMARKS } from "../src/places/landmarks.js";
import { createTownCamera } from "../src/search/town-camera.js";

const parts = vi.hoisted(() => ({ best: [], films: [], roads: [], roadLoads: 0 }));

vi.mock("../src/take-breath.js", () => ({ takeBreath: async () => {}, takeRest: async () => {} }));
vi.mock("../src/films/films.js", async (importOriginal) => ({
  ...(await importOriginal()),
  FILMS: [],
}));
vi.mock("../src/cameras/cameras.js", async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, loadCameras: async () => real.createCameras(parts.best) };
});
vi.mock("../src/films/more-films.js", async (importOriginal) => ({
  ...(await importOriginal()),
  loadMoreFilms: async () => parts.films,
}));
vi.mock("../src/cameras/roads/roads.js", () => ({
  ROAD_COUNTRY_NAMES: ["maine"],
  VIDEO_COUNTRIES: new Set(["maine"]),
  findRoadCountry: () => null,
  listRoadCountries: () => ["maine"],
  async loadRoads() {
    parts.roadLoads += 1;
    return parts.roads;
  },
}));

const PORT_CLYDE = LANDMARKS.find(({ name }) => name === "Port Clyde");
const TOWN = { name: "Thomaston", latitude: 43.926, longitude: -69.253 };

// So many km north of Port Clyde.
const at = (km, id, more) => ({
  id,
  latitude: PORT_CLYDE.latitude + km / 111.2,
  longitude: PORT_CLYDE.longitude,
  fullPicture: `https://a.example/${id}.jpg`,
  ...more,
});
const LIGHTHOUSE = at(1.2, "lighthouse", { video: "https://a.example/a.m3u8" });
const NEST = at(15, "nest", { youtube: "nest" });

async function findFor(place, { best = [], films = [], roads = [] }, kind = "all") {
  Object.assign(parts, { best, films, roads, roadLoads: 0 });
  const lists = createCameraLists({
    windy: null,
    createDots: () => ({ add() {}, setVisible() {} }),
    onDots() {},
    onList() {},
  });
  await lists.start();
  lists.showKind(kind);
  return createTownCamera({ lists, windy: null })(place, kind);
}

beforeEach(() => {
  vi.stubGlobal("navigator", {});
  vi.stubGlobal("fetch", async () => new Response("", { status: 404 }));
});

test("a landmark opens the camera that stands in it, and not a live video of the next town", async () => {
  const found = await findFor(PORT_CLYDE, { films: [NEST], roads: [LIGHTHOUSE] });
  expect(found.id).toBe("lighthouse");
});

test("also before one of the best ones outside of it", async () => {
  const best = [at(12, "village", { isGood: true })];
  expect((await findFor(PORT_CLYDE, { best, roads: [LIGHTHOUSE] })).id).toBe("lighthouse");
});

test("in a landmark one of the best ones comes first, and nobody waits for the other lists", async () => {
  const best = [at(3, "view", { isGood: true })];
  expect((await findFor(PORT_CLYDE, { best, roads: [LIGHTHOUSE] })).id).toBe("view");
  expect(parts.roadLoads).toBe(0);
});

test("in a landmark a plain live video comes before the picture of a road", async () => {
  const films = [at(3, "harbor", { youtube: "harbor" })];
  const roads = [at(1, "crossing")];
  expect((await findFor(PORT_CLYDE, { films, roads })).id).toBe("harbor");
});

test("a landmark with no camera in it opens one near it, the best ones first", async () => {
  const best = [at(20, "village", { isGood: true })];
  const roads = [at(9, "crossing")];
  expect((await findFor(PORT_CLYDE, { best, films: [NEST], roads })).id).toBe("village");
  expect((await findFor(PORT_CLYDE, { films: [NEST], roads })).id).toBe("nest");
  expect(await findFor(PORT_CLYDE, { roads: [at(30, "far")] })).toBeNull();
});

test("a town still opens a live video within 25 km before a road camera", async () => {
  expect((await findFor(TOWN, { films: [NEST], roads: [LIGHTHOUSE] })).id).toBe("nest");
});
