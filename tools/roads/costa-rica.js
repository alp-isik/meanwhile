// src/cameras/roads/costa-rica.json: the cameras that watch the volcanoes of Costa Rica, of OVSICORI. No license is written.
//
// The list stands in https://www.ovsicori.una.ac.cr/sistemas/camaras-volcanes/assets/app.js. Each one stands at the volcano that it looks at. Not here:
// Turrialba, an empty file since November 5, 2026, and Sensoria at Rincón de la Vieja, with a tree in front.
const CAMERAS = [
  ["livecraterpoas", "Poás Volcano", "The crater", 10.1977, -84.2306],
  ["livepoas", "Poás Volcano", "The volcano from the southwest", 10.1977, -84.2306],
  ["livechahuites", "Poás Volcano", "The volcano from Chahuites", 10.1977, -84.2306],
  ["liverincon2", "Rincón de la Vieja", "The volcano from Gavilán", 10.83, -85.324],
  ["livecurubande", "Rincón de la Vieja", "The volcano from Curubandé", 10.83, -85.324],
  ["liveirazu", "Irazú Volcano", "The crater", 9.979, -83.852],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
