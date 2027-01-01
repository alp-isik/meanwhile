// The player of feratel in the page: what it may do, and what the page knows of it.
import { afterEach, expect, test, vi } from "vitest";
import { createFeratelPlayer } from "../src/cameras/feratel-player.js";

afterEach(() => vi.unstubAllGlobals());

function createFrame() {
  const element = { addEventListener: vi.fn(), remove: vi.fn() };
  vi.stubGlobal("document", { createElement: () => element });
  const onNews = vi.fn();
  const camera = { name: "Kals", ownPlayer: "https://player.example/?cam=1" };
  return { element, onNews, player: createFeratelPlayer(camera, onNews) };
}

test("the player may run and open a tab, and never put another page in the place of the app", () => {
  const { element } = createFrame();
  const may = element.sandbox.split(" ");
  expect(may).toContain("allow-scripts");
  expect(may.filter((one) => one.startsWith("allow-top-navigation"))).toEqual([]);
  expect(element.title).toContain("Kals");
});

test("it plays when it is here, and goes away with the camera", () => {
  const { element, onNews, player } = createFrame();
  expect(onNews).not.toHaveBeenCalled();
  element.addEventListener.mock.calls[0][1]();
  expect(onNews).toHaveBeenCalledWith("plays");
  player.stop();
  expect(element.remove).toHaveBeenCalled();
});
