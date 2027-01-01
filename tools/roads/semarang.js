// src/cameras/roads/semarang.json: the junctions of Semarang on Java, from the transport office of the city, and its boulevards and drains, from the
// offices of information and of public works.
//
// page.html: https://pantausemar.semarangkota.go.id/ holds the list of its cameras.
import { makeCity } from "../indonesian-cities.js";
import { readText } from "../road-pictures.js";

// A spot on the map with its cameras, as the page writes it.
const SPOTS_OF_PAGE =
  /\{"cctv_id":\d+,"owner_name":"[^"]*","lat":"([^"]*)","lng":"([^"]*)","links":(\[.*?\])\}/g;

// By the names of the page. Out: Counting Banyumanik and Counting KIW, where the riders pass near to the camera,
// and Sriwijaya 02, with parked cars close by.
const STREETS = {
  "KYAI SALEH": "Jalan Kyai Saleh",
  "THAMRIN PANDANARAN 360": "Jalan Thamrin at Jalan Pandanaran",
  "Ki MANGUN SARKORO": "Jalan Ki Mangunsarkoro",
  BANGKONG: "Bangkong junction",
  MILO: "Milo junction",
  KALIBANTENG: "Kalibanteng flyover, from below",
  "KALIBANTENG 2": "Kalibanteng flyover",
  "POLDA 360": "Jalan Pahlawan, at the police office",
  PETERONGAN: "Peterongan junction",
  JRAKAH: "Jrakah junction",
  GAJAHMADA: "Jalan Gajah Mada",
  "PASAR KAMBING 360": "Pasar Kambing junction",
  "SP. AKPOL": "Akpol junction",
  "SIMPANG LIMA 1 360": "Simpang Lima square",
  KALIWIRU: "Kaliwiru junction",
  "PUCANG GADING": "Pucang Gading junction",
  "Bea Cukai": "Madukoro flyover, at the customs office",
  "Tugumuda 2 Wide": "Tugu Muda monument, wide view",
  "INDRAPRASTA-IMAM BONJOL": "Jalan Indraprasta at Jalan Imam Bonjol",
  "BERGOTA 360": "Bergota junction",
  "SIMPANG THAMRIN": "Jalan Thamrin",
  "BATAN-THAMRIN": "Jalan Batan at Jalan Thamrin",
  "Exit Tol Srondol": "Srondol toll road exit",
  "Simp Sukun": "Sukun junction",
  "BUNDARAN DIPONEGORO": "Diponegoro roundabout",
  TUGUMUDA: "Tugu Muda monument",
  KALIGARANG: "Kaligarang bridge",
  TLOGOSARI: "Tlogosari junction",
  "Fly Over Jatingaleh": "Jatingaleh flyover",
  "Bukit Sari": "Bukit Sari junction",
  "Patung Diponegoro 360": "Diponegoro statue",
  "Pasar Banyumanik": "Banyumanik market",
  "Bundaran Madukoro": "Madukoro roundabout",
  "Tugumuda 2": "Tugu Muda monument, second view",
  "PEMUDA - GAJAHMADA": "Jalan Pemuda at Jalan Gajah Mada",
  "MT Haryono": "Jalan M.T. Haryono",
  "Simpang Paragon": "Paragon junction",
  "Gajah ke barat": "Jalan Gajah, to the west",
  "SIMP EXIT TOL KRAPYAK 360": "Krapyak toll road exit",
  "SIMPANG KARIADI PTZ": "Kariadi junction",
  KARIADI: "Kariadi junction, second view",
  SUPRIYADI: "Jalan Supriyadi",
  FATMAWATI: "Jalan Fatmawati",
  HANOMAN: "Jalan Hanoman",
  "Tugumuda 3": "Tugu Muda monument, third view",
  "Tugumuda 3-2": "Tugu Muda monument, fourth view",
  BALAIKOTA: "Jalan Pemuda, at the city hall",
  "SIMPANG LIMA 2": "Simpang Lima square, second view",
  "TITIK NOL": "Kilometer zero in the old town",
  "Jembatan Mberok": "Mberok Bridge in the old town",
  "Fly Over Jatingaleh WIde": "Jatingaleh flyover, wide view",
  "DPU-Kel.Wonosari": "Wonosari",
  "DPU-Terowongan Soetta USM": "Jalan Soekarno-Hatta, at the underpass",
  DPU_Pahlawan: "Jalan Pahlawan",
  "Counting Krapyak": "Krapyak junction",
  "RUAS KERAPYAK": "Krapyak road",
  "Bawah Tol X3W_IN": "Below the toll road in Kaligawe",
  "Camera 01": "Jalan Setiabudi in Banyumanik",
  "PAHLAWAN PTZ 1": "Jalan Pahlawan, moving camera",
  "PAHLAWAN PTZ 2": "Jalan Pahlawan, second moving camera",
  "PAHLAWAN 180": "Jalan Pahlawan, wide view",
  "PAHLAWAN - BUNDARAN AIR MANCUR": "Fountain roundabout on Jalan Pahlawan",
  "ARAH TUGU TUNAS": "Jalan Pahlawan, to the Tunas monument",
  "SRIWIJAYA 01": "Jalan Sriwijaya",
  "SIMPANG TENTREM MALL": "Jalan Gajah Mada, at the Tentrem mall",
  "ARAH PANDANARAN": "Simpang Lima, to Jalan Pandanaran",
  "SIMPANG WAGISAN TAMAN KASMARAN": "Kasmaran Park junction",
  "METRO JOHAR": "Metro junction at Johar Market",
  "Sam Poo Kong ke timur": "Sam Poo Kong temple, to the east",
  "Sam Poo Kong ke barat": "Sam Poo Kong temple, to the west",
  "JPO JALAN AHMAD YANI": "Jalan Ahmad Yani, from the footbridge",
  "PAHLAWAN - SIMPANG LIMA": "Jalan Pahlawan, to Simpang Lima",
};

const spots = {};

async function readCameras(folder) {
  const page = await readText(folder, "page.html");
  return [...page.matchAll(SPOTS_OF_PAGE)].flatMap(([, latitude, longitude, links]) =>
    JSON.parse(links).map(({ name, url }) => {
      const id = new URL(url).pathname.split("/")[1];
      spots[id] = STREETS[name];
      return { id, latitude, longitude };
    }),
  );
}

export default makeCity({ name: "semarang", town: "Semarang", readCameras, spots });
