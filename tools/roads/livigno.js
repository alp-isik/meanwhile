// src/cameras/roads/livigno.json: the cameras of the Municipality of Livigno in the Italian Alps (CC BY 4.0).
//
// It has no list. The pictures stand on https://www.comune.livigno.so.it, and their places come from the names of the two passes.
// forc_image.jpg is not here: it is a photo of 2016.
const CAMERAS = [
  ["pf_image", "Livigno", "Foscagno Pass, 2,291 m", 46.4978, 10.2068],
  ["pe_image", "Livigno", "Eira Pass, 2,208 m", 46.5382, 10.1657],
  ["lago", "Livigno", "the road to the lake", 46.5577, 10.1426],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
