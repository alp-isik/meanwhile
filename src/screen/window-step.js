// What opens over the page ("About", the saved list, the search, the filter) is one step in the history while it is open, so the button
// Back closes it and does not leave the page. Two of them can be open at the same time: then Back closes the last one first. Each step
// remembers in its state which ones are open there, as { windows: [{ name: "search", words: "oslo" }] }, so Forward opens them again,
// also after the page loaded again. words: what was typed in it, if it has a line for that.
// Each address that goTo opens remembers the one under it, as { under } in its state, so takePlace can go back to it.

// getHash: gives the address of what shows behind them, "" for the globe. The tour may go on there.
export function createWindowStep(getHash) {
  // By name: { open, close, words } of each one that there is.
  const windows = new Map();
  // The names of the open ones, the last one at the end.
  const open = [];
  // One for each step of ours in the history: the address under it, and what showed there, or null when that is not true any more.
  // A page that loads again still has the steps of before, and nothing is open: then it goes back out of them at once (below).
  const steps = (history.state?.windows ?? []).map(() => ({ hash: location.hash, shown: null }));
  let leaving;
  // While the browser goes back because we asked for it: { count, hash, follow }, the steps that stay, the address that shows, and for
  // takePlace what to call. It arrives a moment later.
  let way = null;
  // Where goTo leads as soon as it arrived, or null.
  let goal = null;

  function goBackTo(count) {
    way = { count, hash: location.hash };
    history.go(count - steps.length);
  }

  // As many steps as there are open ones.
  function match() {
    clearTimeout(leaving);
    if (way !== null) {
      return;
    }
    if (steps.length > open.length) {
      goBackTo(open.length);
      return;
    }
    while (steps.length < open.length) {
      addStep();
      history.pushState(null, "");
    }
    if (open.length > 0) {
      const kept = open.map((name) => ({ name, words: windows.get(name).words }));
      history.replaceState({ ...history.state, windows: kept }, "");
    }
  }

  const addStep = () => steps.push({ hash: location.hash, shown: getHash() });

  // The tour may have gone on over an open one: then the address under it is an old one.
  function keepAddress(hash) {
    if (location.hash !== hash) {
      history.replaceState(history.state, "", location.pathname + location.search + hash);
    }
  }

  // The browser came to a step with more open ones than there are now. The visitor may have walked on since then: they open over the
  // camera that shows now.
  function openAgain(kept) {
    const closed = kept.filter(({ name }) => !open.includes(name));
    if (closed.length > 0 && getHash() !== "") {
      keepAddress(getHash());
    }
    for (const { name, words } of closed) {
      addStep();
      windows.get(name).open(words);
    }
  }

  // The camera of the address never came, and the visitor went on: then the address under each open one is an old one too.
  function forgetAddress() {
    keepAddress(getHash());
    for (const step of steps) {
      step.shown = null;
    }
  }

  // hash: a new address, "" for the globe. It takes the place of the steps, so Back never leads to something that is closed.
  function goTo(hash) {
    if (way !== null) {
      goal = hash;
    } else if (location.hash.replace("#", "") === hash) {
      // We are there. What closed goes back by itself.
    } else if (steps.length > 1) {
      goal = hash;
      goBackTo(1);
    } else if (steps.length === 1) {
      const under = steps.pop().hash;
      location.replace(`#${hash}`);
      history.replaceState({ ...history.state, under }, "");
    } else {
      const under = location.hash;
      location.hash = hash;
      history.replaceState({ ...history.state, under }, "");
    }
  }

  // hash: an address that takes the place of the one that shows. The browser goes back when it is the one under it, or Back would lead
  // to it a second time. follow: goes to the new address, when the browser itself does not tell of it.
  function takePlace(hash, follow) {
    if (way !== null) {
      Object.assign(way, { hash, follow });
    } else if (steps.length === 0 && history.state?.under === hash) {
      way = { count: 0, hash, follow };
      history.go(-1);
    } else {
      history.replaceState(history.state, "", hash);
      follow();
    }
  }

  // The browser went back, or to another address.
  addEventListener("popstate", () => {
    if (way !== null) {
      const { count, hash, follow } = way;
      const isThere = location.hash === hash;
      way = null;
      steps.length = count;
      keepAddress(hash);
      if (!isThere) {
        follow?.();
      }
    } else {
      const kept = history.state?.windows ?? [];
      const left = steps[kept.length];
      if (left?.hash === location.hash && left.shown !== getHash()) {
        keepAddress(getHash());
      }
      steps.length = Math.min(steps.length, kept.length);
      open
        .slice(steps.length)
        .reverse()
        .forEach((name) => windows.get(name).close());
      openAgain(kept);
    }
    if (goal === null) {
      match();
    } else {
      const hash = goal;
      goal = null;
      goTo(hash);
    }
  });

  match();

  return {
    // Each one tells of itself at the start. open(words), close(): the functions for Forward and Back.
    add: (name, { open, close }) => windows.set(name, { open, close }),
    // It opened, or its words changed.
    open(name, words) {
      windows.get(name).words = words;
      if (!open.includes(name)) {
        open.push(name);
      }
      match();
    },
    // It closed. A press in it may lead on in the same moment: then goTo takes the step.
    leave(name) {
      if (open.includes(name)) {
        open.splice(open.indexOf(name), 1);
        clearTimeout(leaving);
        leaving = setTimeout(match);
      }
    },
    goTo,
    takePlace,
    forgetAddress,
  };
}
