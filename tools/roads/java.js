// src/cameras/roads/java.json: bridges all over Java, and the main road from Jakarta to Cikampek, from the road office of Indonesia.
//
// list.json: the cameras of the map on https://binamarga.pu.go.id/cctv-non-tol with the category "ch" (bridges) and "its" (the road), as
// [{ info, lat, lng, video }]. video: the source on the page of the camera, at its url. The other categories go to pages of other owners.
// live.json: the server of the bridges answers only a browser, so write { id: true } for each of them by hand. The look in Chrome then says
// which ones play.
import { makeCity } from "../indonesian-cities.js";
import { readList } from "../road-pictures.js";

const spots = {
  4: ["Cilegon", "Tawing Bridge"],
  5: ["Tangerang", "Cisadane Bridge"],
  6: ["Sumedang", "Cimanuk Bridge"],
  7: ["Tangerang", "Batuceper Bridge"],
  8: ["Tangerang", "Batuceper Bridge, second view"],
  9: ["Sumedang", "Cilutung Bridge"],
  10: ["Majalengka", "Cikeruh Bridge"],
  11: ["Banyumas", "Margasana Bridge"],
  12: ["Purwakarta", "Cikao Bridge"],
  13: ["Cirebon", "Kanci Bridge"],
  14: ["Brebes", "Pemali Bridge"],
  15: ["Cirebon", "Kalijaga Bridge"],
  16: ["Kediri", "Bandar Ngalim Bridge"],
  17: ["Tulungagung", "Ngujang Bridge"],
  18: ["Subang", "Cipangaritan Bridge"],
  19: ["Cirebon", "Karangsembung Bridge"],
  20: ["Pacitan", "Teleng Bridge"],
  21: ["Pacitan", "Kangkung Bridge"],
  22: ["Surakarta", "Jurug Bridge"],
  23: ["Pati", "Juwana Bridge"],
  24: ["Rembang", "Pang Bridge"],
  25: ["Bojonegoro", "Jetak Bridge"],
  27: ["Banyumas", "Karang Bawang Bridge"],
  28: ["Cirebon", "Sigranela Bridge"],
  29: ["Ciamis", "Ciputra Haji Bridge"],
  30: ["Banjar", "Citanduy Bridge"],
  31: ["Banyuwangi", "Kalitakir Bridge"],
  32: ["Subang", "Ciasem Bridge"],
  33: ["Demak", "Wonokerto Bridge"],
  34: ["Karawang", "Cilamaya Bridge"],
  35: ["Bandung", "Batujajar Bridge"],
  36: ["Subang", "Cigadung Bridge"],
  37: ["Semarang", "Kalibanger Bridge"],
  38: ["Brebes", "Pedes Bridge"],
  39: ["Trenggalek", "Munjungan Bridge"],
  40: ["Jember", "Wirolegi Bridge"],
  41: ["Purwakarta", "Cisomang Bridge"],
  "CT-01": ["Bekasi", "Main road to Cikampek, Tambun Selatan"],
  "CT-03": ["Bekasi", "Main road to Cikampek, Cikarang Utara"],
  "CT-04": ["Bekasi", "Main road to Cikampek, Jalan Teuku Umar"],
  "CT-05": ["Bekasi", "Main road to Cikampek, east of Cikarang"],
  "CT-07": ["Bekasi", "Main road to Cikampek, Kedungwaringin"],
  "CT-08": ["Karawang", "Main road to Cikampek, Karawang Barat"],
  "CT-09": ["Karawang", "Main road to Cikampek, Klari"],
};

const readCameras = async (folder) =>
  (await readList(folder, "list.json")).map(({ lat, lng, video }) => ({
    id: new URL(video).pathname.split("/").at(-2),
    latitude: lat,
    longitude: lng,
  }));

export default makeCity({ name: "java", readCameras, spots });
