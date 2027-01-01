// The button Back while "About", the saved list, the search or the filter is open, in a small history of a browser.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createWindowStep } from "../src/screen/window-step.js";

let steps;
// The state of each step, as history.state gives it.
let states;
let at;
let page;
// What shows behind the window.
let here;
let step;
let openWindows;

// As a window does it: it tells the step when it opens and when it closes, and Back calls its close().
function makeWindow(name) {
  const close = () => {
    if (openWindows.delete(name)) {
      step.leave(name);
    }
  };
  const open = () => {
    openWindows.add(name);
    step.open(name);
  };
  step.add(name, { open, close });
  return { open, close };
}
let about;
let search;

const tell = () => page.dispatchEvent(new Event("popstate"));
const toHash = (hash) => (hash.replace("#", "") === "" ? "" : `#${hash.replace("#", "")}`);

beforeEach(() => {
  vi.useFakeTimers();
  steps = ["", "#teide"];
  states = [null, null];
  at = 1;
  here = "#teide";
  page = new EventTarget();
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  vi.stubGlobal("location", {
    pathname: "/",
    search: "",
    get hash() {
      return steps[at];
    },
    set hash(hash) {
      steps = [...steps.slice(0, ++at), toHash(hash)];
      states = [...states.slice(0, at), null];
      tell();
    },
    replace(hash) {
      steps[at] = toHash(hash);
      states[at] = null;
      tell();
    },
  });
  vi.stubGlobal("history", {
    get state() {
      return states[at];
    },
    pushState(state) {
      steps = [...steps.slice(0, ++at), steps[at - 1]];
      states = [...states.slice(0, at), state];
    },
    replaceState(state, __, address = steps[at]) {
      steps[at] = address.replace(/^[^#]*/, "");
      states[at] = state;
    },
    back() {
      at -= 1;
      tell();
    },
    forward() {
      at += 1;
      tell();
    },
    // The browser arrives a moment later.
    go: (by) =>
      setTimeout(() => {
        at += by;
        tell();
      }, 5),
  });
  openWindows = new Set();
  step = createWindowStep(() => here);
  about = makeWindow("about");
  search = makeWindow("search");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("Back closes the window and stays at the camera", () => {
  about.open();
  expect(at).toBe(2);
  history.back();
  expect(openWindows.size).toBe(0);
  vi.runAllTimers();
  expect(at).toBe(1);
  expect(location.hash).toBe("#teide");
});

test("a window that closes by its cross leaves no step behind", () => {
  about.open();
  about.close();
  vi.runAllTimers();
  expect(at).toBe(1);
});

test("a camera that someone opens from the window takes its step, so Back leads to the place before", () => {
  about.open();
  about.close();
  step.goTo("hilo");
  vi.runAllTimers();
  expect(steps).toEqual(["", "#teide", "#hilo"]);
  expect(at).toBe(2);

  step.goTo("");
  expect(steps).toEqual(["", "#teide", "#hilo", ""]);
});

test("a second window in the same moment uses the step of the first one", () => {
  about.open();
  about.close();
  search.open();
  vi.runAllTimers();
  expect(at).toBe(2);
});

test("Back keeps the camera where the tour is by now", () => {
  about.open();
  here = "#hilo";
  steps[at] = here;
  history.back();
  expect(at).toBe(1);
  expect(location.hash).toBe("#hilo");
});

describe("Forward", () => {
  // Each press of the browser, and what is open after it.
  const press = (way) => {
    history[way]();
    vi.runAllTimers();
    return [at, [...openWindows]];
  };

  test("opens the window again that Back closed, and the next Back closes it", () => {
    about.open();
    expect(press("back")).toEqual([1, []]);
    expect(press("forward")).toEqual([2, ["about"]]);
    expect(press("back")).toEqual([1, []]);
    expect(press("back")[0]).toBe(0);
  });

  test("opens two windows one after the other, and both at once when the browser jumps", () => {
    about.open();
    search.open();
    press("back");
    press("back");
    expect(press("forward")).toEqual([2, ["about"]]);
    expect(press("forward")).toEqual([3, ["about", "search"]]);
    history.go(-2);
    vi.runAllTimers();
    expect([at, openWindows.size]).toEqual([1, 0]);
    history.go(2);
    vi.runAllTimers();
    expect([at, [...openWindows]]).toEqual([3, ["about", "search"]]);
    expect(press("back")).toEqual([2, ["about"]]);
  });

  test("opens the one that stayed when the first of two closed", () => {
    about.open();
    search.open();
    about.close();
    vi.runAllTimers();
    expect([at, [...openWindows]]).toEqual([2, ["search"]]);
    press("back");
    expect(press("forward")).toEqual([2, ["search"]]);
  });

  test("opens it over the camera that shows by now, and keeps that one in the history", () => {
    about.open();
    press("back");
    here = "#hilo";
    step.takePlace(here, () => {});
    expect(press("forward")).toEqual([2, ["about"]]);
    expect(location.hash).toBe("#hilo");
    expect(press("back")).toEqual([1, []]);
    expect(steps).toEqual(["", "#hilo", "#hilo"]);
  });

  test("gives a window its last words back, also after the page loaded again", () => {
    const openSearch = vi.fn();
    step.add("search", { open: openSearch, close: () => step.leave("search") });
    ["os", "oslo"].forEach((words) => step.open("search", words));
    expect(at).toBe(2);
    press("back");
    page = new EventTarget();
    vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
    step = createWindowStep(() => here);
    step.add("search", { open: openSearch, close() {} });
    press("forward");
    expect(openSearch).toHaveBeenCalledWith("oslo");
  });

  test("leaves no step behind for a window that does not open any more", () => {
    const openSaved = vi.fn(() => step.open("saved"));
    step.add("saved", { open: openSaved, close: () => step.leave("saved") });
    openSaved();
    press("back");
    openSaved.mockImplementation(() => {});
    expect(press("forward")).toEqual([1, []]);
  });
});

test("a page that loads again with a step of an open window goes to the step under it", () => {
  about.open();
  openWindows.clear();
  page = new EventTarget();
  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  step = createWindowStep(() => here);
  vi.runAllTimers();
  expect(at).toBe(1);
});

describe("two at the same time", () => {
  beforeEach(() => {
    about.open();
    search.open();
    expect(at).toBe(3);
  });

  test("Back closes the last one, and the next Back the first one", () => {
    history.back();
    vi.runAllTimers();
    expect([...openWindows]).toEqual(["about"]);
    expect(at).toBe(2);
    history.back();
    vi.runAllTimers();
    expect(openWindows.size).toBe(0);
    expect(at).toBe(1);
  });

  test("one that closes in another way takes only its own step, and the other one stays", () => {
    search.close();
    vi.runAllTimers();
    expect([...openWindows]).toEqual(["about"]);
    expect(at).toBe(2);
  });

  test("both that close in the same moment leave no step behind", () => {
    search.close();
    about.close();
    vi.runAllTimers();
    expect(at).toBe(1);
  });

  test("a camera that opens from one takes the place of both", () => {
    search.close();
    step.goTo("hilo");
    vi.runAllTimers();
    expect(steps.slice(0, at + 1)).toEqual(["", "#teide", "#hilo"]);
    expect(openWindows.size).toBe(0);
  });
});

test("one that opens while the browser still goes back gets its step", () => {
  about.open();
  about.close();
  vi.advanceTimersByTime(1);
  search.open();
  vi.runAllTimers();
  expect([...openWindows]).toEqual(["search"]);
  expect(at).toBe(2);
});

test("a camera that shows already gets no second step", () => {
  search.open();
  search.close();
  step.goTo("teide");
  vi.runAllTimers();
  expect(at).toBe(1);
  expect(location.hash).toBe("#teide");
});

test("an address that was given up while the search was open does not come back", () => {
  here = "";
  steps[at] = "#road-norway-oslo";
  search.open();
  steps[at] = "";
  search.close();
  vi.runAllTimers();
  expect(at).toBe(1);
  expect(location.hash).toBe("");
});

test("an address that was given up in an open window does not come back with the button Back", () => {
  here = "";
  steps[at] = "#road-norway-oslo";
  about.open();
  step.forgetAddress();
  expect(location.hash).toBe("");
  history.back();
  expect(openWindows.size).toBe(0);
  expect(location.hash).toBe("");
});

describe("a camera that takes the place of the one that shows", () => {
  const follow = vi.fn();
  const takePlace = (hash) => {
    step.takePlace(hash, follow);
    vi.runAllTimers();
  };

  beforeEach(() => {
    follow.mockClear();
    step.goTo("hilo");
  });

  test("goes back in the history when it is the one before, so Back needs one press", () => {
    takePlace("#teide");
    expect([at, location.hash]).toEqual([1, "#teide"]);
    // The browser tells of the new address itself.
    expect(follow).not.toHaveBeenCalled();
    history.back();
    expect([at, location.hash]).toEqual([0, ""]);
  });

  test("takes its step when it is another one, and the one before is still known", () => {
    takePlace("#oslo");
    expect(steps).toEqual(["", "#teide", "#oslo"]);
    expect(follow).toHaveBeenCalledTimes(1);
    takePlace("#teide");
    expect(at).toBe(1);
  });

  test("shows also when the step before holds another one by now", () => {
    steps[1] = "#oslo";
    takePlace("#teide");
    expect([at, location.hash]).toEqual([1, "#teide"]);
    expect(follow).toHaveBeenCalledTimes(1);
  });

  test("the last of two quick ones wins", () => {
    step.takePlace("#teide", follow);
    takePlace("#oslo");
    expect([at, location.hash]).toEqual([1, "#oslo"]);
    expect(follow).toHaveBeenCalledTimes(1);
  });

  test("a camera opened from the search knows the one before it too", () => {
    search.open();
    search.close();
    step.goTo("oslo");
    vi.runAllTimers();
    expect(steps.slice(0, at + 1)).toEqual(["", "#teide", "#hilo", "#oslo"]);
    takePlace("#hilo");
    expect([at, location.hash]).toEqual([2, "#hilo"]);
  });
});
