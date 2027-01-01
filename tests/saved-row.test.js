// The picture of a saved camera shows the part that the camera shows in the window, in every browser.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

vi.mock("../src/saved/row-picture.js", () => ({
  getRowPicture: async ({ isDown }) => {
    if (isDown) {
      throw new Error("no picture");
    }
    return Object.assign(makeElement("img"), { naturalWidth: 2880, naturalHeight: 300 });
  },
}));

let made;
let createSavedRow;

function makeElement(tag) {
  const element = Object.assign(new EventTarget(), {
    tag,
    children: [],
    style: {},
    classList: { toggle() {} },
    replaceChildren: (...next) => (element.children = next),
    append: (...more) => element.children.push(...more),
    drawImage: vi.fn(),
    getContext: () => element,
  });
  made.push(element);
  return element;
}

beforeEach(async () => {
  made = [];
  vi.stubGlobal("addEventListener", () => {});
  ({ createSavedRow } = await import("../src/saved/saved-row.js"));
  vi.stubGlobal("document", { createElement: makeElement });
});

afterEach(() => vi.unstubAllGlobals());

const getTile = () => made.find(({ className }) => className === "saved-picture");
const camera = { id: "buoy", name: "Buoy", zone: "UTC" };
const load = (more) => createSavedRow({ ...camera, ...more }, {}).loadPicture();

test("a buoy with six views in one picture shows its own view", async () => {
  await load({ crop: { top: 10, left: 50, right: 25 } });
  const [picture] = getTile().children;
  expect([picture.tag, picture.width, picture.height]).toEqual(["canvas", 720, 270]);
  expect(picture.drawImage.mock.calls[0].slice(1)).toEqual([-1440, -30]);
});

test("a box is never empty: each kind has its sign, that stays when no picture comes", async () => {
  const signs = [];
  for (const more of [
    { youtube: "abc", isDown: true },
    { video: "https://a.example/pier.m3u8" },
    { windy: 7 },
    {},
  ]) {
    made = [];
    const row = createSavedRow({ ...camera, ...more }, {});
    signs.push(getTile().innerHTML);
    expect(getTile().children).toEqual([]);
    await row.loadPicture();
    expect(getTile().children.length).toBe(more.isDown ? 0 : 1);
  }
  expect(signs.every((sign) => sign?.startsWith("<svg"))).toBe(true);
  // Both videos have the same one.
  expect(new Set(signs).size).toBe(3);
  expect(signs[0]).toBe(signs[1]);
});

test("a picture without a crop stays as it is", async () => {
  await load({});
  // The name stands next to it, so a screen reader has nothing to say about the picture.
  expect(getTile().children.map(({ tag, alt }) => [tag, alt])).toEqual([["img", ""]]);
});
