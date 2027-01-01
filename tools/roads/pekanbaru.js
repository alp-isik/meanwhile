// src/cameras/roads/pekanbaru.json: the junctions of Pekanbaru on Sumatra, from the transport office of the city.
//
// page.html: https://cctv.pekanbaru.go.id/cam holds the list of its cameras, with no places. The degrees here are where the two streets of the name
// of the camera meet on OpenStreetMap.
import { makeCity } from "../indonesian-cities.js";
import { readText } from "../road-pictures.js";

const CAMERAS_OF_PAGE = /hls\/cam-([\d.]+)\/index\.m3u8/g;

// Out: a few that only newer browsers play (HEVC), and those with no junction in their name.
const JUNCTIONS = {
  "10.200.49.2": ["Jalan Sudirman at Jalan Gajah Mada", 0.51753, 101.44761],
  "10.200.49.3": ["Jalan Sudirman at Jalan Gajah Mada, second view", 0.51753, 101.44761],
  "10.200.49.4": ["Zapin monument", 0.51753, 101.44761],
  "10.200.23.2": ["Airport junction", 0.47071, 101.45393],
  "10.200.52.2": ["Jalan Tuanku Tambusai at Jalan Paus", 0.50637, 101.43779],
  "10.200.55.2": ["Jalan Riau at Jalan Kayu Manis", 0.53512, 101.42136],
  "10.200.16.4": ["Jalan Soekarno-Hatta at Jalan Arifin Ahmad", 0.47427, 101.41839],
  "10.200.16.2": ["Jalan Soekarno-Hatta at Jalan Arifin Ahmad, moving camera", 0.47427, 101.41839],
  "10.200.57.2": ["Tabek Gadang junction", 0.46408, 101.39385],
  "10.200.57.3": ["Tabek Gadang junction, second view", 0.46408, 101.39385],
  "10.200.57.4": ["Tabek Gadang junction, third view", 0.46408, 101.39385],
  "10.200.14.2": ["Jalan Lobak at Jalan Delima", 0.47917, 101.40682],
  "10.200.62.2": ["Jalan Hang Tuah at Jalan Harapan Raya", 0.50116, 101.51008],
  "10.200.46.2": ["Jalan Sembilang at Jalan Sekolah", 0.56047, 101.44948],
  "10.200.46.3": ["Jalan Sembilang at Jalan Sekolah, second view", 0.56047, 101.44948],
  "10.200.6.2": ["Pasir Putih junction", 0.44154, 101.44869],
};
const spots = Object.fromEntries(Object.entries(JUNCTIONS).map(([id, [spot]]) => [id, spot]));

async function readCameras(folder) {
  const page = await readText(folder, "page.html");
  const ids = new Set([...page.matchAll(CAMERAS_OF_PAGE)].map(([, id]) => id));
  return [...ids]
    .filter((id) => JUNCTIONS[id])
    .map((id) => ({ id, latitude: JUNCTIONS[id][1], longitude: JUNCTIONS[id][2] }));
}

export default makeCity({ name: "pekanbaru", town: "Pekanbaru", readCameras, spots });
