// src/cameras/roads/icelandic-weather.json: cameras of the Icelandic Meteorological Office. Its terms allow each use that names it:
// https://en.vedur.is/about-imo/the-web/conditions
//
// The pages, one for each place: https://en.vedur.is/weather/observations/webcams/
// Not in: Reykjavík (homes), Mývatn (a plain field of snow) and Hveravellir (spots on the lens).
const CAMERAS = [
  [
    "camN_surt",
    "Surtsey",
    "The black lava of the island born from the sea in 1963",
    63.303,
    -20.605,
  ],
  ["camN_hofn", "Höfn", "The tidal bay behind the weather mast", 64.269, -15.214],
  ["camManarbakki", "Mánárbakki", "The surf of the Arctic coast", 66.2, -17.1],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
