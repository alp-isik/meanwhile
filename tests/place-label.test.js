// Where the label of a dot stands.
import { expect, test, vi } from "vitest";

vi.stubGlobal("document", { getElementById: () => ({ querySelectorAll: () => [] }) });
vi.mock("../src/data/weather.js", () => ({
  createWeatherWatch: () => ({ watch() {}, update() {} }),
}));
vi.mock("../src/screen/temperature.js", () => ({ createTemperature() {} }));
const { describeDot, findLabelSpot } = await import("../src/screen/place-label.js");

const LABEL = { width: 240, height: 48 };
const WINDOW = { width: 390, height: 844 };

test("the label says what a press opens, and how many share the dot", () => {
  const picture = { id: "teide" };
  const film = { id: "live-teide", youtube: "abc" };
  const webcam = { id: "windy-7", windy: 7 };
  expect(describeDot(picture, [picture])).toBe("Photo");
  expect(describeDot(film, [film])).toBe("Live video");
  expect(describeDot(webcam, [webcam])).toBe("Webcam, 24 h");
  expect(describeDot(film, [picture, film, film])).toBe("Live video, 3 cameras here");
  expect(describeDot(film, [film, film])).toBe("2 live videos here");
  expect(describeDot(webcam, [webcam, webcam])).toBe("2 webcams here");
});

test.each([
  ["the mouse", 16],
  ["a finger", 44],
])("the label stays in the window, and never lies under %s", (_, reach) => {
  for (let x = 0; x <= WINDOW.width; x += 13) {
    for (let y = 0; y <= WINDOW.height; y += 21) {
      for (const [right, down] of [
        [0, 0],
        [12, 5],
        [-60, 30],
        [90, -80],
      ]) {
        const { left, top } = findLabelSpot(
          LABEL,
          { x: x + right, y: y + down },
          { x, y, reach },
          WINDOW,
        );
        expect(left).toBeGreaterThanOrEqual(0);
        expect(top).toBeGreaterThanOrEqual(0);
        expect(left + LABEL.width).toBeLessThanOrEqual(WINDOW.width);
        expect(top + LABEL.height).toBeLessThanOrEqual(WINDOW.height);
        const isUnder = x > left && x < left + LABEL.width && y > top && y < top + LABEL.height;
        expect(isUnder).toBe(false);
      }
    }
  }
});
