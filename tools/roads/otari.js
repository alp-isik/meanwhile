// src/cameras/roads/otari.json: the ski slopes of the snow village Otari next to Hakuba in Japan. Its page writes "All Rights Reserved".
//
// The page with all of them: https://www.vill.otari.nagano.jp/soshiki/somu-kikakuzaisei/gyomu/3/2/223.html. It has no places, so they stand at the
// slopes that they show.
const CAMERAS = [
  ["cortinaL", "Otari", "The ski slopes of Hakuba Cortina", 36.815, 137.905],
  ["norikuraL", "Otari", "The ski slopes of Hakuba Norikura", 36.79, 137.89],
  ["tugaike2L", "Otari", "The ski slopes of Tsugaike Kogen", 36.765, 137.88],
  ["tuganomori", "Otari", "The slope Tsuga no Mori in Tsugaike Kogen", 36.768, 137.855],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
