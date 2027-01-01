// src/cameras/roads/akureyri.json: the live videos of the harbors around the fjord Eyjafjörður in Iceland, and of the island Grímsey. The site says
// "Allur réttur áskilinn", all rights reserved.
//
// The pages with all of them: akureyri-vefmyndavelar, sandgerdisbot-vefmyndavelar and adrar-vefmyndavelar of https://port.is/index.php/. They have no
// places, so these are from the map. A video plays only on a page with an address of its own: look-at-road-videos.js sees none of them. Not here, because
// they did not play on December 27, 2026: krossanes, torfunef, flotbryggja0 and flotbryggja1, and svalbardseyri, which showed only grey.
const CAMERAS = [
  ["vesturbakki-austur", "Akureyri", "The fishing harbor", 65.691, -18.083],
  ["oddeyrarbryggja-yfirlit", "Akureyri", "The quay Oddeyrarbryggja", 65.6835, -18.077],
  ["flotbryggja2", "Akureyri", "The boat harbor Sandgerðisbót, pontoon 2", 65.6955, -18.108],
  ["flotbryggja3", "Akureyri", "The boat harbor Sandgerðisbót, pontoon 3", 65.6955, -18.108],
  [
    "hardvidarbryggja",
    "Akureyri",
    "The boat harbor Sandgerðisbót, the wooden quay",
    65.6955,
    -18.108,
  ],
  ["flotbryggja4", "Akureyri", "The boat harbor Sandgerðisbót, pontoon 4", 65.6955, -18.108],
  ["flotbryggja5", "Akureyri", "The boat harbor Sandgerðisbót, pontoon 5", 65.6955, -18.108],
  [
    "londunarkantur",
    "Akureyri",
    "The boat harbor Sandgerðisbót, the landing quay",
    65.6955,
    -18.108,
  ],
  ["grenivik", "Grenivík", "The harbor", 65.9475, -18.183],
  ["hjalteyri1", "Hjalteyri", "The harbor", 65.851, -18.193],
  ["hrisey1", "Hrísey", "The harbor of the island, first view", 65.98, -18.378],
  ["hrisey2", "Hrísey", "The harbor of the island, second view", 65.98, -18.378],
  [
    "grimsey1",
    "Grímsey",
    "The harbor of the island on the Arctic Circle, first view",
    66.5385,
    -18.018,
  ],
  [
    "grimsey2",
    "Grímsey",
    "The harbor of the island on the Arctic Circle, second view",
    66.5385,
    -18.018,
  ],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
