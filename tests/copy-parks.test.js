// Copying the pictures of the national parks of Japan, with saved pages in place of their source and of our own site.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { CAMERAS_OF_JAPANESE_PARKS } from "../src/cameras/japan/parks.js";
import { copyParks, findNewest } from "../tools/park-copies.js";

const PAGE = await fs.readFile(
  new URL("./saved-answers/parks/page-43.html", import.meta.url),
  "utf8",
);
const NIGHT_PAGE = "<main><p>There is no picture yet.</p></main>";
const SOURCE = "https://www.sizenken.biodic.go.jp/";
const SITE = "https://site.test";
const FUJI = CAMERAS_OF_JAPANESE_PARKS.find(({ id }) => id === "fuji-lake-tanuki");
// Mount Fuji as a camera that is good at night too: every picture counts.
const DAY_AND_NIGHT = { ...FUJI, isGoodAtNight: true };
const NEWEST = "camera_img/43_c/image/2026/12/27/NCS20261227170002480.jpg";
const LAST_TIME = "2026-12-27T07:00:03.000Z";
const readSaved = (number) =>
  fs.readFile(new URL(`./saved-answers/parks/${number}.jpg`, import.meta.url));
const NEW_PICTURE = await readSaved(43);
const LAST_PICTURE = await readSaved(61);

let folder;
let answers;
let asked;

beforeEach(async () => {
  vi.useFakeTimers({ now: new Date("2026-12-27T08:12:00Z"), toFake: ["Date"] });
  vi.stubGlobal("setTimeout", (work) => setImmediate(work));
  vi.spyOn(console, "log").mockImplementation(() => {});
  folder = await fs.mkdtemp(path.join(os.tmpdir(), "parks-"));
  asked = [];
  answers = {
    [`${SITE}/parks/parks.json`]: JSON.stringify({ "parks/43.jpg": LAST_TIME }),
    [`${SITE}/parks/43.jpg`]: LAST_PICTURE,
    [`${SOURCE}view_new.php?no=43`]: PAGE,
    [SOURCE + NEWEST]: NEW_PICTURE,
  };
  vi.stubGlobal("fetch", async (address) => {
    asked.push(address);
    const answer = answers[address];
    return new Response(answer ?? "", { status: answer === undefined ? 502 : 200 });
  });
});

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  await fs.rm(folder, { recursive: true });
});

const readPicture = () => fs.readFile(path.join(folder, "parks/43.jpg"));
const readTimes = async () =>
  JSON.parse(await fs.readFile(path.join(folder, "parks/parks.json"), "utf8"));

describe("the newest picture of a page", () => {
  test("is the latest one, with its time in Japan as UTC", () => {
    expect(findNewest(PAGE, DAY_AND_NIGHT)).toEqual({
      address: SOURCE + NEWEST,
      takenAt: "2026-12-27T08:00:02.000Z",
    });
  });

  test("is none on a page without pictures", () => {
    expect(findNewest(NIGHT_PAGE, DAY_AND_NIGHT)).toBeNull();
  });

  test("is never one from the future: that camera has a wrong clock", () => {
    vi.setSystemTime(new Date("2026-12-27T00:30:00Z"));
    expect(findNewest(PAGE, DAY_AND_NIGHT).takenAt).toBe("2026-12-27T00:00:04.000Z");
  });

  // On that day the sun rose there at 06:52 and set at 16:41.
  test("is never one in the dark, but for a camera that is good at night", () => {
    expect(findNewest(PAGE, FUJI).takenAt).toBe("2026-12-27T00:00:04.000Z");
    vi.setSystemTime(new Date("2026-12-26T21:30:00Z"));
    expect(findNewest(PAGE, FUJI)).toBeNull();
  });
});

test("a new picture comes next to the page with its time", async () => {
  await copyParks([DAY_AND_NIGHT], folder, SITE);
  expect(await readTimes()).toEqual({ "parks/43.jpg": "2026-12-27T08:00:02.000Z" });
  expect(await readPicture()).toEqual(NEW_PICTURE);
});

test("the first run has no last pictures, and works", async () => {
  delete answers[`${SITE}/parks/parks.json`];
  await copyParks([DAY_AND_NIGHT], folder, SITE);
  expect(await readTimes()).toEqual({ "parks/43.jpg": "2026-12-27T08:00:02.000Z" });
});

test.each([
  ["a source that is down", () => delete answers[`${SOURCE}view_new.php?no=43`]],
  ["a page without a picture", () => (answers[`${SOURCE}view_new.php?no=43`] = NIGHT_PAGE)],
  ["a picture that is gone", () => delete answers[SOURCE + NEWEST]],
  ["a page of words in place of a picture", () => (answers[SOURCE + NEWEST] = "<html>")],
  [
    "a picture that is too large",
    () => (answers[SOURCE + NEWEST] = Buffer.concat([NEW_PICTURE, Buffer.alloc(1.5 * 2 ** 20)])),
  ],
  [
    "a camera that hangs, and sends its last picture with a new time",
    () => (answers[SOURCE + NEWEST] = LAST_PICTURE),
  ],
])("%s keeps the last picture and its time", async (_, change) => {
  change();
  await copyParks([DAY_AND_NIGHT], folder, SITE);
  expect(await readTimes()).toEqual({ "parks/43.jpg": LAST_TIME });
  expect(await readPicture()).toEqual(LAST_PICTURE);
});

test("a picture that the site has already is not asked from the source again", async () => {
  const takenAt = "2026-12-27T08:00:02.000Z";
  answers[`${SITE}/parks/parks.json`] = JSON.stringify({ "parks/43.jpg": takenAt });
  await copyParks([DAY_AND_NIGHT], folder, SITE);
  expect(asked).not.toContain(SOURCE + NEWEST);
  expect(await readTimes()).toEqual({ "parks/43.jpg": takenAt });
});

test("an older picture never takes the place of a newer one", async () => {
  await copyParks([FUJI], folder, SITE);
  expect(await readTimes()).toEqual({ "parks/43.jpg": LAST_TIME });
  expect(await readPicture()).toEqual(LAST_PICTURE);
});

test("a source that is down is left alone after four cameras", async () => {
  answers = {};
  await copyParks(CAMERAS_OF_JAPANESE_PARKS, folder, SITE);
  expect(asked.filter((address) => address.startsWith(SOURCE))).toHaveLength(4);
  expect(await readTimes()).toEqual({});
});

test("every camera has its saved picture for the dev server", async () => {
  for (const { fullPicture } of CAMERAS_OF_JAPANESE_PARKS) {
    expect((await readSaved(path.basename(fullPicture, ".jpg"))).length).toBeGreaterThan(1000);
  }
});
