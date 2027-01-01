// src/cameras/roads/italian-towns.json: lakes, valleys, mountains and a bell tower in the northwest of Italy, the cameras of five small
// municipalities (their licenses stand in src/cameras/roads/sources/italian-towns.js).
//
// It has no list. Each town has a page, such as https://www.comune.locana.to.it/it-it/vivere-il-comune/webcam. The places come from
// OpenStreetMap and Wikipedia, and the dam of Teleccio is read from the ends of its lake. Only pictures on the site of the town itself are
// here: the others on these pages belong to companies. Out are also Baceno, Frassinetto and Valprato Soana (homes from near), Chamois
// (people from near), San Besso (an empty file), Trasquera (an old picture),
// Brusson (2.5 MB), Alpe Cialma in Locana (its file comes and goes), Castelnuovo Nigra, Tressi in Ronco Canavese and Piamprato (homes
// and parked cars from near), Grosso (a black picture), and Gressoney-La-Trinité (below Monte Rosa, but its three pictures stood still).
const NOASCA = [45.454, 7.3146];
const BRIC_MINDINO = [44.2368, 7.9543];

const CAMERAS = [
  ["locana/telessio1", "Locana", "The lake of Teleccio and its dam", 45.4825, 7.369],
  ["locana/pontese1", "Locana", "The lake of Teleccio, from the Pontese hut", 45.498, 7.368],
  ["locana/perebella1", "Locana", "The valley of the Orco, from Perebella", 45.4391, 7.3969],
  ["noasca/noasca2", "Noasca", "The waterfall of Noasca", ...NOASCA],
  ["noasca/noasca1", "Noasca", "Monte Castello and the Alpetto pass, from Noasca", ...NOASCA],
  [
    "torgnon/StPantaleon_webcam",
    "Torgnon",
    "The Valtournenche, from the pass of Saint-Pantaléon",
    45.7861,
    7.5685,
  ],
  [
    "garessio/Telecamere/Valle",
    "Garessio",
    "The Alps and the plain of the Po, from Bric Mindino",
    ...BRIC_MINDINO,
  ],
  [
    "garessio/Telecamere/Garessio",
    "Garessio",
    "The valley of the Tanaro, from Bric Mindino",
    ...BRIC_MINDINO,
  ],
  [
    "valperga/webcamValperga",
    "Valperga",
    "The bell tower and the castle of Valperga",
    45.3706,
    7.6574,
  ],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
