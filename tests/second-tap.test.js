// The second tap of a double tap, when the first one put something else under the finger.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const PLACE = { left: 100, right: 144, top: 20, bottom: 64 };
let hearers;
let second;
// What the taps did, by name.
let done;

function makePart(name, { isButton = true, place = PLACE, press = () => {} } = {}) {
  const part = { name, press, getBoundingClientRect: () => place };
  part.closest = () => (isButton ? part : null);
  return part;
}

// A tap as in a browser: three events, and the part gets its press when nothing stopped the click.
function tap(part, ms, { x = 120, y = 40, detail = 1 } = {}) {
  let isStopped = false;
  for (const type of detail === 0 ? ["click"] : ["pointerdown", "pointerup", "click"]) {
    isStopped = false;
    hearers[type]({
      target: part,
      timeStamp: ms,
      clientX: x,
      clientY: y,
      detail,
      isPrimary: true,
      preventDefault() {},
      stopImmediatePropagation: () => (isStopped = true),
    });
  }
  if (!isStopped) {
    done.push(part.name);
    part.press();
  }
}

beforeEach(async () => {
  hearers = {};
  done = [];
  vi.stubGlobal("addEventListener", (type, hear) => (hearers[type] = hear));
  vi.resetModules();
  second = await import("../src/screen/second-tap.js");
  second.stopSecondTaps();
});

afterEach(() => vi.unstubAllGlobals());

test("quick taps on a cross reach neither the button nor the globe that comes under the finger", () => {
  for (const isButton of [true, false]) {
    const start = isButton ? 1000 : 9000;
    done = [];
    tap(makePart("close"), start);
    const under = makePart("under", { isButton });
    [120, 370, 720].forEach((ms) => tap(under, start + ms));
    expect(done).toEqual(["close"]);
    // Who waits wants what is there now.
    tap(under, start + 1300);
    expect(done).toEqual(["close", "under"]);
  }
});

test("each quick tap on the same button counts, also when it moved", () => {
  const next = makePart("next");
  [1000, 1120, 1240].forEach((ms) => tap(next, ms));
  tap(next, 1400, { x: 300 });
  expect(done).toEqual(["next", "next", "next", "next"]);
});

test("a quick tap beside the button counts, and one after a tap on no button", () => {
  tap(makePart("close"), 1000);
  tap(makePart("beside"), 1120, { x: 150 });
  tap(makePart("globe", { isButton: false }), 2000);
  tap(makePart("picture"), 2120);
  expect(done).toEqual(["close", "beside", "globe", "picture"]);
});

test("who opens a small picture and goes back at once can press the dot that lies where it was", () => {
  const back = { left: 10, right: 54, top: 700, bottom: 744 };
  tap(makePart("small picture"), 1000);
  tap(makePart("back", { place: back }), 1150, { x: 30, y: 720 });
  tap(makePart("globe", { isButton: false }), 1300);
  expect(done).toEqual(["small picture", "back", "globe"]);
});

test("taps that go on for two seconds count again", () => {
  tap(makePart("close"), 1000);
  const under = makePart("under");
  [1400, 1800, 2200, 2600, 2990].forEach((ms) => tap(under, ms));
  expect(done).toEqual(["close"]);
  tap(under, 3100);
  expect(done).toEqual(["close", "under"]);
});

test("a button that became another one does not undo itself, and a key always counts", () => {
  const clear = makePart("clear", { press: () => second.buttonHasTurned() });
  tap(clear, 1000);
  tap(clear, 1250);
  expect(done).toEqual(["clear"]);
  tap(clear, 1300, { detail: 0 });
  expect(done).toEqual(["clear", "clear"]);
});
