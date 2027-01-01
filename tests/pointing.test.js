// The dot that stands out is always the one that a press opens. The label is the real one, on a page that only keeps what it is told.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { createCameras } from "../src/cameras/cameras.js";

vi.mock("../src/data/camera-pictures.js", () => ({
  getFullPicture: async () => {},
  getSmallPicture: async () => {},
}));
const note = vi.hoisted(() => ({ text: "" }));
vi.mock("../src/screen/words.js", () => ({
  showGlobeWords() {},
  showNote: (text) => (note.text = text),
}));
const moments = [];
const label = vi.hoisted(() => ({ text: null }));
vi.mock("../src/screen/place-label.js", () => ({
  hideLabel: () => (label.text = null),
  showLabel: (_, text) => (label.text = text),
  showDotLabel(here, { name }) {
    label.text = name;
    label.count = here.length;
    return `${name}. Photo`;
  },
}));
// What a screen reader hears, each time that the words change.
const heard = [];
let said = "";
const keyMessage = {
  get textContent() {
    return said;
  },
  set textContent(text) {
    said = text;
    if (text !== "") {
      heard.push(text);
    }
  },
};
vi.stubGlobal("document", {
  body: { classList: { contains: () => false } },
  getElementById: () => keyMessage,
});
const { createPointing } = await import("../src/screen/pointing.js");

// One degree of the Earth is 10 pixels at first, and the point 0, 0 of the window is the place 0, 0.
let perPixel;
const camera = (id, longitude, latitude = 0) => ({ id, name: id, latitude, longitude });

let lit;
// The small pictures that a press showed, and the cameras that opened whole.
let small;
let whole;
let peek;
let pointing;
let isShown;
let lists;
let flights;
let view;
let goal;
let isOnEarth;
let isBehind;

// The dots of a list that write down which one stands out.
function addList(all) {
  const cameras = createCameras(all);
  const dots = {
    // One without a gap has no dot at any height.
    isShown: (index) => all[index].gap !== 0 && isShown(all[index]),
    getGap: (index) => all[index].gap ?? 1,
    choose(index) {
      lit.delete(dots);
      if (index !== -1) {
        lit.set(dots, all[index].id);
      }
    },
  };
  return { cameras, dots };
}

beforeEach(() => {
  vi.useFakeTimers();
  heard.length = 0;
  said = "";
  lit = new Map();
  small = [];
  whole = [];
  isShown = () => true;
  flights = 0;
  perPixel = 0.1;
  view = { distance: 3 };
  note.text = "";
  isOnEarth = true;
  isBehind = false;
  lists = {
    ...addList([camera("best", 10), camera("far", 90)]),
    places: null,
    more: [
      addList([camera("film", 11)]),
      addList([camera("road", 11.8), camera("small", 13)]),
      addList([
        { ...camera("beside", 90.003), gap: 0 },
        { ...camera("same", 90), gap: 0 },
      ]),
    ],
  };
  const globe = {
    canvas: { classList: { toggle() {}, remove() {} } },
    size: { width: 1000, height: 800, seat: { roomWidth: 1000 } },
    view,
    getDegreesPerPixel: () => perPixel,
    getSteepness: () => 1,
    isBehindEarth: () => isBehind,
    pick: (x, y) => (isOnEarth ? { latitude: -y * perPixel, longitude: x * perPixel } : null),
    // Here the station stands 20 pixels over its place.
    getPoint: ({ latitude, longitude, height = 0 }) => ({
      x: longitude / perPixel,
      y: -latitude / perPixel - height,
    }),
    flyTo: async (target) => {
      flights += 1;
      goal = target;
    },
  };
  const plus = { putOn() {} };
  let pinned = null;
  const close = () => (pinned = null);
  peek = {
    press(camera) {
      if (camera === pinned) {
        return false;
      }
      pinned = camera;
      small.push(camera.id);
      return true;
    },
    step: (camera) => (pinned = camera),
    getPinned: () => pinned,
    getCamera: () => pinned,
    close,
    giveWay: close,
    watch() {},
    leave() {},
  };
  pointing = createPointing(globe, {
    peek,
    getLists: () => lists,
    plus,
    mark: plus,
    openCamera: ({ id }) => whole.push(id),
    moment: { tell: (text) => moments.push(text) },
    isCalm: () => true,
  });
});

const getLit = () => [...lit.values()];

test("a dot is in view only in the middle half of the window over the bar, and with room for it", () => {
  const only = (id) => (isShown = (one) => one.id === id);
  only("best");
  // At 100, 300 in a window that is 1000 wide, and then at 500, 300.
  lists.cameras.all[0].latitude = -30;
  expect(pointing.hasDotInView(700)).toBe(false);
  Object.assign(lists.cameras.all[0], { longitude: 50 });
  expect(pointing.hasDotInView(700)).toBe(true);
  expect(pointing.hasDotInView(300)).toBe(false);
  only("nothing");
  expect(pointing.hasDotInView(700)).toBe(false);
});

test("what stands out is what a press opens, all the way over dots of three lists", () => {
  const seen = new Set();
  for (let x = 85; x < 160; x++) {
    pointing.point(x, 2);
    const before = getLit();
    expect(before.length).toBeLessThan(2);
    expect(label.text).toBe(before[0] ?? null);
    pointing.press(x, 2);
    expect(small.splice(0)).toEqual(before);
    peek.close();
    pointing.letGo();
    before.forEach((id) => seen.add(id));
  }
  expect([...seen]).toEqual(["best", "film", "road", "small"]);
});

test("a dot that is hidden is never chosen", () => {
  isShown = ({ id }) => id !== "film";
  pointing.point(110, 0);
  expect(getLit()).toEqual(["road"]);
});

test("a finger reaches farther than the mouse, and opens the one that it showed", () => {
  pointing.point(80, 0);
  expect(getLit()).toEqual([]);
  pointing.touch(80, 0);
  expect(getLit()).toEqual(["best"]);
  pointing.press(80, 0, true);
  expect(small).toEqual(["best"]);
});

test("a thumb a little beside a dot opens it, and one that hits nothing moves nothing and says so", () => {
  pointing.press(70, 0, true);
  expect(small).toEqual(["best"]);
  peek.close();
  small.length = 0;
  moments.length = 0;
  pointing.press(60, 0, true);
  pointing.press(500, 500, true);
  expect(small).toEqual([]);
  expect(flights).toBe(0);
  expect(moments).toEqual(Array(2).fill("No camera there. Two fingers zoom in."));
});

test("a press before the cameras are here says that they come", () => {
  lists.cameras = null;
  moments.length = 0;
  pointing.press(100, 0, true);
  expect(small).toEqual([]);
  expect(moments).toEqual(["The cameras are on their way."]);
});

test("a screen reader hears the camera that the keys lead to, once they rest", () => {
  pointing.pointWithKey(100, 0);
  vi.advanceTimersByTime(100);
  pointing.leave();
  pointing.pointWithKey(130, 0);
  vi.advanceTimersByTime(2000);
  expect(heard).toEqual(["small. Photo"]);
  // The same camera after one more key says nothing new.
  pointing.leave();
  pointing.pointWithKey(131, 0);
  vi.advanceTimersByTime(2000);
  expect(heard).toEqual(["small. Photo"]);
  // After a camera was open, it does.
  pointing.press(130, 0);
  pointing.press(130, 0);
  expect(whole).toEqual(["small"]);
  peek.close();
  pointing.letGo();
  pointing.pointWithKey(130, 0);
  vi.advanceTimersByTime(2000);
  expect(heard).toEqual(["small. Photo", "small. Photo"]);
});

test("a screen reader hears nothing of the mouse or a finger, or of a camera that opens already", () => {
  pointing.point(100, 0);
  vi.advanceTimersByTime(2000);
  pointing.touch(130, 0);
  vi.advanceTimersByTime(2000);
  pointing.pointWithKey(130, 0);
  pointing.press(130, 0);
  pointing.press(130, 0);
  vi.advanceTimersByTime(2000);
  expect(heard).toEqual([]);
});

test("Enter shows the small picture and says what comes next, and Enter again opens the camera", () => {
  pointing.pointWithKey(130, 0);
  pointing.pressWithKey(130, 0);
  expect([small, whole]).toEqual([["small"], []]);
  vi.advanceTimersByTime(2000);
  expect(heard.at(-1)).toMatch(/Enter opens the camera/);
  expect(pointing.leavesKey("ArrowRight")).toBe(true);
  expect(pointing.leavesKey("ArrowUp")).toBe(false);
  pointing.pressWithKey(130, 0);
  expect(whole).toEqual(["small"]);
  expect(pointing.leavesKey("ArrowRight")).toBe(false);
});

test("after an arrow Enter opens the camera of the small picture, wherever its dot stands", () => {
  pointing.press(100, 0);
  pointing.stepTo(lists.more[0].cameras.all[0], 1);
  expect(getLit()).toEqual(["film"]);
  pointing.pressWithKey(130, 0);
  expect(whole).toEqual(["film"]);
});

test("a press beside the small picture only closes it, and a press on another dot shows that one", () => {
  pointing.press(100, 0);
  pointing.press(130, 0);
  expect(small).toEqual(["best", "small"]);
  pointing.press(500, 500);
  expect(peek.getPinned()).toBe(null);
  expect(flights).toBe(0);
  expect(whole).toEqual([]);
});

test("a screen reader hears the camera of the new filter, also when the words of the old one were still to come", () => {
  const change = (...next) => {
    Object.assign(lists, addList(next), { more: [] });
    pointing.listsHaveChanged();
  };
  pointing.pointWithKey(100, 0);
  vi.advanceTimersByTime(300);
  change(camera("photo", 10));
  expect(label.text).toBe("photo");
  vi.advanceTimersByTime(2000);
  expect(heard).toEqual(["photo. Photo"]);
  change(camera("photo", 10), camera("late", 50));
  vi.advanceTimersByTime(2000);
  expect(heard).toHaveLength(1);
  // The label of the mouse changes too, without a word.
  pointing.point(500, 0);
  change(camera("other", 50));
  vi.advanceTimersByTime(2000);
  expect(label.text).toBe("other");
  expect(heard).toHaveLength(1);
});

test("the label counts the cameras that share its dot", () => {
  pointing.point(130, 0);
  expect(label.count).toBe(1);
  pointing.point(900, 0);
  expect(label.text).toBe("far");
  expect(label.count).toBe(3);
});

test("a finger that drags away lets go of its dot", () => {
  pointing.touch(100, 0);
  pointing.leave();
  expect(getLit()).toEqual([]);
  expect(label.text).toBe(null);
});

test("after a press the ring stays on that dot, until its camera closes", () => {
  pointing.point(100, 0);
  pointing.press(100, 0);
  // The globe flies, and another dot comes under the mouse that rests.
  pointing.follow(101, 0);
  pointing.point(101, 1);
  expect(getLit()).toEqual(["best"]);
  pointing.point(130, 0);
  expect(getLit()).toEqual(["small"]);
  pointing.leave();
  expect(getLit()).toEqual(["best"]);
  peek.close();
  pointing.letGo();
  expect(getLit()).toEqual([]);
});

test("where nothing stands, it says what the filter looks for", () => {
  pointing.press(500, 500);
  expect(note.text).toBe("There is no open camera here yet.");
  lists.kind = "pictures";
  pointing.press(500, 500);
  expect(note.text).toBe("There is no photo here yet.");
  // A road camera with a live video stands far away.
  Object.assign(lists, addList([{ ...camera("video", 10), video: "x.m3u8" }]), {
    kind: "films",
    more: [],
  });
  pointing.press(500, 500);
  expect(note.text).toBe("There is no live video here yet.");
  // Nobody knows where Windy has none.
  Object.assign(lists, addList([]), { kind: "webcams" });
  note.text = "";
  pointing.press(500, 500);
  expect(note.text).toBe("");
});

test("from near a press on the ground beside a dot flies closer, and opens no camera", () => {
  perPixel = 0.01;
  view.distance = 1.2;
  // 40 pixels beside "best", and only 45 km from it.
  pointing.point(1040, 0);
  expect(getLit()).toEqual([]);
  pointing.press(1040, 0);
  expect(small).toEqual([]);
  expect(goal.longitude).toBeCloseTo(10.4);
  expect(goal.distance).toBeCloseTo(1.1);
  // A camera stands near, so there is nothing to say.
  expect(note.text).toBe("");
  pointing.press(1005, 0);
  expect(small).toEqual(["best"]);
});

describe("the space station", () => {
  let station;

  beforeEach(() => {
    const { cameras, dots } = addList([{ ...camera("station", 10), height: 20 }]);
    const dot = { choose: (isChosen) => dots.choose(isChosen ? 0 : -1) };
    station = { camera: cameras.all[0], dot };
    lists.station = station;
  });

  test("it opens where its dot flies, and the camera under it stays free", () => {
    pointing.point(100, -20);
    expect(getLit()).toEqual(["station"]);
    expect(label.count).toBe(1);
    pointing.press(100, -20);
    expect(small).toEqual(["station"]);
    peek.close();
    pointing.letGo();
    pointing.point(100, 0);
    expect(getLit()).toEqual(["best"]);
  });

  test("also over space, beside the Earth, where nothing else can be pressed", () => {
    isOnEarth = false;
    pointing.point(100, -20);
    expect(getLit()).toEqual(["station"]);
    pointing.point(300, -20);
    expect(getLit()).toEqual([]);
    pointing.press(300, -20);
    expect(small).toEqual([]);
    expect(flights).toBe(0);
  });

  test("its label goes with it, and lets go when it leaves a mouse that rests", () => {
    pointing.point(100, -20);
    station.camera.longitude = 10.5;
    pointing.stationHasMoved();
    expect(label.text).toBe("station");
    station.camera.longitude = 14;
    pointing.stationHasMoved();
    expect(getLit()).toEqual([]);
  });

  test("behind the Earth nobody can press it", () => {
    isBehind = true;
    pointing.point(100, -20);
    expect(small).toEqual([]);
    expect(getLit()).not.toContain("station");
  });
});
