// The clock and the weather of someone who stays for hours, in the words of a camera and next to a mouse that rests.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const HILO = { name: "Hilo", latitude: 19.7, longitude: -155.1, zone: "Pacific/Honolulu" };
const CAMERA = { ...HILO, spot: "Hawaii", source: {} };
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const elements = new Map();
let degrees;
// What the page does when the browser is online again, and when it is not any more.
let onlineParts;
let offlineParts;
// The classes of <html>, as index.html leaves them for the address of a camera.
let rootClasses;

function makeElement() {
  let children = [];
  return {
    get textContent() {
      return children.map((child) => child.textContent ?? child).join("");
    },
    set textContent(text) {
      children = [text];
    },
    set innerHTML(html) {
      children = [html.replace(/<[^>]*>/g, "")];
    },
    get childNodes() {
      return children;
    },
    append: (...more) => children.push(...more),
    replaceChildren: (...next) => (children = next),
    style: {},
    dataset: {},
    animate() {},
    classList: { add() {}, remove() {}, toggle() {} },
    querySelectorAll() {
      if (children.length === 0) {
        children = Array.from({ length: 4 }, makeElement);
      }
      return [...children];
    },
  };
}

function get(id) {
  if (!elements.has(id)) {
    elements.set(id, makeElement());
  }
  return elements.get(id);
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({ now: Date.parse("2026-12-25T12:00:00Z") });
  elements.clear();
  onlineParts = [];
  offlineParts = [];
  rootClasses = new Set(["is-opening"]);
  vi.stubGlobal("document", {
    getElementById: get,
    createElement: makeElement,
    body: makeElement(),
    documentElement: { classList: { remove: (name) => rootClasses.delete(name) } },
    fonts: { ready: Promise.resolve() },
    hidden: false,
  });
  vi.stubGlobal("addEventListener", (type, run) => {
    ({ online: onlineParts, offline: offlineParts })[type]?.push(run);
  });
  vi.stubGlobal("navigator", { onLine: true });
  degrees = 19;
  const answer = () => ({ current: { temperature_2m: degrees, weather_code: 3 } });
  vi.stubGlobal("fetch", async () => {
    if (degrees === null) {
      throw new Error("no line");
    }
    return Response.json(answer());
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("the weather of a camera is asked again, and an old one goes when no new one comes", async () => {
  const { showCameraWords, updateWords } = await import("../src/screen/words.js");
  showCameraWords(CAMERA);
  await vi.advanceTimersByTimeAsync(100);
  const getFacts = () =>
    ["fact-time", "fact-weather"].map(get).map(({ hidden, textContent }) => !hidden && textContent);
  expect(getFacts()).toEqual(["02:00", "19 °C cloudy"]);
  for (const [next, facts] of [
    [7, ["03:00", "7 °C cloudy"]],
    [null, ["04:00", false]],
  ]) {
    degrees = next;
    await vi.advanceTimersByTimeAsync(HOUR_MS);
    updateWords();
    await vi.advanceTimersByTimeAsync(100);
    expect(getFacts()).toEqual(facts);
  }
});

test("the label of a place keeps the time and the temperature of now", async () => {
  const { showLabel, updateLabel } = await import("../src/screen/place-label.js");
  const [, time, temperature] = get("place-label").querySelectorAll();
  showLabel(HILO, "Hilo", { x: 0, y: 0 }, 1000);
  await vi.advanceTimersByTimeAsync(300);
  const before = time.textContent;
  expect(temperature.textContent).toBe("19 °C");
  degrees = 7;
  await vi.advanceTimersByTimeAsync(HOUR_MS);
  updateLabel();
  await vi.advanceTimersByTimeAsync(100);
  expect(time.textContent).not.toBe(before);
  expect(temperature.textContent).toBe("7 °C");
});

// The two places with weather, each as its visitor sees it.
const showInCamera = async () => {
  const { showCameraWords, updateWords } = await import("../src/screen/words.js");
  const part = get("fact-weather");
  showCameraWords(CAMERA);
  return { update: updateWords, read: () => (part.hidden ? "" : part.textContent) };
};
const showInLabel = async () => {
  const { showLabel, updateLabel } = await import("../src/screen/place-label.js");
  const temperature = get("place-label").querySelectorAll()[2];
  showLabel(HILO, "Hilo", { x: 0, y: 0 }, 1000);
  return { update: updateLabel, read: () => temperature.textContent };
};

test.each([
  ["a camera", showInCamera],
  ["the label of a place", showInLabel],
])(
  "a question without an answer takes no weather away from %s, and the next one comes after a minute",
  async (_, show) => {
    const { update, read } = await show();
    const stay = async (ms) => {
      for (let i = 0; i < ms / 1000; i++) {
        await vi.advanceTimersByTimeAsync(1000);
        update();
      }
      await vi.advanceTimersByTimeAsync(0);
    };
    await stay(MINUTE_MS);
    expect(read()).toContain("19 °C");

    degrees = null;
    await stay(15 * MINUTE_MS);
    expect(read()).toContain("19 °C");
    degrees = 7;
    await stay(MINUTE_MS);
    expect(read()).toContain("7 °C");

    // After an hour without an answer the last one is no longer true.
    degrees = null;
    await stay(50 * MINUTE_MS);
    expect(read()).toContain("7 °C");
    await stay(12 * MINUTE_MS);
    expect(read()).toBe("");

    degrees = 12;
    onlineParts.forEach((run) => run());
    await stay(1000);
    expect(read()).toContain("12 °C");
  },
);

test("a camera in a zone that the browser does not know shows no clock, and all the rest", async () => {
  const { showCameraWords } = await import("../src/screen/words.js");
  showCameraWords({ ...CAMERA, zone: "America/Not_Yet_Known" });
  await vi.advanceTimersByTimeAsync(100);
  expect(get("fact-time").hidden).toBe(true);
  expect(get("fact-weather").textContent).toBe("19 °C cloudy");
});

test("at the address of a camera the words show and say why, without a globe or without the cameras", async () => {
  const { showNoCameras, showNoGlobe } = await import("../src/screen/words.js");
  showNoCameras();
  expect(rootClasses).not.toContain("is-opening");
  expect(get("note").textContent).toContain("The cameras did not load.");

  rootClasses.add("is-opening");
  showNoGlobe();
  expect(rootClasses).not.toContain("is-opening");
  expect(get("hint").textContent).toContain("This browser cannot draw the globe.");
});

test("the thermometer has three heights, by the number that shows", async () => {
  const { nameWarmth } = await import("../src/screen/temperature.js");
  expect([-12, 4.4, 4.6, 5, 20, 20.4, 20.6, 31].map(nameWarmth)).toEqual([
    ...["cold", "cold", "mild", "mild"],
    ...["mild", "mild", "warm", "warm"],
  ]);
});

test("a searched place shows its clock without the list of the cameras, and names no nearest one", async () => {
  const { showPlaceWords } = await import("../src/screen/words.js");
  showPlaceWords(HILO, "United States", undefined);
  expect(get("title").textContent).toBe("Hilo");
  expect(get("fact-time").textContent).toBe("02:00");
  expect(get("note").textContent).toBe("");
});

const loseNetwork = () => {
  navigator.onLine = false;
  offlineParts.forEach((run) => run());
};
const getNetwork = () => {
  navigator.onLine = true;
  onlineParts.forEach((run) => run());
};
// A part of the bar as it stands there, or as all of it shows under the mouse.
const read = (id, hiddenPart) =>
  get(id)
    .childNodes.filter((part) => part.className !== hiddenPart)
    .map((part) => part.textContent ?? part)
    .join("");
const readAll = (id) => read(id, "short");
const EIBSEE = { ...CAMERA, id: "eibsee", name: "the Eibsee" };

test("without a network a camera says so, and the last note comes back with the network", async () => {
  const { showCameraWords, showNote } = await import("../src/screen/words.js");
  showCameraWords(CAMERA);
  loseNetwork();
  expect(read("note", "long")).toBe("No network");
  showNote("No picture right now, trying again. The right arrow goes on.");
  expect(readAll("note")).toBe("No network. It goes on by itself.");
  getNetwork();
  expect(get("note").textContent).toBe(
    "No picture right now, trying again. The right arrow goes on.",
  );
  loseNetwork();
  showNote("");
  getNetwork();
  expect(get("note").textContent).toBe("");
});

test("why no picture shows has a short form, and the whole text under the mouse", async () => {
  const { showCameraWords, showNote } = await import("../src/screen/words.js");
  showCameraWords(CAMERA);
  showNote("No picture right now, trying again. The right arrow goes on.", "No picture now");
  expect(read("note", "long error")).toBe("No picture now");
  expect(read("note", "short error")).toBe(
    "No picture right now, trying again. The right arrow goes on.",
  );
  showNote("");
  expect(get("note").textContent).toBe("");
});

test("without a network a place says so, and then names its nearest camera again", async () => {
  const { showPlaceWords, showGlobeWords } = await import("../src/screen/words.js");
  navigator.onLine = false;
  showPlaceWords(HILO, "United States", { camera: EIBSEE, km: 1912 });
  expect(readAll("note")).toBe("No network. It goes on by itself.");
  getNetwork();
  expect(readAll("note")).toBe("Nearest camera: The Eibsee, 1,900 km away.");
  expect(read("note", "long")).toBe("Next: 1,900 km");
  loseNetwork();
  showGlobeWords();
  expect(get("note").textContent).toBe("");
});

test("a camera that opens without a network says so, and the globe after it does not", async () => {
  const { showCameraWords, showGlobeWords } = await import("../src/screen/words.js");
  showGlobeWords();
  loseNetwork();
  expect(get("note").textContent).toBe("");
  showCameraWords(CAMERA);
  expect(readAll("note")).toBe("No network. It goes on by itself.");
  showGlobeWords();
  expect(get("note").textContent).toBe("");
});

test.each([
  [0.4, "Nearest camera: The Eibsee, here."],
  [3.2, "Nearest camera: The Eibsee, 3 km away."],
  [42, "Nearest camera: The Eibsee, 40 km away."],
])("the nearest camera at %s km", async (km, text) => {
  const { showPlaceWords } = await import("../src/screen/words.js");
  showPlaceWords(HILO, "United States", { camera: EIBSEE, km });
  expect(readAll("note")).toBe(text);
});

test("the nearest live video has its name, also the one of a road camera", async () => {
  const { showPlaceWords } = await import("../src/screen/words.js");
  const camera = { ...EIBSEE, video: "https://a.example/list.m3u8" };
  showPlaceWords(HILO, "United States", { camera, km: 42 });
  expect(readAll("note")).toBe("Nearest live video: The Eibsee, 40 km away.");
});

test("the credit names a live video while it shows, and else the picture", async () => {
  const { showCameraWords, showKindOf } = await import("../src/screen/words.js");
  showCameraWords(CAMERA);
  expect(get("picture-kind").textContent).toBe("Picture");
  showKindOf(CAMERA, true);
  expect(get("picture-kind").textContent).toBe("Live video");
});

test.each([
  [4 * MINUTE_MS, "4 min ago", "taken 4 minutes ago"],
  [5 * HOUR_MS, "old, 5 h ago", "an old picture, taken 5 hours ago"],
])(
  "the age of a picture is short, and all of it shows under the mouse",
  async (age, short, long) => {
    const { showCameraWords, showPictureTime } = await import("../src/screen/words.js");
    showCameraWords(CAMERA);
    const now = Date.now();
    showPictureTime({ takenAtMs: now - age, loadedAtMs: now });
    const [shortPart, longPart] = get("fact-age").childNodes;
    expect([shortPart.textContent, longPart.textContent]).toEqual([short, long]);
  },
);

test("a photo of an owner who does not say its time has no age, and its kind says why", async () => {
  const { showCameraWords, showPictureTime } = await import("../src/screen/words.js");
  const getReason = () => get("fact-kind").querySelectorAll("span")[1].textContent;
  showCameraWords(CAMERA);
  showPictureTime({ takenAtMs: null, loadedAtMs: Date.now() });
  expect(get("fact-age").hidden).toBe(true);
  expect(getReason()).toBe(
    "A photo that renews by itself, often every few minutes. The owner does not say when it was taken.",
  );
  showPictureTime({ takenAtMs: Date.now(), loadedAtMs: Date.now() });
  expect(get("fact-age").hidden).toBe(false);
  expect(getReason()).toBe("A photo that renews by itself, often every few minutes");
});

test("the weather has a short form for a phone, and all of it shows in the whole text", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({ current: { temperature_2m: 7, weather_code: 1 } }),
  );
  const { showCameraWords } = await import("../src/screen/words.js");
  showCameraWords(CAMERA);
  await vi.advanceTimersByTimeAsync(100);
  expect(read("fact-weather", "long")).toBe("7 °C clear");
  expect(readAll("fact-weather")).toBe("7 °C mostly clear");
});

test("the title begins large, and the sentence of the page keeps its small word", async () => {
  const { showCameraWords } = await import("../src/screen/words.js");
  showCameraWords({ ...EIBSEE, before: "at" });
  expect(get("title").textContent).toBe("The Eibsee");
  expect(document.title).toBe("Meanwhile at the Eibsee");
});

test("a camera says what it is, and a place says that it is one", async () => {
  const { showCameraWords, showKindOf, showPlaceWords } = await import("../src/screen/words.js");
  const chip = get("fact-kind");
  const says = () => [
    chip.hidden,
    ...[0, 1].map((i) => chip.querySelectorAll("span")[i].textContent),
  ];
  showCameraWords(CAMERA);
  expect(says()).toEqual([
    false,
    "Photo",
    "A photo that renews by itself, often every few minutes",
  ]);
  showKindOf(CAMERA, true);
  expect(says()).toEqual([false, "Live video", "Live, right now"]);
  showCameraWords({ ...CAMERA, windy: 7 });
  expect(says()).toEqual([
    false,
    "Webcam, 24 h",
    "The last 24 hours of a webcam, not live, by Windy",
  ]);
  showPlaceWords(HILO, "Hawaii");
  expect(says()).toEqual([false, "No camera", "A place with no camera of its own"]);
  showPlaceWords({ ...HILO, name: "the Netherlands" }, "Amsterdam", undefined, "country");
  expect(says()).toEqual([false, "Country", "The whole country from above"]);
});

test("without a network no video is live, and it is again when the network is back", async () => {
  const { showCameraWords, showGlobeWords, showKindOf } = await import("../src/screen/words.js");
  const chip = get("fact-kind");
  const says = () => [
    chip.dataset.kind,
    ...[0, 1].map((i) => chip.querySelectorAll("span")[i].textContent),
  ];
  const off = ["off", "Video", "Live again when the network is back"];
  const live = ["live", "Live video", "Live, right now"];
  showCameraWords(CAMERA);
  showKindOf(CAMERA, true);
  loseNetwork();
  expect(says()).toEqual(off);
  getNetwork();
  expect(says()).toEqual(live);
  loseNetwork();
  showCameraWords({ ...CAMERA, youtube: "abc" });
  expect(says()).toEqual(off);
  showCameraWords(CAMERA);
  expect(says()[1]).toBe("Photo");
  showGlobeWords();
  getNetwork();
  expect(says()[1]).toBe("Photo");
});

test("a camera that stands for a searched town says so before its spot, until another one shows", async () => {
  const { showCameraWords, showSpotOf, showWayToTown } = await import("../src/screen/words.js");
  const spot = () => get("spot").textContent;
  showWayToTown(CAMERA, "Nearest to Oslo, 18 km");
  showCameraWords(CAMERA);
  expect(spot()).toBe("Nearest to Oslo, 18 km: Hawaii");
  showSpotOf(CAMERA);
  expect(spot()).toBe("Nearest to Oslo, 18 km: Hawaii");
  showCameraWords({ ...CAMERA });
  expect(spot()).toBe("Hawaii");
  showCameraWords(CAMERA);
  expect(spot()).toBe("Hawaii");
  // It is on the screen already.
  showWayToTown(CAMERA, "Nearest to Bergen, 6 km");
  expect(spot()).toBe("Nearest to Bergen, 6 km: Hawaii");
  showWayToTown(CAMERA, "");
  expect(spot()).toBe("Hawaii");
});

test("the globe says when no webcam comes because Windy does not answer", async () => {
  get("hint").textContent = "Press a blue dot.";
  const { showHint } = await import("../src/screen/words.js");
  showHint(true);
  expect(get("hint").textContent).toBe("Windy does not answer. New try in a minute.");
  showHint(false);
  expect(get("hint").textContent).toBe("Press a blue dot.");
});
