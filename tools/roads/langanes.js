// src/cameras/roads/langanes.json: the harbor cameras of the municipality Langanesbyggð in the far northeast of Iceland. No license is
// written.
//
// It has no list. The page with all four: https://www.langanesbyggd.is/cdn/index.html
// It has no places either, so a camera stands at the harbor of its village, and not at its exact spot.
const CAMERAS = [
  ["smabatahofn", "Þórshöfn", "the small boat harbor", 66.1962, -15.3359],
  ["Lang_insigling", "Þórshöfn", "the harbor entrance", 66.1962, -15.3359],
  ["bakkaf", "Bakkafjörður", "the harbor and its pier", 66.0377, -14.7932],
  ["bakkaf2", "Bakkafjörður", "the pier with its crane", 66.0377, -14.7932],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
