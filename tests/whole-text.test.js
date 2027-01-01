// The text of the bar that shows whole under the mouse. The page is a small stand-in, with boxes that the test gives.
import { beforeEach, expect, test, vi } from "vitest";

const BAR = { left: 0, right: 1000, top: 840, bottom: 900, height: 60 };
const EDGE = 20;
// Between the round buttons at the left and the star.
const WORDS = { left: 350, right: 800, top: 847, bottom: 893 };
let hears;
let windowHears;
let whole;
let isInCamera;
let isTouched;

// cut: its box in the bar. open(isNarrow): its box when all of it shows, in the width that keeps it in its place or in any.
function makeText({ cut, open, isCut = true, isHovered = false }) {
  const classes = new Set();
  const styles = new Map();
  const text = {
    scrollWidth: isCut ? 500 : 100,
    clientWidth: 100,
    children: [],
    tabIndex: 0,
    styles,
    isOpen: () => classes.has("is-all"),
    classList: {
      add: (name) => classes.add(name),
      remove: (...names) => names.forEach((name) => classes.delete(name)),
    },
    style: {
      setProperty: (name, value) => styles.set(name, value),
      removeProperty: (name) => styles.delete(name),
    },
    querySelector: () => null,
    matches: (selector) => (selector === ":hover" ? isHovered : true),
    closest: () => text,
    getBoundingClientRect: () => (classes.has("is-all") ? open(styles.has("--wide")) : cut),
  };
  return text;
}

const box = (left, top, width, height) => ({
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
});
const makeName = (more) =>
  makeText({ cut: box(400, 846, 300, 24), open: () => box(400, 846, 500, 24), ...more });
const nothing = { closest: () => null };
const move = (target) => hears.pointerover({ target });

beforeEach(async () => {
  vi.resetModules();
  hears = {};
  windowHears = {};
  const bar = {
    addEventListener: (type, act) => (hears[type] = act),
    getBoundingClientRect: () => BAR,
    contains: (target) => target !== nothing,
  };
  isInCamera = false;
  isTouched = { matches: false };
  const words = {
    contains: (text) => text.isInWords === true,
    getBoundingClientRect: () => WORDS,
  };
  const star = {
    checkVisibility: () => isInCamera,
    getBoundingClientRect: () => box(700, 846, 38, 24),
  };
  vi.stubGlobal("document", { getElementById: (id) => ({ star, words, bar })[id] });
  vi.stubGlobal("matchMedia", () => isTouched);
  vi.stubGlobal("getComputedStyle", () => ({ paddingLeft: `${EDGE}px` }));
  vi.stubGlobal("addEventListener", (type, act) => (windowHears[type] = act));
  whole = (await import("../src/screen/whole-text.js")).startWholeTexts();
});

test("a cut text shows whole as long as the mouse is on it", () => {
  const name = makeName();
  move(name);
  expect(name.isOpen()).toBe(true);
  // The mouse goes on over the same text, and nothing changes.
  hears.pointermove({ target: name });
  expect(name.isOpen()).toBe(true);
  move(nothing);
  expect(name.isOpen()).toBe(false);
  expect(name.styles.size).toBe(0);
});

test("a text that has all its room stays as it is", () => {
  const name = makeName({ isCut: false });
  move(name);
  expect(name.isOpen()).toBe(false);
});

test("only one text is open", () => {
  const [name, sources] = [makeName(), makeName()];
  move(name);
  move(sources);
  expect([name.isOpen(), sources.isOpen()]).toEqual([false, true]);
});

test("a text at the end of the words opens over their two lines, and over no button", () => {
  const age = makeText({ cut: box(700, 873, 100, 20), open: () => box(700, 873, 450, 40) });
  age.isInWords = true;
  move(age);
  // From 350 to 800. Its end at 1150 comes back to 800, and its lower edge at 913 goes up to 893.
  expect(age.styles.get("--wide")).toBe("450px");
  expect(age.styles.get("--move")).toBe("-350px -20px");
});

test("a text that would be too high goes over what is at its left", () => {
  const name = makeName({
    open: (isNarrow) => (isNarrow ? box(400, 846, 450, 72) : box(400, 846, 900, 24)),
  });
  name.isInWords = true;
  move(name);
  expect(name.styles.has("--wide")).toBe(false);
  // Its end at 1300 comes back to 980.
  expect(name.styles.get("--move")).toBe("-320px 0px");
});

test("the line of the sources keeps its place, and the rest of it goes up into the bar", () => {
  const sources = makeText({ cut: box(700, 870, 280, 18), open: () => box(700, 870, 280, 18) });
  const more = { getBoundingClientRect: () => box(400, 834, 580, 36) };
  sources.querySelector = (selector) => (selector === ".more" ? more : null);
  move(sources);
  expect(sources.isOpen()).toBe(true);
  // It is as wide as the bar, ends where the line begins, and its start at 834 comes down to 844.
  expect(sources.styles.get("--move")).toBe("0px 10px");
});

test("for a finger the rest of the sources goes up over the words, where no button is", () => {
  isTouched.matches = true;
  const sources = makeText({ cut: box(20, 872, 280, 18), open: () => box(20, 872, 280, 18) });
  const more = { getBoundingClientRect: () => box(20, 880, 300, 36) };
  sources.querySelector = (selector) => (selector === ".more" ? more : null);
  move(sources);
  expect(sources.styles.get("--move")).toBe("330px -23px");
});

test("a finger on the way to the nearest camera opens no longer text, and a mouse does", () => {
  const note = makeName();
  const link = { closest: (selector) => (selector === "#note a" ? link : note) };
  hears.pointerdown({ target: link, pointerType: "touch" });
  expect(note.isOpen()).toBe(false);
  hears.pointerover({ target: link, pointerType: "mouse" });
  expect(note.isOpen()).toBe(true);
});

test("a finger leaves the text open until it presses somewhere else", () => {
  const name = makeName();
  hears.pointerdown({ target: name });
  hears.pointerleave({ pointerType: "touch" });
  expect(name.isOpen()).toBe(true);
  windowHears.pointerdown({ target: nothing });
  expect(name.isOpen()).toBe(false);
});

test("the mouse that leaves the bar, and the quiet screen, close it", () => {
  const name = makeName();
  move(name);
  hears.pointerleave({ pointerType: "mouse" });
  expect(name.isOpen()).toBe(false);
  move(name);
  whole.close();
  expect(name.isOpen()).toBe(false);
});

test("the keyboard opens it, and goes on without closing what is under the mouse", () => {
  const [name, hovered] = [makeName(), makeName({ isHovered: true })];
  hears.focusin({ target: name });
  expect(name.isOpen()).toBe(true);
  hears.focusout();
  expect(name.isOpen()).toBe(false);
  hears.focusin({ target: hovered });
  hears.focusout();
  expect(hovered.isOpen()).toBe(true);
});

test("in a camera the name ends before the star, also when it has to go over the buttons at its left", () => {
  isInCamera = true;
  const name = Object.assign(makeName(), { id: "where", isInWords: true });
  move(name);
  expect(name.styles.get("--wide")).toBe("346px");
  // From 400 to 900, and the star begins at 700. The words begin at 350.
  expect(name.styles.get("--move")).toBe("-50px 0px");
  // It took 300, and its neighbors stay where they are.
  expect(name.style.marginRight).toBe("-200px");
  const weather = Object.assign(makeName(), { id: "fact-weather", isInWords: true });
  move(weather);
  expect(weather.styles.get("--wide")).toBe("450px");
});
