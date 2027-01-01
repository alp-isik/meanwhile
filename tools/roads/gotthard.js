// src/cameras/roads/gotthard.json: the road to the Gotthard in Switzerland, from Goldau along Lake Lucerne to the pass and to Airolo.
//
// The page with all of them: https://www.afbn.ch/verkehr-und-baustellen/webcams. It gives the names, and the places are from OpenStreetMap, up to about
// a kilometer off. The number of a camera is the name of its picture.
const CAMERAS = [
  ["R_GOL_116,715_S_KAM_001_Sued", "Goldau", "A4 at Bernerhöhe", 47.0472, 8.5481],
  [
    "L_WOL_129,454_N_KAM_001_Nord",
    "Brunnen",
    "Axenstrasse at Wolfsprung, above Lake Lucerne",
    46.9845,
    8.6118,
  ],
  [
    "L_STG_135,337_S_KAM_001_Nord",
    "Sisikon",
    "Axenstrasse at Tellsplatte, above Lake Lucerne",
    46.9335,
    8.6142,
  ],
  [
    "O_LVB_119,200_N_KAM_001_Nord",
    "Beckenried",
    "A2, the viaduct at the north end of the Seelisberg Tunnel",
    46.9636,
    8.5134,
  ],
  ["M_SNB_139,230_N_KAM_002_Sued", "Seedorf", "A2, south of the Seelisberg Tunnel", 46.9034, 8.593],
  ["A_GUR_165,935_N_KAM_001_Sued", "Wassen", "A2 at Dieden", 46.7085, 8.6085],
  [
    "A_WAS_168,130_S_KAM_001_Sued",
    "Göschenen",
    "A2, before the north end of the Gotthard Tunnel",
    46.6725,
    8.5925,
  ],
  ["H_SCH_002,542_N_KAM_001_Nord", "Göschenen", "The Schöllenen gorge", 46.655, 8.588],
  ["H_OSG_017,200_S_KAM_001_Sued", "Airolo", "Gotthard Pass, at the hospice", 46.5544, 8.5652],
  ["H_OSG_018,070_N_KAM_001_Sued", "Airolo", "Gotthard Pass, the gallery Banchi", 46.549, 8.569],
  [
    "G_AIR_CMAxxxx_x_KAM_001_Sued",
    "Airolo",
    "A2, the south end of the Gotthard Tunnel",
    46.5275,
    8.6003,
  ],
];

export default { read: () => CAMERAS, toRow: (camera) => camera };
