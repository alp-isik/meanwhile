// src/cameras/roads/szczecin.json: the roofs, the river and two squares of the city of Szczecin. No roads.
//
// It has no list: the pictures stand on https://kamery.um.szczecin.pl. The two cameras at the nests of birds stay out: one is broken,
// and the other shows a wall.
const CATHEDRAL = [53.4247, 14.5561];
const CITY_HALL = [53.4386, 14.5414];

const CAMERAS = [
  ["kamera_katedra/katedra_1_1k3", "Szczecin", "The city, from the cathedral", ...CATHEDRAL],
  [
    "kamera_katedra/katedra_2_1k3",
    "Szczecin",
    "The river Oder and its harbor, from the cathedral",
    ...CATHEDRAL,
  ],
  ["kamera_um/um_blonia_1k3", "Szczecin", "Jasne Błonia, the park of the city hall", ...CITY_HALL],
  ["kamera_um/um_przod_1k3", "Szczecin", "The square before the city hall", ...CITY_HALL],
];

export default {
  read: () => CAMERAS,
  isNight: true,
  getId: ([id]) => id,
  getAddress: ([id]) => `https://kamery.um.szczecin.pl/${id}.jpg`,
  toRow: (row) => row,
};
