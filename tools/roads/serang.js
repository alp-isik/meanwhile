// src/cameras/roads/serang.json: the junctions, the station and the squares of Serang on Java, from the information office of the city.
//
// list.json: https://cctv.serangkota.go.id/api/cctv, the cameras on the map of https://cctv.serangkota.go.id/
import { makeCity } from "../indonesian-cities.js";
import { readList } from "../road-pictures.js";

// Out: Kaligandu, a blurred view behind a pole.
const spots = {
  ciceri1: "Ciceri junction",
  ciceri2: "Ciceri junction, second view",
  sepang: "Ciracas, to Sepang",
  serangtimur: "Serang Timur toll gate",
  Jembatanbogeg1: "Bogeg Bridge",
  Jembatanbogeg2: "Bogeg Bridge, second view",
  p3royalbaroe01: "Royal Baroe junction",
  p3royalbaroe02: "Royal Baroe junction, second view",
  p3royalbaroe03: "Royal Baroe junction, third view",
  p3tamansari: "Taman Sari junction, three roads",
  p4tamansari: "Taman Sari junction, four roads",
  pocis01: "Pocis",
  pocis02: "Pocis, second view",
  royal01: "Royal Baroe, west end",
  royalbaroe02: "Royal Baroe",
  royalbaroe03: "Royal Baroe, second view",
  royalbaroe04: "Royal Baroe, east side",
  royalbaroe05: "Royal Baroe, east end",
  stasiunkotser: "Serang railway station",
  tamansari01: "Taman Sari park",
  tamansari02: "Taman Sari park, second view",
  terminalbantenlama: "Banten Lama bus terminal",
};

const readCameras = async (folder) =>
  (await readList(folder, "list.json")).features.map(({ properties }) => ({
    id: new URL(properties.rtsp_ip).searchParams.get("name"),
    latitude: properties.latitude,
    longitude: properties.longitude,
  }));

export default makeCity({ name: "serang", town: "Serang", readCameras, spots });
