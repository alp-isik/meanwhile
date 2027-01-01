// The player of Windy: the day of a webcam starts by itself.
import { expect, test, vi } from "vitest";
import { createWindyPlayer } from "../src/windy/player.js";

test("the day of a webcam plays with no second press", () => {
  const element = { addEventListener: vi.fn() };
  vi.stubGlobal("document", { createElement: () => element });
  createWindyPlayer(
    { name: "Bol" },
    "https://webcams.windy.com/webcams/public/embed/player/1/day",
    vi.fn(),
  );
  expect(new URL(element.src).searchParams.get("autoplay")).toBe("1");
  vi.unstubAllGlobals();
});
