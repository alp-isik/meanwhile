// What counts as a press on a video that waits for one.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { hearPressToPlay } from "../src/cameras/press-to-play.js";

let elements;
let page;
let playOn;

function send(target, type, facts) {
  target.dispatchEvent(Object.assign(new Event(type), facts));
}

const pressKey = (key, isOnButton = false) =>
  page.hear({ key, repeat: false, target: { closest: () => (isOnButton ? {} : null) } });

beforeEach(() => {
  elements = { camera: new EventTarget(), note: new EventTarget() };
  page = {};
  vi.stubGlobal("document", { getElementById: (id) => elements[id] });
  vi.stubGlobal("addEventListener", (type, hear) => (page.hear = hear));
  playOn = vi.fn();
  hearPressToPlay(playOn);
});

afterEach(() => vi.unstubAllGlobals());

test("a press on the picture and on the words plays it, and a hand that looks around does not", () => {
  send(elements.camera, "pointerdown", { clientX: 100, clientY: 100 });
  send(elements.camera, "click", { clientX: 160, clientY: 100 });
  expect(playOn).not.toHaveBeenCalled();
  send(elements.camera, "pointerdown", { clientX: 100, clientY: 100 });
  send(elements.camera, "click", { clientX: 103, clientY: 100 });
  expect(playOn).toHaveBeenCalledTimes(1);
  send(elements.note, "click", {});
  expect(playOn).toHaveBeenCalledTimes(2);
});

test("Enter and the space bar play it, but not on a button that uses them", () => {
  pressKey("Enter", true);
  pressKey("a");
  expect(playOn).not.toHaveBeenCalled();
  pressKey("Enter");
  pressKey(" ");
  expect(playOn).toHaveBeenCalledTimes(2);
});
