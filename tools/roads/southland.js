// src/cameras/roads/southland.json: the rivers of Southland in New Zealand (the terms of Environment Southland).
//
// The page with all: https://www.es.govt.nz/environment/web-cameras. It names the river and the road, and no degrees, so a camera stands at
// its village or bridge, up to a few km off. Left out: the views of a measuring stick or only the sky, and Waihopai Dam (an error).
const CAMERAS = [
  ["Aparima River at Thornbury", "Thornbury", "Aparima River at the bridge", -46.284, 168.099],
  [
    "Makarewa River at Counsell Road",
    "Makarewa",
    "Makarewa River at Counsell Road",
    -46.331,
    168.327,
  ],
  [
    "Makarewa River at Counsell Road - Monitoring Shed",
    "Makarewa",
    "Makarewa River at its measuring station",
    -46.331,
    168.327,
  ],
  [
    "Makarewa River at Counsell Road - North",
    "Makarewa",
    "the trees along the Makarewa River, to the north",
    -46.331,
    168.327,
  ],
  [
    "Makarewa River at Counsell Road - East",
    "Makarewa",
    "the trees along the Makarewa River, to the east",
    -46.331,
    168.327,
  ],
  ["Oreti River at Lumsden Cableway", "Lumsden", "Oreti River", -45.735, 168.424],
  [
    "Oreti River at Lumsden Cableway - Upstream",
    "Lumsden",
    "Oreti River, upstream",
    -45.735,
    168.424,
  ],
  [
    "Oreti River at Lumsden Cableway - Wether Hill",
    "Lumsden",
    "Oreti River, to Wether Hill",
    -45.735,
    168.424,
  ],
  ["Oreti River at Three Kings", "Mossburn", "Oreti River at the Three Kings", -45.58, 168.24],
  ["Otautau Stream at Otautau", "Otautau", "Otautau Stream", -46.158, 168.0],
  [
    "Otautau Stream at Otautau - Railbridge",
    "Otautau",
    "Otautau Stream at the railway bridge",
    -46.158,
    168.0,
  ],
  [
    "Otautau Stream at Otautau - Bridge Gaugeboard",
    "Otautau",
    "Otautau Stream below the bridge",
    -46.158,
    168.0,
  ],
  [
    "Otautau Stream at Otautau - North",
    "Otautau",
    "the view from the stream to the north",
    -46.158,
    168.0,
  ],
  [
    "Otautau Stream at Otautau - East",
    "Otautau",
    "the view from the stream to the east",
    -46.158,
    168.0,
  ],
  ["Waikaia River at Mahers Beach", "Waikaia", "Waikaia River at Mahers Beach", -45.79, 168.83],
  ["Waikaia River at Piano Flat", "Waikaia", "Waikaia River at Piano Flat", -45.553, 169.005],
  ["Waikaka Stream at Hamilton Park", "Gore", "Waikaka Stream at Hamilton Park", -46.05, 168.98],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
