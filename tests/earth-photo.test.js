// The newest photo of the Earth: which days are in it, which tiles it asks for, and what shows around its holes.

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  getPhotoDays,
  getPhotoShares,
  getTileAddress,
  getTileTimes,
  loadEarthPhoto,
  sayDays,
} from "../src/data/earth-photo.js";

afterEach(() => vi.unstubAllGlobals());

// A photo of grey cells, black where holes says so.
function makePixels(width, height, holes) {
  const pixels = new Uint8ClampedArray(width * height * 4).fill(90);
  for (const [column, row] of holes) {
    pixels.fill(0, (row * width + column) * 4, (row * width + column) * 4 + 3);
  }
  return pixels;
}

describe("the photo of the Earth", () => {
  test("is of today in UTC, of yesterday or of the day before", () => {
    const days = getPhotoDays(Date.parse("2027-01-01T00:30:00Z"));
    expect(days).toEqual(["2027-01-01", "2026-12-31", "2026-12-30"]);
  });

  test("says two days short, also over a new month and a new year", () => {
    expect(sayDays("2026-12-25", "2026-12-26")).toBe("2026-12-25 and 26");
    expect(sayDays("2026-11-30", "2026-12-01")).toBe("2026-11-30 and 12-01");
    expect(sayDays("2026-12-31", "2027-01-01")).toBe("2026-12-31 and 2027-01-01");
  });

  test("has its first strip in the east, and its last one in the west a day later", () => {
    const east = getTileTimes("2026-12-26", { row: 1, column: 4 });
    const west = getTileTimes("2026-12-26", { row: 1, column: 0 });
    expect(new Date(east.first).toISOString()).toBe("2026-12-26T01:30:00.000Z");
    expect(new Date(west.last).toISOString()).toBe("2026-12-27T05:30:00.000Z");
  });

  test("comes from the tiles of that day", () => {
    expect(getTileAddress("2026-12-23", { row: 1, column: 4 })).toBe(
      "https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/2026-12-23/250m/2/1/4.jpg",
    );
  });

  test("shows whole where it has no hole", () => {
    expect(Math.min(...getPhotoShares(makePixels(20, 10, []), 20, 10))).toBe(1);
  });

  test("fades out softly before a hole, also over the edge of the map", () => {
    const shares = getPhotoShares(makePixels(20, 10, [[0, 5]]), 20, 10);
    const row = [...shares.slice(5 * 20, 6 * 20)];
    expect(row.slice(0, 7)).toEqual([0, 0, 0.25, 0.5, 0.75, 1, 1]);
    expect(row.slice(14).reverse()).toEqual([0, 0.25, 0.5, 0.75, 1, 1]);
    // Above it and under it too.
    expect([2, 3, 4, 6, 7, 8].map((at) => shares[at * 20])).toEqual([0.5, 0.25, 0, 0, 0.25, 0.5]);
  });

  test("fades only on its own side of the map when the other side is another day", () => {
    const shares = getPhotoShares(makePixels(20, 10, [[0, 5]]), 20, 10, false);
    const row = [...shares.slice(5 * 20, 6 * 20)];
    expect(row.slice(0, 6)).toEqual([0, 0, 0.25, 0.5, 0.75, 1]);
    expect(row.slice(14)).toEqual([1, 1, 1, 1, 1, 1]);
  });

  describe("the newest day", () => {
    const at = (time) => Date.parse(`2026-12-26T${time}:00Z`);
    const TODAY = "2026-12-26";
    const YESTERDAY = "2026-12-25";
    let stored;
    let asked;
    // Says if the satellite was at a tile: isHere(day, column).
    let isHere;

    const read = (address) => {
      const [, day, row, column] = address.match(/default\/([\d-]+)\/250m\/2\/(\d)\/(\d)/);
      return { day, row: Number(row), column: Number(column) };
    };
    const countAsked = (day) => asked.filter((address) => read(address).day === day).length;

    // A canvas that knows only which parts of it have light: enough to see which tiles show.
    function makeFakeCanvas() {
      const canvas = { width: 0, height: 0, parts: [] };
      const pen = {
        translate() {},
        scale() {},
        resetTransform() {},
        fillRect() {},
        putImageData() {},
        createLinearGradient: () => ({ addColorStop() {} }),
        createImageData: (width, height) => ({ data: new Uint8Array(width * height * 4) }),
        drawImage(picture, x, y) {
          if (picture.light) {
            canvas.parts.push({ x, y });
          }
        },
        getImageData(x, y, width, height) {
          const data = new Uint8Array(width * height * 4);
          for (const part of canvas.parts) {
            for (let row = part.y; row < Math.min(height, part.y + 32); row++) {
              data.fill(90, (row * width + part.x) * 4, (row * width + part.x + 32) * 4);
            }
          }
          return { data };
        },
      };
      canvas.getContext = () => pen;
      return canvas;
    }

    beforeEach(() => {
      stored = new Map();
      asked = [];
      isHere = (day) => day !== TODAY;
      const store = {
        match: async (address) => stored.get(address)?.clone(),
        put: async (address, answer) => stored.set(address, answer),
        delete: async (address) => stored.delete(address),
      };
      vi.stubGlobal("caches", { keys: async () => [], open: async () => store });
      vi.stubGlobal("fetch", async (address) => {
        asked.push(address);
        const { day, column } = read(address);
        return new Response(isHere(day, column) ? "light" : "dark");
      });
      vi.stubGlobal("createImageBitmap", async (blob) => ({
        light: (await blob.text()) === "light",
        close() {},
      }));
      vi.stubGlobal("document", { createElement: makeFakeCanvas });
    });

    test("is yesterday alone in the early morning, and nobody asks for today", async () => {
      expect((await loadEarthPhoto(at("01:00"))).days).toBe(YESTERDAY);
      expect(countAsked(TODAY)).toBe(0);
      expect(asked).toHaveLength(15);
    });

    test("lies over the day before, which loads only where it shows", async () => {
      isHere = (day, column) => day !== TODAY || column >= 2;
      const photo = await loadEarthPhoto(at("17:00"));
      expect(photo.days).toBe("2026-12-25 and 26");
      // Today is on its way in column 1, and in column 0 the satellite was not yet.
      expect(countAsked(TODAY)).toBe(12);
      // Two columns where today is missing, and the next one for the soft edge.
      const columns = asked.map(read).filter(({ day }) => day === YESTERDAY);
      expect(new Set(columns.map(({ column }) => column))).toEqual(new Set([0, 1, 2]));
    });

    test("is yesterday over the day before while its last strip is missing", async () => {
      isHere = (day, column) => day !== TODAY && (day !== YESTERDAY || column > 0);
      expect((await loadEarthPhoto(at("03:00"))).days).toBe("2026-12-24 and 25");
      expect(countAsked(TODAY)).toBe(0);
      isHere = (day) => day !== TODAY;
      expect((await loadEarthPhoto(at("05:00"))).days).toBe(YESTERDAY);
    });

    test("asks again after an hour, and only for the tiles that can still grow", async () => {
      isHere = (day, column) => day !== TODAY || column >= 3;
      const { newness } = await loadEarthPhoto(at("16:00"));
      asked = [];
      expect(await loadEarthPhoto(at("16:30"), newness)).toBeNull();
      expect(asked).toEqual([]);
      // Columns 3 and 4 are finished: the satellite left column 3 at 11:06. The older day comes only for a photo that changes.
      expect(await loadEarthPhoto(at("17:01"), newness)).toBeNull();
      expect(new Set(asked.map((address) => read(address).column))).toEqual(new Set([1, 2]));
      expect(countAsked(YESTERDAY)).toBe(0);
      isHere = (day, column) => day !== TODAY || column >= 2;
      const more = await loadEarthPhoto(at("18:02"), newness);
      expect(more.newness).toBeGreaterThan(newness);
    });

    test("keeps the clouds that show when a tile under the new ones does not come", async () => {
      const { newness } = await loadEarthPhoto(at("01:00"));
      stored.clear();
      isHere = (day, column) => day !== TODAY || column >= 3;
      const answer = fetch;
      vi.stubGlobal("fetch", async (address) => {
        const { day, row, column } = read(address);
        const isDown = day === YESTERDAY && row === 0 && column === 1;
        return isDown ? new Response(null, { status: 503 }) : answer(address);
      });
      expect(await loadEarthPhoto(at("12:00"), newness)).toBeNull();
    });

    test("asks for a last strip that is very late until it is there", async () => {
      isHere = (day, column) => day !== TODAY && (day !== YESTERDAY || column > 0);
      expect((await loadEarthPhoto(at("07:00"))).days).toBe("2026-12-24 and 25");
      // Each tile once, also the one that says if the day is whole.
      expect(new Set(asked).size).toBe(asked.length);
      isHere = (day) => day !== TODAY;
      expect((await loadEarthPhoto(at("08:01"))).days).toBe(YESTERDAY);
    });
  });

  test("is an error when NASA does not answer, so the page asks again later", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    vi.stubGlobal("document", {
      createElement: () => ({
        getContext: () => ({
          drawImage() {},
          getImageData: (x, y, width, height) => ({ data: new Uint8Array(width * height * 4) }),
        }),
      }),
    });
    await expect(loadEarthPhoto(Date.parse("2026-12-25T12:00:00Z"))).rejects.toThrow("2026-12-23");
  });
});
