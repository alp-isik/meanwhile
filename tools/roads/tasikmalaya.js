// src/cameras/roads/tasikmalaya.json: the junctions of Tasikmalaya on Java, from the traffic control of the city.
//
// page.html: https://atcs.tasikmalayakota.go.id/ holds the list of its cameras.
import { makeCity } from "../indonesian-cities.js";
import { readText } from "../road-pictures.js";

const CAMERAS_OF_PAGE =
  /camera\\\/(\w+)\.m3u8","jalan_status":"[^"]*","lokasi_lat":"([^"]*)","lokasi_lng":"([^"]*)"/g;

// Out: Padayungan, a blurred view.
const spots = {
  bojongjengkolarahwasita: "Bojong Jengkol junction, to Wasita Kusuma",
  bojongjengkolarahleuwidahu: "Bojong Jengkol junction, to Leuwidahu",
  jati: "Jati junction",
  rancabangoptz: "Rancabango junction",
  rancabangoarahletnanharun: "Rancabango junction, to Letnan Harun",
  mitrabatik: "Mitra Batik junction",
  simpanglima: "Simpang Lima monument",
  cimulu: "Cimulu junction",
  masjidagungptz: "Junction at the Great Mosque",
  nagarawangi: "Nagarawangi junction",
  alunalunarahotista: "Town square, to Jalan Otista",
  alunalunarahtentarapelajar: "Town square, to Jalan Tentara Pelajar",
  alunalunarahsutsen: "Town square, to Jalan Sutisna Senjaya",
  patarumanptz: "Pataruman junction",
  patarumanarahnagarawangi: "Pataruman junction, to Nagarawangi",
  panyerutanptz: "Panyerutan junction",
  panyerutanarahnagarawangi: "Panyerutan junction, to Nagarawangi",
  pasehptz: "Paseh junction",
  rumahsakit: "Junction at the hospital",
};

const readCameras = async (folder) =>
  [...(await readText(folder, "page.html")).matchAll(CAMERAS_OF_PAGE)].map(
    ([, id, latitude, longitude]) => ({ id, latitude, longitude }),
  );

export default makeCity({ name: "tasikmalaya", town: "Tasikmalaya", readCameras, spots });
