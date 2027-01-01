// Which part of a picture is in view: only numbers. A view is { zoom, x, y }: zoom 1 fills the room, and x and y are the point of the
// picture in the middle of the room, from 0 to 1. look-around.js moves it with the hand.
//
// A picture grows at most so many times by itself: further it is only a blur.
export const MOST_GROWTH = 2.5;
const MIDDLE = 0.5;
// Beyond an edge the picture follows the hand only by this part.
const SOFT = 0.3;

const clamp = (value, least, most) => Math.min(most, Math.max(least, value));

// size, room and open: { width, height } in pixels. room: what a picture fills. open: what the bar leaves free, where a whole one lies.
// Gives the size at zoom 1, the zoom that shows it whole, the first one, and the largest: the real pixels of the picture.
// isSoft: a blurred first look, that may grow more.
export function getFrame(size, room, open, isSoft = false) {
  const mostGrowth = isSoft ? Infinity : MOST_GROWTH;
  const growth = Math.max(room.width / size.width, room.height / size.height);
  const wholeGrowth = Math.min(open.width / size.width, open.height / size.height, mostGrowth);
  const whole = Math.min(1, wholeGrowth / growth);
  const first = growth > mostGrowth ? whole : 1;
  return {
    room,
    open,
    width: size.width * growth,
    height: size.height * growth,
    whole,
    first,
    most: Math.max(first, 1 / growth),
  };
}

// How far the middle of the room may go in the picture, from 0 to 1.
function getReach(length, roomLength) {
  const edge = Math.min(MIDDLE, roomLength / length / 2);
  return { least: edge, most: 1 - edge };
}

const getReaches = ({ width, height, room }, zoom) => ({
  x: getReach(width * zoom, room.width),
  y: getReach(height * zoom, room.height),
});

// focus: where the best part is, 0 the left edge and 1 the right one.
export function getFirstView(frame, focus = MIDDLE) {
  const { least, most } = getReaches(frame, frame.first).x;
  return { zoom: frame.first, x: least + (most - least) * focus, y: MIDDLE };
}

// The nearest view with no empty room at an edge.
export function settle(frame, { zoom, x, y }) {
  const near = clamp(zoom, frame.whole, frame.most);
  const reach = getReaches(frame, near);
  return {
    zoom: near,
    x: clamp(x, reach.x.least, reach.x.most),
    y: clamp(y, reach.y.least, reach.y.most),
  };
}

const isBeyond = (value, change, { least, most }) =>
  (value <= least && change < 0) || (value >= most && change > 0);

// The view after the hand moved by so many pixels.
export function drag(frame, view, pixels) {
  const reach = getReaches(frame, view.zoom);
  const move = (value, change, limits) =>
    value + (isBeyond(value, change, limits) ? change * SOFT : change);
  return {
    zoom: view.zoom,
    x: move(view.x, -pixels.x / (frame.width * view.zoom), reach.x),
    y: move(view.y, -pixels.y / (frame.height * view.zoom), reach.y),
  };
}

// The view after a zoom to another size, where the point of the picture under the hand stays there. at: pixels from the middle of the room.
export function zoomTo(frame, view, zoom, at) {
  const share = 1 / view.zoom - 1 / zoom;
  return {
    zoom,
    x: view.x + (at.x * share) / frame.width,
    y: view.y + (at.y * share) / frame.height,
  };
}

// The same for two fingers that go apart by a factor. Beyond the smallest and the largest size it gets harder.
export function pinch(frame, view, factor, at) {
  const limits = { least: frame.whole, most: frame.most };
  const isHard = isBeyond(view.zoom, factor - 1, limits);
  return zoomTo(frame, view, view.zoom * (isHard ? factor ** SOFT : factor), at);
}

// Which part of the width is in view, from 0 to 1.
export function getPart({ width, room }, { zoom, x }) {
  const share = Math.min(1, room.width / (width * zoom));
  return { from: clamp(x - share / 2, 0, 1 - share), share };
}

// How the picture gets from its place at the start (camera-view.css: zoom 1, at its focus) to the view.
export function getShift({ width, height, room, open }, { zoom, x, y }, focus = MIDDLE) {
  // A picture that is not as high as the room lies over the bar.
  const middle = zoom < 1 ? open.height / 2 : room.height / 2;
  return {
    x: (room.width - width) * (MIDDLE - focus) + (MIDDLE - x) * width * zoom,
    y: middle - room.height / 2 + (MIDDLE - y) * height * zoom,
  };
}
