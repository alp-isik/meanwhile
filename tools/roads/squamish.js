// src/cameras/roads/squamish.json: the cameras of the town of Squamish in Canada, below the rock wall Stawamus Chief. No license is
// written, and nothing on its site forbids it.
//
// The page with all of them: https://squamish.ca/government-and-administration/district-information/webcams/
// It has no places, so they stand in the middle of the town. Not here: MuniHallGaribaldi, because it looks at
// the windows of homes.
const CAMERAS = [
  [
    "CityhallChief",
    "Squamish",
    "Second Avenue and the rock wall Stawamus Chief",
    49.7017,
    -123.1589,
  ],
  [
    "MCDonaldsIntersection",
    "Squamish",
    "Highway 99 near Cleveland Avenue, looking south",
    49.7017,
    -123.1589,
  ],
  ["BPTantalusMnts", "Squamish", "The Tantalus Mountains", 49.7017, -123.1589],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
