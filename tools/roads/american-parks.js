// src/cameras/roads/american-parks.json: the cameras of the National Park Service of the United States (public domain) that are not among
// the chosen ones: mountains, islands, coasts, and the gates of the parks.
//
// list.json: https://developer.nps.gov/api/v1/webcams?limit=600 gives the page of each camera. This list holds the picture on that page, as
// { id: the address of the picture after "webcams-" }. The ones of the air quality pages are "air/<park>".
import { readList } from "../road-pictures.js";

const PICTURES = "https://www.nps.gov";
const [EASTERN, DETROIT, CENTRAL, MOUNTAIN, ARIZONA, PACIFIC, ALASKA, HAWAII] = [
  "America/New_York",
  "America/Detroit",
  "America/Chicago",
  "America/Denver",
  "America/Phoenix",
  "America/Los_Angeles",
  "America/Anchorage",
  "Pacific/Honolulu",
];

// The list gives the middle of the park for many cameras, so the place of each one stands here. A camera that is not here is dead, stands
// at a door with people close by, or sends more than 1.5 MB.
const PARKS = {
  "Arches National Park": [
    MOUNTAIN,
    [["arch/arch_traffic.jpg", "the entrance", 38.6166, -109.6197]],
  ],
  "Boston Harbor Islands": [
    EASTERN,
    [
      ["boha/east-001.jpeg", "Boston Light, looking east", 42.3279, -70.8901],
      ["boha/north-001.jpeg", "Boston Light, looking north", 42.3279, -70.8901],
    ],
  ],
  Boston: [
    EASTERN,
    [
      ["bost/north-001.jpeg", "Dorchester Heights, looking north", 42.3329, -71.0461],
      ["bost/east-001.jpeg", "Dorchester Heights, looking east", 42.3329, -71.0461],
      ["bost/south-001.jpeg", "Dorchester Heights, looking south", 42.3329, -71.0461],
      ["bost/west-001.jpeg", "Dorchester Heights, looking west", 42.3329, -71.0461],
      ["bost/ne-ts.jpeg", "Bunker Hill Monument, looking east", 42.3764, -71.0608],
      ["bost/nw-ts.jpeg", "Bunker Hill Monument, looking north", 42.3764, -71.0608],
      ["bost/sw-ts.jpeg", "Bunker Hill Monument, looking west", 42.3764, -71.0608],
    ],
  ],
  "Colorado National Monument": [MOUNTAIN, [["colm/image.jpg", "Saddlehorn", 39.101, -108.7345]]],
  "Crater Lake National Park": [
    PACIFIC,
    [
      ["crla/cameraHQ0.jpg", "Steel Information Center", 42.8967, -122.134],
      ["crla/southentrance.jpg", "Annie Spring", 42.8697, -122.1688],
    ],
  ],
  "Curecanti National Recreation Area": [
    MOUNTAIN,
    [["cure/eccg.jpg", "Blue Mesa Reservoir at Elk Creek", 38.466, -107.1715]],
  ],
  "Denali National Park": [ALASKA, [["air/dena", "the Alaska Range", 63.7233, -148.9675]]],
  "Devils Tower": [
    MOUNTAIN,
    [
      ["deto/deto1.jpg", "Prairie Dog Town", 44.5843, -104.7055],
      ["deto/deto4.jpg", "the entrance", 44.5887, -104.6985],
      ["deto/deto5.jpg", "Visitor Center", 44.5902, -104.7195],
    ],
  ],
  "Dinosaur National Monument": [
    MOUNTAIN,
    [["dino/quarrycamera.jpg", "Split Mountain", 40.4405, -109.307]],
  ],
  "Florissant Fossil Beds": [
    MOUNTAIN,
    [["flfo/valley2.jpg", "Florissant valley", 38.9136, -105.2853]],
  ],
  "Glacier Bay National Park": [
    "America/Juneau",
    [
      ["glba/LowerBay.jpg", "Lower Glacier Bay", 58.455, -135.888],
      ["glba/TlingitTrail.jpg", "Bartlett Cove dock and Tlingit Trail", 58.4553, -135.8862],
    ],
  ],
  "Glacier National Park": [
    MOUNTAIN,
    [
      ["glac/ApgarVillage.jpg", "Apgar Village", 48.5286, -113.9933],
      ["glac/Headquarters.jpg", "Park Headquarters", 48.5005, -113.9857],
      ["glac/lakemcdonaldptz.jpg", "Lake McDonald", 48.529, -113.9925],
      ["glac/WestEntrance.jpg", "the west entrance", 48.506, -113.988],
    ],
  ],
  "Grand Canyon National Park": [
    ARIZONA,
    [["grca/camera.jpg", "the south entrance", 35.9996, -112.1215]],
  ],
  "Guadalupe Mountains National Park": [
    MOUNTAIN,
    [
      ["gumo/gumo1.jpg", "Pine Springs Canyon", 31.897, -104.828],
      ["gumo/gumo4.jpg", "McKittrick Canyon", 31.9778, -104.7521],
      ["gumo/gumo5.jpg", "McKittrick Canyon, parking lot", 31.9778, -104.7521],
    ],
  ],
  "Hawaiʻi Volcanoes National Park": [HAWAII, [["air/havo", "Kīlauea", 19.4309, -155.2578]]],
  "Homestead National Historical Park": [
    CENTRAL,
    [["home/image.jpg", "the prairie", 40.2882, -96.835]],
  ],
  "Isle Royale National Park": [
    DETROIT,
    [
      ["isro/greenstoneridgene.jpg", "Greenstone Ridge, looking northeast", 48.1085, -88.6065],
      ["isro/GreenstoneRidgeSW.jpg", "Greenstone Ridge, looking southwest", 48.1085, -88.6065],
      ["isro/northshore.jpg", "the north shore", 48.1085, -88.6065],
      ["isro/middleislands.jpg", "Middle Islands Passage", 48.1085, -88.6065],
      ["isro/mottmain.jpg", "Mott Island dock", 48.1107, -88.5395],
    ],
  ],
  "John Day Fossil Beds": [PACIFIC, [["joda/SheepRock.jpg", "Sheep Rock", 44.556, -119.645]]],
  "Lake Meredith": [
    CENTRAL,
    [
      ["lamr/LAMR1.jpg", "Sanford-Yake", 35.708, -101.556],
      ["lamr/LAMR3.jpg", "Alibates", 35.582, -101.672],
    ],
  ],
  "Lassen Volcanic National Park": [
    PACIFIC,
    [["lavo/kyvc_webcam1.jpg", "Kohm Yah-mah-nee", 40.437, -121.5335]],
  ],
  "Mount Rainier National Park": [
    PACIFIC,
    [
      ["mora/tatoosh.jpg", "Paradise, the Tatoosh Range", 46.7858, -121.7354],
      ["mora/east.jpg", "Paradise, looking east", 46.7858, -121.7354],
      ["mora/west.jpg", "Paradise, looking west", 46.7858, -121.7354],
      ["mora/longmire.jpg", "Longmire", 46.7497, -121.812],
    ],
  ],
  "Olympic National Park": [
    PACIFIC,
    [
      ["olym/southcam.jpg", "Hurricane Ridge", 47.9693, -123.4985],
      ["olym/hrparkinglot.jpg", "Hurricane Ridge, parking lot", 47.9693, -123.4985],
    ],
  ],
  "Padre Island National Seashore": [
    CENTRAL,
    [["pais/camera.jpg", "Malaquite Beach", 27.424, -97.299]],
  ],
  "Redwood National Park": [
    PACIFIC,
    [
      ["redw/KVC_Pacific_Ocean.jpg", "the Pacific Ocean at Orick", 41.2868, -124.091],
      ["redw/Elk_Prairie.jpg", "Elk Prairie", 41.364, -124.023],
    ],
  ],
  "Rocky Mountain National Park": [
    MOUNTAIN,
    [
      ["romo/bme.jpeg", "Beaver Meadows entrance", 40.3673, -105.578],
      ["romo/fre.jpg", "Fall River entrance", 40.403, -105.589],
      ["romo/Grand_Lake_Entrance.jpg", "Grand Lake entrance", 40.268, -105.833],
    ],
  ],
  "Sequoia National Park": [PACIFIC, [["air/seki", "Giant Forest", 36.5646, -118.7727]]],
  "Valles Caldera": [
    MOUNTAIN,
    [["vall/valle_grande_cabin_webcam.jpg", "Valle Grande", 35.856, -106.491]],
  ],
  "Yellowstone National Park": [
    MOUNTAIN,
    [
      ["yell/east_in.jpg", "the east entrance, into the park", 44.4886, -110.001],
      ["yell/east_out.jpg", "the east entrance, out of the park", 44.4886, -110.001],
      ["yell/mammoth_arch.jpg", "the north entrance", 45.0296, -110.709],
      ["yell/mammoth_electric.jpg", "Electric Peak", 45.0296, -110.709],
      ["yell/mammoth_parade.jpg", "Mammoth Hot Springs", 44.9766, -110.701],
      ["yell/washburn_ne.jpg", "Mount Washburn, looking northeast", 44.7978, -110.4343],
      ["yell/washburn_sw.jpg", "Mount Washburn, looking south", 44.7978, -110.4343],
      ["yell/west_gate.jpg", "the west entrance, out of the park", 44.6574, -111.09],
      ["yell/west_into.jpg", "the west entrance, into the park", 44.6574, -111.09],
    ],
  ],
};

const getId = ([id]) => id;

export default {
  // The rows with a picture in the list of today.
  async read(folder) {
    const pictures = new Set(Object.keys(await readList(folder, "list.json")));
    return Object.entries(PARKS).flatMap(([park, [zone, cameras]]) =>
      cameras
        .filter(([id]) => pictures.has(id))
        .map(([id, spot, latitude, longitude]) => [id, park, spot, latitude, longitude, zone]),
    );
  },
  getId,
  getAddress: ([id]) =>
    id.startsWith("air/")
      ? `${PICTURES}/featurecontent/ard/webcams/images/${id.slice(4)}large.jpg`
      : `${PICTURES}/webcams-${id}`,
  isNight: true,
  toRow: (row) => row,
};
