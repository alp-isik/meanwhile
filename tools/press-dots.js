// Presses dots of every list with a real mouse in a hidden Chrome, and counts how many show their small picture within 2 seconds, and open
// their camera within 2 more after a press on that picture: at rest, right
// after the way back, while the globe zooms, flies, glides or turns, with a hand that shakes, twice on the same dot, and while the lists
// still load. It asks no live service: each picture is the same saved one, some cameras answer 404 and some never answer.
//
//   node tools/press-dots.js              about 300 dots
//   node tools/press-dots.js 60           fewer
//
// It prints a line for each kind of press and each press that failed, and ends with 1 when one failed.
import fs from "node:fs";
import { createServer } from "vite";
import { openPage, sleep, startChrome } from "./chrome.js";

const COUNT = Number(process.argv[2] ?? 300);
const PORT = 5372;
const HOST = `http://localhost:${PORT}`;
const SIZE = { width: 1280, height: 800 };
const OPEN_MS = 2000;
const LOAD_MS = 120 * 1000;
const PAGES = 3;
// All lists of ours are here when the dots are more than this.
const MOST_HERE = 85000;
// Of so many cameras one answers 404, and one never answers.
const EVERY = 10;
const PICTURE = fs.readFileSync(
  new URL("../tests/saved-answers/cameras/C1452601.jpg", import.meta.url),
);

// The page keeps its parts to itself, so here they get a name.
const showParts = {
  name: "show-parts",
  transform(code, id) {
    const mark = "// ---------- Where we are ----------";
    if (id.endsWith("/src/main.js")) {
      return code.replace(
        mark,
        `globalThis.app = { globe, lists, pointing, cameraView, peek };\n${mark}`,
      );
    }
  },
};

// The same address always gets the same answer.
const toNumber = (text) =>
  [...text].reduce((sum, one) => (sum * 31 + one.codePointAt(0)) % 9973, 7);

function getWebcams(path) {
  const [zoom, row, column] = path.split("/").slice(2).map(Number);
  const count = 8 * 2 ** (zoom - 4);
  return Array.from({ length: 9 }, (_, i) => {
    const latitude = ((row + ((i % 3) + 0.5) / 3) / count) * 180 - 90;
    const longitude = ((column + (Math.floor(i / 3) + 0.5) / 3) / count) * 360 - 180;
    const id =
      1 + Math.round((latitude + 90) * 1000) * 360000 + Math.round((longitude + 180) * 100);
    return [id, `Town ${id}: Harbor`, `Town ${id}`, "Land", latitude, longitude];
  });
}

const webcams = new Map();

// { status, type, body }, or null for one that never answers.
function getAnswer({ hostname, pathname, href }) {
  if (hostname.startsWith("meanwhile-windy.")) {
    if (pathname.startsWith("/clusters/")) {
      const rows = getWebcams(pathname);
      rows.forEach((row) => webcams.set(row[0], row));
      return { type: "application/json", body: JSON.stringify(rows) };
    }
    const id = Number(pathname.split("/").at(-1));
    if (id % EVERY === 1) {
      return { status: 404 };
    }
    const [, title, city, country, latitude, longitude] = webcams.get(id);
    const player = "https://webcams.windy.com/player";
    const body = JSON.stringify({ id, title, city, country, latitude, longitude, player });
    return { type: "application/json", body };
  }
  if (/youtube|windy/.test(hostname)) {
    return { type: "text/html", body: "<title>Player</title>" };
  }
  if (/eox|nasa|open-meteo/.test(hostname) || /\.m3u8/.test(href)) {
    return { status: 404 };
  }
  const number = toNumber(pathname) % EVERY;
  if (number < 2) {
    return number === 0 ? null : { status: 404 };
  }
  return { type: "image/jpeg", body: PICTURE };
}

async function answer(page, { requestId, request }) {
  const found = getAnswer(new URL(request.url));
  if (found === null) {
    return;
  }
  const { status = 200, type = "text/plain", body = "" } = found;
  await page.send("Fetch.fulfillRequest", {
    requestId,
    responseCode: status,
    responseHeaders: Object.entries({
      "content-type": type,
      "access-control-allow-origin": "*",
      "access-control-expose-headers": "*",
      "last-modified": new Date(Date.now() - 60000).toUTCString(),
    }).map(([name, value]) => ({ name, value })),
    body: Buffer.from(body).toString("base64"),
  });
}

// ---------- What runs in the page ----------

/* global document, innerWidth, innerHeight, app, location -- these run in the page */

const isReady = () => globalThis.app?.lists.shown.cameras != null;

// So many dots of each list that shows, spread over it.
function pickDots(count) {
  const { shown } = app.lists;
  const lists = [shown, ...shown.more].filter(({ cameras }) => cameras.all.length > 0);
  const each = Math.ceil(count / lists.length);
  return lists.flatMap(({ cameras: { all } }, list) =>
    Array.from({ length: Math.min(each, all.length) }, (_, i) => {
      const index = Math.floor(((i + 0.5) * all.length) / Math.min(each, all.length));
      const { id, latitude, longitude } = all[index];
      return { id, list, latitude, longitude };
    }),
  );
}

// Goes over the dot, as near as it needs to show. Gives its point in the window, or null when it shares the dot of another one.
function goOver({ id, latitude, longitude }, aside) {
  const { globe, lists } = app;
  const all = [lists.shown, ...lists.shown.more];
  const list = all.find(({ cameras }) => cameras.findByAddress(id) !== null);
  const index = list?.cameras.all.findIndex((one) => one.id === id) ?? -1;
  for (const distance of [2.6, 1.8, 1.4, 1.2, 1.1, 1.05, 1.03]) {
    const north = Math.max(-75, Math.min(75, latitude + aside * (distance - 1)));
    globe.moveTo({ latitude: north, longitude: longitude + aside * (distance - 1), distance });
    globe.placeCamera();
    if (index !== -1 && list.dots.isShown(index)) {
      const { x, y } = globe.getPoint({ latitude, longitude });
      return x > 60 && x < innerWidth - 60 && y > 100 && y < innerHeight - 140 ? { x, y } : null;
    }
  }
  return null;
}

// The dots in the window that a press can reach: { id, x, y }. step: 1 for all, more for only some of them.
function listInView(step = 7) {
  const { globe, lists } = app;
  const found = [];
  for (const { cameras, dots } of [lists.shown, ...lists.shown.more]) {
    for (let i = 0; i < cameras.all.length; i += step) {
      const camera = cameras.all[i];
      if (globe.getSteepness(camera) > 0.35 && dots.isShown(i)) {
        const { x, y } = globe.getPoint(camera);
        if (x > 250 && x < innerWidth - 250 && y > 120 && y < innerHeight - 160) {
          found.push({ id: camera.id, x, y });
        }
      }
    }
  }
  return found;
}

function readView() {
  const { shows } = document.getElementById("camera").dataset;
  const isFilm = !document.getElementById("film").hidden;
  return {
    id: app.cameraView.getCamera()?.id ?? null,
    smallId: app.peek.getPinned()?.id ?? null,
    isOpen: shows !== undefined || isFilm,
    note: document.getElementById("note").textContent,
    hash: location.hash.slice(1),
  };
}

// The middle of this part of the page in the window.
function getMiddleOf(id) {
  const { left, right, top, bottom } = document.getElementById(id).getBoundingClientRect();
  return { x: (left + right) / 2, y: (top + bottom) / 2 };
}

// ---------- The presses ----------

const vite = await createServer({
  configFile: false,
  root: new URL("..", import.meta.url).pathname.replace(/^\/(\w:)/, "$1"),
  mode: "press-dots",
  logLevel: "error",
  plugins: [showParts],
  server: { port: PORT, strictPort: true, hmr: false },
});
await vite.listen();
const chrome = await startChrome();
const results = [];

// Opens the app in a page of its own and does the job there. job(app): app holds the presses below.
async function openApp(job) {
  const page = await openPage(chrome);
  const call = (what, ...values) =>
    page.run(`(${what})(${values.map((one) => JSON.stringify(one)).join(", ")})`);

  async function until(what, ms) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const value = await what();
      if (value) {
        return value;
      }
      await sleep(30);
    }
    return null;
  }

  const mouse = (type, { x, y }, more = {}) =>
    page.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1, ...more });
  const move = (at) => mouse("mouseMoved", at, { button: "none" });

  async function click(at, shake = 0) {
    await move(at);
    await mouse("mousePressed", at);
    if (shake > 0) {
      await mouse("mouseMoved", { x: at.x + shake, y: at.y }, { buttons: 1 });
    }
    await mouse("mouseReleased", { x: at.x + shake, y: at.y });
  }

  // Presses the small picture that a press on a dot showed. Gives its camera, or null when none came. The dot of the camera that was open
  // last opens it whole again at once, and then there is no small picture to press.
  async function pressSmall() {
    const view = await until(async () => {
      const now = await call(readView);
      return now.smallId !== null || now.id !== null ? now : null;
    }, OPEN_MS);
    if (view !== null && view.id === null) {
      await click(await call(getMiddleOf, "peek"));
    }
    return view?.smallId ?? null;
  }

  // Waits for what a person sees: the small picture, and after a press on it the camera, or a line that says why not.
  async function watch(kind, wanted) {
    const smallId = await pressSmall();
    const startMs = Date.now();
    let view = await call(readView);
    while (Date.now() - startMs < OPEN_MS && !view.isOpen) {
      await sleep(30);
      view = await call(readView);
    }
    const says = view.id !== null && view.note !== "";
    const answer = view.isOpen ? "opens" : says ? "says why" : "stuck";
    results.push({ kind, wanted, answer, ms: Date.now() - startMs, ...view, smallId });
  }

  // With the mouse, as a person does. After a press that only a script made, the next dot would count as the second tap of a double tap on
  // the small picture that stood there (second-tap.js).
  const pressBack = async () => click(await call(getMiddleOf, "back"));

  async function goBack() {
    await page.run("app.peek.close()");
    if (await page.run("app.cameraView.getCamera() !== null")) {
      await pressBack();
    }
    await until(() => page.run("app.cameraView.getCamera() === null"), 3000);
  }

  async function pressAtRest(dots) {
    for (const [i, dot] of dots.entries()) {
      const at = await call(goOver, dot, (i % 3) * 8);
      if (at === null) {
        continue;
      }
      await sleep(60);
      await click(at);
      await watch(`at rest, list ${dot.list}`, dot.id);
      await goBack();
    }
  }

  // The middle of Africa, where the webcams have room.
  const FEW_OF_OURS = { latitude: 8, longitude: 20, distance: 1.7 };
  const HOME = { latitude: 45, longitude: 8, distance: 1.9 };
  const goHome = async (view = HOME) => {
    await page.run(`app.globe.moveTo(${JSON.stringify(view)})`);
    await sleep(120);
  };
  const pickInView = async (i) => {
    const dots = await call(listInView);
    return dots[(i * 37) % dots.length];
  };

  async function pressInMotion() {
    for (const [i, ms] of [0, 20, 60, 120, 250, 400, 600, 800].entries()) {
      for (const isSame of [true, false]) {
        await goHome();
        const first = await pickInView(i);
        await click(first);
        await pressSmall();
        await sleep(900);
        await pressBack();
        await sleep(ms);
        const next = isSame
          ? { id: first.id, ...(await call(getPointOf, first.id)) }
          : await pickInView(i + 5);
        await click(next);
        await watch(`${ms} ms after the way back, ${isSame ? "the same" : "another"} dot`, next.id);
        await goBack();
      }
    }
    for (const shake of [3, 5, 7, 8]) {
      for (let i = 0; i < 5; i++) {
        await goHome();
        const dot = await pickInView(i);
        await click(dot, shake);
        await watch(`the mouse moves ${shake} pixels`, dot.id);
        await goBack();
      }
    }
    for (const ms of [60, 150, 300, 600, 1000]) {
      for (let i = 0; i < 4; i++) {
        await goHome();
        await mouse("mouseWheel", { x: 640, y: 380 }, { deltaX: 0, deltaY: -240, button: "none" });
        await sleep(ms);
        const dot = await pickInView(i);
        await click(dot);
        await watch(`${ms} ms after the wheel`, dot.id);
        await goBack();
      }
    }
    for (const ms of [50, 200, 500, 900]) {
      for (let i = 0; i < 4; i++) {
        await goHome();
        const start = { x: 560, y: 380 };
        await move(start);
        await mouse("mousePressed", start);
        for (let step = 1; step <= 6; step++) {
          await mouse("mouseMoved", { x: start.x + step * 14, y: start.y }, { buttons: 1 });
          await sleep(12);
        }
        await mouse("mouseReleased", { x: start.x + 84, y: start.y });
        await sleep(ms);
        const dot = await pickInView(i);
        await click(dot);
        await watch(`${ms} ms after a throw`, dot.id);
        await goBack();
      }
    }
    for (let i = 0; i < 6; i++) {
      await goHome();
      await click(await pickInView(i));
      await pressSmall();
      await sleep(1700);
      await goBack();
      await goHome();
      const dot = await pickInView(i + 1);
      await click(dot);
      await watch("the next one after a camera of 1.7 seconds", dot.id);
      await goBack();
    }
    for (let i = 0; i < 6; i++) {
      await goHome();
      const dot = await pickInView(i);
      await click(dot);
      await mouse("mousePressed", dot, { clickCount: 2 });
      await mouse("mouseReleased", dot, { clickCount: 2 });
      await watch("a double click", dot.id);
      await goBack();
    }
  }

  function getPointOf(id) {
    const { x, y } = app.globe.getPoint(app.lists.find(id));
    return { x, y };
  }

  // They come where someone looks from near.
  async function pressWebcams() {
    const countWebcams = `app.lists.shown.more.at(-1).cameras.all.filter(({ windy }) => windy).length`;
    await goHome(FEW_OF_OURS);
    if ((await until(() => page.run(`${countWebcams} > 0`), 10000)) === null) {
      throw new Error("No webcam of Windy came.");
    }
    await sleep(500);
    for (let i = 0; i < 12; i++) {
      await goHome(FEW_OF_OURS);
      const dots = (await call(listInView, 1)).filter(({ id }) => id.startsWith("windy-"));
      const dot = dots[(i * 5) % dots.length];
      await click(dot);
      await watch("webcams of Windy", dot.id);
      await goBack();
    }
  }

  async function pressWhileLoading() {
    for (let i = 0; i < 25; i++) {
      await goHome({ latitude: 40, longitude: [8, -95, 137][i % 3], distance: 1.6 });
      const dot = await page.run(`(() => {
      const { shown } = app.lists;
      const all = (${listInView})();
      const late = shown.more.flatMap(({ cameras }) => cameras.all.slice(-300)).map(({ id }) => id);
      return all.findLast(({ id }) => late.includes(id)) ?? all.at(-1);
    })()`);
      if (!dot) {
        continue;
      }
      await click(dot);
      await watch("while the lists load", dot.id);
      await goBack();
    }
  }

  // The app may drop a question before its answer.
  page.on("Fetch.requestPaused", (event) => answer(page, event).catch(() => {}));
  await page.send("Fetch.enable", { patterns: [{ urlPattern: "https://*" }] });
  await page.send("Page.enable");
  await page.send("Emulation.setDeviceMetricsOverride", {
    ...SIZE,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await page.send("Page.navigate", { url: `${HOST}/` });

  if ((await until(() => call(isReady), LOAD_MS)) === null) {
    throw new Error("The app did not start.");
  }
  await until(() => page.run("app.lists.shown.more.length > 0"), LOAD_MS);
  const waitForAll = async () => {
    const areAllHere = `app.lists.shown.more.reduce((sum, one) => sum + one.cameras.all.length, 0) > ${MOST_HERE}`;
    if ((await until(() => page.run(areAllHere), LOAD_MS)) === null) {
      throw new Error("The lists did not come.");
    }
    await sleep(1500);
  };
  await job({ call, waitForAll, pressAtRest, pressInMotion, pressWebcams, pressWhileLoading });
  await page.close();
}

// Each page takes its part of the dots.
const pressPart = (part) =>
  openApp(async ({ call, waitForAll, pressAtRest }) => {
    await waitForAll();
    const dots = await call(pickDots, COUNT);
    await pressAtRest(dots.filter((_, i) => i % PAGES === part));
  });

try {
  await Promise.all([
    openApp(async ({ waitForAll, pressInMotion, pressWebcams, pressWhileLoading }) => {
      await pressWhileLoading();
      await waitForAll();
      await pressWebcams();
      await pressInMotion();
    }),
    ...Array.from({ length: PAGES }, (_, part) => pressPart(part)),
  ]);
} finally {
  await chrome.close();
  await vite.close();
}

const kinds = Object.groupBy(results, ({ kind }) => kind);
for (const [kind, some] of Object.entries(kinds)) {
  const count = (answer) => some.filter((one) => one.answer === answer).length;
  const slowest = Math.max(...some.map(({ ms }) => ms));
  console.log(
    `${kind}: ${some.length} pressed, ${count("opens")} open, ${count("says why")} say why, ${count("stuck")} stuck, slowest ${slowest} ms`,
  );
}
const stuck = results.filter(({ answer }) => answer === "stuck");
stuck.forEach((one) => console.log(JSON.stringify(one)));
const others = results.filter(({ id, wanted, answer }) => answer !== "stuck" && id !== wanted);
others.forEach(({ kind, wanted, id }) => console.log(`${kind}: ${wanted} opened ${id}`));
console.log(
  `${results.length} presses, ${stuck.length} stuck, ${others.length} opened another camera.`,
);
process.exitCode = stuck.length === 0 ? 0 : 1;
