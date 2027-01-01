// src/cameras/roads/swiss-valleys.json: the Goms, the valley of the young Rhône with the Grimsel pass above it, and Ilanz on the Rhine.
// No roads.
//
// It has no list: the pictures of the Goms stand on https://www.goms.ch/webcams, that of Ilanz on https://www.surselva.info/webcams.
// Each belongs to a hotel, a club or a hospital there. The places of the Goms are set by hand, from the names of the villages. Out are
// Trun (an old picture), Obersaxen (a street with homes from near) and Haus Talblick in Obergesteln (stripes in the picture).
const CAMERAS = [
  ["ilanz", "Ilanz", "The town and the valley of the Rhine, from the hospital", 46.7769, 9.2048],
  ["blitzingen", "Blitzingen", "The Goms, from the hotel Castle", 46.443, 8.202],
  ["bodmen", "Blitzingen", "The cross-country tracks at Bodmen", 46.448, 8.21],
  ["reckingen", "Reckingen", "The Goms, from the hotel Glocke", 46.47, 8.242],
  ["muenster", "Münster", "The Goms, from the Landhaus", 46.487, 8.264],
  ["ulrichen", "Ulrichen", "The Goms, from the hotel Astoria", 46.506, 8.309],
  ["golf", "Obergesteln", "The golf course at the source of the Rhône", 46.513, 8.32],
  ["gletsch", "Gletsch", "Below the glacier of the Rhône", 46.562, 8.361],
  ["grimsel", "Grimsel Pass", "The top of the pass, 2,164 m", 46.5615, 8.3375],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
