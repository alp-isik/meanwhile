// On the quiet screen the words slide to the bottom left corner, and UTC with its sources to the bottom right one. This file works out how
// far, only when a part changes its size. quiet-screen.css moves them (--slide), so the layout never changes.

// Between the words and the line under them, and between two texts in one line.
const GAP = { line: 6, texts: 24 };

const bar = document.getElementById("bar");
const words = document.getElementById("words");
const utc = document.getElementById("utc");
const cameraCredit = document.getElementById("camera-credit");
const globeCredit = document.getElementById("globe-credit");
const lowerLine = document.querySelectorAll("#hint, #facts > span, #note");

const shows = ({ offsetWidth }) => offsetWidth > 0;

// Where a part of the bar stands when nothing slides: these numbers know nothing of a transform.
function placeInBar(element) {
  let [left, top] = [element.offsetLeft, element.offsetTop];
  for (let box = element.offsetParent; box !== bar; box = box.offsetParent) {
    left += box.offsetLeft;
    top += box.offsetTop;
  }
  return { left, top, right: left + element.offsetWidth, bottom: top + element.offsetHeight };
}

function slide(element, x, y) {
  element.style.setProperty("--slide", `${Math.round(x)}px, ${Math.round(y)}px`);
}

function measure() {
  if (!shows(words)) {
    return;
  }
  const style = getComputedStyle(bar);
  const [side, safeBottom] = [style.paddingLeft, style.paddingBottom].map(parseFloat);
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const edge = parseFloat(style.getPropertyValue("--edge")) * rem;

  const { classList } = document.documentElement;
  const hasLandCredit = classList.contains("shows-deep-land") || classList.contains("shows-street");
  const hasWindy = document.body.classList.contains("has-windy");
  const staysOnGlobe = shows(globeCredit) && (hasLandCredit || hasWindy);
  const credit = [cameraCredit, staysOnGlobe ? globeCredit : null].find((one) => one && shows(one));
  const corner = [utc, credit].filter((one) => one && shows(one)).map(placeInBar);
  const cornerTop = Math.min(...corner.map(({ top }) => top));
  const cornerBottom = Math.max(...corner.map(({ bottom }) => bottom));
  const wordsPlace = placeInBar(words);

  // On a narrow window the corner stands under the words. Only the globe and a place may have room for both in one line: from one
  // camera of the tour to the next the words must keep their line.
  const isUnderWords = corner.length > 0 && cornerTop >= wordsPlace.bottom;
  const isInCamera = document.body.classList.contains("is-in-camera");
  const lowerEnd = Math.max(...[...lowerLine].filter(shows).map((one) => placeInBar(one).right));
  const hasRoomBeside = lowerEnd + GAP.texts + utc.offsetWidth + side <= bar.offsetWidth - side;
  const fitsBeside = !isInCamera && !credit && hasRoomBeside;
  const underWords = isUnderWords && !fitsBeside ? cornerBottom - cornerTop + GAP.line : 0;

  // The same margin on three sides, as large as the bar has room for: over the bar begins the picture.
  const room = bar.clientHeight - words.offsetHeight - underWords;
  const margin = Math.max(0, Math.min(edge, room - 2));
  // A phone may have a notch at its side.
  const sideMargin = side > edge ? side : margin;
  const bottom = bar.clientHeight - Math.max(margin, safeBottom);

  slide(words, sideMargin - wordsPlace.left, bottom - underWords - wordsPlace.bottom);
  const toRight = (part) => bar.clientWidth - sideMargin - placeInBar(part).right;
  // Large letters on a phone leave no room for UTC (credits.css).
  if (shows(utc)) {
    slide(utc, toRight(utc), bottom - cornerBottom);
  }
  if (credit) {
    // On a narrow window the credit begins at the left, in the line of UTC.
    const { left } = placeInBar(credit);
    const x = left <= Math.ceil(side) ? sideMargin - left : toRight(credit);
    slide(credit, x, bottom - cornerBottom);
  }
}

export function followQuietCorners() {
  const observer = new ResizeObserver(measure);
  [bar, words, utc, cameraCredit, globeCredit, ...lowerLine].forEach((one) =>
    observer.observe(one),
  );
}
