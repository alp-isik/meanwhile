// How much of a sunrise each camera can show, for the sunrise tour (sunrise-round.js). Chosen by eye on 2026-12-27, from one picture of each
// good view, each place where something happens, and the plain live videos of the hours with few places: the picture of now or of the last
// morning, and else the one that the owner chose for the video. The way it looks comes from the light, the name and the map.
//
// A new camera: one line with its id in the list that fits. In none of them, it comes last. A few did not show a clear picture, so they wait:
// fog, night or no answer.

// Much sky, and about toward the east: the sun itself can come into the picture.
export const TOWARD_SUNRISE = new Set([
  "live-copacabana",
  "live-hua-hin",
  "live-satta",
  "live-kagoshima",
  "live-sanxiantai",
  "live-duoliang",
  "live-san-francisco",
  "live-canmore",
  "live-duluth",
  "live-split-rock",
  "live-friday-harbor",
  "live-saint-augustine",
  "live-natal",
  "live-danzante-bay",
  "live-balneario-camboriu",
  "live-muizenberg",
  "live-bari-sardo",
  "yellowstone-lake",
  "hochhamm",
  "piz-chavalatsch",
  "merano",
  "gantkofel",
  "rittner-horn",
  "toblach",
  "mals",
  "ritten",
  "gummer",
  "wangenitzsee",
  "leutasch",
  "damuels",
  "grafenberg",
  "vienna-bisamberg",
  "cies-rodas",
  "cies-north",
  "ons",
  "shioyasaki",
  "fuji-asagiri",
  "fuji-hakoarasawa",
  "fuji-fujinomiya",
  "fuji-satta-pass",
  "grand-marais",
  "great-sitkin",
  "kanaga",
  "haleakala",
  "live--Qi7IXhSScA", // Cape Town: Signal Hill and city lights
  "live--Xa2-ymIlBc", // Stellenbosch Municipality: Drakenstein Valley
  "live-5Spmmga0YLU", // Cape Town: Edgemead / Welgelegen
  "live-QBvtu6_LWNk", // East London: Nahoon Beach
  "live-UgsuebB4Ias", // Wilderness: Map of Africa viewpoint
  "live-s7NiMO0Daow", // Cape Town: Table Mountain over the city
  "live-sXWLXNSGX68", // Plettenberg Bay: Wedge beach to Beacon Isle
  "live-v8RhfWqPDl8", // Gonubie: The beach by East London
  "live-9wS_HLXTncc", // Swakopmund: Desert airfield
  "live-LF1KKRQkEio", // Rössing Mountains: East over the Namib Desert
  "live-dSOWER6MtKo", // Rio Grande: City and the sea
  "live-Sg-USo5UUew", // Natal: Praia do Meio / Santos Reis
  "live-rVC9i3Jsfzw", // Natal: Ponta Negra beach
  "live-Q6eZVkUKFxo", // Saint Augustine Beach: Ocean pier and surf
  "live-qFuFV3qrVho", // Mount Washington: The summit tower
  "live-yQG1M1GU_pI", // Wrightsville Beach: Long fishing pier
  "live--yyC3YXJ2vI", // Jaboatão dos Guararapes: Candeias Beach
  "live-tPaw_qhLro0", // Xangri-La: Waves at the beach
  "live-Ly-1wKKtO9E", // Koh Samui: Sea view over Lamai
  "live-NwnRppDlkX8", // Ko Samui: Lamai Beach
  "live-aoVBpEaz_ew", // Koh Samui: Crystal Bay beach
  "live-n8lmPY3dEfA", // Nha Trang: Hon Chong Beach
  "live-xnNXAcftiq8", // Tokyo: Sumida river at Asakusa
  "live-mO9bG9O6sE0", // Okushiri: Nabetsuru Rock
  "live-s--MDmshT3I", // Hakodate: The city between two seas, from Mount Hakodate
  "live-_bOusXFeu84", // Lensk: Pervomayskaya Street
  "live-BP-N9mmX2sg", // Pico Island: Mount Pico and the sea
  "live-kpyEOpLmXUk", // Kallithea: Faliraki Beach
  "live-uz7EnXT_MLw", // Constanța: Mamaia Beach
  "live-jy3fkOBIolk", // Dublin: Ships and Poolbeg Lighthouse
  "live-oxx7MqjhOpw", // Dublin: Ferries and the bay from the port
  "live-HPxjctViDeU", // Ramsgate: Harbor and lighthouse
  "live-RcY-voZpbq0", // Dawlish: Trains along the sea
  "live-yifiJNYlRMI", // Santa Cesarea Terme: Live view
  "live-5wMt69mTcJE", // Gordon's Bay: Bikini Beach and the harbor
]);

// The sky is about a quarter of the picture or more, toward another side or an unknown one.
export const MUCH_SKY = new Set([
  "live-santiaguito",
  "live-ilulissat",
  "live-tromso",
  "live-kilpisjarvi",
  "live-venice",
  "live-etosha",
  "live-namib",
  "live-everest",
  "live-sydney",
  "live-seoul",
  "live-busan",
  "live-mayon",
  "live-taal",
  "live-semeru",
  "live-hong-kong",
  "live-castlepoint",
  "live-napili",
  "live-koh-samui",
  "live-mauna-kea",
  "live-werribee-south",
  "live-matsumoto",
  "live-tokyo",
  "live-fuji",
  "live-nagano",
  "live-rishiri",
  "live-kawayu-onsen",
  "live-narita",
  "live-osaka",
  "live-ainan",
  "live-nagasaki",
  "live-ishigaki",
  "live-hijiori-onsen",
  "live-alishan",
  "live-kaohsiung",
  "live-wanggong",
  "live-green-island",
  "live-yehliu",
  "live-liyu-lake",
  "live-xiju",
  "live-tofino",
  "live-new-york",
  "live-strait-of-georgia",
  "live-saguenay",
  "live-gardiner",
  "live-santa-barbara",
  "live-poipu",
  "live-charlevoix",
  "live-los-cabos",
  "live-fuego",
  "live-upano",
  "live-santiago",
  "live-cartagena",
  "live-puerto-williams",
  "live-gustavia",
  "live-cinnamon-bay",
  "live-anses-d-arlet",
  "live-atacama",
  "live-la-serena",
  "live-rio-negro",
  "live-frederiksted",
  "live-santos",
  "live-manaus",
  "live-guiones",
  "live-djuma",
  "live-mara",
  "live-olifants",
  "live-zambezi",
  "live-jeffreys-bay",
  "live-knysna",
  "live-jerusalem",
  "live-istanbul",
  "live-golyayla",
  "live-geneva",
  "live-lulworth",
  "live-london",
  "live-brunsbuttel",
  "live-paris",
  "live-tallinn",
  "live-pec-pod-snezkou",
  "live-rhine-falls",
  "live-grimentz",
  "live-st-moritz",
  "live-bran",
  "live-etna",
  "live-san-sebastian",
  "live-villapadierna",
  "live-menaggio",
  "live-kythira",
  "live-trieste",
  "live-piediluco",
  "live-gallipoli",
  "live-bol",
  "live-tre-cime",
  "live-saccarello",
  "live-porto-cervo",
  "live-stavanger",
  "live-molde",
  "live-smola",
  "live-hellesylt",
  "live-bodo",
  "live-vindoldalen",
  "live-harstad",
  "live-bjorkliden",
  "live-helsinki",
  "live-thorbjorn",
  "live-akureyri",
  "live-nordfjordeid",
  "live-hjorundfjorden",
  "live-nanortalik",
  "shishaldin",
  "pavlof",
  "spurr",
  "aniakchak",
  "paranal",
  "cerro-tololo",
  "cerro-pachon",
  "warnemunde",
  "hamburg",
  "frankfurt",
  "vall-de-nuria",
  "boi-taull",
  "donana",
  "hohenpeissenberg",
  "konkordia",
  "gleckstein",
  "schlappin",
  "trafoi",
  "weissbrunnferner",
  "san-cassiano",
  "three-peaks",
  "malcesine",
  "eppan",
  "luesen",
  "kiens",
  "taisten",
  "rein",
  "marling",
  "girlan",
  "langtaufers",
  "bardolino",
  "zallinger",
  "meransen",
  "koerbersee",
  "lech",
  "feldkirch",
  "dornbirn",
  "dolomitenhuette",
  "lienz",
  "gargellen",
  "zuger-tal",
  "schroecken",
  "sibratsgfaell",
  "bludenz",
  "virgen",
  "st-veit",
  "st-anton",
  "matrei",
  "trins",
  "kalsertal",
  "st-jakob",
  "seefeld",
  "berliner-huette",
  "vorderaelpele",
  "hard",
  "winklern",
  "flattach",
  "zell-am-see",
  "turracher-see",
  "schwarzenbach",
  "vienna-danube",
  "heiligenblut",
  "lorenzalm",
  "moertschach",
  "pass-thurn",
  "bad-kleinkirchheim",
  "zechneralm",
  "falkert",
  "gnesau",
  "schulterkogel",
  "eibsee",
  "norderney",
  "fellhorn",
  "tegelberg",
  "murnau",
  "oberstdorf",
  "obermaiselstein",
  "husum",
  "darmstadt",
  "fuerstenfeld",
  "kreuzeck",
  "sonthofen",
  "scheibenhaus",
  "oberstaufen",
  "reynisfjall",
  "laugara",
  "baiona",
  "cangas",
  "aguete",
  "coron",
  "corrubedo",
  "muros",
  "camarinas",
  "langosteira",
  "carino",
  "ribadeo",
  "boi-taull-cap-de-vaques",
  "port-aine",
  "espot",
  "niu-de-l-aliga",
  "vallter",
  "montsec",
  "secovlje",
  "kanin",
  "predel",
  "vrsic",
  "krn",
  "tolmin",
  "vogel",
  "ratitovec",
  "pasja-ravan",
  "zelenica",
  "kamnik-alps",
  "krvavec",
  "logarska-dolina",
  "teide",
  "anaga",
  "kanmon-strait",
  "fuji-katafutayama",
  "kilauea-rim",
  "mauna-loa",
  "mauna-loa-summit",
  "raoul-island",
  "whakaari",
  "tongariro",
  "taranaki",
  "tongariro-north",
  "ny-alesund",
  "south-pole",
  "san-andreas-lake",
  "santa-cruz",
  "moraine-park",
  "savannah",
  "little-fork-river",
  "hermann",
  "medora",
  "platte-river",
  "truckee-river",
  "poughkeepsie",
  "muskingum-river",
  "illinois-river",
  "detroit-lake",
  "medina-lake",
  "chippewa-river",
  "devil-s-lake",
  "white-mountains",
  "black-warrior-river",
  "jalama",
  "lac-laflamme",
  "norrie-point",
  "valles-caldera",
  "mount-cleveland",
  "mount-cleveland-2",
  "iliamna",
  "black-butte",
  "kilauea-2",
  "longs-peak",
  "fall-river-pass",
  "boston",
  "boston-light",
  "isle-royale",
  "black-canyon",
  "lake-powell",
  "parainen-prostvik",
  "kotka-kotkansaari",
  "mantyharju-vihantasalmi",
  "savonlinna-kyronsalmi",
  "savonlinna-laitaatsalmi",
  "sulkava-sulkava-vekaransalmi",
  "ruovesi-visuvesi",
  "toivakka-vestonmaki",
  "oulu-lauttaranta",
  "kuusamo-ruka",
  "kemijarvi-joutsijarvi",
  "muonio",
  "enontekio-ropinsalmi",
  "enontekio-saarikoski",
  "enontekio-kilpisjarvi",
  "inari-saariselka-kaunispaa",
  "inari-hirvaspaa",
  "utsjoki-kaamasmukka",
  "utsjoki-nuvvus",
  "meakandake",
  "fuji",
  "izu-oshima",
  "miyakejima",
  "hachijojima",
  "aso",
  "unzen",
  "takachiho",
  "sakurajima",
  "satsuma-iojima",
  "kuchinoerabu",
  "live-WOlAA2qIEzg", // El Gouna: Kite beach
  "live-4Zu64CmAjMo", // Cape Town: Sea Point
  "live-4pIX1LDow44", // Cape Town: Milnerton beach and Table Mountain
  "live-6chFyeLJUFY", // Greyton: Village from Galgeberg
  "live-8IY6fH1LahM", // Cape Town: Table Mountain from the city
  "live-8xvFxAPpEtc", // Cape Town: Bo-Kaap
  "live-FeTpAXMp_pQ", // Hout Bay: Beach and mountains
  "live-SPj9QbsACo4", // Knysna: Knysna River
  "live-UnuIU6uf00U", // Cape Town: Paarden Eiland and Table Mountain
  "live-Y5aZRUdnbpM", // Strand: Bodyboarders in False Bay
  "live-mxEholKv57A", // Langebaan: Langebaan Beach
  "live-vOLCjL4kv-w", // Bloubergstrand: Beach and Table Mountain
  "live-Dgm3RMVy-OY", // Swakopmund: The Mole beach
  "live-E-qU-7dNeLY", // Swakopmund: Swakopmund Airport
  "live-oxqGeUz-o-A", // Swakopmund: Jetty Bridge
  "live-tIkzqrljpB4", // Kabbe North: Zambezi River
  "live-tmBAEL9s_Ro", // Rössing Mountains: West over the Namib Desert
  "live-VNCO2Gbpu80", // Fairbanks: University of Alaska – Fairbanks campus
  "live-Z9OskLiTYMs", // Buenos Aires: Plaza de la República
  "live-FKu3uOfk3qY", // Ushuaia: City and mountains
  "live-Mnj84qrUbXc", // Galveston: Cruise ships at the port
  "live-WLyUCY2lh0M", // Starbase: Launch tower by the sea
  "live-thzzLfgdgSQ", // Creston: Historic depot and trains
  "live-viULePW19AE", // Nashville: Downtown Nashville
  "live-irZN3wtk2tY", // San Jose: View over the city
  "live-azr-_DtCHl4", // Granby: Granby train station
  "live-G-tlKF32_p4", // South Haven: Red lighthouse on Lake Michigan
  "live-oDDBvHSIBcA", // Mackinaw City: Ships under Mackinac Bridge
  "live-N4a_PJIiDP0", // Fort McMurray: Athabasca River Bridge
  "live-OX2_9nDKZ74", // Natal: Cidade Alta
  "live-qbAC7ob7t-8", // Providenciales: Leeward channel and mangroves
  "live-2GdRAtnqAWY", // Volcán de Fuego: Erupting volcano above the clouds
  "live-slgJZXVK8mg", // Alotenango: Volcan de Fuego erupting
  "live-baWRGSBBWhw", // Northumberland Strait: Confederation Bridge
  "live-S2YHshIN0F8", // San Luis Obispo: Train station
  "live-fVa6-zCBR7A", // Monterey: Waves on the rocks of the bay
  "live-S2EdzALBofQ", // San Nicolas de los Ranchos: Popocatepetl from the east
  "live-ykmhNHI6EiM", // Saint John: Kennebecasis River
  "live-1jiuJY7McAU", // Mount Washington: Cog Railway
  "live-5-ClAzUV2UA", // Woods Hole: Woods Hole ferry terminal
  "live-M7n9cyLo9aQ", // Shelter Island: South Ferry landing
  "live-PD9-QyHwK9Q", // Mount Washington: Northern peaks from the summit
  "live-Y5ypYTZs-7o", // Key West: Boats in the old harbor
  "live-bdjXsDufCQY", // Tisbury: Vineyard Haven ferry terminal
  "live-bt-MB6GF7e8", // North Conway: Valley from Cranmore Mountain
  "live-jJNYgv-jQfw", // Mount Washington: Clouds west of the summit
  "live-m1R-LmvVt30", // Miami: Cruise ships at the port
  "live-oSVroy5lN30", // Bridgeport: Tennessee River Bridge
  "live-q2Dxx5704fQ", // Miami: International airport
  "live-87ZUuR9E3-s", // Kulusuk: The airport
  "live-K1hOwBEISCY", // Nuuk: Airport, view south
  "live-VoH-wusuaKw", // Ilulissat: Airport, view south
  "live-YHFVKPueOfs", // Narsarsuaq: Narsarsuaq Airport
  "live-Z80BrlmJ_2o", // Nuuk: Airport, view north
  "live-Zn99eBjDePI", // Narsarsuaq: Airport and hills
  "live-hMAlY8M7CnM", // Kangerlussuaq: Kangerlussuaq Airport
  "live-vg0ghcqybCA", // Qaqortoq: New airport and hills
  "live-h8-J3JGU7g4", // Kingman: Train station
  "live-mmoAPg2l6lE", // Vitória de Santo Antão: City center / Bela Vista
  "live-opvT9Rq9mM4", // Jaboatão dos Guararapes: Avenida Bernardo Vieira de Melo
  "live-5jPpMkg5daM", // Valparaiso: City hills and harbor
  "live-C6x5KQnE3Nc", // San Antonio: Port cranes and Pacific
  "live-geIqGgZp3xg", // Itajaí: Port of Itajaí
  "live-3PQNnVqrJEw", // Saint-Jean: Planes at the short runway
  "live-KbwfQEe6ccM", // Port aux Basques: Ferry Terminal
  "live-ZdOUgaalpv8", // Port aux Basques: Ferry trailers and harbor
  "live-cj60HVm9bpM", // St. John's: Downtown St. John's
  "live-DhkGXCgqWjg", // Vancouver: Harbor and Canada Place
  "live-InQNpZU_6kY", // Almaty: Peaks of the Tian Shan
  "live-3N3ZwIB_X4Y", // Koh Samui: South end of Crystal Bay
  "live-CSp55hSd_6A", // Koh Samui: Bophut beach at Fisherman's Village
  "live-GNoIvcevusg", // Wichit: Panwa Beach
  "live-VQingzSE56U", // Ko Samui: Beach club with a bear, Lamai Beach
  "live-X1B0QcDsCGM", // Ko Samui: Bang Rak Beach
  "live-XXj0TJG0sKE", // Ko Samui: Taling Ngam Beach
  "live-yaamdCHtE9g", // Pattaya: Pattaya Bay
  "live-gtSsnmLXJV4", // Ko Tao: Mae Haad Bay, Nang Yuan Island
  "live-kTIrhoR48wk", // Hanoi: Vinh Tuy Bridge and the Red River
  "live-GQRnp3GLx1U", // Bishkek: Ala-Too Square
  "live-0R5zvMGtx58", // Dubai: Building site, Dubai Islands
  "live-sR_DMLyX6cE", // Dubai: Villa del GAVI construction site
  "live-GOnFwdeNxGI", // Hong Kong: East Kowloon and Victoria Harbour
  "live-OtreHvXgAoA", // Hong Kong: Boats at Causeway Bay
  "live-Z8NTLkEFZjg", // Hong Kong: Tsim Sha Tsui waterfront
  "live-tn07-5zWlug", // Hong Kong: City and harbor from Victoria Peak
  "live-3nAgms-Xtms", // Semeru: Erupting volcano close up
  "live-DwMEl1sSQdA", // Semeru: Volcano from the southeast
  "live-EyjE15NkVbU", // Merapi: Volcano from the south
  "live-mSsEn7X_hgQ", // Merapi: The volcano all around you
  "live-q63lbqCzliQ", // Mount Merapi: Volcano from the southwest
  "live-yOovd4U8f8c", // Cisarua: Jalan Raya Puncak
  "live-3CGGTwSf9Q4", // Jerusalem: Temple Mount and old city
  "live-SScdVCuSmPE", // Hula Valley: Lake with water birds
  "live-fcbaCxpUs9Y", // Ashdod: Yud Alef Beach
  "live-NUN4Pgi0j9E", // Annapurna Base Camp: Machapuchare in the Himalaya
  "live-rQsEcXXdJRo", // Jomsom: Mountain town below the Nilgiri peaks
  "live-sQiU5O3ligw", // Khumjung: Kongde Ri from Hotel Everest View
  "live-MOG-90Nwbqk", // Kagbeni: Village on the way to Upper Mustang
  "live-RObfJZTh8l4", // Puchong: View over Bandar Puteri
  "live-L1duJDAqbJY", // Bukit Jimbaran: Wide view over south Bali
  "live-yOz9ajIAIrc", // Jimbaran: Beach and hotel garden
  "live-LjhN6FZWqi0", // Kanlaon: Volcano on Negros Island
  "live-OKYLBSsakF4", // Panglao: Solea beach boats
  "live-C3hW1VrwmNc", // Seoul: Seoul Station Square
  "live-jGK19cpq4M0", // Singapore: Towers of the business district
  "live-rQ3VvxadJeo", // Singapore: Downtown towers
  "live-uDdGLd5ML8s", // Singapore: Skyline and coast
  "live-J80voBYNOcM", // Taoyuan: Airport runways
  "live-Jpg_V7f7rW8", // Jinshan: Surf at Jhongjiao Bay
  "live-Z4x4aQsmT2M", // Su'ao Township: Nanfang'ao First Fishing Port
  "live-y3_x8el5ZJY", // Taoyuan: Planes on the south runway of the airport
  "live-7uoyrER_QB4", // Gudauri: Kudebi ski lift
  "live-0ytmbJ6mn70", // Tokyo: Haneda Airport, third view
  "live-1NRUjmE6WwU", // Chichijima: Futami Port, Ogasawara Islands
  "live-3nsYPW9PtDY", // Obihiro: Tokachi-Obihiro Airport
  "live-4bus7bosciE", // Kushiro: Nusamai Bridge
  "live-6bQyyhNOzY0", // Kaminokuni: Roundabout and fountain
  "live-9XLqmi30qfs", // Tōno: Old water mill in Yamaguchi
  "live-ALd8-N9raFw", // Akkeshi: Shinei
  "live-Bjwqs3XDkx4", // Tokoro: Hokkaido Road 7
  "live-C3yW6ecbclA", // Morozaki: Morozaki Ferry Port
  "live-CzgSFUAbE9s", // Fukuoka: Fukuoka Airport
  "live-E7wTZ6vmkFI", // Hamanaka: MG Road
  "live-4UvtQzJveR8", // Yokohama: National Route 1
  "live-KxkYUmWqWBs", // Mombetsu: National Route 238
  "live-Lvlm2e83hqM", // Rishiri: Cape Peshi shore
  "live-M9tb1eYl1TI", // Izumisano: Kansai International Airport
  "live-NsFHt76uwh8", // Tokyo: The temple Senso-ji in Asakusa
  "live-O4Lr6EdXZqY", // Otaru: Otaru Port Marina
  "live-OuCbntsMsWY", // Narita: Narita Airport runway A
  "live-QCjlVmoCazI", // Kaminokuni: National Route 228
  "live-RQ5h8JqpApQ", // Tōno: Aragami Shrine
  "live-Us2wdYlKZlI", // Toyako: Lake Toya from hotel roof
  "live-XHnrgK4sEDE", // Hanamaki: Iwate Hanamaki Airport
  "live-YCtAXDnsyYY", // Hakone: Cruise ship on Lake Ashi
  "live-_o2Ejpmets8", // Tokyo: Haneda Airport runways
  "live-ag_nRE1jbXk", // Rishiri: Mount Rishiri from Motodomari
  "live-bAWueJBFcT0", // Rishiri: Maehama coast and Mount Rishiri
  "live-cJd9IIu2vio", // Nagoya: Nagoya Station
  "live-cyMiFfmOaMg", // Tokyo: Tokyo Station
  "live-eUpllpukDn4", // Hamanaka: Kiritappu
  "live-enBReBFAk7U", // Rishiri: Otatomari pond
  "live-fnDjfEVAGjo", // Futominachi: Route 112
  "live-gJkI89hErsI", // Niikappu: Young race horses on a farm
  "live-hKQVYhxzmg4", // Kisakatamachi: National Route 7
  "live-hfs857Tsfcg", // Obihiro: Tokachi Bridge
  "live-iBwjkDhl9ys", // Rishiri: Cape Peshi from ferry terminal
  "live-jkX3VvIN0ZU", // Sapporo: Mount Moiwa
  "live-kuov5Bd0aYE", // Mikurajima: Mikurajima port in the waves
  "live-oXrkEbPaj2o", // Sakata: Port of Sakata
  "live-ou5lNU_df9k", // Yonago: Yonago Waterbird Sanctuary
  "live-qwKh-LOkomQ", // Itami: Osaka Itami Airport runway
  "live-rohRIUyUQHU", // Niseko: The slopes of Grand Hirafu
  "live-trSGa-eTSrk", // Lake Towada: The pier of the marina
  "live-uytinzUPXeE", // Toyoura region: Live view
  "live-QA7K5g895RM", // Lensk: River port on the Lena
  "live-UlDExlRPXYo", // Lensk: The Lena river
  "live-egH53I0LdAs", // Tsaghkadzor: Ski slope at the ropeway
  "live-AAlo3eCPVbk", // Lanzarote Airport: Planes landing by the ocean
  "live-EUkmKa47U7I", // Puerto del Carmen: Beach and the Atlantic
  "live-HYAfFvdRvdA", // Las Palmas: Port and seaside avenue
  "live-JgdRpYxwt4s", // San Bartolome: Lanzarote from Montana Mina
  "live-NhF3kDRT3_g", // Playa Blanca: Marina Rubicón
  "live-U2hp0tRcOUU", // Arrecife: Cruise ships at the dock
  "live-UyijnDisC8o", // Playa Blanca: Marina Rubicon
  "live-oT7SngrdgGE", // Fuerteventura Airport: Planes by the ocean
  "live-yrx0fvj-4QI", // Tenerife North Airport: Planes on the runway
  "live-QZeuP3PjPDw", // Funchal: The harbor of Madeira
  "live-2EsyjYsM7R8", // Adelaide: Airport taxiway
  "live-H3W5vZbp0Yc", // Adelaide: Adelaide Airport
  "live-5WzcH5C6Xx8", // Ben Lomond: Toboggan slope and village
  "live-727ZX-K0idc", // Ben Lomond: Bills ski slope
  "live-91efYe_2tUY", // Ben Lomond: Fannies T-bar slope
  "live-B71JeiWjnHU", // Mount Buller: Bourke Street
  "live-QcVwHZ62XUI", // Mount Buller: Summit slopes
  "live-YTswOT7V-M4", // Mount Buller: Shakey Knees ski run
  "live-cc-CwLyLnDg", // Mount Buller: Standard ski run
  "live-l_8DrACHpwY", // Melbourne: Southbank towers and the bay
  "live-n7PAMWMMC2o", // Mount Martha: Mount Martha Beach South
  "live-dypAtzvl24s", // Newcastle: Newcastle Harbour
  "live-e2KcvL0E-2Y", // Perisher: Snow stake in the trees
  "live-yr09mo1sbq0", // Snowy Monaro Regional Council: Perisher Ski Resort – Blue Cow
  "live-_pGIJmXxAHk", // Hoek van Holland: Ships on Nieuwe Waterweg
  "live-nFozEhYTEMo", // Rotterdam: Erasmus Bridge and the Maas
  "live-vnGuW9kuJv4", // Breda: Breda International Airport
  "live-CcnlJI_UXyM", // Arillas: Arillas Beach
  "live-7AWAGFNept8", // Kiel: Holtenau locks, Kiel Canal
  "live-GF1DYvxDq44", // Hamburg: Ships on the Elbe
  "live-Iu7iJMTcsoI", // Friedrichshafen: Friedrichshafen Airport – Zeppelin NT area
  "live-dAHJivjQHlU", // Rostock: Warnemünde Cruise Center
  "live-sFCKinW4SZs", // Luhe: Ferry and Elbe ships
  "live-voexm7WL60o", // Balje: Elbe River Estuary
  "live-TTrzSdVej30", // Oudenaarde: Market square and town hall
  "live-HmBsPGMdxwY", // Brașov: Piața Sfatului
  "live-RjH0oyqIjJQ", // Brașov County: Cabana Postavarul
  "live-WC3CkcTYCYY", // Cluj-Napoca: Piața Unirii
  "live-nsEFNYps670", // Eforie Nord: Lake Techirghiol and beaches
  "live-nyrqDkiOyRw", // Pitesti: Lake on the Arges
  "live-K_ye7QHXosQ", // Dublin: Cranes on the River Liffey
  "live-vsJBqHwnK9w", // Kalajoki: Kalajoki Finland
  "live-wD-R4SkHa9I", // Iisalmi: City centre
  "live-wPAHkHRo6xU", // Kokkola: Torikatu
  "live-6EUXe2Wn01A", // Istanbul: Istanbul Airport runways
  "live-CMJ1IMH2IAU", // Gölyayla: Bend in the mountain road
  "live-DJYm2asvJm4", // Gölyayla: The village and its valley
  "live-DzYwq5UX70A", // Gölyayla: Yanmislik hill and peaks
  "live-UvJBw-1MxIU", // Erbaa: Pinarbeyli village street
  "live-XAJNa66cYEg", // Okçu: Village mosque and road
  "live-Zx3wb29rb78", // Gölyayla: Valley below the village
  "live-0HjEt-0nLII", // Sao Torpes: Beach and waves
  "live-4Na__R9kWV0", // Dawlish Warren: Railway and beach
  "live-HC6j0BlYZVo", // Isle of Lewis: Dalmore Beach
  "live-RVssQaFXeNI", // Portsmouth: Portsmouth Harbour
  "live-TclYzYP42Vw", // East Cowes: Ferries on the Medina
  "live-TuLMVhuSXCg", // Bournemouth: Boscombe beach and pier
  "live-VjmeEdvxyPM", // Dawlish: Sea wall railway
  "live-Z3RKiK1laIY", // Netley: Ships on Southampton Water
  "live-ZrcscmsH9Io", // London: Planes at City Airport
  "live-hRw1_JQMQoE", // Palma de Mallorca: Port with cruise ships
  "live-mFOFyCzV8wM", // Moscow: Novokosinskaya Street
  "live-_h_ICRmlXgg", // Florø: Måløy
  "live-qnxM8ciM3W8", // Hammerfest: Arctic harbor
  "live-wHWL7lDnChY", // Le Havre: Harbor entrance by the museum
  "live-Deo_lcwn8lk", // Prague: Airport runway
  "live-tmlE1ct0cYk", // Prague: Main railway station
  "live-0e0IEbrBV8c", // Floresta: Village and Mount Etna
  "live-5nHpuK5OrhY", // Sicily: Messina
  "live-9vRud48NDBE", // Terranova di Pollino: Live view
  "live-ASqGNET31VY", // Venice: San Marco Basin, promenade
  "live-K8PVMP98cLs", // Castelluccio Superiore: Hill village at the Pollino
  "live-NJ5hYg9Ii2I", // Lampedusa: Porto Nuovo
  "live-WUphkO4YveU", // Venice: Grand Canal near Rialto
  "live-WmCMwRROkCk", // Trento: Piazza del Duomo
  "live-d6IstgeKiiU", // Siena: Piazza del Campo
  "live-jU34ees6Tco", // Gallipoli: Seafront Lungomare Galilei
  "live-lnEvqkCY06k", // Floresta: Via Giuseppe Garibaldi
  "live-r8N6IsoIkTk", // Venice: Grand Canal near the Scalzi
  "live-r8RPRnYjBn0", // Nicolosi municipality: Via Antonino Nicoloso
  "live-yRtQgF9KrCk", // Linguaglossa municipality: La Capannetta parking area
  "live-8F_Q634VyXY", // Sarajevo: Obala Kulina Bana
  "live-9vT9jWnDN5k", // Sarajevo: Ali Pasha Mosque and crossroads
  "live--3sDqamxEj4", // Bitola: Kopanki ski slope, Baba Mountain
  "live-HQfwjpk3oZU", // Nizepole: Ski slope below Baba Mountain
  "live-JELU5_c5Pao", // Krusevo: Stanic ski slope
  "live-fb2jGOsCOGw", // Sopište municipality: Krstovar
  "live-Dnw_l8f9rUc", // Arvidsjaur: Storgatan
  "live-XhwfTs5_-TE", // Vilhelmina: The town in Lapland
  "live-u0erpU3aLi8", // Ulyanovsk: Goncharov Street
  "live-wVtzYZkjQS8", // Auckland: Viaduct Harbour and Harbour Bridge
  "live-IpSJseaNMOI", // Hanga Roa: Waves on Easter Island
  "live-Ai4EBC3GL2c", // Lahaina: Ocean with whales and islands
  "live-aLfjkgb2yYA", // Gölyayla: Peaks from Halko hill
  "live-XeKgA4CXDpA", // Gölyayla: The high pasture from Kapar hill
  "live-NLXsj1YLwMc", // Gölyayla: A stream on the high pasture
  "live-mXD-vMOz1bY", // Gölyayla: Peaks above the high pasture
  "live-nmDasUav8C4", // Gölyayla: The high pasture from Taşköprü
  "live-9uHvdWTDxj0", // Gölyayla: Samri valley from Şako hill
  "live-OR5yNMVJuRs", // Gölyayla: Down the valley from Çen
  "live-G1R5wTBpQ24", // Meşeköy: Gölyayla across a wooded valley
  "live-Us5g7Jpz70A", // Erbaa: The town and its plain from Seyrantepe hill
  "live-H_EvFpqnbPo", // Gordon's Bay: The bay from Harbour Island
  "live-ZoTc5tNCFKo", // Singapore: Ships at Tanjong Pagar
  "live-WMx2m-O6eug", // Mount Buller: Ski slopes and mountain bikes
  "live-LQ_Cv4aFuq8", // Niseko: Skiers on a slope of Hirafu
  "live-0zEQmoW6x8E", // Niseko: The side of Hirafu that looks at Mount Yotei
  "live-NHWYF3BfBkA", // Grindavík: Volcanoes of the Reykjanes peninsula
  "live-MXabd7Nac7E", // Otofuke: The swan bridge over the Tokachi River
  "live-3ehpui5yphE", // Sjenica: A street in the town
  "live-DWdptTYerA8", // Yonezawa: The town and its mountains
  "live-CNIT7lJ36x8", // Higashine: Planes at Yamagata Airport
  "live-pcA1VW0n7JU", // Aomori: Planes at the airport
  "live-mKr1AWBOY3U", // Transalpina: Ski lifts at 2,000 meters
  "live-pO2zFFeqiMo", // Mascali: Mount Etna from the east
  "live-exshoGpNXZk", // Reykjavík: The northern sky
  "live-kmumow4uBJU", // Kirov: The city
  "live-BUDHEe4zrKg", // Hakodate: The station and the bay
  "live-5_dKPCeoFDY", // Fairbanks: The northern sky
]);

// The ground, a feeder, a reef, a zoo, a wall or a street, with little or no sky. The sunrise tour never goes there.
export const LITTLE_SKY = new Set([
  "live-kilauea",
  "live-monterey",
  "live-taiaroa-head",
  "live-kona-reef",
  "live-oamaru",
  "live-kawazu",
  "live-echizen",
  "live-chichijima",
  "live-miami",
  "live-lower-keys",
  "live-galveston",
  "live-waikiki",
  "live-fallingwater",
  "live-huntington-beach",
  "live-yanahuara",
  "live-caracol",
  "live-kalahari",
  "live-pretoria",
  "live-eilat",
  "live-jutland",
  "live-tamasi",
  "live-segovia",
  "live-donana",
  "live-andujar",
  "live-sandoya",
  "black-diamond-pool",
  "vermilion-cliffs",
  "gscheidegg",
  "la-molina",
  "santa-cristina",
  "kals",
  "shionomisaki",
  "iwami-osakihana",
  "kilauea",
  "bright-angel-creek",
  "lees-ferry",
  "happy-isles",
  "sunset-state-beach",
  "baker-gulch",
  "kremmling",
  "little-falls",
  "sprague-river",
  "mexican-hat",
  "castle-valley",
  "bonanza-creek",
  "jackson-forest",
  "lac-clair",
  "sagehen-creek",
  "snodgrass-mountain",
  "wind-river",
  "jamsa-himos",
  "kuhmo-tervasalmi",
  "rovaniemi-napapiiri",
  "kolari-yllas-maisematie",
  "jigokudani",
  "live-WNyViZ94lwk", // George: Montagu golf course, 18th green
  "live-_aXzSpsX7cg", // George: Fancourt Golf Course
  "live-bVtf0Qcc_gY", // Natures Valley: Beach and lagoon
  "live-n0y1ZOwrDQI", // Kambaku: Giraffes and antelopes by the lodge
  "live-utXiwng9eWU", // Windhoek: Snyman Circle
  "live-28gIJK_nRw4", // North Pole: Bird feeder
  "live-hWbt2eVCEe8", // Anchorage: The polar bears of the Alaska Zoo
  "live-olaw1Wkpf44", // San Carlos de Bariloche: Mitre street
  "live-BZCkK1pRO3k", // Tolhuin: Town square
  "live-atmpKtcao_M", // Bogotá: Carrera 8
  "live-2uxnWJSZajo", // Prescott: Trains by the river
  "live-4DkMy1__nV4", // Cowan: Cumberland Street level crossing
  "live-9p9DJT-jwF0", // Brainerd: Wildlife on the Mississippi River
  "live-Ff3q24jAnuM", // North Platte: Bailey Yard
  "live-drPwNidc28w", // Marshall: Marshall train station
  "live-T9ERiyU-q-I", // Playa Hermosa: Pacific beach with palms
  "live-hbmeqWdDLjk", // Gallup: Train station
  "live-SrL74LPoXF8", // Port Huron: Saint Clair River
  "live-2a4risky7Nk", // Riachuelo: Santuário São Francisco de Assis
  "live-b2TVbZ4jZBc", // Natal: Prudente de Moraes crossing
  "live-cywklPAQhIY", // Parnamirim: Avenida Maria Lacerda Montenegro
  "live-vHVhPGzGnds", // Natal: Avenida Senador Salgado Filho
  "live-y-tO6tCLAnw", // Natal: Mario Negocio avenue
  "live-c3KfiiBTIvA", // Mindo: Hummingbirds in the cloud forest
  "live-Qy7mqxklEhs", // Seymour: Trains in the old town
  "live-QU_zebOq1K0", // Huaraz: Main square in the Andes
  "live-Gq1kM9PqNg4", // South Lake Tahoe: Airport runway and mountains
  "live-Inq-RVJLb_o", // Tehachapi: Green Street level crossing
  "live-NdW8Mh0lmOo", // Leavenworth: Bavarian town square
  "live-NqOmHpwMUxs", // Seattle: The sea otters of the aquarium
  "live-VNa9LZjlas8", // Kelso: Riverside train station
  "live-pXe8MpU7uzk", // Simi Valley: Hummingbirds at the feeders
  "live-6hFMvsmbZfk", // Fredericton: Officers' Square
  "live-MgxReZ71_Gw", // Fredericton: Westmorland Street Bridge
  "live-njXokm9yZKA", // Fredericton: City Hall square
  "live-x6J4W39rLCE", // Fredericton: Road along Saint John River
  "live-1Uwn9KAHT0E", // Deerfield Beach: Fish under the pier
  "live-EKyk-hS9Pd4", // Mount Washington: Steam cog railway
  "live-XLP41GH-amE", // Coös County: Mount Washington Observatory
  "live-a_WjWhIsVVU", // Martha's Vineyard: Island Alpaca Company farm
  "live-f-iNvCTTZo0", // Miami: Metrorail Transfer Station
  "live-lOU7-4_0Isw", // New York City: Times Square and Broadway
  "live-lcVm-Izrpa0", // Key West: Duval Street
  "live-gFhxKE56f8Q", // Buíque: Garden of an inn in the Catimbau valley
  "live-u_4fVFUYx_8", // Afogados da Ingazeira: Rua Quinze de Novembro
  "live-zLJQAeaTN2A", // Vina del Mar: Peru Avenue and waves
  "live-CoKlkgYU6EI", // Sosúa: Calle Juan Pablo Duarte
  "live--_uEfzBI4Dk", // Engenheiro Schmitt: Freight trains
  "live-7jHKMfq8WZM", // Pinheiral: Freight trains
  "live-LOk0mB-dfaE", // São Paulo: Railway in Barra Funda
  "live-Mco7_bdzkhE", // Japeri: Trains at Japeri
  "live-kPxNFbBQwBU", // Vieira Cortez: Freight trains
  "live-ln1GGsKfm5o", // Algonquin Park: Wild birds at a feeder
  "live-9mg9PoFEX2U", // Vancouver: The sea otters of the aquarium
  "live-mcljLhPVL-o", // Baku: Jeyhun Salimov Street
  "live-OdY-pbgl1Mk", // Koh Samui: Street at Soi Green Mango
  "live-Q71sLS8h9a4", // Bangkok: Sukhumvit Soi 19 crossroads
  "live-UemFRPrl1hk", // Bangkok: Sukhumvit Soi 11 street life
  "live-YTxRAVKxFIM", // Koh Samui: Lamai night street
  "live-_nvG0c9keWI", // Patong: Sainamyen Road
  "live-a_bUVExv_Cg", // Bangkok: Petchaburi Road
  "live-foCW5DciEEA", // Ko Samui: Beach club, Lamai Beach
  "live-lB7qoou_-hc", // Ko Samui: Bang Po Beach
  "live-t77x5KmPD4A", // Koh Chang: Rural Road
  "live-uEkJjuAjWa0", // Patong: Nanai Road
  "live-yiuvnpY7ncQ", // Bangkok: Chao Phraya River
  "live-SSe7tXCDtMQ", // Dubai: Tower building site, Jumeirah Village
  "live-8e0Rnxtxwqg", // Nablus: Streets and roundabout
  "live-BwDLEqWguIY", // Da Nang: Street behind Hospital C
  "live-x8tUUv-NGXs", // Da Nang: Building site at the hospital
  "live-7dtqAEs32zA", // Bogor: Baranangsiang crossroads
  "live-954YFoy7oQQ", // Cisarua: Gunung Mas tea hills road
  "live-Lw8fjG2yk78", // Pandansari: Jalan Labuan-Cianjur
  "live-N-wP_uSjWmE", // Cisarua: Jalan Raya Puncak-Gadog
  "live-rtUHIUxEBHs", // Parungkuda: Jalan Raya Sukaraja-Sukabumi
  "live-uqjF20DAaTs", // Tel Aviv: Wild fruit bats that sleep at the university
  "live-vUZvvrJe9L0", // Hula Valley: Pelicans on the wetland
  "live-zp6LNSoq000", // Jerusalem: Archaeological park at Temple Mount
  "live-PVvIVCkmQDY", // Kathmandu: Rudramati Marg
  "live-ZVI8EwuyHD4", // Manang: Mountains of the snow leopard
  "live-zxpW-wcIriU", // Manang: Heat camera for snow leopards
  "live-AzRtUkeB_gY", // Aburaj: Tower of Peace
  "live-Ng-dKYVApPA", // Kuala Lumpur: Camels at Zoo Negara
  "live-PzRnZgIHK0M", // Kuala Lumpur: Sun bear garden, Zoo Negara
  "live-gYPQ0NqIZCI", // Kuala Lumpur: The black panther of Zoo Negara
  "live-At1CR6samOY", // Davao City: Rosemary Street
  "live-OdHxiOOveNw", // Panglao: Circumferential Road
  "live-SLQmK8E03e0", // Davao City: Sixth Avenue in Agdao
  "live-dkkbDHs8aRA", // Panglao: Alona beach road
  "live-ij9JOVJ6y_4", // Davao City: Tricycles on an Agdao street
  "live-u5btAM-vIts", // Panglao: Alona beach crossroads
  "live-vdk-E28bhD8", // Davao City: Street at Agdao market
  "live-y4Wlv2z52Hg", // Davao City: Street at the barangay hall
  "live-IsJTAdC3-Jw", // Mecca: Great Mosque and Kaaba
  "live-SxzLPHGBkIc", // Woodlands Avenue: Live view
  "live-B6eki-0-w0g", // Fenqihu: Forest railway in the mountains
  "live-cKOVVyaWh30", // Kaohsiung: Shoushan Zoo meerkats
  "live--0zttkXFWvE", // Rustavi: Shota Rustaveli Square
  "live-E22Y2NWbtGU", // Rustavi: Megobroba Avenue
  "live-vBVWcSjPAZM", // Gudauri: Soliko lift, mountain terrace
  "live-3MM0yX3QPX4", // Fukushima: Shinobu-dori
  "live-ABJKHT5ZrF4", // Kyoto: Kyoto Station bus terminal
  "live-GLQhbRGv5qU", // Tokyo: Omoide Yokocho
  "live-LifDgfffBSQ", // Kobe: Nankinmachi Chinatown square
  "live-OKIcsZAj4cg", // Sapporo: Streetcars on Minami 1-jo
  "live-OYMhRUP1AT4", // Iwamizawa: Rose garden
  "live-R-RC_yAyjJc", // Sapporo: Crossroads near Odori Park
  "live-RlU6BRXBP9c", // Fuefuki: Chuo Line trains
  "live-SCn_OtGq8pQ", // Gojome: Asaichi Street
  "live-SzIvHPoVMwQ", // Akkeshi: Tokotan Fishing Port
  "live-TPIzbMwlrOI", // Sapporo: Nishi 8-chome-dōri
  "live-UQJ2AMY72ek", // Zushi: Close waves at Zushi
  "live-XX3C94YMVTo", // Iwamizawa: Minami-Tonebetsu river path
  "live-XZb4Zy0DmRQ", // Tobetsu: Shirakaba Park by the station
  "live-bH-zSqhkF8A", // Hahajima: Oki port
  "live-caahuMvVxsw", // Kusatsu: Yubatake
  "live-dfVK7ld38Ys", // Tokyo: Shibuya crossing
  "live-fVK3YUfUKuo", // Gojome: Morning market street
  "live-gKUzyD2SAU4", // Iwamizawa: Kitamura-Akagawa
  "live-lsxYH2XQQCg", // Awaji Island: Wild monkeys
  "live-nvtohNsjbY4", // Obihiro: Obihiro Station
  "live-sSt19_O8Xyg", // Aomori: Aomori Station bus terminal
  "live-yCIx_2o7mjs", // Tokyo: Oku Station
  "live-yETDDgrE2E4", // Fukuoka: Hakata Station square
  "live-0fbaX1sbZ9E", // Lensk: Lena river from the embankment
  "live-VG0ZLw1Bx3Y", // Lensk: View over the town
  "live-N7Qr7B43jig", // Solikamsk: Severnaya Street
  "live-_6thFzLFy2E", // Perm: Stolbovaya Street
  "live-FdNYk69hj2s", // Tsaghkadzor: Upper ski slope
  "live-VR_kwFbDHZY", // Nonsuch Island: Petrels at their burrows
  "live-Ea48y09PuNc", // Playa del Ingles: Yumbo Center
  "live-SpE5lieibJk", // Playa del Ingles: Yumbo mini golf
  "live-_gIf6CYeDG8", // Port Lincoln: Port Lincoln Marina
  "live-xW1YcHVp7Ko", // Port Lincoln: Osprey nest over the water
  "live-7Lu9rWg7ngI", // Melbourne: South Yarra train station
  "live-gEbrHdFRgpQ", // Melbourne: City Road
  "live-pVAB3mAQz1E", // Melbourne: Sunshine Station Car Park 3
  "live-8Npf0mKnN-Y", // Perth: Birds at the water of Leederville
  "live-0imghdHjEks", // Nijmegen: Nijmegen railway station
  "live-FHJH2yMe6Hw", // Amsterdam: Amsterdam Centraal station
  "live-N7yP1VSKK74", // Landgraaf: Snow in a ski hall
  "live-aXAsMcmtJTc", // Lauwersoog: Seals that get well again
  "live-kugkhiPZtBc", // Zandvoort: Trains at the beach station
  "live-pkhlm60zWyg", // Rotterdam: Markthal and Cube Houses
  "live-30LblSZfKV8", // Alonissos: Patitiri harbor
  "live-PLFQoOXjjmI", // Patitiri: Port of Alonissos
  "live-Zksbxgm6VHA", // Thasos: Port of Thasos
  "live-jcJDnxc3ADk", // Tinos: Port of Tinos
  "live-sE2H7IIoNPs", // Poros: The harbor of the island
  "live-FoNglL6eS6Y", // Sjenica: Milorad Jovanović Street
  "live-NfQ0aDgnqIE", // Belgrade: Terazije
  "live-0MlyBggb_Vo", // Freilassing: Freilassing train station
  "live-t1qcsB4W1Go", // Ratingen: Market square and fountain
  "live-87D-GzRNOq4", // Sibiu County: Bâlea Lake
  "live-EN_9oULg_Tc", // Mioveni: Centrul Civic
  "live-EbckOT0HIQk", // Săcele: City centre
  "live-LDApJazCx_8", // Făgăraș: Piața Republicii
  "live-Td8OZOONgRo", // Mioveni: Town center street
  "live-V3aTpIxIGDg", // Zărnești: Libearty Bear Sanctuary
  "live-WZU3II-elXE", // Stefanesti: Town hall square
  "live-h-QyByQ46eA", // Brașov: Michael Weiss Street, old town
  "live-hz7kibvrQK0", // Brașov: Bradul ski slope
  "live-j-G70Gl0eTU", // Târgu Secuiesc: Piața Gábor Áron
  "live-ldNv1xNjU7w", // Mioveni: Town center park
  "live-xxDwVG0TvJ0", // Brașov: Strada Iuliu Maniu
  "live-HKVZx5EdnIs", // Eger: Dobó István Square
  "live-QFt6eLYCLio", // Tiszalök: Bird feeder
  "live-Lr63b0tjd9o", // Koli: Ukko-Koli ski slopes
  "live-T7RdJdFMz-U", // Kuopio: Kuopio Market Square
  "live-jGBVykzdCZU", // Raahe: Live view
  "live-usOGjZAUIM0", // Koli: Trees at Koli hill
  "live-0NyPtwrL4VE", // Gölyayla: Forest valley at the entrance
  "live-2rGZM1s1bVs", // Erbaa: Road near Pinarbeyli village
  "live-56JP1tVaDro", // Erbaa: A feeding place for wild animals
  "live-6feOU0-bADE", // Dereli district: Kulakkaya Yaylası
  "live-Bsn-krAFTUs", // Gölyayla: Village houses from Kapar hill
  "live-RVGMaH9x-bo", // Bulancak district: Paşakonağı Yaylası
  "live-Sv4aAiNHaW8", // Bulancak: Town square
  "live-WATVYhD_13E", // Dereli district: Bektaş Yaylası
  "live-dJv7uVnsics", // Okçu: Hillside cemetery
  "live-emjlqnAImmA", // Erbaa: A water trough for wild animals
  "live-ffaZExAkVC8", // Rize: Rize Square Park
  "live-jtecKdLs2e8", // Kumbet: Mountain village center
  "live-lwhcwSRpGKs", // Gölyayla: Valley seen from below
  "live-qa0Gz7j1GZY", // Okçu: Village path and valley
  "live-t-GyREEaQGs", // Erbaa: Pinarbeyli village view
  "live-xB5flopaii8", // Okçu: Courtyard of the village mosque
  "live-1zPPAq7jZDc", // Blakeney Point: Grey seal colony
  "live-2mMGOAjWTnc", // Holnicote: Wild beavers at their lodge
  "live-CEw-hDAu0s4", // Southampton: Ships on the Itchen
  "live-bmNAteGGFpA", // Porthcawl: Porthcawl Pier
  "live-3w8bVFJUztk", // Amposta municipality: Riet Vell Natural Reserve
  "live-ABn6ir-5UJ4", // Peñafiel: Pago de Carraovejas bird feeder
  "live-L-2cIRF6nGE", // Daimiel: Wetland birds at Las Tablas
  "live-L9HyLjRVN8E", // Reus: Plaça Mercadal
  "live-OCKAG2bA-n4", // Madrigal de las Altas Torres: Storks on the church
  "live-RKmdOFzxJes", // Lierganes: Squirrels and birds feeder
  "live-l0KTiGaLFU0", // Valencia del Mombuey: Vultures at a feeding place
  "live-SZmbvyfbPbg", // Brest: City hall square
  "live-gRdT0HnAd4I", // Usti nad Orlici: Railway station
  "live-3PgtU5aYehk", // Calvera: Via Venti Settembre
  "live-8MXV-3JaaBY", // Castelluccio Inferiore: Largo Guglielmo Marconi
  "live-BT5T-mxg4w8", // Noepoli: Piazza Guglielmo Marconi
  "live-C9cPUgQQQlw", // San Giorgio Lucano: Via Caramola
  "live-GQbUdGhHw_o", // Venice: Cannaregio canal and Guglie bridge
  "live-OyCWmE_2OWA", // Viggianello: Via Carella
  "live-SrpspgFyMbI", // Cefalù: Piazza del Duomo
  "live-XHSWv04ZcwQ", // Castronuovo di Sant'Andrea: Vialle della Libertà
  "live-XRbk7_L17N4", // Cersosimo: Corso Plebiscito
  "live-C3tG_ZW45lk", // Popova Shapka: Institute of Ecology and Technology
  "live-levAJIKGZ6Y", // Veliko Tarnovo: Nezavisimost Street
  "live-vNNRzot1bVU", // Varberg: Freden skate park
  "live-YI4a0Ufk0dE", // Vlorë: Bay of Vlorë
  "live-60RlFgapzY0", // Ulyanovsk: General Tyulenev Avenue
  "live-One-va48b-0", // Ulyanovsk: 40 Let Oktyabrya Street
  "live-fxuFQTFGoOs", // Ulyanovsk: Krasnoproletarskaya Street
  "live-7V_7mzwjZaE", // Oamaru: Little penguins coming ashore
  "live-v7xySvhug0Y", // Wellington: Planes at the airport
  "live-gXKuUyKt8mc", // Kilauea: Crater from the south rim
  "live-J4nWpfZK8NA", // Gölyayla: The village below the peaks
  "live-KENk3HYIZQ8", // Gölyayla: A hundred huts from Şako hill
  "live-ibNV_uIlCDs", // Gölyayla: Terraced slopes of Çen
  "live-GLImeosLJio", // Gölyayla: Çen and the peaks behind it
  "live-VFnpkiAkuPU", // Gölyayla: Wildlife camera by a wooden hut
  "live-taDZzy8yMTw", // Niseko: Skiers at the mountain center of Hirafu
  "live-vS2z4dgNiCA", // Midway Atoll: Albatrosses on their nests
  "live-0xFARCdZ3vA", // Soberanía National Park: Hummingbirds at the Canopy Tower
  "live-WtoxxHADnGk", // El Valle de Antón: Toucans and tanagers at the Canopy Lodge
  "live-mPQOtowEbNg", // Gamla: Vultures at their feeding place
  "live-ZZsOemx6CyE", // Yamagata: The old brick town hall
  "live-gTz_7tKUfYM", // Werribee: The lions of the zoo
  "live-3CAU9Ex_GKk", // Melbourne: The penguins of the zoo
  "live-4wb6o3QvrxY", // Melbourne: The snow leopards of the zoo
  "live-n1TtSZ7z7c0", // Ogasawara: The Yatsuse River on the island Chichijima
  "live-lQNDWuaZUUA", // Sapporo: Trams in the city
  "live-h-QmoNoLWws", // Hakodate: Trams at the station
]);
