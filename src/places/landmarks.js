// Well-known islands, regions, mountains, lakes, waterfalls and parks: people search them as they search a town. Made by hand. They
// load with the first search or the link to a place, and stand in a list of their own, because no town may be "near" one, and none lies
// on the globe as a name.
//
// One in each line: its name, the word before it ("Meanwhile on Santorini"), its country, a point on its land or at its best-known
// spot, its time zone, how many km around that point still belong to it, and its other names, also in other languages.
// tests/landmarks.test.js checks each line against the towns around it.
const LINES = `
Santorini | on | GR | 36.42, 25.43 | Europe/Athens | 8 | Santorin, Thira, Thera
Crete | on | GR | 35.24, 24.81 | Europe/Athens | 30 | Kreta, Kriti, Creta, Girit
Kefalonia | on | GR | 38.2, 20.57 | Europe/Athens | 12 | Cephalonia, Kefallinia
Lesbos | on | GR | 39.2, 26.25 | Europe/Athens | 15 | Lesvos, Midilli
Meteora | at | GR | 39.72, 21.63 | Europe/Athens | 5 |
Mount Olympus | at | GR | 40.09, 22.36 | Europe/Athens | 10 | Olympos, Olymp, Olimpos
the Cyclades | in | GR | 37.1, 25.38 | Europe/Athens | 30 | Kykladen, Kykladene, Kiklad
Cappadocia | in | TR | 38.65, 34.83 | Europe/Istanbul | 20 | Kapadokya, Kappadokien, Capadocia, Kappadokia
the Bosphorus | at | TR | 41.08, 29.05 | Europe/Istanbul | 10 | Bosporus, Boğaziçi, İstanbul Boğazı, Boğaz, Bósforo
the Dardanelles | at | TR | 40.2, 26.4 | Europe/Istanbul | 15 | Çanakkale Boğazı, Dardanellen, Gallipoli, Gelibolu Yarımadası
Uludağ | at | TR | 40.1, 29.13 | Europe/Istanbul | 8 | Uludag Kayak Merkezi
Mount Ararat | at | TR | 39.7, 44.3 | Europe/Istanbul | 12 | Ağrı Dağı, Ararat
Mount Erciyes | at | TR | 38.54, 35.45 | Europe/Istanbul | 8 | Erciyes, Erciyes Dağı
Mount Nemrut | at | TR | 37.98, 38.74 | Europe/Istanbul | 5 | Nemrut Dağı, Nemrut
Lake Van | at | TR | 38.5, 43.3 | Europe/Istanbul | 15 | Van Gölü, Vansee
Lake Tuz | at | TR | 38.95, 33.54 | Europe/Istanbul | 12 | Tuz Gölü
Ölüdeniz | at | TR | 36.55, 29.12 | Europe/Istanbul | 4 |
Ephesus | at | TR | 37.94, 27.34 | Europe/Istanbul | 3 | Efes, Ephesos
Bozcaada | on | TR | 39.83, 26.04 | Europe/Istanbul | 5 | Tenedos
the Princes' Islands | on | TR | 40.87, 29.12 | Europe/Istanbul | 5 | Prens Adaları, Büyükada, Prinzeninseln
the Kaçkar Mountains | in | TR | 40.84, 41.16 | Europe/Istanbul | 15 | Kaçkar Dağları, Kaçkar
Uzungöl | at | TR | 40.62, 40.29 | Europe/Istanbul | 4 |
Lofoten | in | NO | 68.23, 14.56 | Europe/Oslo | 25 | Lofoten Islands, Lofotøyene, Lofoten Adaları, Islas Lofoten
Vesterålen | in | NO | 68.7, 15.42 | Europe/Oslo | 20 |
Spitsbergen | on | SJ | 78.23, 15.65 | Arctic/Longyearbyen | 60 | Spitzbergen
Geirangerfjord | at | NO | 62.1, 7.2 | Europe/Oslo | 8 | Geiranger, Geirangerfjorden
Sognefjord | at | NO | 61.21, 6.54 | Europe/Oslo | 30 | Sognefjorden
Hardangerfjord | at | NO | 60.37, 6.72 | Europe/Oslo | 25 | Hardangerfjorden, Hardanger
Lysefjord | at | NO | 58.99, 6.19 | Europe/Oslo | 8 | Lysefjorden, Preikestolen, Pulpit Rock
Trolltunga | at | NO | 60.12, 6.74 | Europe/Oslo | 4 |
Nordkapp | at | NO | 71.17, 25.78 | Europe/Oslo | 5 | North Cape, Nordkap, Cabo Norte, Kuzey Burnu
Jotunheimen | in | NO | 61.6, 8.4 | Europe/Oslo | 20 |
Hardangervidda | on | NO | 60.4, 7.6 | Europe/Oslo | 20 |
Senja | on | NO | 69.3, 17.2 | Europe/Oslo | 20 |
Jan Mayen | on | SJ | 70.98, -8.5 | Arctic/Longyearbyen | 15 |
Lapland | in | FI | 67.42, 26.59 | Europe/Helsinki | 100 | Lappland, Lappi, Laponya, Laponia
Gotland | on | SE | 57.5, 18.5 | Europe/Stockholm | 25 |
Öland | on | SE | 56.75, 16.65 | Europe/Stockholm | 8 |
Skåne | in | SE | 55.95, 13.55 | Europe/Stockholm | 25 | Scania, Schonen
Bornholm | on | DK | 55.13, 14.92 | Europe/Copenhagen | 12 |
Jutland | in | DK | 56.2, 9.2 | Europe/Copenhagen | 40 | Jylland
the Golden Circle | in | IS | 64.31, -20.3 | Atlantic/Reykjavik | 15 | Geysir, Gullfoss, Gullni hringurinn
Jökulsárlón | at | IS | 64.05, -16.18 | Atlantic/Reykjavik | 5 | Glacier Lagoon, Diamond Beach
Vatnajökull | at | IS | 64.4, -16.8 | Atlantic/Reykjavik | 35 |
the Westfjords | in | IS | 65.9, -22.7 | Atlantic/Reykjavik | 35 | Vestfirðir
the Scottish Highlands | in | GB | 57.1, -4.7 | Europe/London | 50 | Highlands, The Highlands, Highland, İskoçya Dağlık Bölgesi, Schottische Highlands
the Isle of Skye | on | GB | 57.32, -6.25 | Europe/London | 20 | Skye
Loch Ness | at | GB | 57.32, -4.44 | Europe/London | 10 | Loch Ness Gölü
Ben Nevis | at | GB | 56.8, -5 | Europe/London | 5 |
the Lake District | in | GB | 54.46, -3.09 | Europe/London | 20 |
Snowdonia | in | GB | 53.07, -4.08 | Europe/London | 15 | Snowdon, Eryri, Yr Wyddfa
Cornwall | in | GB | 50.4, -4.9 | Europe/London | 25 | Kernow
the Cotswolds | in | GB | 51.83, -1.83 | Europe/London | 20 |
Dartmoor | on | GB | 50.57, -3.92 | Europe/London | 12 |
Stonehenge | at | GB | 51.18, -1.83 | Europe/London | 3 |
the Isle of Wight | on | GB | 50.68, -1.3 | Europe/London | 12 |
Orkney | in | GB | 58.99, -2.96 | Europe/London | 20 | Orkney Islands, Orknøyene
Shetland | in | GB | 60.3, -1.25 | Europe/London | 25 | Shetland Islands
the Outer Hebrides | in | GB | 58.2, -6.6 | Europe/London | 25 | Hebrides, Western Isles, Hebridene, Hebriden
the Giant's Causeway | at | GB | 55.24, -6.51 | Europe/London | 3 |
Connemara | in | IE | 53.5, -9.85 | Europe/Dublin | 15 |
the Cliffs of Moher | at | IE | 52.97, -9.43 | Europe/Dublin | 5 |
the Ring of Kerry | in | IE | 51.95, -9.9 | Europe/Dublin | 20 | Kerry
Normandy | in | FR | 49.18, -0.37 | Europe/Paris | 40 | Normandie, Normandía, Normandiya
Brittany | in | FR | 48.2, -2.9 | Europe/Paris | 50 | Bretagne, Bretaña
Provence | in | FR | 43.75, 5.4 | Europe/Paris | 30 | Provenza
the French Riviera | on | FR | 43.65, 7.15 | Europe/Paris | 25 | Côte d'Azur, Riviera, Fransız Rivierası, Costa Azul
Corsica | on | FR | 42.15, 9.1 | Europe/Paris | 35 | Corse, Korsika, Córcega
Mont Blanc | at | FR | 45.88, 6.87 | Europe/Paris | 10 | Monte Bianco
Mont Saint-Michel | at | FR | 48.64, -1.51 | Europe/Paris | 4 | Le Mont-Saint-Michel
Alsace | in | FR | 48.25, 7.45 | Europe/Paris | 20 | Elsass, Alsacia, Alsas
the Loire Valley | in | FR | 47.42, 0.98 | Europe/Paris | 30 | Val de Loire, Loiretal, Loire
the Pyrenees | in | FR | 42.78, 0.1 | Europe/Paris | 25 | Pirineos, Pyrenäen, Pireneler, Pyreneene
the Alps | in | CH | 46.56, 8 | Europe/Zurich | 40 | Alpen, Alpes, Alpi, Alpler, Alpene, Swiss Alps
the Matterhorn | at | CH | 45.98, 7.66 | Europe/Zurich | 10 | Cervino
Jungfrau | at | CH | 46.55, 7.98 | Europe/Zurich | 8 | Jungfraujoch, Eiger
Lake Geneva | at | CH | 46.45, 6.8 | Europe/Zurich | 10 | Lac Léman, Genfer See, Genfersee, Lago Lemán, Cenevre Gölü, Genfersjøen
Lake Lucerne | at | CH | 47, 8.4 | Europe/Zurich | 16 | Vierwaldstättersee
Lake Constance | at | DE | 47.7, 9.27 | Europe/Berlin | 15 | Bodensee, Konstanz Gölü, Lago de Constanza
the Black Forest | in | DE | 48.05, 8.2 | Europe/Berlin | 30 | Schwarzwald, Kara Orman, Selva Negra
Bavaria | in | DE | 48.4, 11.7 | Europe/Berlin | 60 | Bayern, Bavyera, Baviera
the Zugspitze | at | DE | 47.42, 10.98 | Europe/Berlin | 6 |
Neuschwanstein | at | DE | 47.56, 10.75 | Europe/Berlin | 3 | Schloss Neuschwanstein, Neuschwanstein Castle
Sylt | on | DE | 54.91, 8.32 | Europe/Berlin | 10 |
Rügen | on | DE | 54.43, 13.43 | Europe/Berlin | 24 | Ruegen
the Harz | in | DE | 51.8, 10.62 | Europe/Berlin | 20 | Brocken
Tyrol | in | AT | 47.2, 11.3 | Europe/Vienna | 25 | Tirol
the Grossglockner | at | AT | 47.07, 12.69 | Europe/Vienna | 8 |
Salzkammergut | in | AT | 47.7, 13.6 | Europe/Vienna | 15 |
Tuscany | in | IT | 43.4, 11.2 | Europe/Rome | 40 | Toscana, Toskana, Toscane
Sicily | on | IT | 37.6, 14.2 | Europe/Rome | 60 | Sicilia, Sizilien, Sicilya
Sardinia | on | IT | 40.1, 9.05 | Europe/Rome | 50 | Sardegna, Sardinien, Cerdeña, Sardinya
Elba | on | IT | 42.78, 10.27 | Europe/Rome | 10 | Isola d'Elba
the Amalfi Coast | on | IT | 40.63, 14.6 | Europe/Rome | 10 | Costiera Amalfitana, Amalfiküste, Amalfikysten, Costa Amalfitana, Amalfi Kıyıları
Cinque Terre | in | IT | 44.12, 9.71 | Europe/Rome | 8 |
the Dolomites | in | IT | 46.54, 11.95 | Europe/Rome | 25 | Dolomiti, Dolomiten, Dolomitas, Dolomitler, Dolomittene
Lake Como | at | IT | 45.99, 9.26 | Europe/Rome | 12 | Lago di Como, Comer See, Comosjøen, Como Gölü, Lago de Como
Lake Garda | at | IT | 45.6, 10.68 | Europe/Rome | 15 | Lago di Garda, Gardasee, Gardasjøen, Garda Gölü, Lago de Garda
Lake Maggiore | at | IT | 45.93, 8.58 | Europe/Rome | 12 | Lago Maggiore
Mount Etna | at | IT | 37.75, 14.99 | Europe/Rome | 12 | Etna, Ätna, Etna Yanardağı
Vesuvius | at | IT | 40.82, 14.43 | Europe/Rome | 5 | Mount Vesuvius, Vesuvio, Vesuv, Vezüv, Vesubio
Stromboli | on | IT | 38.79, 15.21 | Europe/Rome | 3 |
Puglia | in | IT | 40.8, 17.1 | Europe/Rome | 40 | Apulia, Apulien
Umbria | in | IT | 42.95, 12.6 | Europe/Rome | 25 | Umbrien
South Tyrol | in | IT | 46.6, 11.3 | Europe/Rome | 25 | Südtirol, Alto Adige
Gozo | on | MT | 36.05, 14.25 | Europe/Malta | 6 |
Mallorca | on | ES | 39.62, 2.95 | Europe/Madrid | 30 | Majorca, Mayorka
Menorca | on | ES | 39.97, 4.08 | Europe/Madrid | 15 | Minorca
Formentera | on | ES | 38.7, 1.45 | Europe/Madrid | 6 |
the Balearic Islands | on | ES | 39.7, 2.9 | Europe/Madrid | 30 | Baleares, Balearen, Balearene, Islas Baleares, Balear Adaları
Tenerife | on | ES | 28.27, -16.6 | Atlantic/Canary | 20 | Teneriffa
Gran Canaria | on | ES | 27.96, -15.6 | Atlantic/Canary | 18 | Grand Canary
Lanzarote | on | ES | 29.03, -13.63 | Atlantic/Canary | 15 |
Fuerteventura | on | ES | 28.4, -14 | Atlantic/Canary | 15 |
La Palma | on | ES | 28.68, -17.86 | Atlantic/Canary | 14 | Isla de La Palma
La Gomera | on | ES | 28.11, -17.23 | Atlantic/Canary | 9 |
El Hierro | on | ES | 27.74, -18.02 | Atlantic/Canary | 9 |
the Canary Islands | on | ES | 28.27, -16.6 | Atlantic/Canary | 25 | Canarias, Islas Canarias, Kanaren, Kanarische Inseln, Kanariøyene, Kanarya Adaları, Canaries
Teide | at | ES | 28.27, -16.64 | Atlantic/Canary | 15 | Pico del Teide, Mount Teide
Andalusia | in | ES | 37.4, -4.5 | Europe/Madrid | 60 | Andalucía, Andalusien, Endülüs
the Costa Brava | on | ES | 41.85, 3.12 | Europe/Madrid | 20 |
the Costa del Sol | on | ES | 36.55, -4.62 | Europe/Madrid | 15 |
the Basque Country | in | ES | 43.1, -2.5 | Europe/Madrid | 25 | País Vasco, Euskadi, Baskenland, Baskerland, Bask Bölgesi
Galicia | in | ES | 42.75, -8 | Europe/Madrid | 40 | Galicien
Madeira | on | PT | 32.75, -16.98 | Atlantic/Madeira | 18 | Madère
the Azores | in | PT | 37.78, -25.5 | Atlantic/Azores | 25 | Açores, Azoren, Azorene, Azorlar, São Miguel
the Algarve | in | PT | 37.13, -8.3 | Europe/Lisbon | 25 |
the Douro Valley | in | PT | 41.17, -7.55 | Europe/Lisbon | 20 | Douro
Lake Bled | at | SI | 46.36, 14.09 | Europe/Ljubljana | 1.5 | Blejsko jezero, Bleder See, Bled Gölü
Triglav | at | SI | 46.38, 13.84 | Europe/Ljubljana | 8 |
Istria | in | HR | 45.2, 13.9 | Europe/Zagreb | 20 | Istra, Istrien
Dalmatia | in | HR | 43.55, 16.5 | Europe/Zagreb | 25 | Dalmacija, Dalmatien, Dalmaçya, Dalmacia
Plitvice Lakes | at | HR | 44.88, 15.62 | Europe/Zagreb | 8 | Plitvice, Plitvička jezera, Plitvicer Seen
the Bay of Kotor | at | ME | 42.47, 18.7 | Europe/Podgorica | 10 | Boka Kotorska, Bucht von Kotor
Lake Ohrid | at | MK | 41.11, 20.8 | Europe/Skopje | 8 | Ohrid Gölü, Ohridsee
Lake Balaton | at | HU | 46.9, 17.89 | Europe/Budapest | 13 | Balaton, Plattensee
the Tatras | in | SK | 49.16, 20.13 | Europe/Bratislava | 17 | Tatra Mountains, High Tatras, Tatry, Tatra
Transylvania | in | RO | 46.2, 24.6 | Europe/Bucharest | 50 | Transilvania, Siebenbürgen, Transilvanya, Ardeal
the Carpathians | in | RO | 45.6, 24.7 | Europe/Bucharest | 20 | Carpathian Mountains, Karpaten, Karpatlar, Cárpatos, Karpatene
Crimea | in | UA | 45.05, 34.3 | Europe/Simferopol | 40 | Krim, Kırım, Krym
Lake Baikal | at | RU | 51.86, 104.87 | Asia/Irkutsk | 10 | Baikal, Baykal, Baikalsee, Bajkalsjøen, Baykal Gölü
Kamchatka | in | RU | 53.3, 158.4 | Asia/Kamchatka | 60 | Kamtschatka, Kamtsjatka, Kamçatka
Mount Elbrus | at | RU | 43.35, 42.44 | Europe/Moscow | 8 | Elbrus, Elbruz
Siberia | in | RU | 55.03, 82.92 | Asia/Novosibirsk | 60 | Sibirien, Sibir, Sibirya
Mount Everest | at | NP | 27.95, 86.82 | Asia/Kathmandu | 12 | Everest, Sagarmatha, Chomolungma
Annapurna | at | NP | 28.55, 83.85 | Asia/Kathmandu | 20 |
the Himalayas | in | NP | 27.9, 86.75 | Asia/Kathmandu | 40 | Himalaya, Himalayalar
Ladakh | in | IN | 34.15, 77.57 | Asia/Kolkata | 50 |
Kashmir | in | IN | 34.1, 74.8 | Asia/Kolkata | 30 | Keşmir, Kaschmir, Cachemira
Kerala | in | IN | 9.75, 76.6 | Asia/Kolkata | 30 |
Goa | in | IN | 15.45, 73.95 | Asia/Kolkata | 25 |
Rajasthan | in | IN | 26.6, 73.9 | Asia/Kolkata | 100 | Racastan
the Taj Mahal | at | IN | 27.17, 78.04 | Asia/Kolkata | 3 | Tac Mahal
K2 | at | PK | 35.85, 76.5 | Asia/Karachi | 8 | Karakoram, Karakorum
Bali | on | ID | -8.45, 115.2 | Asia/Makassar | 35 |
Lombok | on | ID | -8.6, 116.3 | Asia/Makassar | 25 |
Java | on | ID | -7.4, 110.2 | Asia/Jakarta | 60 | Jawa, Cava
Sumatra | on | ID | 2.62, 98.85 | Asia/Jakarta | 60 | Sumatera
Komodo | on | ID | -8.55, 119.49 | Asia/Makassar | 12 | Komodo Island, Komodo National Park
Mount Bromo | at | ID | -7.94, 112.95 | Asia/Jakarta | 6 | Bromo
Borneo | on | MY | 6, 116.4 | Asia/Kuching | 40 | Kalimantan
Langkawi | on | MY | 6.37, 99.79 | Asia/Kuala_Lumpur | 12 |
Koh Phi Phi | on | TH | 7.74, 98.77 | Asia/Bangkok | 5 | Phi Phi Islands, Ko Phi Phi
Halong Bay | at | VN | 20.93, 107.07 | Asia/Bangkok | 12 | Ha Long Bay, Vịnh Hạ Long, Halong-Bucht, Halong Körfezi
the Mekong Delta | in | VN | 10.05, 105.75 | Asia/Ho_Chi_Minh | 50 | Mekong
Angkor Wat | at | KH | 13.41, 103.87 | Asia/Phnom_Penh | 5 | Angkor
Boracay | on | PH | 11.98, 121.92 | Asia/Manila | 4 |
Palawan | on | PH | 9.85, 118.72 | Asia/Manila | 30 |
Mount Fuji | at | JP | 35.36, 138.73 | Asia/Tokyo | 18 | Fuji, Fujisan, Fujiyama, Fuji Dağı, Monte Fuji
Hokkaido | on | JP | 43.4, 142.6 | Asia/Tokyo | 70 |
Jeju | on | KR | 33.38, 126.53 | Asia/Seoul | 20 | Jejudo, Hallasan
the Great Wall of China | at | CN | 40.43, 116.57 | Asia/Shanghai | 5 | Great Wall, Chinesische Mauer, Çin Seddi, Den kinesiske mur, Gran Muralla China
Tibet | in | CN | 29.66, 91.1 | Asia/Shanghai | 60 | Xizang
the Gobi Desert | in | MN | 43.58, 104.42 | Asia/Ulaanbaatar | 60 | Gobi, Wüste Gobi, Gobi Çölü, Desierto de Gobi
Petra | at | JO | 30.33, 35.44 | Asia/Amman | 5 |
Wadi Rum | in | JO | 29.58, 35.42 | Asia/Amman | 15 |
the Dead Sea | at | JO | 31.72, 35.59 | Asia/Amman | 10 | Totes Meer, Dødehavet, Ölü Deniz, Lut Gölü, Mar Muerto
Socotra | on | YE | 12.55, 53.95 | Asia/Aden | 30 | Sokotra
the Sinai | in | EG | 28.55, 33.98 | Africa/Cairo | 40 | Mount Sinai, Sina
the Pyramids of Giza | at | EG | 29.98, 31.13 | Africa/Cairo | 3 | Pyramids, Pyramiden, Piramitler, Pirámides de Guiza
the Sahara | in | MA | 31.1, -4.01 | Africa/Casablanca | 25 | Sahara Desert, Sahra Çölü, Merzouga, Erg Chebbi
the Atlas Mountains | in | MA | 31.06, -7.92 | Africa/Casablanca | 25 | Atlas, Atlasgebirge, Atlas Dağları, Toubkal
Kilimanjaro | at | TZ | -3.08, 37.35 | Africa/Dar_es_Salaam | 20 | Mount Kilimanjaro, Kilimandscharo
the Serengeti | in | TZ | -2.4, 34.85 | Africa/Dar_es_Salaam | 50 |
the Masai Mara | in | KE | -1.48, 35.1 | Africa/Nairobi | 20 | Maasai Mara
Mount Kenya | at | KE | -0.15, 37.31 | Africa/Nairobi | 15 |
Lake Victoria | at | UG | 0.05, 32.46 | Africa/Kampala | 10 | Victoriasee, Viktorya Gölü, Victoriasjøen, Lago Victoria
Lake Malawi | at | MW | -14.03, 34.84 | Africa/Blantyre | 15 | Malawisee
Table Mountain | at | ZA | -33.96, 18.41 | Africa/Johannesburg | 5 | Tafelberg, Masa Dağı
the Cape of Good Hope | at | ZA | -34.35, 18.48 | Africa/Johannesburg | 6 | Cape Point, Kap der Guten Hoffnung, Kapp det gode håp, Ümit Burnu, Cabo de Buena Esperanza
Kruger National Park | in | ZA | -24.99, 31.59 | Africa/Johannesburg | 25 | Kruger
the Namib Desert | in | NA | -24.73, 15.34 | Africa/Windhoek | 40 | Namib, Sossusvlei
Etosha | in | NA | -18.95, 16.3 | Africa/Windhoek | 40 | Etosha National Park
the Okavango Delta | in | BW | -19.4, 22.9 | Africa/Gaborone | 40 | Okavango
Hawaii | on | US | 19.6, -155.52 | Pacific/Honolulu | 45 | Big Island, Havai, Hawái
Maui | on | US | 20.8, -156.33 | Pacific/Honolulu | 20 |
Oahu | on | US | 21.47, -157.98 | Pacific/Honolulu | 22 |
Kauai | on | US | 22.05, -159.53 | Pacific/Honolulu | 21 |
Yosemite | in | US | 37.74, -119.59 | America/Los_Angeles | 20 | Yosemite National Park, Yosemite Valley, Half Dome
Yellowstone | in | US | 44.46, -110.83 | America/Denver | 25 | Yellowstone National Park, Old Faithful
the Grand Canyon | at | US | 36.06, -112.14 | America/Phoenix | 20 | Büyük Kanyon, Gran Cañón
Zion National Park | in | US | 37.27, -112.95 | America/Denver | 10 | Zion Canyon
Monument Valley | in | US | 36.98, -110.1 | America/Denver | 12 |
Death Valley | in | US | 36.46, -116.87 | America/Los_Angeles | 25 | Ölüm Vadisi, Valle de la Muerte
Joshua Tree National Park | in | US | 33.88, -115.9 | America/Los_Angeles | 20 |
Lake Tahoe | at | US | 39.09, -120.04 | America/Los_Angeles | 15 | Tahoe
Big Sur | in | US | 36.27, -121.81 | America/Los_Angeles | 15 |
Napa Valley | in | US | 38.5, -122.4 | America/Los_Angeles | 15 |
Mount Rainier | at | US | 46.85, -121.76 | America/Los_Angeles | 12 | Rainier
Mount St. Helens | at | US | 46.2, -122.19 | America/Los_Angeles | 8 | Mount Saint Helens
Mount Rushmore | at | US | 43.88, -103.46 | America/Denver | 3 |
Glacier National Park | in | US | 48.7, -113.72 | America/Denver | 20 |
the Rocky Mountains | in | US | 40.34, -105.68 | America/Denver | 30 | Rockies, Rocky Mountain National Park, Rocky Dağları, Kayalık Dağlar, Montañas Rocosas
the Florida Keys | on | US | 24.68, -81.35 | America/New_York | 25 |
Cape Cod | on | US | 41.68, -70.2 | America/New_York | 20 |
Martha's Vineyard | on | US | 41.39, -70.64 | America/New_York | 10 |
the Great Smoky Mountains | in | US | 35.61, -83.5 | America/New_York | 20 | Smoky Mountains, Smokies
Denali | at | US | 63.07, -151 | America/Anchorage | 15 | Mount McKinley
Banff National Park | in | CA | 51.42, -116.18 | America/Edmonton | 20 | Lake Louise, Moraine Lake
Vancouver Island | on | CA | 49.33, -124.9 | America/Vancouver | 30 | Vancouver Adası
Nova Scotia | in | CA | 45.1, -63.3 | America/Halifax | 50 |
Newfoundland | on | CA | 48.9, -55.7 | America/St_Johns | 60 | Neufundland
Patagonia | in | AR | -49.32, -72.89 | America/Argentina/Rio_Gallegos | 60 | Patagonien, Patagonya, Fitz Roy
Tierra del Fuego | on | AR | -54.6, -67.8 | America/Argentina/Ushuaia | 30 | Feuerland, Ildlandet, Ateş Toprakları
Perito Moreno Glacier | at | AR | -50.48, -73.05 | America/Argentina/Rio_Gallegos | 6 | Glaciar Perito Moreno
Aconcagua | at | AR | -32.65, -70.01 | America/Argentina/Mendoza | 10 |
Iguazu Falls | at | BR | -25.69, -54.44 | America/Sao_Paulo | 6 | Iguazú, Iguaçu, Cataratas del Iguazú, Cataratas do Iguaçu, Iguassu, Iguazu Şelalesi
Torres del Paine | in | CL | -51, -73.05 | America/Punta_Arenas | 20 |
the Atacama Desert | in | CL | -22.9, -68.2 | America/Santiago | 50 | Atacama, Atacama Çölü, Atacamawüste, Desierto de Atacama
Easter Island | on | CL | -27.12, -109.35 | Pacific/Easter | 12 | Rapa Nui, Isla de Pascua, Osterinsel, Paskalya Adası, Påskeøya
Machu Picchu | at | PE | -13.16, -72.54 | America/Lima | 4 | Machu Pichu, Maçu Piçu
Lake Titicaca | at | PE | -15.84, -70 | America/Lima | 15 | Titicaca, Titicacasee, Titikaka Gölü, Lago Titicaca
Salar de Uyuni | at | BO | -20.31, -66.97 | America/La_Paz | 40 | Uyuni Salt Flats
the Galápagos Islands | on | EC | -0.65, -90.35 | Pacific/Galapagos | 20 | Galapagos, Islas Galápagos, Galapagosinseln, Galapagos Adaları, Galapagosøyene
the Amazon | in | BR | -3.1, -60.3 | America/Manaus | 40 | Amazonas, Amazon Rainforest, Amazonia, Amazon Ormanları, Amazonlar
Copacabana Beach | at | BR | -22.97, -43.18 | America/Sao_Paulo | 3 |
Fernando de Noronha | on | BR | -3.85, -32.42 | America/Noronha | 6 |
Angel Falls | at | VE | 5.97, -62.54 | America/Caracas | 5 | Salto Ángel, Melek Şelalesi
Yucatán | in | MX | 20.7, -88.8 | America/Merida | 50 | Yucatan Peninsula
Baja California | in | MX | 31.2, -115.8 | America/Tijuana | 60 |
Uluru | at | AU | -25.34, 131.03 | Australia/Darwin | 6 | Ayers Rock
Tasmania | on | AU | -42.1, 146.6 | Australia/Hobart | 70 | Tasmanien, Tazmanya
the Great Barrier Reef | at | AU | -16.76, 145.97 | Australia/Brisbane | 15 | Büyük Set Resifi, Gran Barrera de Coral
the Blue Mountains | in | AU | -33.71, 150.31 | Australia/Sydney | 15 | Three Sisters
the Great Ocean Road | on | AU | -38.66, 143.1 | Australia/Melbourne | 15 | Twelve Apostles
the Whitsundays | on | AU | -20.27, 148.95 | Australia/Brisbane | 15 | Whitsunday Islands
Kangaroo Island | on | AU | -35.8, 137.2 | Australia/Adelaide | 30 |
Milford Sound | at | NZ | -44.67, 167.93 | Pacific/Auckland | 8 | Piopiotahi, Fiordland
Mount Cook | at | NZ | -43.6, 170.14 | Pacific/Auckland | 12 | Aoraki
Bora Bora | on | PF | -16.5, -151.74 | Pacific/Tahiti | 6 |
Tahiti | on | PF | -17.65, -149.45 | Pacific/Tahiti | 20 |
Cotopaxi | at | EC | -0.684, -78.437 | America/Guayaquil | 22 |
Tungurahua | at | EC | -1.467, -78.442 | America/Guayaquil | 15 |
El Reventador | at | EC | -0.077, -77.656 | America/Guayaquil | 8 | Reventador
the Troodos Mountains | in | CY | 34.936, 32.864 | Asia/Nicosia | 12 | Troodos, Trodos Dağları
Oukaïmeden | in | MA | 31.206, -7.864 | Africa/Casablanca | 8 |
Wolf Creek | at | US | 37.472, -106.793 | America/Denver | 8 | Wolf Creek Pass, Wolf Creek Ski Area
Beaver Creek | at | US | 39.584, -106.509 | America/Denver | 5 | Beaver Creek Resort
Jackson Hole | in | US | 43.588, -110.828 | America/Denver | 12 | Teton Village
Okemo Mountain | at | US | 43.402, -72.717 | America/New_York | 5 |
Mount Sunapee | at | US | 43.327, -72.085 | America/New_York | 5 | Sunapee
Hunter Mountain | at | US | 42.204, -74.211 | America/New_York | 5 |
Mount Pisgah | at | US | 35.403, -82.754 | America/New_York | 5 | Pisgah Inn
Port Clyde | in | US | 43.926, -69.253 | America/New_York | 4 | Marshall Point, Marshall Point Lighthouse
the Bolivar Peninsula | on | US | 29.455, -94.639 | America/Chicago | 20 | Bolivar Flats, Rollover Pass
`;

function readLine(line) {
  const [name, before, country, point, zone, reachKm, otherNames] = line.split(/ \| ?/);
  const [latitude, longitude] = point.split(", ").map(Number);
  return {
    name,
    before,
    country,
    latitude,
    longitude,
    zone,
    reachKm: Number(reachKm),
    secondNames: otherNames === "" ? undefined : otherNames.split(", "),
    isLandmark: true,
  };
}

// The same fields as a place of places.js, without the people.
export const LANDMARKS = LINES.trim().split("\n").map(readLine);
