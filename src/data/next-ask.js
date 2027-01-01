// When a service is asked the next time. An answer that did not come is asked for again after a minute, and at once when the browser is
// online again. A question may still hang at that moment: then the next one is due as soon as it fails.
const RETRY_MS = 60 * 1000;
const LONGEST_MS = 60 * RETRY_MS;

export function createNextAsk() {
  let askedAtMs = 0;
  let waitMs = 0;
  let hasFailed = false;
  let isOnlineAgain = false;

  addEventListener("online", () => {
    isOnlineAgain = true;
    if (hasFailed) {
      waitMs = 0;
    }
  });

  return {
    isDue: () => Date.now() - askedAtMs >= waitMs,
    // nextMs: so long after this question the next one is due.
    asks(nextMs) {
      askedAtMs = Date.now();
      waitMs = nextMs;
      hasFailed = false;
      isOnlineAgain = false;
    },
    fails() {
      waitMs = isOnlineAgain ? 0 : RETRY_MS;
      hasFailed = true;
    },
  };
}

// For what the page loads one time. ask: gives true when it is here. Asks again until then: at once when the browser is online again, and
// else after a minute, then after two, four and so on, up to an hour. So a file that is gone for good gets few questions. Gives a
// promise that ends after the first question, so nothing else has to wait.
export function askUntilHere(ask) {
  let isOnlineAgain = false;
  let endWait = () => {};
  const hearOnline = () => {
    isOnlineAgain = true;
    endWait();
  };
  addEventListener("online", hearOnline);

  async function askAgain() {
    let waitMs = RETRY_MS;
    let isHere = false;
    while (!isHere) {
      if (!isOnlineAgain) {
        await new Promise((resolve) => {
          endWait = resolve;
          setTimeout(resolve, waitMs);
        });
      }
      waitMs = isOnlineAgain ? RETRY_MS : Math.min(waitMs * 2, LONGEST_MS);
      isOnlineAgain = false;
      isHere = await ask();
    }
  }

  const stop = () => removeEventListener("online", hearOnline);
  return ask().then((isHere) => {
    if (isHere) {
      stop();
    } else {
      askAgain().then(stop);
    }
  });
}

// The same for a load() that gives a promise and fails when it does not come.
export const loadUntilHere = (load) =>
  askUntilHere(() =>
    load().then(
      () => true,
      (error) => {
        console.error(error);
        return false;
      },
    ),
  );
