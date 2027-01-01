// A film comes on the screen, without a player of YouTube.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const player = vi.hoisted(() => ({ element: {}, isInUse: false, stop() {} }));
vi.mock("../src/films/player.js", () => ({ createPlayer: vi.fn(() => player) }));

let steps;
let page;
let filmScreen;

beforeEach(async () => {
  vi.useFakeTimers();
  steps = [];
  page = new EventTarget();
  const title = { focus: () => steps.push("title") };
  // Only a mouse leaves a hover.
  player.element = { matches: () => false };
  player.isInUse = false;
  const element = { append: () => steps.push("player") };
  const body = { classList: { add() {}, remove() {}, toggle() {} } };
  vi.stubGlobal("document", {
    getElementById: (id) => (id === "title" ? title : element),
    body,
    activeElement: body,
  });
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  vi.resetModules();
  const { createFilmScreen } = await import("../src/films/film-screen.js");
  filmScreen = createFilmScreen({
    onNews: (news, hadAd) => steps.push([news, hadAd]),
    onTouch: () => steps.push("touched"),
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function giveKeysToPlayer() {
  document.activeElement = player.element;
  page.dispatchEvent(new Event("blur"));
  vi.advanceTimersByTime(1);
}

test("no player is made before a film shows", async () => {
  const { createPlayer } = await import("../src/films/player.js");
  expect(createPlayer).not.toHaveBeenCalled();
  filmScreen.show({});
  expect(steps).toEqual(["player"]);
});

test("a camera with a player of its source opens that one, and none of YouTube", async () => {
  const { createPlayer } = await import("../src/films/player.js");
  createPlayer.mockClear();
  const frame = { addEventListener: vi.fn(), remove: () => steps.push("gone") };
  document.createElement = () => frame;
  filmScreen.show({ name: "Kals", ownPlayer: "https://player.example/?cam=1" });
  expect(frame.src).toBe("https://player.example/?cam=1");
  expect(createPlayer).not.toHaveBeenCalled();
  expect(filmScreen.isWaiting()).toBe(true);
  frame.addEventListener.mock.calls.find(([type]) => type === "load")[1]();
  expect(filmScreen.isPlaying()).toBe(true);
  filmScreen.hide();
  expect(steps).toEqual(["player", ["plays", false], "gone"]);
});

test("a finger on the player counts as a press, and the keys come back to the page", () => {
  filmScreen.show({});
  steps = [];
  giveKeysToPlayer();
  expect(steps).toEqual(["touched", "title"]);
  expect(player.isInUse).toBe(true);
});

test("who comes to the player with the Tab key stays there", () => {
  filmScreen.show({});
  steps = [];
  page.dispatchEvent(Object.assign(new Event("keydown"), { key: "Tab" }));
  giveKeysToPlayer();
  expect(steps).toEqual([]);
  expect(player.isInUse).toBe(true);
});

test("another window in front is no press on the player", () => {
  filmScreen.show({});
  steps = [];
  page.dispatchEvent(new Event("blur"));
  expect(steps).toEqual([]);
});

test("an ad is told once, and the film has its whole time to start after it", async () => {
  const { createPlayer } = await import("../src/films/player.js");
  filmScreen.show({});
  const tell = createPlayer.mock.lastCall[1];
  steps = [];
  for (let seconds = 0; seconds < 40; seconds += 1) {
    tell("shows-ad");
    vi.advanceTimersByTime(1000);
  }
  expect(steps).toEqual([["shows-ad", false]]);
  expect([filmScreen.isInAd(), filmScreen.isWaiting()]).toEqual([true, true]);
  tell("plays");
  expect(steps.at(-1)).toEqual(["plays", true]);
  expect([filmScreen.isInAd(), filmScreen.isPlaying()]).toEqual([false, true]);
});

test("a film that does not start after its ad is late", async () => {
  const { createPlayer } = await import("../src/films/player.js");
  filmScreen.show({});
  createPlayer.mock.lastCall[1]("shows-ad");
  vi.advanceTimersByTime(20_000);
  expect(steps.at(-1)).toEqual(["is-late", true]);
  expect(filmScreen.isInAd()).toBe(false);
});
