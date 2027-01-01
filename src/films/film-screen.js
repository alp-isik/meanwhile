// The film on the screen, one at a time: a live video of YouTube, the last day of a webcam of Windy, or the newest
// short video of feratel. It keeps its place: the open lists and "About" lie over it (films.css).
import { hasOwnPlayer } from "../cameras/camera-kind.js";
import { createFeratelPlayer } from "../cameras/feratel-player.js";
import { createWindyPlayer } from "../windy/player.js";
import { createPlayer } from "./player.js";

const START_MS = 20 * 1000;
// The focus moves so soon after the Tab key.
const TAB_MS = 300;

const screen = document.getElementById("film");
const room = document.getElementById("film-room");
const title = document.getElementById("title");

// address: of the player of a webcam of Windy. The others know their own.
function makePlayer(film, address, onNews) {
  if (hasOwnPlayer(film)) {
    return createFeratelPlayer(film, onNews);
  }
  return address === undefined
    ? createPlayer(film, onNews)
    : createWindyPlayer(film, address, onNews);
}

// onNews(news, hadAd): gets "shows-ad", "plays", "is-dead" or "is-late" for the film on the screen. hadAd: an ad ran until now. onTouch: someone pressed on the player.
export function createFilmScreen({ onNews, onTouch }) {
  let player = null;
  let isWaiting = false;
  let isPlaying = false;
  let isInAd = false;
  let timer;

  function hide() {
    clearTimeout(timer);
    player?.stop();
    player = null;
    isWaiting = false;
    isPlaying = false;
    isInAd = false;
    screen.hidden = true;
  }

  // address: as in makePlayer.
  function show(film, address) {
    hide();
    const waitForStart = () => {
      clearTimeout(timer);
      timer = setTimeout(() => tell("is-late"), START_MS);
    };
    const tell = (news) => {
      document.body.classList.remove("is-on-its-way");
      const hadAd = isInAd;
      isInAd = news === "shows-ad";
      if (isInAd) {
        // The film has its whole time to start after it.
        waitForStart();
        if (!hadAd) {
          onNews(news, hadAd);
        }
        return;
      }
      clearTimeout(timer);
      isWaiting = false;
      isPlaying = news === "plays";
      onNews(news, hadAd);
    };
    player = makePlayer(film, address, tell);
    isWaiting = true;
    waitForStart();
    screen.hidden = false;
    room.append(player.element);
  }

  let tabAtMs = -Infinity;
  addEventListener(
    "keydown",
    ({ key }) => {
      if (key === "Tab") {
        tabAtMs = performance.now();
      }
    },
    { capture: true },
  );

  // The page hears no press on the player, only that the player takes the keys. They come back, so Escape still leaves. Who came with
  // the Tab key stays.
  addEventListener("blur", () => {
    if (player === null || document.activeElement !== player.element) {
      return;
    }
    player.isInUse = true;
    if (performance.now() - tabAtMs > TAB_MS) {
      onTouch();
      setTimeout(() => title.focus());
    }
  });

  return {
    show,
    hide,
    isShown: () => player !== null,
    isWaiting: () => isWaiting,
    isPlaying: () => isPlaying,
    // YouTube shows an ad before the film.
    isInAd: () => isInAd,
  };
}
