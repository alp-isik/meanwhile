// src/cameras/roads/shirakawa-go.json: the one camera of the village of Shirakawa in Japan (its own terms).
//
// The page: https://www.vill.shirakawa.lg.jp/livecam/. The camera looks down on Ogimachi from the hill of the old castle.
const CAMERAS = [
  ["gazo", "Shirakawa", "the village with its thatched roofs, from above", 36.2628, 136.9077],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
