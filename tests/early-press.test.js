// A press of a button before its code or the cameras are here.
import fs from "node:fs";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createEarlyPress } from "../src/screen/early-press.js";

const PAGE = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const INLINE_SCRIPTS = [...PAGE.matchAll(/<script>(.*?)<\/script>/gs)].map(([, code]) => code);

let page;
let pressed;
// What the bar says.
let line;
const moment = {
  tell: (text) => (line.textContent = text),
  forget: (text) => line.textContent === text && (line.textContent = ""),
};

// A press as in a browser: the page hears it first, then the button, when nothing stopped it.
function makeButton(id) {
  const button = {
    id,
    closest: () => button,
    hasCode: false,
    click() {
      const event = Object.assign(new Event("click", { cancelable: true }), {
        cancelBubble: false,
      });
      Object.defineProperty(event, "target", { value: button });
      let isStopped = false;
      event.stopImmediatePropagation = () => (isStopped = true);
      [...page].forEach((hear) => hear(event));
      if (!isStopped && button.hasCode) {
        pressed.push(id);
      }
    },
  };
  return button;
}

beforeEach(() => {
  page = new Set();
  pressed = [];
  line = { textContent: "" };
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("document", {
    documentElement: { classList: { toggle() {} } },
    getElementById: () => line,
  });
  vi.stubGlobal("location", { hash: "" });
  vi.stubGlobal("addEventListener", (_, hear) => page.add(hear));
  vi.stubGlobal("removeEventListener", (_, hear) => page.delete(hear));
  vi.stubGlobal("earlyPress", undefined);
  vi.stubGlobal("keepPress", undefined);
  // The scripts of the page itself, as the browser runs them before the code comes.
  INLINE_SCRIPTS.forEach((code) => new Function(code)());
});

afterEach(() => vi.unstubAllGlobals());

const giveCode = (...buttons) => {
  buttons.forEach((button) => (button.hasCode = true));
  return createEarlyPress(["random"], moment);
};

test("a press before the code is here opens the saved list as soon as it is, one time", () => {
  const star = makeButton("saved-button");
  star.click();
  star.click();
  expect(pressed).toEqual([]);
  giveCode(star);
  expect(pressed).toEqual(["saved-button"]);
  star.click();
  expect(pressed).toEqual(["saved-button", "saved-button"]);
});

test("a button that needs the cameras waits for them, pressed before or after the code came", () => {
  for (const isBefore of [true, false]) {
    pressed = [];
    const random = makeButton("random");
    if (isBefore) {
      random.click();
    }
    const early = giveCode(random);
    if (!isBefore) {
      random.click();
    }
    expect(pressed).toEqual([]);
    early.camerasAreHere();
    expect(pressed).toEqual(["random"]);
    random.click();
    expect(pressed).toEqual(["random", "random"]);
  }
});

test("the last press counts, and who goes on to something else is not taken away", () => {
  const [star, random] = [makeButton("saved-button"), makeButton("random")];
  random.click();
  star.click();
  const early = giveCode(star, random);
  expect(pressed).toEqual(["saved-button"]);
  random.click();
  early.forget();
  early.camerasAreHere();
  expect(pressed).toEqual(["saved-button"]);
});

test("a press that waits gets a word at once, before and after the code is here", () => {
  const random = makeButton("random");
  random.click();
  expect(line.textContent).toBe("One moment, it is still loading.");
  const early = giveCode(random);
  expect(line.textContent).toBe("The cameras are on their way.");
  early.camerasAreHere();
  expect(line.textContent).toBe("");
});

test("a button that is gone when the cameras come is not pressed", () => {
  const random = makeButton("random");
  random.click();
  const early = giveCode(random);
  // The sunrise tour has no button when the visitor chose only webcams the last time.
  random.hidden = true;
  early.camerasAreHere();
  expect(pressed).toEqual([]);
});

test("without an early press nothing happens", () => {
  giveCode(makeButton("random")).camerasAreHere();
  expect(pressed).toEqual([]);
});
