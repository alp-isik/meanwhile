// Random while only webcams show, when Windy is slow and the visitor goes on meanwhile.
import { afterEach, expect, test, vi } from "vitest";
import { createNextWebcam } from "../src/windy/next-webcam.js";

const TOKYO = { id: "tokyo", latitude: 35.6, longitude: 139.7 };

afterEach(() => vi.unstubAllGlobals());

// answers: one function for each question to Windy, that brings its webcam.
function start() {
  const answers = [];
  const page = { hash: "" };
  vi.stubGlobal("location", page);
  const nextWebcam = createNextWebcam({
    windy: {
      askBox: () => new Promise((resolve) => answers.push((id) => resolve([{ id }]))),
    },
    lists: { getBest: () => ({ cameras: { all: [TOKYO] } }), pickWebcam: () => null },
    globe: { view: { latitude: 0, longitude: 0 } },
    getCamera: () => null,
    onNone: vi.fn(),
  });
  const show = vi.fn();
  return { answers, page, show, take: () => nextWebcam.take(show, () => true) };
}

test("a second press at the same place asks nothing more", async () => {
  const { answers, show, take } = start();
  const first = take();
  await take();
  expect(answers).toHaveLength(1);
  answers[0]("windy-1");
  await first;
  expect(show.mock.calls).toEqual([[{ id: "windy-1" }]]);
});

test("who went on to another place while Windy was slow gets an answer to the next press", async () => {
  const { answers, page, show, take } = start();
  const first = take();
  page.hash = "#oslo";
  const second = take();
  expect(answers).toHaveLength(2);
  answers[0]("windy-1");
  await first;
  expect(show).not.toHaveBeenCalled();
  answers[1]("windy-2");
  await second;
  expect(show.mock.calls).toEqual([[{ id: "windy-2" }]]);
});
