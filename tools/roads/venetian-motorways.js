// src/cameras/roads/venetian-motorways.json: the motorways around Venice and Padua, from their public company CAV (Concessioni
// Autostradali Venete), for who looks up their own town. No license is written, see docs/decisions.md.
//
// list.json: https://www.cavspa.it/o/public/api/infotraffic/webcams, the list of the map on
//   https://www.cavspa.it/it/infotraffico/webcam/elenco
import { readList } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// The list names a camera in the short words of the office, so these are ours. 2 and 32 sent an old picture and are not in the list.
const SPOTS = {
  1: "Junction A4 and A57 East, toward Trieste",
  2: "Junction A4 and A57 East, toward Milan",
  3: "Junction A4 and A57 West, toward Trieste",
  4: "Junction A4 and A57 West, toward Milan",
  5: "A4, exit Preganziol, looking east",
  6: "Junction A4 and A27, looking east",
  7: "Junction A4 and A27, looking west",
  8: "A4, exit Spinea, looking east",
  9: "Junction A57 and A27, looking west",
  10: "Junction A4 and A13, looking east",
  11: "Corso Argentina and Corso Stati Uniti, looking east",
  12: "Corso Argentina and Corso Stati Uniti, looking south",
  13: "A57, exit Mira-Oriago, looking east",
  14: "A57, exit Mirano-Dolo, looking east",
  15: "Ring road of Mestre, exit Carbonifera",
  16: "Ring road of Mestre, exit Marghera",
  17: "A57, the toll gates of Venezia-Mestre, looking east",
  18: "A57, the toll gates of Venezia-Mestre, looking west",
  19: "Ring road of Mestre, exit Castellana",
  20: "Ring road of Mestre, exit Terraglio",
  21: "Junction A57 and A27, looking east",
  22: "Corso Argentina and Corso Stati Uniti, looking north",
  23: "Via San Marco and Corso Irlanda, looking north",
  24: "Via Venezia and Via Elettronica, looking east",
  25: "Corso XIII Giugno, looking west",
  27: "A4, exit Padova Est, looking north",
  28: "A4, exit Padova Est, looking south",
  29: "Via Venezia and Via Elettronica, looking west",
  30: "A4, the toll gates of Padova Est",
  32: "A57, exit Dese, looking north",
  33: "Ring road of Mestre, exit Miranese",
  34: "A4, exit Martellago-Scorzè, looking west",
  35: "A4, exit Martellago-Scorzè, looking east",
};

const getId = ({ webcamCode }) => webcamCode.replace("webcam", "");

export default {
  read: (folder) => readList(folder, "list.json"),
  pickCameras: (cameras) => cameras.filter((camera) => SPOTS[getId(camera)]),
  isNight: true,
  getId,
  getAddress: ({ webcamBaseUrl }) => `${webcamBaseUrl}image00001.jpg`,
  toRow(camera) {
    const [latitude, longitude] = [camera.latitude, camera.longitude].map((degrees) =>
      Number(Number(degrees).toFixed(4)),
    );
    const id = getId(camera);
    return [id, nameTown({ latitude, longitude }), SPOTS[id], latitude, longitude];
  },
};
