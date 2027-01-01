// What the monthly job does with the lists of cameras: only the parts that ask nobody.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { LOAD_ORDER } from "../src/cameras/roads/load-order.js";
import { getRoadPictures } from "../src/cameras/roads/roads.js";
import { loadFiles, readIds, readRows } from "../tools/refresh/load-list.js";
import { DEAD_DAYS, findLongDead } from "../tools/refresh/long-dead.js";
import { mergeList } from "../tools/refresh/merge-list.js";
import { moveInCode, moveRows } from "../tools/refresh/moved-films.js";
import { OPEN_LISTS } from "../tools/refresh/open-lists.js";
import georgia from "../tools/roads/georgia.js";

const makeRows = (length) =>
  Array.from({ length }, (_, i) => [`c${i}`, "Oslo", `E6, km ${i}`, 60 + i / 100, 10]);
const ROWS = makeRows(20);
const remember = (rows) => mergeList(rows, rows, null).said;
const withRow = (rows, at, row) => rows.map((one, i) => (i === at ? row : one));

describe("a list of a source, compared with ours", () => {
  it("changes nothing the first time, and remembers what a person left out", () => {
    const first = mergeList(ROWS.slice(0, 18), ROWS, null);
    expect(first).toMatchObject({ isTooMuch: false, changed: [], gone: [], fresh: [] });
    expect(mergeList(ROWS.slice(0, 18), ROWS, first.said).fresh).toEqual([]);
  });

  it("does not begin with half a list, or what a person left out would come in as new", () => {
    const ours = ROWS.slice(0, 16);
    const half = ROWS.slice(8, 16);
    const first = mergeList(ours, half, null);
    expect(first.isTooMuch).toBe(true);
    // So nothing is remembered, and the next month is the first time again.
    expect(mergeList(ours, ROWS, null)).toMatchObject({ isTooMuch: false, fresh: [] });
  });

  it("takes a new road and a new place, and keeps the name for a short move", () => {
    const theirs = withRow(ROWS, 3, ["c3", "Moss", "E18, km 3", 60.031, 10]);
    const { changed, isTooMuch } = mergeList(ROWS, theirs, remember(ROWS));
    expect(changed).toEqual([["c3", "Oslo", "E18, km 3", 60.031, 10]]);
    expect(isTooMuch).toBe(false);
  });

  it("takes the new town of a camera that moved far", () => {
    const theirs = withRow(ROWS, 3, ["c3", "Moss", "E6, km 3", 59.4, 10.7]);
    expect(mergeList(ROWS, theirs, remember(ROWS)).changed).toEqual([theirs[3]]);
  });

  it("keeps the spot that a person wrote, and still takes the new place", () => {
    const ours = withRow(ROWS, 3, ["c3", "Oslo", "At the opera", 60.03, 10]);
    const theirs = withRow(ROWS, 3, ["c3", "Oslo", "E6, km 4", 60.035, 10]);
    expect(mergeList(ours, theirs, remember(ROWS)).changed).toEqual([
      ["c3", "Oslo", "At the opera", 60.035, 10],
    ]);
  });

  it("keeps the place that a person set", () => {
    const ours = withRow(ROWS, 3, ["c3", "Oslo", "E6, km 3", 60.5, 10]);
    const theirs = withRow(ROWS, 3, ["c3", "Oslo", "E6, km 3", 60.035, 10]);
    expect(mergeList(ours, theirs, remember(ROWS)).changed).toEqual([]);
  });

  it("keeps the video of a list that gets its videos from another tool", () => {
    const ours = withRow(ROWS, 3, [...ROWS[3], "video-3"]);
    expect(mergeList(ours, ROWS, remember(ROWS)).changed).toEqual([]);
  });

  it("lets a camera go only when it is away for the second time in a row", () => {
    const theirs = ROWS.slice(1);
    const first = mergeList(ROWS, theirs, remember(ROWS));
    expect(first).toMatchObject({ gone: [], missing: ["c0"] });
    const second = mergeList(ROWS, theirs, first.said);
    expect(second.gone).toEqual(["c0"]);
    expect(second.said).not.toHaveProperty("c0");
    const isBack = mergeList(ROWS, ROWS, first.said);
    expect(mergeList(ROWS, theirs, isBack.said).gone).toEqual([]);
  });

  it("keeps a camera that rests, as long as the source still names it", async () => {
    const { default: rivers } = await import("../tools/roads/american-rivers.js");
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), "lists-test-"));
    const cameras = ROWS.map(([id, , , lat, lng]) => ({
      camId: id,
      camName: `E6 ${id}`,
      lat,
      lng,
    }));
    const load = async (sleepsSince) => {
      const list = cameras.map((camera, i) => ({
        ...camera,
        tz: "US/Central",
        newestImageDT: i === 0 ? sleepsSince : "2027-01-02T02:37:00Z",
      }));
      await fs.writeFile(`${folder}/list.json`, JSON.stringify(list));
      return [await readRows(rivers, folder), await readIds(rivers, folder)];
    };
    const [ours, ids] = await load("2027-01-02T02:37:00Z");
    let { said } = mergeList(ours, ours, null, ids);
    // The river froze in December.
    for (let month = 0; month < 3; month++) {
      const merged = mergeList(ours, ...(await load("2026-12-10T00:00:00Z")).toSpliced(1, 0, said));
      expect(merged).toMatchObject({ gone: [], missing: [] });
      ({ said } = merged);
    }
    expect(said).toHaveProperty("c0");
  });

  it("never brings back one that a person left out, also when the source drops it for a while", () => {
    const ours = ROWS.slice(1);
    let { said } = mergeList(ours, ROWS, null);
    for (const theirs of [ours, ours, ours]) {
      ({ said } = mergeList(ours, theirs, said));
    }
    expect(mergeList(ours, ROWS, said).fresh).toEqual([]);
  });

  it("names a camera that nobody has seen before", () => {
    const fresh = ["new", "Moss", "E6", 59.4, 10.7];
    const { said, ...merged } = mergeList(ROWS, [...ROWS, fresh], remember(ROWS));
    expect(merged.fresh).toEqual([fresh]);
    // It waits for its check, so the next month finds it again when it fails.
    expect(said).not.toHaveProperty("new");
  });

  it.each([
    ["is empty", []],
    ["lost more than a fifth", ROWS.slice(5)],
    ["moved more than a fifth", ROWS.map((row, i) => (i < 5 ? row.with(3, 10) : row))],
  ])("keeps ours when the list %s", (words, theirs) => {
    expect(mergeList(ROWS, theirs, remember(ROWS)).isTooMuch).toBe(true);
  });
});

describe("the files of a source", () => {
  const makeFolder = () => fs.mkdtemp(path.join(os.tmpdir(), "lists-test-"));

  it("come in parts from ArcGIS", async () => {
    const parts = [
      { features: [{ attributes: { id: 1 } }], exceededTransferLimit: true },
      { features: [{ attributes: { id: 2 } }] },
    ];
    const asked = [];
    const ask = async (address) => {
      asked.push(new URL(address).searchParams.get("resultOffset"));
      return { bytes: Buffer.from(JSON.stringify(parts.shift())) };
    };
    const folder = await makeFolder();
    const files = { "list.json": { pages: "https://a.test/query?f=json", form: "attributes" } };
    await loadFiles({ ask }, files, folder);
    expect(asked).toEqual(["0", "1"]);
    expect(JSON.parse(await fs.readFile(`${folder}/list.json`, "utf8"))).toEqual([
      { id: 1 },
      { id: 2 },
    ]);
  });

  it("stop at a server that says no", async () => {
    const ask = async () => ({ problem: "the host answers 403", isRefusal: true });
    await expect(
      loadFiles({ ask }, { "list.json": "https://a.test/list" }, await makeFolder()),
    ).rejects.toThrow("a.test: the host answers 403");
  });

  it("ask a list that wants a key only with it, and no error names it", async () => {
    const files = { "list.json": { start: "https://a.test/list?key=", key: "KEY_OF_THE_TEST" } };
    const asked = [];
    const ask = async (address) => {
      asked.push(address);
      return { problem: "answers 400" };
    };
    const folder = await makeFolder();
    await expect(loadFiles({ ask }, files, folder)).rejects.toThrow("no KEY_OF_THE_TEST");
    expect(asked).toEqual([]);
    vi.stubEnv("KEY_OF_THE_TEST", "abc");
    await expect(loadFiles({ ask }, files, folder)).rejects.toThrow(/^a\.test: answers 400$/);
    vi.unstubAllEnvs();
    expect(asked).toEqual(["https://a.test/list?key=abc"]);
  });

  it("take the views of Georgia that send a picture and have a place", async () => {
    const camera = (id, Location, Latitude, Longitude, Status = "Enabled") => ({
      Id: 1,
      Location,
      Latitude,
      Longitude,
      Views: [{ Id: id, Url: `https://511ga.org/map/Cctv/${id}`, Status }],
    });
    const folder = await makeFolder();
    const list = [
      camera(23475, "ATL-0043: Lenox Rd at E Paces Ferry (Atlanta)", 33.84671, -84.359344),
      camera(25531, "DUN-0173: N Shallowford Rd at Pernoshal Ct (Dunwoody)", 33.92558, 84.30885),
      camera(24400, "DEK-0672: PleaSSPtdale Rd at SSPders Rd (DEKALB)", 33.9, -84.2),
      camera(10651, "GDOT-0330: I-20 E past LinkwoodRd MM 51.7 (Fulton)", 0, 0),
      camera(10652, "GDOT-0331: I-20 E at HightowerRd MM 52 (Fulton)", 33.75, -84.4, "Disabled"),
    ];
    await fs.writeFile(`${folder}/list.json`, JSON.stringify(list));
    const rows = await readRows(georgia, folder);
    expect(rows.map(([id, , spot, ...place]) => [id, spot, ...place])).toEqual([
      ["23475", "Lenox Rd at E Paces Ferry", 33.8467, -84.3593],
      ["25531", "N Shallowford Rd at Pernoshal Ct", 33.9256, -84.3089],
      ["24400", "Pleasantdale Rd at Sanders Rd", 33.9, -84.2],
    ]);
  });

  it("give a row for each whole camera, and one with an empty field stops nothing", async () => {
    const source = {
      read: async () => [{ id: "1" }, { id: "2" }, { id: "2" }, null],
      pickCameras: (cameras) => cameras,
      toRow: ({ id }) => [id, "Oslo", "E6", id === "1" ? NaN : 59.9, 10.7],
    };
    expect(await readRows(source, "")).toEqual([["2", "Oslo", "E6", 59.9, 10.7]]);
  });
});

it("knows only sources that are in the app, have a script and let tools in", async () => {
  for (const name of Object.keys(OPEN_LISTS)) {
    const [row] = JSON.parse(await fs.readFile(`src/cameras/roads/${name}.json`, "utf8"));
    expect(getRoadPictures(name, row).isClosedToTools).toBeUndefined();
    expect(LOAD_ORDER).toContain(name);
    await expect(fs.access(`tools/roads/${name}.js`)).resolves.toBeUndefined();
  }
});

describe("a camera that is dead for a long time", () => {
  const NOW = Date.parse("2028-06-01T00:00:00Z");
  const before = (days) => new Date(NOW - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const ids = Array.from({ length: 20 }, (_, i) => `road-iowa-${i}`);
  const makeDown = (dead, days, checkedAt = before(1)) => ({
    checkedAt,
    hidden: dead,
    failing: Object.fromEntries(dead.map((id) => [id, before(days)])),
  });

  it("leaves its list", () => {
    const down = makeDown([ids[0]], DEAD_DAYS + 1);
    expect(findLongDead(down, { iowa: ids }, NOW)).toEqual({
      leaving: { iowa: [ids[0]] },
      kept: [],
    });
  });

  it.each([
    ["it sleeps for one winter", makeDown([ids[0]], DEAD_DAYS - 1)],
    ["the last check is old", makeDown([ids[0]], DEAD_DAYS + 1, before(30))],
    ["there was no check", { checkedAt: null, hidden: [], failing: {} }],
  ])("stays when %s", (words, down) => {
    expect(findLongDead(down, { iowa: ids }, NOW).leaving).toEqual({});
  });

  it("stays when a large part of the list is dead", () => {
    expect(findLongDead(makeDown(ids.slice(0, 5), DEAD_DAYS + 1), { iowa: ids }, NOW)).toEqual({
      leaving: {},
      kept: ["iowa"],
    });
  });
});

describe("a live video with a new id", () => {
  const row = ["aaaaaaaaaaa", "Tromsø", "The harbor", 69.6, 18.9, "Europe/Oslo", "Port"];

  it("keeps the first one as its address, also at the second move", () => {
    const [moved] = moveRows([row], { aaaaaaaaaaa: "bbbbbbbbbbb" });
    expect(moved).toEqual(["bbbbbbbbbbb", ...row.slice(1), "aaaaaaaaaaa"]);
    const [again] = moveRows([moved], { bbbbbbbbbbb: "ccccccccccc" });
    expect(again).toEqual(["ccccccccccc", ...row.slice(1), "aaaaaaaaaaa"]);
  });

  it("stays when the new id is in the list already", () => {
    const other = ["bbbbbbbbbbb", ...row.slice(1)];
    expect(moveRows([row, other], { aaaaaaaaaaa: "bbbbbbbbbbb" })).toEqual([row, other]);
  });

  it("moves in the code of the chosen ones too", () => {
    const code = `{ id: "live-tromso", youtube: "aaaaaaaaaaa" }`;
    expect(moveInCode(code, { aaaaaaaaaaa: "bbbbbbbbbbb" })).toBe(
      `{ id: "live-tromso", youtube: "bbbbbbbbbbb" }`,
    );
  });
});
