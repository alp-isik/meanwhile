// src/cameras/roads/banjarmasin.json: the junctions and the bridges of Banjarmasin on Borneo, from the transport office of the city.
//
// list.json: https://atcs.banjarmasinkota.go.id/api/public/cameras, the cameras on the map of https://atcs.banjarmasinkota.go.id/
import { makeCity } from "../indonesian-cities.js";
import { readList } from "../road-pictures.js";

// Out: Simpang Mulawarman, where the riders pass near to the camera.
const spots = {
  simpang_kamboja: "Kamboja junction",
  simpang_jembatan_merdeka_mesjid_raya: "Merdeka Bridge, by the Great Mosque",
  u_turn_a_yani_km_2: "Jalan Ahmad Yani, km 2",
  simpang_a_yani_pramuka_km_6: "Jalan Ahmad Yani at Jalan Pramuka, km 6",
  jembatan_alalak_arah_luar_kota: "Alalak Bridge, out of the city",
  u_turn_jalan_a_yani_km_5: "Jalan Ahmad Yani, km 5",
  simpang_s_parman_belitung: "Jalan S. Parman at Jalan Belitung",
  jalan_gubernur_soebardjo_jembatan_tatah_bangkal_keluar_kota:
    "Tatah Bangkal Bridge, out of the city",
  jalan_gubernur_soebardjo_jembatan_tatah_bangkal_masuk_kota: "Tatah Bangkal Bridge, into the city",
  simpang_mentari: "Mentari junction",
  simpang_a_yani_gatot_fly_over_km_3: "Jalan Ahmad Yani at the flyover, km 3",
  jembatan_mesjid_jami_arah_mesjid: "Masjid Jami Bridge, to the mosque",
  jembatan_mesjid_jami_arah_pasar_lama: "Masjid Jami Bridge, to Pasar Lama",
  u_turn_jalan_s_parman_arah_dalam_kota: "Jalan S. Parman, into the city",
  u_turn_jalan_s_parman_arah_luar_kota: "Jalan S. Parman, out of the city",
  jalan_a_yani_km_3: "Jalan Ahmad Yani, km 3",
  jalan_lambung_mangkurat_bank_bi: "Jalan Lambung Mangkurat",
  simpang_3_piston_jembatan_merdeka: "Piston junction at Merdeka Bridge",
  simpang_gerilya: "Gerilya junction",
  jalan_pangeran_samudera_antasari: "Pangeran Samudera Bridge",
  simpang_s_parman_tarakan: "Jalan S. Parman at Jalan Tarakan",
  simpang_a_yani_kuripan_km_2: "Jalan Ahmad Yani at Jalan Kuripan",
  simpang_hasan_basri_cemara: "Jalan Hasan Basri at Jalan Cemara",
  simpang_sultan_adam_sungai_andai: "Jalan Sultan Adam at Sungai Andai",
  simpang_a_yani_antasari_km_3: "Jalan Ahmad Yani at Jalan Antasari",
  simpang_kol_sugiono: "Jalan Kolonel Sugiono",
  simpang_veteran_gatot: "Jalan Veteran at Jalan Gatot Subroto",
  simpang_cemara: "Cemara junction",
  simpang_rk_ilir_teluk_tiram_darat: "Jalan RK Ilir at Teluk Tiram Darat",
  jembatan_sungai_andai: "Sungai Andai Bridge",
  simpang_antasari: "Antasari junction",
};

const readCameras = async (folder) =>
  (await readList(folder, "list.json")).map(({ code, lat, lng }) => ({
    id: code,
    latitude: lat,
    longitude: lng,
  }));

export default makeCity({ name: "banjarmasin", town: "Banjarmasin", readCameras, spots });
