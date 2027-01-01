// One player of YouTube: its address, and what it says about its film. It speaks with the page by messages, so no script of YouTube
// runs in the page itself.
const PLAYER_HOST = "https://www.youtube-nocookie.com";
const ASK_AGAIN_MS = 500;
// Between two jumps to now the player has the time to load.
const JUMP_AGAIN_MS = 30 * 1000;
// More seconds than any stream has: the player then goes to its end, and that is now.
const END_OF_STREAM = 1e10;
const ENDED = 0;
const PLAYING = 1;
// An ad counts its seconds in small steps from 0. A live film jumps at once to its own time, that is large.
const MOST_STEP_SECONDS = 2;

// Without sound, or no browser lets it start. The player shows its own buttons, also for the sound and the whole screen. The rest keeps
// notes and films of others away.
const SETTINGS = {
  autoplay: 1,
  mute: 1,
  playsinline: 1,
  iv_load_policy: 3,
  rel: 0,
  enablejsapi: 1,
};

export const getPlayerAddress = (youtube, origin) =>
  `${PLAYER_HOST}/embed/${youtube}?${new URLSearchParams({ ...SETTINGS, origin })}`;

function parse(data) {
  try {
    return JSON.parse(data) ?? {};
  } catch {
    return {};
  }
}

// "plays", "is-dead" for an error or a stream that ended, "is-behind" for a film of some hours ago, or null for any other message.
export function readMessage(data) {
  const { event, info } = parse(data);
  const state = event === "onStateChange" ? info : info?.playerState;
  if (event === "onError" || state === ENDED) {
    return "is-dead";
  }
  if (state === PLAYING) {
    return "plays";
  }
  return info?.progressState?.isAtLiveHead === false ? "is-behind" : null;
}

// Tells from the messages if an ad runs before the film: the player says no state for it, only its seconds.
export function createAdWatch() {
  let before = null;
  return (data) => {
    const seconds = parse(data).info?.currentTime;
    if (typeof seconds !== "number") {
      return false;
    }
    const step = before === null ? 0 : seconds - before;
    before = seconds;
    return step > 0 && step < MOST_STEP_SECONDS;
  };
}

// onNews: gets "plays", "is-dead", or "shows-ad" again and again while an ad runs before the film. Gives { element, isInUse, stop }. isInUse: set by who sees that someone uses its buttons.
export function createPlayer({ youtube, name }, onNews) {
  const element = document.createElement("iframe");
  element.src = getPlayerAddress(youtube, location.origin);
  element.title = `Live video: ${name}`;
  element.allow = "autoplay; encrypted-media; fullscreen";
  // YouTube plays a film only for a page that says who it is.
  element.referrerPolicy = "strict-origin-when-cross-origin";

  // The player says nothing until someone asks, and hears it only when it has loaded.
  const ask = (message) =>
    element.contentWindow?.postMessage(
      JSON.stringify({ id: 1, channel: "widget", ...message }),
      PLAYER_HOST,
    );
  function askForNews() {
    ask({ event: "listening" });
    for (const news of ["onStateChange", "onError"]) {
      ask({ event: "command", func: "addEventListener", args: [news] });
    }
  }
  // A stream keeps its last 12 hours, and sometimes the player begins there. Who uses the player may want to go back in it.
  let jumpedAtMs = -Infinity;
  function goToNow() {
    if (!player.isInUse && performance.now() - jumpedAtMs > JUMP_AGAIN_MS) {
      jumpedAtMs = performance.now();
      ask({ event: "command", func: "seekTo", args: [END_OF_STREAM, true] });
    }
  }

  let hasPlayed = false;
  let isInAd = false;
  const countsAd = createAdWatch();
  // True for a message that belongs to an ad before the film.
  function hearAd(data) {
    if (hasPlayed) {
      return false;
    }
    const isStep = countsAd(data);
    isInAd ||= isStep;
    if (isStep) {
      onNews("shows-ad");
    }
    return isInAd;
  }

  let asking;
  element.addEventListener("load", () => {
    askForNews();
    asking = setInterval(askForNews, ASK_AGAIN_MS);
  });

  function hear({ source, origin, data }) {
    if (source !== element.contentWindow || origin !== PLAYER_HOST) {
      return;
    }
    clearInterval(asking);
    const news = readMessage(data);
    hasPlayed ||= news === "plays";
    if (news === "plays" || news === "is-dead") {
      onNews(news);
    } else if (!hearAd(data) && news === "is-behind") {
      goToNow();
    }
  }
  addEventListener("message", hear);

  const player = {
    element,
    isInUse: false,
    stop() {
      clearInterval(asking);
      removeEventListener("message", hear);
      element.remove();
    },
  };
  return player;
}
