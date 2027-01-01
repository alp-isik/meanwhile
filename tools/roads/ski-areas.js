// src/cameras/roads/ski-areas.json: the slopes and the summits of ski areas of the United States, each from the camera of the ski area.
//
// The open index Argus names them (https://github.com/GoSlowPoke168/Argus, MIT). Each picture was looked at on December 27, 2026. Left
// out: people close by, a ski school, snow stakes, ice rinks, a black or broken picture, and two that stand still.
const [EASTERN, MOUNTAIN, PACIFIC] = ["America/New_York", "America/Denver", "America/Los_Angeles"];

// owner: [town, latitude, longitude, zone, { the number of the camera: its view }]
const SKI_AREAS = {
  "angel-fire": [
    "Angel Fire",
    36.3947,
    -105.2847,
    MOUNTAIN,
    {
      swsummit: "The Moreno Valley from the summit",
      afpark: "Liberation Park",
      aflive1: "Nordic Center",
      afrakesrider: "Rakes Rider lift",
    },
  ],
  taos: [
    "Taos Ski Valley",
    36.5965,
    -105.4545,
    MOUNTAIN,
    {
      tsvlonestar: "Lone Star, in the high valley",
      tsvbav: "The slopes at the Bavarian Lodge",
      tsvridge: "Below the ridge",
      tsv: "The village lift",
    },
  ],
  purgatory: [
    "Purgatory",
    37.631,
    -107.815,
    MOUNTAIN,
    { purgatoryparadise: "The San Juan Mountains from Paradise" },
  ],
  "crested-butte": [
    "Crested Butte",
    38.8986,
    -106.965,
    MOUNTAIN,
    {
      Crestedbuttebase: "The mountain from its base",
      Crestedbuttewarm: "Paradise Warming House",
    },
  ],
  "beaver-creek": [
    "Beaver Creek",
    39.6042,
    -106.5165,
    MOUNTAIN,
    {
      bcredbuffalo: "Red Buffalo",
      bctalons: "The slopes at Talons",
      bcvillage: "The village",
      bcahoutsidebar: "Arrowhead",
    },
  ],
  vail: [
    "Vail",
    39.6187,
    -106.3639,
    MOUNTAIN,
    {
      vailch21: "The Back Bowls",
      vailch11: "Sun Up Bowl",
      vailch2: "The Gore Range",
      vaileaglesnest: "Eagle's Nest",
    },
  ],
  breckenridge: [
    "Breckenridge",
    39.4623,
    -106.0582,
    MOUNTAIN,
    { breckenridge9: "Peak 8 from Peak 9" },
  ],
  keystone: [
    "Keystone",
    39.5796,
    -105.942,
    MOUNTAIN,
    {
      keystonebergman: "Dillon Reservoir valley from Bergman Bowl",
      keystonenorthpeak: "North Peak",
    },
  ],
  "park-city": [
    "Park City",
    40.6514,
    -111.508,
    MOUNTAIN,
    {
      parkcitycrescentridge: "Crescent Ridge",
      parkcitytopcrescent: "The top of Crescent",
      parkcitylookoutcabin: "Lookout Cabin",
      parkcityhighmeadow: "High Meadow",
      parkcitymtnvillage: "The slopes above Mountain Village",
      parkcitytopobx: "The top of the Orange Bubble Express",
    },
  ],
  heavenly: [
    "South Lake Tahoe",
    38.9353,
    -119.94,
    PACIFIC,
    {
      heavenlymidstation: "Lake Tahoe from the gondola",
      heavenlydipper: "Lake Tahoe from the top of Dipper",
      heavenlytram: "Lake Tahoe from the top of the tram",
      heavenlyeastpeak: "East Peak",
    },
  ],
  kirkwood: [
    "Kirkwood",
    38.685,
    -120.0653,
    PACIFIC,
    { kirkwoodcornice: "The cornice", kirkwoodredcliffs: "Red Cliffs" },
  ],
  northstar: [
    "Truckee",
    39.2746,
    -120.121,
    PACIFIC,
    { northstarmidmountain: "Mid-mountain", northstarspluto: "The summit of Mount Pluto" },
  ],
  okemo: [
    "Ludlow",
    43.4017,
    -72.717,
    EASTERN,
    {
      okemosummit: "The valley from the summit of Okemo",
      okemoroundhouse: "The Roundhouse of Okemo",
    },
  ],
  sunapee: [
    "Newbury",
    43.3267,
    -72.0853,
    EASTERN,
    {
      sunapeesummit: "The summit of Mount Sunapee",
      sunapeesprucelodge: "Mount Sunapee, Spruce Lodge",
    },
  ],
  "jack-frost": [
    "Blakeslee",
    41.055,
    -75.56,
    EASTERN,
    {
      jackfrost2: "The slopes of Jack Frost",
      bigboulder1: "The slopes of Big Boulder",
      bigboulderlpark: "The learning slope of Big Boulder",
    },
  ],
  roundtop: [
    "Lewisberry",
    40.1067,
    -76.9275,
    EASTERN,
    {
      roundtop1: "The base of Roundtop",
      roundtopdisco: "Disco slope",
      roundtopjbar: "J-bar slope",
    },
  ],
  "jackson-hole": [
    "Teton Village",
    43.5877,
    -110.8279,
    MOUNTAIN,
    {
      SouthHoback: "The Tetons above the village",
      teton_lift_summit: "The summit of the Teton lift",
      tower2: "Thunder chair",
      casperchair: "The valley from Casper",
      codybowl: "Cody Bowl",
      guncam: "Sublette lift",
      "AV-base": "Apres Vous",
      gondi_bottom: "The Bridger Gondola",
      solitudestation: "Solitude Station",
      teewinot: "Teewinot and Sweetwater",
      tetonvillagecommons: "The village commons",
      trambase: "The tram station",
      stilson: "The Tetons from Stilson",
    },
  ],
  "mount-bachelor": [
    "Bend",
    43.9792,
    -121.6886,
    PACIFIC,
    {
      10: "The Three Sisters from Mount Bachelor",
      9: "Pine Marten Lodge",
      11: "Broken Top and the Outback lift",
      12: "Tumalo Mountain",
      6: "Marshmallow run, with the Three Sisters",
      8: "The top of the Sunrise lift",
      3: "The cinder cone",
      13: "West Village",
      1: "Pine Marten lift",
      5: "Sunrise lift",
      16: "Nordic Center",
    },
  ],
};

export default {
  read: () =>
    Object.entries(SKI_AREAS).flatMap(([owner, [town, latitude, longitude, zone, views]]) =>
      Object.entries(views).map(([id, spot]) => [
        `${owner}/${id}`,
        town,
        spot,
        latitude,
        longitude,
        zone,
      ]),
    ),
  toRow: (row) => row,
};
