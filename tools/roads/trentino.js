// src/cameras/roads/trentino.json: glaciers, lakes and peaks of Trentino, the cameras at the earthquake stations of its geological survey
// (CC BY 4.0: https://www.provincia.tn.it/Informative/Note-legali-e-crediti).
//
// The page with all of them: https://www.provincia.tn.it/News/Approfondimenti/Webcam-delle-stazioni-di-monitoraggio-sismico
// It has a small map for each station and no degrees, so the places come from these maps, from Wikipedia and Wikidata. One camera at the
// lake of Careser, one on the Paganella and one on the Panarotta turn from view to view, so each of their pictures is new every three
// hours or so, and the time in it is UTC. The other views are not here: a station, a pylon, or only snow.
const CARESER = [46.4235, 10.699];
const BIVOUAC = [46.442, 10.707];
const PAGANELLA = [46.1433, 11.0372];
const PANAROTTA = [46.05, 11.3351];

const CAMERAS = [
  ["careser/VedrettaCareser", "Peio", "The Careser glacier, from 3,009 m", ...BIVOUAC],
  ["careser/Bivacco3009", "Peio", "The lake of Careser and its dam, from 3,009 m", ...BIVOUAC],
  ["careser/CimaCevedale", "Peio", "Monte Cevedale, from the lake of Careser", ...CARESER],
  ["careser/Rosole", "Peio", "The Rosole ridge, from the lake of Careser", ...CARESER],
  [
    "careser/RifugioVioz",
    "Peio",
    "The Vioz hut on its ridge, from the lake of Careser",
    ...CARESER,
  ],
  ["careser/CimaPontevecchio", "Peio", "Cima Pontevecchio, from the lake of Careser", ...CARESER],
  ["careser/Forcola", "Peio", "The Forcola pass, from the lake of Careser", ...CARESER],
  ["palu/LagoPalu", "Peio", "The lake of Pian Palù, 1,813 m", 46.334, 10.613],
  ["lagobissina/CareAlto", "Valdaone", "The lake of Malga Bissina and Carè Alto", 46.0514, 10.5147],
  ["ozol/Ozol", "Cles", "The lake of Santa Giustina, from Monte Ozolo", 46.408, 11.049],
  ["paganella/Brenta", "Andalo", "The Brenta Dolomites, from the Paganella", ...PAGANELLA],
  ["paganella/ValsuganaMarzola", "Andalo", "The Valsugana, from the Paganella", ...PAGANELLA],
  [
    "paganella/ValDiCembra",
    "Andalo",
    "The mountains over Val di Cembra, from the Paganella",
    ...PAGANELLA,
  ],
  ["paganella/ValdiNon", "Andalo", "Val di Non, from the Paganella", ...PAGANELLA],
  ["panarotta/Fravort", "Levico Terme", "Monte Fravort, from the Panarotta", ...PANAROTTA],
  ["panarotta/Valsugana", "Levico Terme", "The Valsugana, from the Panarotta", ...PANAROTTA],
  [
    "panarotta/Levico",
    "Levico Terme",
    "Levico Terme and its valley, from the Panarotta",
    ...PANAROTTA,
  ],
  ["panarotta/ValdeiMocheni", "Levico Terme", "Val dei Mocheni, from the Panarotta", ...PANAROTTA],
  [
    "varagna/Varagna",
    "Brentonico",
    "The valley of the Adige, from Monte Varagna",
    45.8262,
    10.8948,
  ],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
