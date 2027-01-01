// src/cameras/roads/shichikashuku.json: the mountains and six villages of Shichikashuku in northern Japan. Its page writes "All Rights Reserved".
//
// The page with all of them: https://www.town.shichikashuku.miyagi.jp/webcamera/. It has no places, so each
// stands in the middle of its village, from the open address data (../japanese-places.js), and the mountains at the town hall.
const CAMERAS = [
  ["livecam001", "Shichikashuku", "The village at the western end", 38.0443, 140.2975],
  ["livecam002", "Shichikashuku", "The village Yuhara", 38.0127, 140.3212],
  ["livecam003", "Shichikashuku", "The village Togeta", 38.0056, 140.3612],
  ["livecam004", "Shichikashuku", "The village Namerizu", 38.0153, 140.4036],
  ["livecam005", "Shichikashuku", "The village Yokokawa", 38.0173, 140.4663],
  ["livecam006", "Shichikashuku", "The village Choro", 38.0371, 140.4829],
  [
    "livecam007/yakuba",
    "Shichikashuku",
    "The mountains from the roof of the town hall",
    37.993,
    140.441,
  ],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
