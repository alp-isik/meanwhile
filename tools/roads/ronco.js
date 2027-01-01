// src/cameras/roads/ronco.json: the harbor Porto Apona on Lake Maggiore, from the municipality of Ronco sopra Ascona in Ticino.
//
// It has no list. The page: https://ronco-s-ascona.ch/scopri-ronco-sa/webcam/. The place comes from OpenStreetMap.
// immagine2 is not here: its lens is hazy. Also seen in Switzerland, and not here: Brissago (its pictures stood still, and its terms ask
// money for the use of photos), Brienz (a picture of 2025), Gambarogno (a grey slope) and Lugano (videos, through wet lenses or small).
const CAMERAS = [
  ["immagine3", "Ronco sopra Ascona", "The harbor Porto Apona on Lake Maggiore", 46.1341, 8.7202],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
