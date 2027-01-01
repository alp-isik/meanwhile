import { expect, test } from "vitest";
import { createCameras, loadCameras } from "../src/cameras/cameras.js";
import { FILMS } from "../src/films/films.js";
import { createAdWatch, getPlayerAddress, readMessage } from "../src/films/player.js";
import page from "../index.html?raw";
import about from "../src/screen/about/about.html?raw";
import { getFullPicture, getSmallPicture } from "../src/data/camera-pictures.js";

test("no film has the address of a camera or of another film", async () => {
  const cameras = await loadCameras();
  expect(FILMS.filter(({ id }) => cameras.findByAddress(id) !== null)).toEqual([]);
  expect(new Set(FILMS.map(({ id }) => id)).size).toBe(FILMS.length);
  expect(new Set(FILMS.map(({ youtube }) => youtube)).size).toBe(FILMS.length);
});

test("one place has one film, so no dot hides another", () => {
  FILMS.forEach((film, index) => {
    const { km } = createCameras(FILMS).findNearest(film, (other) => other !== index);
    expect(km).toBeGreaterThan(15);
  });
});

test("each film has a clock, a place and a link to YouTube", () => {
  for (const { zone, latitude, longitude, youtube, source } of FILMS) {
    expect(() => new Intl.DateTimeFormat("en", { timeZone: zone })).not.toThrow();
    expect(Math.abs(latitude)).toBeLessThan(90);
    expect(Math.abs(longitude)).toBeLessThan(180);
    expect(youtube).toMatch(/^[\w-]{11}$/);
    expect(source.link).toBe(`https://www.youtube.com/watch?v=${youtube}`);
  }
});

test("a film never asks for a picture", async () => {
  await expect(getSmallPicture(FILMS[0])).rejects.toThrow();
  await expect(getFullPicture(FILMS[0])).rejects.toThrow();
});

test("the player comes from the address without cookies, and starts without sound, with its own buttons for the sound and the whole screen", () => {
  const address = new URL(getPlayerAddress("HggWKlZv9yk", "https://example.com"));
  expect(address.host).toBe("www.youtube-nocookie.com");
  expect(address.pathname).toBe("/embed/HggWKlZv9yk");
  const settings = Object.fromEntries(address.searchParams);
  expect(settings.controls ?? "1").toBe("1");
  expect(settings.fs ?? "1").toBe("1");
  expect(settings).toMatchObject({
    mute: "1",
    iv_load_policy: "3",
    rel: "0",
    playsinline: "1",
  });
});

test("the player tells if its film plays", () => {
  expect(readMessage('{"event":"onStateChange","info":1}')).toBe("plays");
  expect(readMessage('{"event":"infoDelivery","info":{"playerState":1}}')).toBe("plays");
  expect(readMessage('{"event":"onStateChange","info":0}')).toBe("is-dead");
  expect(readMessage('{"event":"onError","info":150}')).toBe("is-dead");
  expect(readMessage('{"event":"onStateChange","info":3}')).toBe(null);
  expect(
    readMessage('{"event":"infoDelivery","info":{"progressState":{"isAtLiveHead":false}}}'),
  ).toBe("is-behind");
  expect(
    readMessage('{"event":"infoDelivery","info":{"progressState":{"isAtLiveHead":true}}}'),
  ).toBe(null);
  expect(readMessage('{"event":"onReady"}')).toBe(null);
  expect(readMessage("not for us")).toBe(null);
  expect(readMessage("null")).toBe(null);
});

const tellSeconds = (currentTime) =>
  JSON.stringify({ event: "infoDelivery", info: { currentTime } });

test("an ad counts its seconds from 0, and a live film jumps to its own time", () => {
  const isAd = createAdWatch();
  expect([0, 0.2, 0.4, 0.7].map((seconds) => isAd(tellSeconds(seconds)))).toEqual([
    false,
    true,
    true,
    true,
  ]);
  const isAdAtLive = createAdWatch();
  expect([0, 25606037.9, 25606034.2].map((seconds) => isAdAtLive(tellSeconds(seconds)))).toEqual([
    false,
    false,
    false,
  ]);
  expect(isAd("not for us")).toBe(false);
  expect(isAd(tellSeconds(undefined))).toBe(false);
});

test("only the player and the still of a saved video load from YouTube: the page and the other files name it in links at most", () => {
  const files = import.meta.glob("../src/**/*.{js,css,html,json}", {
    query: "?raw",
    import: "default",
    eager: true,
  });
  const loads = /youtube-nocookie|ytimg|youtube\.com\/(embed|iframe_api|live_stream|vi\/)/;
  const named = Object.entries(files).filter(([, text]) => loads.test(text));
  expect(named.map(([file]) => file)).toEqual([
    "../src/films/player.js",
    "../src/saved/youtube-still.js",
  ]);
  expect(page).not.toMatch(/youtube\.com|youtube-nocookie|ytimg|google/i);
});

test("About says what YouTube gets, with its terms and the privacy policy of Google", () => {
  expect(about).toContain('href="https://www.youtube.com/t/terms"');
  expect(about).toContain('href="https://policies.google.com/privacy"');
});
