// src/cameras/roads/zernez.json: the village of Zernez below the Swiss National Park, from the cameras of the park. No roads.
//
// It has no list: the pictures stand on https://nationalpark.ch/besuchen/webcams/. The places are the houses that they look from.
const PARK_CENTRE = [46.6996, 10.0963];

export default {
  read: () => [
    [
      "CA-C4-BRIW0-01/snp_besucherzentrum",
      "Zernez",
      "The visitor centre of the Swiss National Park",
      ...PARK_CENTRE,
    ],
    ["CA-C4-BRIW0-03/snp_runatsch", "Zernez", "Runatsch", ...PARK_CENTRE],
    ["CA-C4-BRIW0-02/snp_zernez", "Zernez", "The village", ...PARK_CENTRE],
    ["CA-EX-BRIW3-01/snp_kirchturm", "Zernez", "From the tower of the church", 46.7005, 10.0927],
  ],
  toRow: (row) => row,
};
