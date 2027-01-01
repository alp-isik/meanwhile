// src/cameras/roads/camnet.json: the wide views of CAMNET, a network that watches the haze over the northeast of the United States. Its site
// writes only "© CAMNET".
//
// The page with all of them: https://hazecam.net/allsites.aspx. Each site has a map with its place. Not here: Brigantine, whose two cameras look
// at the ground, and New York, whose pictures stand still since December 25, 2026.
const CAMERAS = [
  [
    "acadia_left",
    "Winter Harbor",
    "Frenchman Bay and the mountains of Acadia National Park, Maine",
    44.3328,
    -68.0609,
  ],
  [
    "acadia_right",
    "Winter Harbor",
    "Frenchman Bay from the Schoodic Peninsula, Maine",
    44.3328,
    -68.0609,
  ],
  ["baltimore_left", "Baltimore", "The skyline from the south, Maryland", 39.17, -76.5],
  ["baltimore_right", "Baltimore", "The land southeast of the skyline, Maryland", 39.17, -76.5],
  [
    "bluehill_left",
    "Milton",
    "The view west from the Blue Hill Observatory, Massachusetts",
    42.2119,
    -71.1144,
  ],
  [
    "bluehill_right",
    "Milton",
    "Boston from the Blue Hill Observatory, Massachusetts",
    42.2119,
    -71.1144,
  ],
  ["boston_left", "Swampscott", "Nahant Bay, Massachusetts", 42.4669, -70.9095],
  ["boston_right", "Swampscott", "Boston across Nahant Bay, Massachusetts", 42.4669, -70.9095],
  [
    "burlington_left",
    "Burlington",
    "Lake Champlain and the Adirondack Mountains, Vermont",
    44.4757,
    -73.196,
  ],
  ["burlington_right", "Burlington", "The city by Lake Champlain, Vermont", 44.4757, -73.196],
  ["frostburg", "Frostburg", "The hills of western Maryland", 39.7, -78.96],
  ["mtwash", "Conway", "Mount Washington from the south, New Hampshire", 43.96, -71.12],
];

export default {
  read: () => CAMERAS,
  toRow: (row) => row,
};
