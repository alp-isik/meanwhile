// src/cameras/roads/tapin.json: the junctions of the towns of Tapin on Borneo, from the office of the regency.
//
// page.html: https://cctv.tapinkab.go.id/ holds the list of its cameras.
import { makeCity } from "../indonesian-cities.js";
import { readText } from "../road-pictures.js";

const CAMERAS_OF_PAGE = /"lat_lon":"(-?[\d.]+), *([\d.]+)","cctv":"\/api\/stream\.m3u8\?src=(\w+)/g;

// The cameras of the page with a place of their own: the others have none, or all the same one.
// Out: jl_margasari_simp_balimu, because it looks at the playground of a park.
const spots = {
  jembatan_margasari_simp_datu_qabul: ["Margasari", "Margasari Bridge"],
  arah_kecamatan_binuang: ["Binuang", "Main road to Binuang"],
  simpang_transat_binuang: ["Binuang", "Transat junction"],
  simp3_mesjid_polres_tapin: ["Rantau", "Junction at the mosque of the police"],
  simp4_bungur_arah_pdam: ["Bungur", "Bungur junction"],
  simp_jln_kesahatan: ["Rantau", "Jalan Kesehatan junction"],
  simp3_banua_padang: ["Bungur", "Banua Padang junction"],
  perbatasan_tapin_hss: ["Rantau", "Main road at the northern border of Tapin"],
  bundaran_bungur: ["Bungur", "Bungur roundabout"],
  bundaran_dulang: ["Rantau", "Dulang roundabout"],
  tungkap_pintu_masuk_tapin: ["Tungkap", "Main road at the southern gate of Tapin"],
};

const readCameras = async (folder) =>
  [...(await readText(folder, "page.html")).replaceAll('\\"', '"').matchAll(CAMERAS_OF_PAGE)].map(
    ([, latitude, longitude, id]) => ({ id, latitude, longitude }),
  );

export default makeCity({ name: "tapin", readCameras, spots });
