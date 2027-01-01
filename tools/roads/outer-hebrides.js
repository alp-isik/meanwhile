// src/cameras/roads/outer-hebrides.json: the road cameras of the council of the Outer Hebrides in Scotland, with two causeways through
// the sea. No license is written, and its disclaimer forbids nothing.
//
// The page with all of them: https://www.cne-siar.gov.uk/roads-and-travel/road-monitoring-cameras
// It has no places, so a camera stands at its island, village or mountain, and not at its exact spot. Barvas Road and Drimore are not
// here: nothing tells where on their long roads they stand.
const CAMERAS = [
  ["baleshare1", "Baleshare", "the causeway through the sea", 57.5333, -7.3667],
  ["baleshare2", "Baleshare", "the causeway through the sea, the other way", 57.5333, -7.3667],
  ["braighe1", "Melbost", "the beach of the Braighe causeway, looking east", 58.211, -6.319],
  ["braighe2", "Melbost", "the beach and the sea at the Braighe causeway", 58.211, -6.319],
  ["castlebay1", "Castlebay", "the island road A888, looking west", 56.955, -7.486],
  ["castlebay2", "Castlebay", "the island road A888, looking east", 56.955, -7.486],
  ["clisham1", "Clisham", "the mountain road A859, looking south", 57.9637, -6.8125],
  ["clisham2", "Clisham", "the mountain road A859, looking north", 57.9637, -6.8125],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
