// src/cameras/roads/puerto-rico.json: the road cameras of San Juan, Carolina and Caguas in Puerto Rico, of the road office ACT. Its site says "All
// rights reserved".
//
// The page with all of them: https://its.act.pr.gov/en/TrafficCameras.aspx. It gives the places, and the words are ours. Not here: three whose pictures
// stand still (SJCP2, SJCAM07, SJCAM30), one with no picture (26-14.7_18_MD-IPV), and two with a blurred lens
// (26-2.1_04_WB-IPV, SJCAM39).
const CAMERAS = [
  ["SJCAM19.jpg", "San Juan", "Sagrado Corazón station, under the bridge", 18.4362, -66.0603],
  ["SJPR18-4-6.jpg", "San Juan", "PR-18, kilometer 4.6", 18.3896, -66.0725],
  ["26-0.7_02_MD-IPV.jpg", "San Juan", "PR-26, Miramar", 18.457, -66.0805],
  ["26-0.1_01_MD-IPV.jpg", "San Juan", "PR-26, by the San Antonio lagoon", 18.4584, -66.0857],
  ["26-1.1_03_MD-IPV.jpg", "San Juan", "PR-26, Condado lagoon", 18.4544, -66.0766],
  ["CCTV_Minillas_PR-26.jpg", "San Juan", "Minillas, looking northeast", 18.4483, -66.0675],
  [
    "CCTV_Minillas_PR-22.jpg",
    "San Juan",
    "The city from the Minillas building, looking south",
    18.4485,
    -66.0678,
  ],
  ["26-3.0_05_MD-IPV.jpg", "San Juan", "PR-26, kilometer 3.1", 18.4487, -66.0608],
  ["26-4.4_06_EB-IPV.jpg", "San Juan", "PR-26, elevated road", 18.4472, -66.048],
  ["26-5.7_07_WB-IPV.jpg", "San Juan", "PR-26, Villamar", 18.4464, -66.0351],
  ["26-6.5_08_WB-IPV.jpg", "San Juan", "PR-26, Isla Verde", 18.4436, -66.028],
  ["26-7.3_09_EB-IPV.jpg", "San Juan", "PR-26 at PR-187", 18.4387, -66.0232],
  ["26-7.8_10_WB-IPV.jpg", "San Juan", "PR-26, north of the airport", 18.4356, -66.0205],
  ["26-7.7_11_EB-IPV.jpg", "San Juan", "PR-26 at the Teodoro Moscoso bridge", 18.4355, -66.0213],
  ["26-9.1_12_MD-IPV.jpg", "Carolina", "PR-26 at Avenida Los Ángeles", 18.4322, -66.0096],
  [
    "26-9.8_13_WB-IPV.jpg",
    "Carolina",
    "PR-26, between Avenida Los Ángeles and the naval base",
    18.4326,
    -66.0024,
  ],
  ["26-11.1_14_WB-IPV.jpg", "Carolina", "PR-26, exit to the naval base", 18.4296, -65.9911],
  [
    "26-12_15_WB-IPV.jpg",
    "Carolina",
    "PR-26, between the naval base and Avenida Sánchez Vilella",
    18.4214,
    -65.9883,
  ],
  ["26-12.6_16_EB-IPV.jpg", "Carolina", "PR-26 at Avenida Sánchez Vilella", 18.4167, -65.9872],
  ["26-13.7_17_WB-IPV.jpg", "Carolina", "PR-26 at Avenida Paseo de los Gigantes", 18.407, -65.9834],
  ["SJPR180.7.jpg", "San Juan", "PR-18, by Plaza Las Américas", 18.4247, -66.0729],
  ["SJPR18-2-5.jpg", "San Juan", "PR-18, kilometer 2.5", 18.4097, -66.0705],
  ["SJPR18-3.5.jpg", "San Juan", "PR-18, by the ramp to Centro Médico", 18.3996, -66.0713],
  ["SJPR18-5.2.jpg", "San Juan", "PR-18, by the cancer center, northbound", 18.3857, -66.0718],
  ["CNPR52-0.0.jpg", "San Juan", "PR-52, kilometer 0.0", 18.38, -66.0716],
  [
    "SJPR52-0-8.jpg",
    "San Juan",
    "PR-52, by the ramp of PR-177, toward San Juan",
    18.3714,
    -66.0699,
  ],
  ["CNPR52-11.5.jpg", "Trujillo Alto", "PR-52, kilometer 11.5", 18.3107, -66.0337],
  ["CNPR5214.9.jpg", "Caguas", "PR-52, toll plaza of Caguas Norte, southbound", 18.2719, -66.0397],
  ["CNPR52-13.4.jpg", "Caguas", "PR-52, kilometer 13.4, northbound", 18.2878, -66.0396],
  ["CNPR52-14.0.jpg", "Caguas", "PR-52, toll plaza of Caguas Norte, northbound", 18.2804, -66.0347],
  ["MHPR52-15.2.jpg", "Caguas", "PR-52, kilometer 15.2, southbound", 18.2694, -66.0398],
  ["CSPR52-15.6.jpg", "Caguas", "PR-52, kilometer 15.6, southbound", 18.2663, -66.0381],
  ["MHPR52-2.4.jpg", "San Juan", "PR-52, kilometer 2.4, southbound", 18.3586, -66.0709],
  ["MHPR52-4.0.jpg", "San Juan", "PR-52, kilometer 4.0", 18.3441, -66.0692],
  ["MHPR52-4.5.jpg", "San Juan", "PR-52, kilometer 4.5, southbound", 18.34, -66.0674],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
