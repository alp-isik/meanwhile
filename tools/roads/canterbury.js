// src/cameras/roads/canterbury.json: the harbor and coast cameras of Environment Canterbury in New Zealand (free to show for
// non-commercial use).
//
// The page with all four: https://www.ecan.govt.nz/webcams. It names each headland and the way its camera looks, and no coordinates, so a
// camera stands at its headland, and not at its exact spot.
const CAMERAS = [
  ["adderley_head", "Lyttelton", "the harbor entrance from Adderley Head", -43.605, 172.823],
  ["lucas_peak", "Akaroa", "the harbor entrance from Lucas Peak", -43.877, 172.965],
  ["akaroa_lighthouse", "Akaroa", "the cliffs of Akaroa Heads", -43.893, 172.965],
  ["kaikoura", "Kaikōura", "South Bay and the mountains", -42.424, 173.69],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
