// src/cameras/roads/faroe-islands.json: the cameras of Landsverk, the road and harbor office of the Faroe Islands, for who looks up their
// own island. No license is written, see docs/decisions.md.
//
// list.html: https://www.landsverk.fo/fo-fo/borgari/vevmyndatol
import { readText } from "../road-pictures.js";

// The page has no coordinates: these are the places on the map, by the numbers of their pictures. A camera without words here stays
// out, because its place is not sure.
const PLACES = {
  "F-40": ["Viðareiði", "Viðareiðisvegurin, the road to Viðareiði", 62.3365, -6.5389],
  "F-40-1": ["Viðareiði", "Viðareiðisvegurin, the other way", 62.3365, -6.5389],
  "F-24": ["Klaksvík", "The road by Klaksvík", 62.2145, -6.5795],
  "P-2": ["Hattarvík", "The landing on the island of Fugloy", 62.3291, -6.2725],
  "P-3": ["Kirkja", "The landing on the island of Fugloy", 62.3179, -6.3122],
  "P-4": ["Svínoy", "The bay Víkin on the island of Svínoy", 62.2787, -6.3385],
  "P-5": ["Svínoy", "The landing Eiði on the island of Svínoy", 62.2806, -6.3581],
  "F-39": ["Norðragøta", "Gøtueiði, the road from above", 62.1907, -6.7496],
  "F-39-1": ["Norðragøta", "Gøtueiði, looking north", 62.1907, -6.7496],
  "F-39-2": ["Norðragøta", "Gøtueiði, looking south", 62.1907, -6.7496],
  "F-10": ["Fuglafjørður", "Kambsdalur", 62.2253, -6.7821],
  "F-42": ["Gjógv", "The mountain pass Gjáarskarð", 62.3052, -6.9552],
  "F-42-1": ["Gjógv", "The mountain pass Gjáarskarð, the other way", 62.3052, -6.9552],
  "F-22": ["Runavík", "The road in Runavík", 62.1121, -6.7206],
  "F-43": ["Oyndarfjørður", "Heltnin", 62.2622, -6.8663],
  "F-43-1": ["Oyndarfjørður", "Heltnin, the other way", 62.2622, -6.8663],
  "F-45": ["Streymnes", "The road by Streymnes", 62.1835, -7.0263],
  "F-36": ["Kollafjørður", "Norðuri í Sundum, along the sound", 62.1367, -6.9468],
  "F-38": ["Kaldbaksbotnur", "The end of the fjord Kaldbaksfjørður", 62.0646, -6.9099],
  "F-21": ["Sund", "The road at Sund, by Kaldbaksfjørður", 62.0522, -6.8543],
  "F-48": ["Velbastaður", "Velbastaðháls", 61.9927, -6.8432],
  "F-12": ["Tórshavn", "The mountain road at Høgareyn", 62.0555, -6.9329],
  "F-33": ["Norðradalur", "The mountain pass Norðradalsskarð", 62.0472, -6.9128],
  "F-41": ["Sandavágur", "Sandavágsháls, looking north", 62.0692, -7.1284],
  "F-41-1": ["Sandavágur", "Sandavágsháls, the road from above", 62.0692, -7.1284],
  "F-41-2": ["Sandavágur", "Sandavágsháls, looking south", 62.0692, -7.1284],
  "F-23": ["Vatnsoyrar", "The road by the lake Leitisvatn, looking north", 62.0716, -7.2458],
  "F-23-1": ["Vatnsoyrar", "The road by the lake Leitisvatn", 62.0716, -7.2458],
  "F-23-2": ["Vatnsoyrar", "The road by the lake Leitisvatn, looking south", 62.0716, -7.2458],
  "F-47": ["Mykines", "The gorge and the landing on the island of Mykines", 62.1025, -7.6452],
  "F-47-1": ["Mykines", "The landing on the island of Mykines", 62.1025, -7.6452],
  "F-25": ["Sandur", "The mountain road at Brekkan Stóra", 61.8701, -6.8374],
  "F-25-1": ["Sandur", "Brekkan Stóra, up the hill", 61.8701, -6.8374],
  "F-25-2": ["Sandur", "Brekkan Stóra, across the valley", 61.8701, -6.8374],
  "F-25-3": ["Sandur", "Brekkan Stóra, the road from above", 61.8701, -6.8374],
  "F-44": ["Hvalba", "The road by Hvalba", 61.6018, -6.9466],
  "F-27": ["Porkeri", "Porkerishálsur", 61.4922, -6.7613],
  "F-29": ["Skopun", "The harbor, from the quay", 61.9043, -6.8787],
  "F-29-1": ["Skopun", "The boats in the harbor", 61.9043, -6.8787],
  "F-29-2": ["Skopun", "The way into the harbor", 61.9043, -6.8787],
  "F-28": ["Krambatangi", "The cars that wait for the ferry Smyril", 61.5446, -6.7981],
  "F-28-1": ["Krambatangi", "The ferry Smyril by Tvøroyri", 61.5446, -6.7981],
  "F-28-2": ["Krambatangi", "Trongisvágsfjørður, across from Tvøroyri", 61.5446, -6.7981],
  "F-26": ["Syðradalur", "The harbor on the island of Kalsoy", 62.2443, -6.6619],
  "F-26-1": ["Syðradalur", "The ferry landing on the island of Kalsoy", 62.2443, -6.6619],
};

export default {
  async read(folder) {
    const page = await readText(folder, "list.html");
    const ids = new Set([...page.matchAll(/lv\.fo\/tmp\/([\w-]+)\.jpg/g)].map(([, id]) => id));
    return [...ids].map((id) => ({ id }));
  },
  pickCameras: (cameras) => cameras.filter(({ id }) => PLACES[id]),
  // The look was at night.
  isNight: true,
  getId: ({ id }) => id,
  getAddress: ({ id }) => `https://www.lv.fo/tmp/${id}.jpg`,
  toRow: ({ id }) => [id, ...PLACES[id]],
};
