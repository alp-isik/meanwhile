// Loading the pictures of a camera, with a saved answer in place of its source.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getClockPictures } from "../src/data/clock-picture.js";

const TAKEN = "Fri, 25 Dec 2026 10:00:00 GMT";
let pictures;
let asked;

beforeEach(async () => {
  vi.resetModules();
  asked = [];
  vi.stubGlobal(
    "Image",
    class {
      set src(address) {
        asked.push(address);
        setTimeout(() => (address.includes("broken") ? this.onerror() : this.onload()));
      }
    },
  );
  pictures = await import("../src/data/camera-pictures.js");
});

afterEach(() => vi.unstubAllGlobals());

function answerFetch(headers) {
  vi.stubGlobal("fetch", async () => new Response("picture", { headers }));
}

test("a picture that the page may read comes with the time it was taken", async () => {
  answerFetch({ "last-modified": TAKEN });
  const picture = await pictures.getFullPicture({ fullPicture: "https://a.example/now.jpg" });
  expect(picture.takenAtMs).toBe(Date.parse(TAKEN));
});

test("a picture without a time from a source that always gives one is an error", async () => {
  answerFetch({});
  const camera = { fullPicture: "https://a.example/now.jpg" };
  await expect(pictures.getFullPicture(camera)).rejects.toThrow("does not say when");
});

test("a picture that the page may only show has no time, and is never an old copy", async () => {
  const fullPicture = "https://a.example/now.jpg?take=1";
  const picture = await pictures.getFullPicture({ fullPicture, isImageOnly: true });
  expect(picture.takenAtMs).toBeNull();
  expect(picture.address).toMatch(/^https:\/\/a\.example\/now\.jpg\?take=1&at=\d+$/);
});

test("a picture keeps its address until the next one is there, longer in the dark, so the source sends it once", async () => {
  vi.useFakeTimers();
  const camera = {
    fullPicture: "https://a.example/now.jpg",
    isImageOnly: true,
    latitude: 47,
    longitude: 11,
    everyMinutes: { day: 10, night: 30 },
  };
  const ask = async (time) => {
    vi.setSystemTime(new Date(`2026-12-25T${time}Z`));
    const picture = pictures.getNewPicture(camera);
    await vi.advanceTimersByTimeAsync(10);
    return (await picture).address;
  };
  const atNoon = await ask("11:06:00");
  expect(await ask("11:14:00")).toBe(atNoon);
  expect(await ask("11:16:00")).not.toBe(atNoon);
  const atNight = await ask("20:06:00");
  expect(await ask("20:34:00")).toBe(atNight);
  expect(await ask("20:36:00")).not.toBe(atNight);
  vi.useRealTimers();
});

test("a camera with a new address for each picture shows the first one that its page names", async () => {
  const answers = {
    "https://a.example/list/page.php?VC=1": 'x="../camera/1/1202.jpg"; y="../camera/1/1200.jpg";',
    "https://a.example/camera/1/1202.jpg": "picture",
  };
  vi.stubGlobal(
    "fetch",
    async (address) => new Response(answers[address], { headers: { "last-modified": TAKEN } }),
  );
  const camera = { fullPicture: "https://a.example/list/page.php?VC=1", isNamedInPage: true };
  const picture = await pictures.getFullPicture(camera);
  expect(picture.takenAtMs).toBe(Date.parse(TAKEN));
});

test("a camera whose list leaves out the folder of its pictures shows the newest one", async () => {
  // As the map of the roads of Estonia says it.
  const answer = JSON.stringify({ features: [{ attributes: { image_path: "94/94_2026.jpg" } }] });
  vi.stubGlobal("fetch", async () => new Response(answer));
  const picture = await pictures.getFullPicture({
    fullPicture: "https://a.example/map/0/query?where=1",
    isNamedInPage: true,
    pictureFolder: "/images/",
    isImageOnly: true,
  });
  expect(picture.address).toMatch(/^https:\/\/a\.example\/images\/94\/94_2026\.jpg\?at=\d+$/);
});

test("a camera whose list writes a slash with a backslash shows the newest one", async () => {
  // As the list of the station Hornsund says it.
  const answer = String.raw`[{"source_url":"https:\/\/a.example\/uploads\/2026\/12\/cam2-20261228-021003.jpg"}]`;
  vi.stubGlobal("fetch", async () => new Response(answer));
  const picture = await pictures.getFullPicture({
    fullPicture: "https://a.example/media?search=cam2-",
    isNamedInPage: true,
    isImageOnly: true,
  });
  expect(picture.address).toMatch(
    /^https:\/\/a\.example\/uploads\/2026\/12\/cam2-20261228-021003\.jpg\?at=\d+$/,
  );
});

test("a camera in a list with the pictures of many cameras shows its own one", async () => {
  // As the list of Singapore says it.
  const list = JSON.stringify({
    cameras: [
      { image: "https://b.example/2026/12/first.jpg", camera_id: "2701" },
      { image: "https://b.example/2026/12/second.jpg", camera_id: "2702" },
    ],
  });
  vi.stubGlobal("fetch", async () => new Response(list));
  const camera = {
    fullPicture: "https://a.example/images#2702",
    isNamedInPage: true,
    nameInPage: '"camera_id":"2702"',
    isImageOnly: true,
  };
  const picture = await pictures.getFullPicture(camera);
  expect(picture.address).toMatch(/^https:\/\/b\.example\/2026\/12\/second\.jpg\?at=\d+$/);
  const gone = {
    ...camera,
    fullPicture: "https://a.example/images#9",
    nameInPage: '"camera_id":"9"',
  };
  await expect(pictures.getFullPicture(gone)).rejects.toThrow("names no picture");
});

test("a picture that is named by the clock comes with its time, and the one before it when the newest is missing", async () => {
  vi.useFakeTimers({ now: Date.parse("2026-12-27T10:18:00Z"), toFake: ["Date"] });
  const camera = {
    fullPicture: "https://a.example/bay/{time}.jpg",
    isImageOnly: true,
    clock: { everyMinutes: 10, atMinute: 2 },
  };
  const picture = await pictures.getFullPicture(camera);
  expect(picture.address).toMatch(/^https:\/\/a\.example\/bay\/20261227_1012\.jpg/);
  expect(picture.takenAtMs).toBe(Date.parse("2026-12-27T10:12:00Z"));

  const answers = (address) => address.includes("_1002");
  vi.stubGlobal(
    "Image",
    class {
      set src(address) {
        setTimeout(() => (answers(address) ? this.onload() : this.onerror()));
      }
    },
  );
  const older = await pictures.getNewPicture(camera);
  expect(older.takenAtMs).toBe(Date.parse("2026-12-27T10:02:00Z"));
  // Five minutes for the way to the server, also over midnight.
  vi.setSystemTime(Date.parse("2026-12-28T00:03:00Z"));
  vi.stubGlobal(
    "Image",
    class {
      set src(address) {
        asked.push(address);
        setTimeout(() => this.onerror());
      }
    },
  );
  await expect(pictures.getNewPicture(camera)).rejects.toMatchObject({ isDown: true });
  expect(asked.slice(-3).map((address) => address.match(/\d{8}_\d{4}/)[0])).toEqual([
    "20261227_2352",
    "20261227_2342",
    "20261227_2332",
  ]);
  vi.useRealTimers();
});

test("a source that names its pictures by the clock and does not answer is given up after 20 seconds", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Image", class {});
  const camera = {
    fullPicture: "https://a.example/silent/{time}.jpg",
    isImageOnly: true,
    clock: { everyMinutes: 10, atMinute: 2 },
  };
  let hasEnded = false;
  pictures.getFullPicture(camera).catch(() => (hasEnded = true));
  await vi.advanceTimersByTimeAsync(20 * 1000);
  vi.useRealTimers();
  expect(hasEnded).toBe(true);
});

test("a picture that is named by its count since midnight has the day and the hour in its address", () => {
  const camera = {
    fullPicture: "https://a.example/Etna/{day}/{hour}00/Etna{count}.jpg",
    clock: { everyMinutes: 3, atMinute: 0 },
  };
  const namesAt = (time) =>
    getClockPictures(camera, Date.parse(time)).map(({ address }) => address.split("Etna/")[1]);
  expect(namesAt("2026-12-27T10:26:10Z")).toEqual([
    "20261227/1000/Etna0207.jpg",
    "20261227/1000/Etna0206.jpg",
    "20261227/1000/Etna0205.jpg",
  ]);
  expect(namesAt("2026-12-27T00:05:30Z")).toEqual([
    "20261227/0000/Etna0000.jpg",
    "20261226/2300/Etna0479.jpg",
    "20261226/2300/Etna0478.jpg",
  ]);
});

test("a page that names no picture is an error", async () => {
  answerFetch({});
  const camera = { fullPicture: "https://a.example/page.php", isNamedInPage: true };
  await expect(pictures.getFullPicture(camera)).rejects.toThrow("names no picture");
});

test("who asks twice loads one time", async () => {
  const camera = { fullPicture: "https://a.example/now.jpg", isImageOnly: true };
  await Promise.all([pictures.getFullPicture(camera), pictures.getFullPicture(camera)]);
  expect(asked.length).toBe(1);
});

test("an error that comes late does not throw away the newer picture", async () => {
  const camera = { fullPicture: "https://a.example/now.jpg" };
  const answers = [];
  vi.stubGlobal("fetch", () => new Promise((yes, no) => answers.push({ yes, no })));
  const old = pictures.getFullPicture(camera);
  const newer = pictures.getNewPicture(camera);
  answers[0].no(new Error("too late"));
  await expect(old).rejects.toThrow("too late");
  answers[1].yes(new Response("picture", { headers: { "last-modified": TAKEN } }));
  const again = pictures.getFullPicture(camera);
  expect(answers).toHaveLength(2);
  expect(await again).toBe(await newer);
});

test("a camera that is down or has no small picture says so", async () => {
  const camera = { smallPicture: null, fullPicture: "https://a.example/broken", isImageOnly: true };
  await expect(pictures.getFullPicture(camera)).rejects.toThrow("gave no picture");
  await expect(pictures.getSmallPicture(camera)).rejects.toThrow("no small picture");
});

test("the small picture of a source that the page may only show comes too", async () => {
  const camera = { smallPicture: "https://a.example/small.jpg", isImageOnly: true };
  const { address } = await pictures.getTilePicture(camera);
  expect(address).toMatch(/^https:\/\/a\.example\/small\.jpg\?at=\d+$/);
});

test("a tile gets the small picture, else the full one, and never a grey card", async () => {
  answerFetch({ "last-modified": TAKEN });
  const [smallPicture, fullPicture] = ["https://a.example/small.jpg", "https://a.example/now.jpg"];
  const small = await pictures.getTilePicture({ smallPicture, fullPicture });
  expect(small).toBe(await pictures.getSmallPicture({ smallPicture }));
  const full = await pictures.getTilePicture({ smallPicture: null, fullPicture });
  expect(full).toBe(await pictures.getFullPicture({ fullPicture }));
  answerFetch({});
  const card = {
    smallPicture: "https://a.example/card.jpg",
    fullPicture: "https://a.example/full-card.jpg",
  };
  await expect(pictures.getTilePicture(card)).rejects.toThrow("does not say when");
});

test("a tile gets the full picture when only that one says when it was taken", async () => {
  vi.stubGlobal(
    "fetch",
    async (address) =>
      new Response("picture", {
        headers: address.includes("thumbnail") ? {} : { "last-modified": TAKEN },
      }),
  );
  const fullPicture = "https://a.example/road.jpg";
  const camera = { smallPicture: `${fullPicture}?thumbnail=true`, fullPicture };
  expect((await pictures.getTilePicture(camera)).takenAtMs).toBe(Date.parse(TAKEN));
});

test("a tile shows the picture that a server takes from an open video, also without a time", async () => {
  answerFetch({});
  const camera = {
    smallPicture: null,
    fullPicture: "https://a.example/video.jpg",
    video: "https://a.example/list.m3u8",
  };
  expect((await pictures.getTilePicture(camera)).address).toMatch(/^blob:/);
  await expect(pictures.getFullPicture(camera)).rejects.toThrow("does not say when");
});

test("a picture that we copied shows with the time of its file, and the browser never gives an older one", async () => {
  const takenAt = "2026-12-25T09:00:02.000Z";
  vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-25T12:00:00Z"));
  vi.stubGlobal("fetch", async (address, options) => {
    asked.push([address, options.cache]);
    return address === "parks/parks.json"
      ? Response.json({ "parks/43.jpg": takenAt })
      : new Response("picture", { headers: { "last-modified": TAKEN } });
  });
  const camera = {
    smallPicture: null,
    fullPicture: "parks/43.jpg",
    timesFile: "parks/parks.json",
  };
  const picture = await pictures.getFullPicture(camera);
  expect(picture.takenAtMs).toBe(Date.parse(takenAt));
  expect(asked).toEqual([
    ["parks/parks.json", "no-cache"],
    [`parks/43.jpg?at=${Date.parse(takenAt)}`, undefined],
  ]);
  vi.restoreAllMocks();
});

test.each([
  ["older than a day", { "parks/43.jpg": "2026-12-24T11:59:00.000Z" }],
  ["missing", {}],
])("a copied picture that is %s means that the camera is down", async (_, times) => {
  vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-25T12:00:00Z"));
  vi.stubGlobal("fetch", async () => Response.json(times));
  const camera = { fullPicture: "parks/43.jpg", timesFile: "parks/parks.json" };
  await expect(pictures.getFullPicture(camera)).rejects.toMatchObject({ isDown: true });
  vi.restoreAllMocks();
});

test("a picture that is named by the clock of Japan has the day there, and its time stays the true one", () => {
  const camera = {
    fullPicture: "https://a.example/36/{year}/{month}/{date}/{hour}{minute}00.jpg",
    clock: { everyMinutes: 10, atMinute: 0, hoursAhead: 9 },
  };
  const [newest, before] = getClockPictures(camera, Date.parse("2026-12-31T15:06:00Z"));
  expect(newest).toEqual({
    address: "https://a.example/36/2027/01/01/000000.jpg",
    takenAtMs: Date.parse("2026-12-31T15:00:00Z"),
  });
  expect(before.address).toBe("https://a.example/36/2026/12/31/235000.jpg");
});
