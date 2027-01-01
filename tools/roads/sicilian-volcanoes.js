// src/cameras/roads/sicilian-volcanoes.json: the volcano cameras of INGV, Osservatorio Etneo in Catania (CC BY 4.0).
//
// Its lists: https://www.ct.ingv.it/sezioniesterne/webcam/WebcamEtna.php and WebcamEolie.php
// They name no place. The sites at Etna stand in https://www.mdpi.com/2072-4292/18/19/3348. No place was found for the two on Stromboli
// and the one on Lipari: they are estimated from what the cameras see and where the sun stands, near enough for a globe.
// Not in: Env (a violet picture), Vlv (the same view as Vlvh, less sharp), Ent, Emct and Vvt (heat, with a scale or no shape), and
// Ebt, Emv, Spt and Spct (down).
const CAMERAS = [
  ["Emov", "Etna", "The summit of Etna, from the Montagnola, 2,700 m", 37.719, 15.0037],
  ["Epvh", "Piedimonte Etneo", "Etna from the northeast", 37.8205, 15.1774],
  ["Ecv", "Catania", "Etna over Catania", 37.5137, 15.0437],
  ["Emot", "Etna", "The heat of the summit of Etna, from the Montagnola", 37.719, 15.0037],
  ["Scv", "Stromboli", "The slope of Stromboli, up to its craters", 38.806, 15.215],
  ["Sct", "Stromboli", "The heat of the craters of Stromboli", 38.806, 15.215],
  ["Vlvh", "Lipari", "The crater of Vulcano over the sea, from Lipari", 38.447, 14.948],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
