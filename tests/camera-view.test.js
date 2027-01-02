// The camera view and the globe behind it. The page is only what the view asks for, and the pictures come only when a test says so.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import fs from "node:fs";
import { createView } from "../src/globe/view.js";

const words = vi.hoisted(() => ({
  nameHere: () => "",
  showCameraWords() {},
  showGlobeWords() {},
  showKindOf: vi.fn(),
  showNote: vi.fn(),
  showPictureTime: vi.fn(),
  showSpotOf() {},
}));
const pictureLink = vi.hoisted(() => ({ showPictureLink: vi.fn() }));
const video = vi.hoisted(() => ({
  createOpenVideo: vi.fn(),
  LONG_WAIT_MS: 30_000,
  getStill: () => "still.jpg",
}));
const streams = vi.hoisted(() => ({ canPlayStreams: vi.fn() }));
const pictures = vi.hoisted(() => ({
  getFullPicture: vi.fn(),
  getSmallPicture: vi.fn(),
  getNewPicture: vi.fn(),
}));
vi.mock("../src/screen/words.js", () => words);
vi.mock("../src/screen/picture-link.js", () => pictureLink);
vi.mock("../src/data/camera-pictures.js", () => pictures);
vi.mock("../src/cameras/open-video.js", () => video);
vi.mock("../src/cameras/play-stream.js", () => streams);
const look = vi.hoisted(() => ({ start: vi.fn(), show: vi.fn(), fit() {} }));
vi.mock("../src/cameras/look-around.js", () => ({ createLookAround: () => look }));
const isBlackVideo = vi.hoisted(() => vi.fn());
vi.mock("../src/data/empty-picture.js", () => ({ isBlackVideo }));

const PAGE = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const CAMERA = { id: "hanko", latitude: 59.9, longitude: 23, source: {} };
const AT_ONCE = { headMs: 0, flightMs: 0 };
const NO_PICTURE = [
  "No picture right now, trying again. The right arrow goes on.",
  "No picture now",
];
const elements = {};
let bodyClasses;
const isOnItsWay = () => bodyClasses.has("is-on-its-way");
// The frames around the pictures, in the order in which they were made.
let frames;
// What the page does when the browser is online again.
let onlineParts;
const comeOnline = () => onlineParts.forEach((run) => run());
let flights;
let homeDistance;
let cameraView;
let films;
let askWebcam;
let isCalm;

beforeEach(async () => {
  vi.resetModules();
  vi.clearAllMocks();
  Object.values(pictures).forEach((ask) => ask.mockReturnValue(new Promise(() => {})));
  bodyClasses = new Set();
  const classList = {
    add: (name) => bodyClasses.add(name),
    remove: (name) => bodyClasses.delete(name),
    toggle: (name, isOn) => (isOn ? bodyClasses.add(name) : bodyClasses.delete(name)),
  };
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {} }));
  for (const id of ["camera", "camera-room", "title", "globe"]) {
    elements[id] = {
      children: [],
      dataset: {},
      classList: { toggle: vi.fn(), remove: vi.fn() },
      inert: false,
      focus: vi.fn(),
      append: vi.fn(),
    };
  }
  elements["camera-room"].parentElement = {
    classList: { toggle() {}, add() {}, remove() {} },
    style: {},
  };
  elements["camera-room"].style = {};
  onlineParts = [];
  vi.stubGlobal("addEventListener", (type, run) => type === "online" && onlineParts.push(run));
  frames = [];
  isCalm = false;
  vi.stubGlobal("document", {
    createElement() {
      const frame = {
        style: { setProperty: vi.fn() },
        classList: { toggle() {} },
        append: vi.fn(),
        prepend() {},
      };
      frames.push(frame);
      return frame;
    },
    getElementById: (id) => elements[id],
    body: { classList },
    activeElement: { closest: () => null },
  });
  flights = createView({ latitude: 0, longitude: 0, distance: 5 });
  homeDistance = 5;
  flights.setFarthest(homeDistance);
  const { createCameraView } = await import("../src/cameras/camera-view.js");
  const globe = {
    view: flights.view,
    flyTo: flights.flyTo,
    moveTo: flights.moveTo,
    getHomeDistance: () => homeDistance,
    getPoint: () => ({ x: 720, y: 450 }),
    onFrame() {},
    requestDraw() {},
  };
  films = {
    show: vi.fn(),
    hide: vi.fn(),
    isWaiting: () => false,
    isPlaying: vi.fn(),
    isInAd: () => false,
  };
  askWebcam = vi.fn();
  cameraView = createCameraView(globe, () => isCalm, films, askWebcam);
});

// From here the land around the camera shows.
const LAND = 1.5;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// Runs the flight to its end.
async function arrive() {
  flights.step(0);
  flights.step(10000);
  await Promise.resolve();
  await Promise.resolve();
}

test("a click on the picture is not for the globe behind it", () => {
  cameraView.open(CAMERA, AT_ONCE);
  expect(elements.globe.inert).toBe(true);
  cameraView.close(LAND);
  expect(elements.globe.inert).toBe(false);
});

test("who saw the whole Earth comes back to the land around the camera", async () => {
  cameraView.open(CAMERA, AT_ONCE);
  homeDistance = 9;
  flights.setFarthest(homeDistance);
  cameraView.close(LAND);
  await arrive();
  expect(flights.view.distance).toBe(LAND);
});

test("a phone that turns on the way back changes nothing about that", async () => {
  cameraView.open(CAMERA, AT_ONCE);
  cameraView.close(LAND);
  flights.step(0);
  flights.step(300);
  homeDistance = 9;
  flights.setFarthest(homeDistance);
  await arrive();
  expect(flights.view.distance).toBe(LAND);
});

test("after the space station the globe shows where it is by then", async () => {
  const station = { ...CAMERA, isInSpace: true, youtube: "x", latitude: 10, longitude: 20 };
  cameraView.open(station, AT_ONCE);
  Object.assign(station, { latitude: -30, longitude: 100 });
  cameraView.close(LAND);
  expect(flights.view).toMatchObject({ latitude: -30, longitude: 100 });
  await arrive();
  expect(flights.view).toEqual({ latitude: -30, longitude: 100, distance: 5 });
});

test("who leaves before the way to a camera ends still sees its dot in the middle", async () => {
  cameraView.open(CAMERA, { headMs: 0, flightMs: 900 });
  flights.step(0);
  flights.step(100);
  cameraView.close(LAND);
  await arrive();
  expect(flights.view.latitude).toBeCloseTo(CAMERA.latitude);
  expect(flights.view.longitude).toBeCloseTo(CAMERA.longitude);
});

test("who was nearer than the land around it comes back as near, also after Back and Forward in one go", async () => {
  flights.moveTo({ distance: 1.2 });
  cameraView.open(CAMERA, AT_ONCE);
  cameraView.close(LAND);
  flights.step(0);
  flights.step(200);
  cameraView.open(CAMERA, AT_ONCE);
  cameraView.close(LAND);
  await arrive();
  expect(flights.view.distance).toBe(1.2);
});

describe("the focus", () => {
  // closest() as in the page: name is the id of the element, or of one around it.
  const focusIn = (name) => {
    document.activeElement.closest = (selector) =>
      selector.split(", ").includes(`#${name}`) ? {} : null;
  };

  test("goes to the title, so a screen reader says where we are", () => {
    cameraView.open(CAMERA, AT_ONCE);
    expect(elements.title.focus).toHaveBeenCalledTimes(1);
  });

  test.each(["search", "random", "tour", "walk"])("stays in #%s, that is in the page", (name) => {
    expect(PAGE).toContain(`id="${name}"`);
    focusIn(name);
    cameraView.open(CAMERA, AT_ONCE);
    expect(elements.title.focus).not.toHaveBeenCalled();
  });
});

// A picture that is ready at once.
class ReadyImage {
  naturalWidth = 1280;
  naturalHeight = 720;
  style = { setProperty() {} };
  classList = { toggle() {} };
  decode = async () => {};
}

test("the globe takes a press again when a camera is late or sends no picture, until a picture covers it", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Image", ReadyImage);
  let fail;
  pictures.getFullPicture.mockReturnValue(new Promise((_, reject) => (fail = reject)));
  cameraView.open(CAMERA, AT_ONCE);
  await vi.advanceTimersByTimeAsync(2_000);
  expect(elements.globe.inert).toBe(false);
  fail(new Error("down"));
  await vi.advanceTimersByTimeAsync(60_000);
  expect(elements.globe.inert).toBe(false);

  pictures.getNewPicture.mockResolvedValue({ address: "new.jpg", loadedAtMs: Date.now() });
  await cameraView.renew();
  expect(elements.globe.inert).toBe(true);
});

test("a press on the globe leaves a camera without a picture, and the globe stays where the visitor moves it", async () => {
  cameraView.open(CAMERA, AT_ONCE);
  expect(cameraView.leaveForGlobe()).toBe(false);
  elements.globe.inert = false;
  flights.moveTo({ distance: 2 });
  expect(cameraView.leaveForGlobe()).toBe(true);
  expect(cameraView.getCamera()).toBe(null);
  await arrive();
  expect(flights.view.distance).toBe(2);
});

test("while a picture is on its way something moves, and after some time the words say so", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Image", ReadyImage);
  let come;
  pictures.getFullPicture.mockReturnValue(new Promise((resolve) => (come = resolve)));
  cameraView.open(CAMERA, AT_ONCE);
  expect(isOnItsWay()).toBe(true);
  await vi.advanceTimersByTimeAsync(2_000);
  expect(words.showNote).toHaveBeenLastCalledWith("The picture is on its way.", "On its way");
  await vi.advanceTimersByTimeAsync(7_000);
  expect(words.showNote).toHaveBeenLastCalledWith(
    "Still on its way. The camera or the line is slow.",
    "Still coming",
  );
  expect(isOnItsWay()).toBe(true);
  come({ address: "new.jpg", loadedAtMs: Date.now() });
  await vi.advanceTimersByTimeAsync(10);
  expect(isOnItsWay()).toBe(false);
  expect(words.showNote).toHaveBeenLastCalledWith("");
});

test("nothing moves any more when a camera failed or closed, and no late word comes over it", async () => {
  vi.useFakeTimers();
  pictures.getFullPicture.mockRejectedValue(new Error("down"));
  cameraView.open(CAMERA, AT_ONCE);
  await vi.advanceTimersByTimeAsync(9_000);
  expect(isOnItsWay()).toBe(false);
  expect(words.showNote).toHaveBeenLastCalledWith(...NO_PICTURE);
  pictures.getFullPicture.mockReturnValue(new Promise(() => {}));
  cameraView.open({ ...CAMERA, id: "other" }, AT_ONCE);
  cameraView.close(LAND);
  expect(isOnItsWay()).toBe(false);
});

test("a camera that failed is asked again after a minute, and its picture then shows", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Image", ReadyImage);
  pictures.getFullPicture.mockRejectedValue(new Error("down"));
  cameraView.open(CAMERA, AT_ONCE);
  await vi.advanceTimersByTimeAsync(59_000);
  await cameraView.renew();
  expect(words.showNote).toHaveBeenLastCalledWith(...NO_PICTURE);
  expect(pictures.getNewPicture).not.toHaveBeenCalled();

  pictures.getNewPicture.mockRejectedValueOnce(new Error("still down"));
  await vi.advanceTimersByTimeAsync(1_000);
  await cameraView.renew();
  expect(elements["camera-room"].append).not.toHaveBeenCalled();
  await cameraView.renew();
  expect(pictures.getNewPicture).toHaveBeenCalledTimes(1);

  const picture = { address: "blob:new", takenAtMs: Date.now(), loadedAtMs: Date.now() };
  pictures.getNewPicture.mockResolvedValueOnce(picture);
  await vi.advanceTimersByTimeAsync(60_000);
  await cameraView.renew();
  expect(elements["camera-room"].append).toHaveBeenCalledTimes(1);
  expect(words.showPictureTime).toHaveBeenLastCalledWith(picture);
  expect(words.showNote).toHaveBeenLastCalledWith("");
});

test("when no newer picture comes the old one stays, and is asked again after a minute or when the line is back", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Image", ReadyImage);
  const now = () => ({ address: "a.jpg", takenAtMs: Date.now(), loadedAtMs: Date.now() });
  pictures.getFullPicture.mockResolvedValue(now());
  cameraView.open(CAMERA, AT_ONCE);
  await vi.advanceTimersByTimeAsync(11 * 60_000);
  pictures.getNewPicture.mockRejectedValue(new Error("no line"));
  await cameraView.renew();
  await vi.advanceTimersByTimeAsync(59_000);
  await cameraView.renew();
  expect(pictures.getNewPicture).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1_000);
  await cameraView.renew();
  expect(pictures.getNewPicture).toHaveBeenCalledTimes(2);
  expect(elements["camera-room"].append).toHaveBeenCalledTimes(1);

  comeOnline();
  const newer = now();
  pictures.getNewPicture.mockResolvedValue(newer);
  await cameraView.renew();
  expect(words.showPictureTime).toHaveBeenLastCalledWith(newer);
});

test("a camera that is still on its way is not asked twice", async () => {
  vi.useFakeTimers();
  cameraView.open(CAMERA, AT_ONCE);
  await vi.advanceTimersByTimeAsync(600_000);
  await cameraView.renew();
  expect(pictures.getNewPicture).not.toHaveBeenCalled();
});

test("a camera with a new picture every 30 minutes in the dark is asked again only after 30 minutes", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-25T20:00:00Z") });
  vi.stubGlobal("Image", ReadyImage);
  pictures.getFullPicture.mockResolvedValue({
    address: "https://a.example/now.jpg",
    takenAtMs: null,
    loadedAtMs: Date.now(),
  });
  cameraView.open({ ...CAMERA, everyMinutes: { day: 10, night: 30 } }, AT_ONCE);
  await vi.advanceTimersByTimeAsync(29 * 60_000);
  await cameraView.renew();
  expect(pictures.getNewPicture).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(60_000);
  cameraView.renew();
  expect(pictures.getNewPicture).toHaveBeenCalledTimes(1);
});

test("from camera to camera the globe never shows and takes no press, also when the next one is down", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Image", ReadyImage);
  const IN_PLACE = { ...AT_ONCE, isInPlace: true };
  const { toggle, remove } = elements.camera.classList;
  const old = { classList: { add: vi.fn() }, remove: vi.fn() };
  elements["camera-room"].children = [old];
  pictures.getFullPicture.mockRejectedValue(new Error("down"));
  cameraView.open(CAMERA, IN_PLACE);
  expect(toggle).toHaveBeenLastCalledWith("hides-globe", true);
  // The picture before stays until the next one is there, or does not come.
  expect(old.remove).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(3_000);
  expect(old.remove).toHaveBeenCalled();
  expect(elements.globe.inert).toBe(true);
  expect(words.showNote).toHaveBeenLastCalledWith(...NO_PICTURE);

  // The walk goes on with the next press.
  pictures.getFullPicture.mockResolvedValue({ address: "b.jpg", takenAtMs: 0, loadedAtMs: 0 });
  cameraView.open({ ...CAMERA, id: "ekenas" }, IN_PLACE);
  await vi.advanceTimersByTimeAsync(1_000);
  expect(elements.camera.dataset.shows).toBe("full");
  cameraView.close(LAND);
  expect(remove).toHaveBeenCalledWith("hides-globe");
  expect(elements.globe.inert).toBe(false);
});

test("the link over a picture comes with the picture, and goes with it", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("Image", ReadyImage);
  pictures.getFullPicture.mockResolvedValue({ address: "a.jpg", takenAtMs: 0, loadedAtMs: 0 });
  const camera = { ...CAMERA, page: "https://a.example/hanko/" };
  cameraView.open(camera, AT_ONCE);
  expect(pictureLink.showPictureLink).toHaveBeenLastCalledWith(null);
  await vi.advanceTimersByTimeAsync(1_000);
  expect(pictureLink.showPictureLink).toHaveBeenLastCalledWith(camera, {
    width: 1280,
    height: 720,
  });
  cameraView.close(LAND);
  expect(pictureLink.showPictureLink).toHaveBeenLastCalledWith(null);
});

test("the middle of a picture shows when its camera names no best part", async () => {
  const shown = async (camera) => {
    vi.stubGlobal("Image", ReadyImage);
    frames = [];
    const picture = { address: "blob:one", takenAtMs: null, loadedAtMs: Date.now() };
    pictures.getFullPicture.mockResolvedValue(picture);
    cameraView.open(camera, AT_ONCE);
    await vi.waitFor(() => expect(frames).toHaveLength(1));
    return Object.fromEntries(frames[0].style.setProperty.mock.calls)["--focus"];
  };
  expect(await shown(CAMERA)).toBe(0.5);
  expect(await shown({ ...CAMERA, focus: 0 })).toBe(0);
});

describe("a camera with an open video", () => {
  const LIVE = { ...CAMERA, video: "https://a.example/list.m3u8" };
  const STILL = { address: "a.jpg", takenAtMs: 0, loadedAtMs: 0 };
  const element = { videoWidth: 896, videoHeight: 504, classList: { toggle() {} } };
  // What the frame on the screen holds, the newest last.
  const getContents = () => frames.map((frame) => frame.append.mock.calls[0][0]);
  let start;
  let fail;
  let stop;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("Image", ReadyImage);
    pictures.getFullPicture.mockResolvedValue(STILL);
    streams.canPlayStreams.mockReturnValue(true);
    stop = vi.fn();
    const started = new Promise((resolve, reject) => {
      start = resolve;
      fail = reject;
    });
    video.createOpenVideo.mockReturnValue({ element, started, stop });
  });

  test("shows its picture first, then the video, and is never asked for a newer picture", async () => {
    cameraView.open(LIVE, AT_ONCE);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(elements.camera.dataset.shows).toBe("small");
    expect(words.showKindOf).toHaveBeenLastCalledWith(LIVE, true);
    expect(cameraView.isWaiting()).toBe(true);
    start();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(getContents().at(-1)).toBe(element);
    // It says "Live video" from the start.
    expect(words.showKindOf).not.toHaveBeenCalledWith(LIVE, false);
    expect(cameraView.isWaiting()).toBe(false);
    expect(words.showPictureTime).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    await cameraView.renew();
    expect(pictures.getNewPicture).not.toHaveBeenCalled();
  });

  test("shows its picture with its time when the video does not start", async () => {
    cameraView.open(LIVE, AT_ONCE);
    fail(new Error("no stream"));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(elements.camera.dataset.shows).toBe("full");
    expect(getContents()).not.toContain(element);
    expect(words.showKindOf).toHaveBeenLastCalledWith(LIVE, false);
    expect(words.showPictureTime).toHaveBeenCalledWith(STILL);
  });

  test("gets a new picture when the video stops by itself", async () => {
    cameraView.open(LIVE, AT_ONCE);
    start();
    await vi.advanceTimersByTimeAsync(1_000);
    const [, tellEnd] = video.createOpenVideo.mock.calls[0];
    tellEnd();
    pictures.getNewPicture.mockResolvedValue(STILL);
    await cameraView.renew();
    expect(getContents().at(-1)).toBeInstanceOf(ReadyImage);
    expect(words.showPictureTime).toHaveBeenCalledWith(STILL);
  });

  test("stops the video when it closes, also before it started", () => {
    cameraView.open(LIVE, AT_ONCE);
    cameraView.close(LAND);
    expect(stop).toHaveBeenCalledTimes(1);
  });

  test("shows only its picture with reduced motion, and in a browser that plays no streams", async () => {
    isCalm = true;
    cameraView.open(LIVE, AT_ONCE);
    isCalm = false;
    streams.canPlayStreams.mockReturnValue(false);
    cameraView.open({ ...LIVE, id: "inkoo" }, AT_ONCE);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(video.createOpenVideo).not.toHaveBeenCalled();
    expect(elements.camera.dataset.shows).toBe("full");
    expect(words.showKindOf).not.toHaveBeenCalledWith(expect.anything(), true);
  });
});

describe("a camera in the deep sea, with lamps that are on for 14 minutes every 3 hours", () => {
  const DEEP = {
    ...CAMERA,
    video: "https://a.example/list.m3u8",
    lamps: { everyHours: 3, atMinute: 15, forMinutes: 14, wholeDays: [10] },
  };
  const STILL = { address: "still.webp", takenAtMs: 0, loadedAtMs: 0 };
  const element = { videoWidth: 896, videoHeight: 504, classList: { toggle() {} } };
  const getContent = () => frames.at(-1).append.mock.calls[0][0];
  let stop;

  // now: such as "00:20" on a day with turns. start: how the stream begins. Each second the page looks, as the app does.
  async function openAt(now, start = async () => {}) {
    vi.useFakeTimers({ now: new Date(`2026-12-27T${now}:00Z`) });
    vi.stubGlobal("Image", ReadyImage);
    pictures.getFullPicture.mockResolvedValue(STILL);
    pictures.getNewPicture.mockResolvedValue(STILL);
    streams.canPlayStreams.mockReturnValue(true);
    stop = vi.fn();
    video.createOpenVideo.mockImplementation(() => ({ element, started: start(), stop }));
    cameraView.open(DEEP, AT_ONCE);
    await stay(1);
  }
  async function stay(seconds) {
    for (let second = 0; second < seconds; second += 1) {
      await vi.advanceTimersByTimeAsync(1_000);
      cameraView.renew();
    }
    await vi.advanceTimersByTimeAsync(100);
  }

  test("in the dark a picture shows, and the words say when the light comes", async () => {
    isBlackVideo.mockReturnValue(true);
    await openAt("00:50");
    expect(getContent()).toBeInstanceOf(ReadyImage);
    expect(stop).toHaveBeenCalled();
    expect(words.showPictureTime).toHaveBeenLastCalledWith(STILL);
    expect(words.showNote).toHaveBeenLastCalledWith("Dark now. Light in 2 h 25 min.");
  });

  test("in the light the video shows, without a word", async () => {
    isBlackVideo.mockReturnValue(false);
    await openAt("00:20");
    expect(getContent()).toBe(element);
    expect(words.showNote).toHaveBeenLastCalledWith("");
  });

  test("the picture comes when the lamps go out, and the video when they come on", async () => {
    isBlackVideo.mockReturnValue(false);
    await openAt("00:28");
    isBlackVideo.mockReturnValue(true);
    await stay(90);
    expect(getContent()).toBeInstanceOf(ReadyImage);
    expect(words.showNote).toHaveBeenLastCalledWith(expect.stringContaining("Dark now"));
    expect(words.showKindOf).toHaveBeenLastCalledWith(expect.anything(), false);

    isBlackVideo.mockReturnValue(false);
    vi.setSystemTime(new Date("2026-12-27T03:15:20Z"));
    await stay(2);
    expect(getContent()).toBe(element);
    expect(words.showKindOf).toHaveBeenLastCalledWith(expect.anything(), true);
    expect(words.showNote).toHaveBeenLastCalledWith("");
    expect(words.showPictureTime).toHaveBeenLastCalledWith(null);
  });

  test("who comes just before the light sees the video a minute after it at the latest", async () => {
    isBlackVideo.mockReturnValue(true);
    await openAt("00:14");
    isBlackVideo.mockReturnValue(false);
    await stay(120);
    expect(getContent()).toBe(element);
  });

  test("a stream that is down while the lamps are on leaves the picture, with a word about it", async () => {
    await openAt("00:20", async () => {
      throw new Error("no stream");
    });
    expect(getContent()).toBeInstanceOf(ReadyImage);
    expect(words.showNote).toHaveBeenLastCalledWith("The live video does not play now.");
    expect(words.showKindOf).toHaveBeenLastCalledWith(expect.anything(), false);
  });
});

describe("a camera with only a video", () => {
  const ONLY_VIDEO = {
    ...CAMERA,
    smallPicture: null,
    fullPicture: null,
    video: "https://a.example/list.m3u8",
  };
  const NOTHING = ["This camera sends nothing right now. The right arrow goes on.", "No video now"];
  const element = { videoWidth: 1280, videoHeight: 720, classList: { toggle() {} } };
  let stop;

  // started: when the video plays.
  function setVideo(started) {
    stop = vi.fn();
    video.createOpenVideo.mockReturnValue({ element, started, stop });
  }

  const noVideo = () => {
    const started = Promise.reject(new Error("The video does not start"));
    started.catch(() => {});
    return started;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    streams.canPlayStreams.mockReturnValue(true);
    pictures.getSmallPicture.mockRejectedValue(new Error("No small picture"));
    pictures.getFullPicture.mockRejectedValue(new Error("No picture"));
    vi.stubGlobal(
      "Image",
      class {
        naturalWidth = 1280;
        naturalHeight = 720;
        classList = { toggle() {} };
        decode = async () => {};
      },
    );
  });

  const open = async () => {
    cameraView.open(ONLY_VIDEO, AT_ONCE);
    await vi.advanceTimersByTimeAsync(100);
  };

  test("plays as a live video, without a word", async () => {
    setVideo(Promise.resolve());
    await open();
    expect(elements["camera-room"].append).toHaveBeenCalledTimes(1);
    expect(words.showKindOf).toHaveBeenLastCalledWith(ONLY_VIDEO, true);
    expect(video.createOpenVideo.mock.calls[0][2]).toBe(30_000);
    expect(words.showNote).toHaveBeenLastCalledWith("");
  });

  test("says that the browser can not play it, and asks for no video, now or later", async () => {
    streams.canPlayStreams.mockReturnValue(false);
    await open();
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
    await cameraView.renew();
    expect(words.showNote).toHaveBeenLastCalledWith(
      "This video does not play in this browser.",
      "Cannot play",
    );
    expect(video.createOpenVideo).not.toHaveBeenCalled();
    expect(elements["camera-room"].append).not.toHaveBeenCalled();
    expect(elements.globe.inert).toBe(false);
  });

  test("says that the camera sends nothing, and plays when it is back a minute later", async () => {
    setVideo(noVideo());
    await open();
    expect(words.showNote).toHaveBeenLastCalledWith(...NOTHING);
    // No photo shows, so nothing says "Photo".
    expect(words.showKindOf).not.toHaveBeenCalledWith(ONLY_VIDEO, false);
    expect(elements.globe.inert).toBe(false);
    setVideo(Promise.resolve());
    await vi.advanceTimersByTimeAsync(61 * 1000);
    await cameraView.renew();
    expect(elements["camera-room"].append).toHaveBeenCalledTimes(1);
    expect(words.showNote).toHaveBeenLastCalledWith("");
  });

  test("says it too when the video stops for good", async () => {
    setVideo(Promise.resolve());
    await open();
    const [, tellEnd] = video.createOpenVideo.mock.calls[0];
    tellEnd();
    expect(words.showNote).toHaveBeenLastCalledWith(...NOTHING);
    expect(elements.globe.inert).toBe(false);
  });

  test("plays without a limit when its source names none", async () => {
    setVideo(Promise.resolve());
    await open();
    expect(video.createOpenVideo.mock.calls[0][3]).toBeUndefined();
  });

  describe("whose source lets it play 30 seconds", () => {
    const LIMITED = { ...ONLY_VIDEO, source: { playSeconds: 30 } };
    const isPaused = () => bodyClasses.has("is-video-paused");
    let playsOn;
    let playOn;

    beforeEach(async () => {
      stop = vi.fn();
      playOn = vi.fn(() => new Promise((resolve) => (playsOn = resolve)));
      video.createOpenVideo.mockReturnValue({ element, started: Promise.resolve(), playOn, stop });
      cameraView.open(LIMITED, AT_ONCE);
      await vi.advanceTimersByTimeAsync(100);
      // A press while it plays does nothing.
      cameraView.playOn();
      const limit = video.createOpenVideo.mock.calls[0][3];
      expect(limit.ms).toBe(30_000);
      limit.onPause();
    });

    test("says that a press plays it on, and keeps its picture without a new question", async () => {
      expect(isPaused()).toBe(true);
      expect(words.showNote).toHaveBeenLastCalledWith(
        "The video has stopped. A press plays it on.",
        "Press to play",
      );
      expect(words.showKindOf).toHaveBeenLastCalledWith(LIMITED, true, true);
      // The tour counts its stay as at any camera.
      expect(cameraView.isWaiting()).toBe(false);
      await vi.advanceTimersByTimeAsync(60 * 60_000);
      await cameraView.renew();
      expect(playOn).not.toHaveBeenCalled();
      expect(video.createOpenVideo).toHaveBeenCalledTimes(1);
      expect(elements["camera-room"].append).toHaveBeenCalledTimes(1);
    });

    test("plays on in the same place after a press", async () => {
      cameraView.playOn();
      cameraView.playOn();
      expect(playOn).toHaveBeenCalledTimes(1);
      expect(isPaused()).toBe(false);
      expect(words.showNote).toHaveBeenLastCalledWith("");
      expect(words.showKindOf).toHaveBeenLastCalledWith(LIMITED, true);
      expect(isOnItsWay()).toBe(true);
      playsOn();
      await vi.advanceTimersByTimeAsync(0);
      expect(isOnItsWay()).toBe(false);
      expect(elements["camera-room"].append).toHaveBeenCalledTimes(1);
    });

    test("waits no more when it closes", () => {
      cameraView.close(LAND);
      expect(isPaused()).toBe(false);
      cameraView.playOn();
      expect(playOn).not.toHaveBeenCalled();
    });
  });

  test("shows who wants less motion a still frame with its time, and loads no more", async () => {
    isCalm = true;
    setVideo(Promise.resolve());
    await open();
    expect(elements["camera-room"].append).toHaveBeenCalledTimes(1);
    expect(words.showKindOf).toHaveBeenLastCalledWith(ONLY_VIDEO, false);
    expect(words.showPictureTime).toHaveBeenCalledWith(
      expect.objectContaining({ address: "still.jpg", takenAtMs: expect.any(Number) }),
    );
    expect(stop).toHaveBeenCalled();
  });
});

test("a live video that did not play starts again with the network, and one that plays goes on", async () => {
  vi.useFakeTimers();
  cameraView.open({ ...CAMERA, youtube: "x" }, AT_ONCE);
  await vi.advanceTimersByTimeAsync(10);
  expect(films.show).toHaveBeenCalledTimes(1);
  comeOnline();
  await vi.advanceTimersByTimeAsync(10);
  expect(films.show).toHaveBeenCalledTimes(2);
  films.isPlaying.mockReturnValue(true);
  comeOnline();
  await vi.advanceTimersByTimeAsync(10);
  expect(films.show).toHaveBeenCalledTimes(2);
});

test("a camera with a player of its source opens it at once, with no picture and no link out", async () => {
  const camera = { ...CAMERA, fullPicture: "a.jpg", ownPlayer: "https://player.example/?cam=1" };
  cameraView.open(camera, AT_ONCE);
  await vi.waitFor(() => expect(films.show).toHaveBeenCalledWith(camera));
  expect(pictures.getFullPicture).not.toHaveBeenCalled();
  expect(pictureLink.showPictureLink.mock.calls.every(([shown]) => shown === null)).toBe(true);
  expect(words.showPictureTime).not.toHaveBeenCalled();
});

test("a webcam opens in the player of Windy, and has no age", async () => {
  askWebcam.mockResolvedValue({ player: "https://webcams.example/player" });
  cameraView.open({ ...CAMERA, windy: 7 }, AT_ONCE);
  await vi.waitFor(() => expect(films.show).toHaveBeenCalled());
  expect(films.show.mock.lastCall[1]).toBe("https://webcams.example/player");
  expect(words.showPictureTime).not.toHaveBeenCalled();
});

describe("who goes on before an answer comes", () => {
  const STILL = { address: "a.jpg", takenAtMs: 0, loadedAtMs: 0 };
  const PHOTO = { ...CAMERA, id: "ekenas" };
  const WITH_FLIGHT = { headMs: 500, flightMs: 500 };
  const KINDS = [
    ["a live video of YouTube", { ...CAMERA, youtube: "x" }],
    ["a player of its source", { ...CAMERA, ownPlayer: "https://player.example/?cam=1" }],
    ["a webcam of Windy", { ...CAMERA, windy: 7 }],
    ["an open video", { ...CAMERA, video: "https://a.example/list.m3u8" }],
    ["a photo", CAMERA],
  ];
  const getNumberOfPictures = () => elements["camera-room"].append.mock.calls.length;
  // The open answers of the camera: each one comes, or fails, when a test says so.
  let answers;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("Image", ReadyImage);
    streams.canPlayStreams.mockReturnValue(true);
    answers = [];
    const ask = (value) =>
      new Promise((resolve, reject) =>
        answers.push({ come: () => resolve(value), fail: () => reject(new Error("down")) }),
      );
    askWebcam.mockImplementation(() => ask({ player: "https://webcams.example/player" }));
    pictures.getFullPicture.mockImplementation(() => ask(STILL));
    const element = { videoWidth: 896, videoHeight: 504, classList: { toggle() {} } };
    video.createOpenVideo.mockImplementation(() => ({ element, started: ask(), stop: vi.fn() }));
  });

  describe.each(KINDS)("from %s", (_, camera) => {
    test.each(["come", "fail"])("to the globe sees nothing of it: its answers %s", async (end) => {
      cameraView.open(camera, WITH_FLIGHT);
      await vi.advanceTimersByTimeAsync(100);
      cameraView.close(LAND);
      words.showNote.mockClear();
      answers.forEach((answer) => answer[end]());
      await vi.advanceTimersByTimeAsync(10_000);
      expect(films.show).not.toHaveBeenCalled();
      expect(getNumberOfPictures()).toBe(0);
      expect(words.showNote).not.toHaveBeenCalled();
      expect(elements.globe.inert).toBe(false);
      expect(isOnItsWay()).toBe(false);
    });

    test.each(["come", "fail"])("to a photo sees only that: the old answers %s", async (end) => {
      cameraView.open(camera, WITH_FLIGHT);
      await vi.advanceTimersByTimeAsync(100);
      const old = [...answers];
      pictures.getFullPicture.mockResolvedValue(STILL);
      cameraView.open(PHOTO, AT_ONCE);
      old.forEach((answer) => answer[end]());
      await vi.advanceTimersByTimeAsync(10_000);
      expect(films.show).not.toHaveBeenCalled();
      expect(getNumberOfPictures()).toBe(1);
      expect(words.showNote).toHaveBeenLastCalledWith("");
      expect(elements.camera.dataset.shows).toBe("full");
      expect(isOnItsWay()).toBe(false);
    });
  });
});

test.each([
  ["is gone", async () => null, ["This webcam is gone from Windy."]],
  [
    "gets no answer",
    async () => {
      throw new Error("down");
    },
    ["Windy does not answer right now. Try again in a minute.", "No answer now"],
  ],
])("a webcam of Windy that %s says so, and the globe is free", async (_, answer, said) => {
  askWebcam.mockImplementation(answer);
  cameraView.open({ ...CAMERA, windy: 7 }, AT_ONCE);
  await vi.waitFor(() => expect(words.showNote.mock.lastCall.slice(0, said.length)).toEqual(said));
  expect(films.show).not.toHaveBeenCalled();
  expect(elements.globe.inert).toBe(false);
  await vi.waitFor(() => expect(cameraView.isWaiting()).toBe(false));
});
