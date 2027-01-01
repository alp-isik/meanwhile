// src/cameras/roads/friuli.json: rivers, dams and mountains of Friuli Venezia Giulia, the cameras of its civil protection on the site of
// its weather office (CC BY 4.0: https://www.meteo.fvg.it/home.php).
//
// list.json: https://www.meteo.fvg.it/ajax/webcamList.php, the list of the map on https://www.meteo.fvg.it/webcam.php
import { readList } from "../road-pictures.js";

// The list has the names in Italian. It holds the cameras of many other owners too, and those have no place here. Three more of its own are
// out: pietratagliata and zoncolan, black by day and by night, and baldass, whose one picture a day is dark. Some send only a picture or two a day.
const PLACES = {
  barcis: ["Barcis", "The dam of Ponte Antoi"],
  claut: ["Claut", "Pinedo, looking east"],
  claut_tre_pini: ["Claut", "Where the Settimana meets the Cellina"],
  fusine_valico: ["Fusine in Valromana", "The border pass to Slovenia, 847 m"],
  gradisca: ["Gradisca d'Isonzo", "The river Isonzo"],
  latisana: ["Latisana", "The river Tagliamento"],
  madrisio: ["Madrisio", "The bridge over the Tagliamento"],
  pieris: ["Pieris", "The river Isonzo"],
  ponte_armistizio: ["Flagogna", "The river Arzino at the bridge Ponte Armistizio"],
  pordenone_meduna: ["Pordenone", "The river Meduna"],
  pordenone_noncello: ["Pordenone", "The river Noncello"],
  ravedis_invaso: ["Montereale Valcellina", "The lake behind the dam of Ravedis"],
  sant_andrat_del_cormor: ["Sant'Andrat del Cormôr", "The river Cormôr"],
  sella_di_sompdogna: ["Sella di Sompdogna", "The mountain pass, 1397 m"],
  tremeacque_meduna: ["Tremeacque", "The river Meduna"],
  venzone_tagliamento: ["Venzone", "The river Tagliamento"],
};

const getId = ({ local_url: file }) => /^webcam\/img\/last\/(\w+)\.jpg$/.exec(file)?.[1];

export default {
  read: (folder) => readList(folder, "list.json"),
  pickCameras: (cameras) => cameras.filter((camera) => PLACES[getId(camera)]),
  isNight: true,
  getId,
  getAddress: (camera) => `https://www.meteo.fvg.it/${camera.local_url}`,
  toRow(camera) {
    const id = getId(camera);
    return [id, ...PLACES[id], Number(camera.lat), Number(camera.lon)];
  },
};
