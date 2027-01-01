// src/cameras/roads/vosges.json: the passes of the Vosges in Alsace.
//
// It has no list. The pictures stand on three pages of the road office: https://inforoute.alsace.eu/webcam/colsvosgiens/index.php,
// colsvosgiens2 and cam1. The places are set by hand, from the names and heights of the passes.
const CAMERAS = [
  ["webcam67/DONON", "Grandfontaine", "Col du Donon, 732 m", 48.5083, 7.1547],
  ["webcam67/CHAMP-DU-FEU", "Belmont", "Champ du Feu, 1,095 m", 48.3958, 7.2689],
  ["webcam67/HANTZ", "Saulxures", "Col du Hantz, 641 m", 48.3997, 7.1078],
  ["webcam67/SAALES", "Saales", "Col de Saales, 554 m", 48.3467, 7.1097],
  ["webcam67/STEIGE", "Steige", "Col de Steige, 534 m", 48.3683, 7.2217],
  ["webcam67/URBEIS", "Urbeis", "Col d'Urbeis, 602 m", 48.3258, 7.1739],
  ["webcam67/CHARBONNIERE", "Bellefosse", "Col de la Charbonnière, 961 m", 48.3789, 7.2539],
  ["webcam67/FOUCHY", "Fouchy", "Col de Fouchy, 608 m", 48.3003, 7.2408],
  ["webcamDIR/SAINTECROIXAUXMINES", "Sainte-Croix-aux-Mines", "Road N59", 48.2614, 7.2258],
  [
    "webcam68/D459_Col_Ste_Marie-SteMarie",
    "Sainte-Marie-aux-Mines",
    "Col de Sainte-Marie, 772 m",
    48.2431,
    7.1206,
  ],
  ["webcam68/ColBonhomme", "Le Bonhomme", "Col du Bonhomme, 949 m", 48.1656, 7.0789],
  ["webcam68/ColSchlucht", "Stosswihr", "Col de la Schlucht, 1,139 m", 48.0636, 7.0225],
];

export default {
  read: () => CAMERAS,
  isNight: true,
  getId: ([id]) => id,
  getAddress: ([id]) => `https://inforoute.alsace.eu/${id}/lastimage.jpeg`,
  toRow: (row) => row,
};
