// Where random goes while only webcams show, and what it asks Windy for that.
import { expect, test, vi } from "vitest";
import { createFarWebcams } from "../src/windy/far-webcams.js";

const MADEIRA = { latitude: 32.7, longitude: -17 };
const TENERIFE = { latitude: 28.3, longitude: -16.5 };
const FAR = [
  { latitude: 35.6, longitude: 139.7 },
  { latitude: -33.9, longitude: 151.2 },
  { latitude: 40.7, longitude: -74 },
  { latitude: -22.9, longitude: -43.2 },
];
const answer = (path) => [{ id: `windy-${path}` }];

test("each press leads to another part of the world, never to the corner around the visitor", async () => {
  const askBox = vi.fn(async (path) => answer(path));
  const pick = createFarWebcams({ askBox }, () => [TENERIFE, MADEIRA, ...FAR]);
  const stops = [];
  for (let i = 0; i < 4; i++) {
    stops.push((await pick(MADEIRA)).id);
  }
  expect(new Set(stops).size).toBe(4);
  // The box around the Canary Islands: row 10 of 16, column 7 of 16.
  expect(stops).not.toContain("windy-/clusters/5/10/7");
  // 20 more presses ask nothing new.
  for (let i = 0; i < 20; i++) {
    await pick(MADEIRA);
  }
  expect(askBox).toHaveBeenCalledTimes(4);
});

test("an empty box leads to another one, and after three questions without a webcam it gives up", async () => {
  const askBox = vi.fn().mockResolvedValueOnce([]).mockResolvedValue(answer("here"));
  expect(await createFarWebcams({ askBox }, () => FAR)(MADEIRA)).toEqual({ id: "windy-here" });
  expect(askBox).toHaveBeenCalledTimes(2);

  const askDown = vi.fn().mockRejectedValue(new Error("down"));
  expect(await createFarWebcams({ askBox: askDown }, () => FAR)(MADEIRA)).toBeNull();
  expect(askDown).toHaveBeenCalledTimes(3);
});
