# Plan

**Goal:** a calm window on the entire world, like a screensaver: clean camera views, a clock and the weather, and nothing in the way. You open it, and you are somewhere else on Earth, right now.

What was decided, and why: [docs/decisions.md](docs/decisions.md).

## Now

- **The street map** needs a look on a real phone and in Safari.

1. **Another try at the cameras that stood still or were broken:** [the list](#cameras-to-look-at-again).
2. **More cameras of the world.** The mainland of Africa has only South Africa, Kenya, Namibia, and a few more. What comes in: [the rule](docs/decisions.md#which-cameras-come-in). One camera is one entry in a file of `src/cameras/world/`. A source with many cameras gets its own folder, as Finland and foto-webcam.eu have. The numbers stand in `src/cameras/counts.json`.
3. **More live video without YouTube:** cameras with an open stream of their own (HLS) that a page may play. A camera takes it as `video`, also when its source has no picture. 38 cameras over Brownrice show only their picture. Look again on a clear day at eight that the snow, the sun or a turning camera hid: `heavenlydipper`, `heavenlytram`, `heavenlyeastpeak`, `kirkwoodredcliffs`, `northstarspluto`, `northstarmidmountain`, `roundtop1`, `tsvridge`. Two did not play: `aflive1`, `parkcityhighmeadow`. Four stand on `streamer9.brownrice.com`, which took 12 to 19 seconds to start, and the app waits 8: `breckenridge10`, `starkweathercam1`, `parkcitytopcrescent`, `purgatoryparadise`. `tsvlonestar` of Taos, on `live3.brownrice.com`, took 6 to 8. [Why the others stay a picture](docs/decisions.md). Brownrice names more of its customers on [its page](https://brownrice.com/web-camera-software). livebeaches.com is no way to more: about 550 of its 2,484 pages were read, and all cameras over Brownrice there are locked, but for a hotel pool.
4. **A test on a real phone, in Safari and in Firefox,** now that the app is online.
5. **A second sign for a dot that was opened,** for who cannot tell purple from blue: [why](docs/decisions.md#size-and-color).

## What grows old

What the app shows when it is gone for good, and what is open.
**In 1 year**

- Live videos: many streams end. Hidden the same day, out after 60 days, back by themselves when the title is the same. The chosen ones (`src/films/*.js`) are only hidden. Open: nobody finds new ones.
- Addresses of pictures: a source that moves fails as a whole, and then its dots stay and each says that it has no picture, with a warning in the job each day. Open: hide such a source by itself after some months, when its answer is not a refusal.
- `YOUTUBE_KEY` (a secret of the repo): without it dead videos stay on the globe. The job warns now, before it only wrote a line in its log. Open: a new key by hand.
- The key of Windy and its Worker at Cloudflare: without them the webcams of Windy are gone, and our own cameras stay. Open: the number on the filter still counts Windy.
- The domain `isik.no`, paid each year: without it the whole app is gone, because the address at github.io leads there. Then: take the domain out in Settings > Pages.
  **In 5 years**
- Node 24 gets no fixes after April 2028, and GitHub stops old versions of its actions every few years: then the jobs fail and the site stays as it is, with an old `down.json`, and the space station goes after 30 days. Open: raise both once a year.
- Packages (three.js, hls.js, Vite): the built page works on without news. A known hole stops only a push, not the runs by the clock.
- NASA: its photo of the day comes from one satellite (NOAA-20). When its layer ends, the clean Earth shows without clouds. Open: the next satellite as a second choice. Without the track of the space station its dot goes after 30 days.
- Open-Meteo (free, no key): without it the weather is not there, and nothing else changes.
- EOX (the land from near): without it the land of NASA stays, softer from near.
- OpenFreeMap (the street map): it promises nothing. Without it the Earth stays, down to 190 km. Open: a second source of the same tiles.
  **In 10 years**
- The player of YouTube: when it changes, each live video says "Not started yet" after 20 seconds, and the daily check does not see it, because it asks only for the state of the videos.
- WebGL 2, modules and HLS in the browser: no sign of an end. Without WebGL there is no globe.
- GitHub Pages and Actions: the built page is only files, and any server can take it. The jobs would need a new home.

**By itself today:** the pictures, the weather and the space station, each day the cameras that do not work are hidden, and once a month the borders, the countries and the towns ([how](docs/decisions.md#following-the-world)). Open:

- The lists of cameras: once a month for 22 sources (`tools/refresh-lists.js`, [how](docs/decisions.md#lists-that-stay-up-to-date)). The first run of a source only remembers, so look at the second one. By hand: about 190 lists, from an open index, from pages one by one, or picked by eye. Virginia is out of the job, because the server of its pictures closes itself to tools. Its list is on another server that is open, so the job could still read the places: that needs a rule for "list open, pictures closed".

## Next

- Some pictures of Oregon come from a county or a city, not from the state. Look if they may show, as for the partners in British Columbia. Ten more of them wait for that answer, so do not build this list again before.
- Sweden: the cameras of proxy-3.webbkameror.se (107) were not seen at all: open some in a browser. Kiruna and the mountains wait for the sun, until the middle of January. Not in yet: the mountains Borgahällan and Daunatjåkke (`www.airviro.com/borga/webcam/latestimg.jpg` and `dauna`), and the ski center of Ulricehamn, its pictures broke off.
- The page that names the places of Sweden, [webcamcollections.com/map](https://webcamcollections.com/map), has about 300 cameras of other countries too, most of them live videos of YouTube: Italy 45. Compare them with ours. Norway, Greenland, Finland and Estonia are done.
- Seen only at night, because no tool may ask for them: the roads of Estonia (180), 57 harbors, villages and ski areas of the north at ipcamlive (`places-of-the-north`), and the newest live videos of Denmark, Norway, Finland and Latvia (16). Open some by day. Try again: the bridge over the Øresund and the crossroads of Tallinn, both did not answer.
- Two cameras of Singapore, `2704` and `4703`, were not in the list of the office on the morning of December 28, 2026, and were not seen by day: look at them once more.
- Taiwan: 46 river and village cameras showed only a fogged lens, leaves or a frozen picture in two looks on December 28, 2026: a third look on a dry noon. About 550 streets of Taipei, Kaohsiung, Taitung, Kinmen, Yilan and the science parks have copies at twipcam that are older than a day, many since December 14, 2026. Look at their dates again after some weeks: a new date brings them back.
- Cyprus: the ski center on Troodos (`meteology/troodos`) was seen only at night: a look by day. Nine more views (Limassol Marina, two of Troodos, Pissouri, Tsada, Prastio, Pera Pedi, Fasoula, Vavatsinia) stand on the pages of [Kitas Weather](https://kitasweather.com/cyprus-weather-camera/), over ipcamlive, which is closed to our tools: open them by hand, look at homes close by, then add them to `resorts`.
- Oukaïmeden in Morocco (`trappist/outside`) was black at night: a look by day. Its views East and West (`TNcamera2.jpg`, `TNcamera3.jpg`) are not in: look by day if they show the outside.
- Ecuador: the clouds hid most volcanoes on December 30, 2026. Look on a clear day, first at the lens of `PILLTE`. The cameras of Sangay, Guagua Pichincha and Copete stood still since September: try them again. No page gives the place of Bocatoma and Mariscal Sucre, two fine valleys, and five more stand at the top of Cotopaxi until their places are known.
- Tallinn (about 250, their places are in OpenStreetMap, `ristmikud.tallinn.ee/last/cam001.jpg`) and Vilnius (`map.sviesoforai.lt`) gave no answer on December 28, 2026: try them from another network. Estonia, Latvia and Lithuania (223 roads, `pildid.teeilm.ee`) need a small server job: the address holds the minute.
- `small-countries-of-europe` and `videos-of-small-countries` were seen only at night: a look by day, at homes close by, first Catalan Bay, Viljandi and the villages of Bulgaria. The seven newest live videos (`lLRnfhAUUls` to `fUkpeBciKkk`) too. The search of YouTube for Cyprus, Malta, Montenegro, Albania and Moldova is not done: the searches of that day were used up.
- Europe by day, December 28, 2026: about 3,000 cameras were seen. Look once more on a clear day, and take out what still shows nothing. Only blur, maybe ice or water: `foto-webcam` gletscher-alteck, hagener-huette, obertauern1, pizol, meilerhuette-haus, traunstein-sued, zugspitze-nord, salzburg; `terra-hd` europahuette, hochgratbahn; `bohemian-forest` boubin2, polednorth, poledwest; `ruka7`, Sandbjerg Marina, Storefjell 2 and 3, Dundret at the top. Stood still since the night: `terra-hd` hartsee, moormerland, donaueschingen4, rottau, stoisser-alm; `foto-webcam` kalterersee; `bohemian-forest` gosser, gosser2; the airfields of Aubenas (2), Tuningen (2), Hammelburg and Eggersdorf; `vedetta` alghero-mugoni; Limone sul Garda; the roads F-41 of the Faroe Islands.
- Nottinghamshire: try the 36 cameras that showed only a notice again on a weekday by day. The daily check runs before the source opens, so it never judges the 189 that are in. To do that, start the job by hand on a weekday between 7 and 18 in London.
- The places of the cameras of Croatia: compare the junctions with a map.
- Five panoramas of Swiss mountains (Zuoz, Brigels, Ulrichen, two in the Lumnezia) can come in when the daily check can pass a camera by: [why](docs/decisions.md#what-stays-out).
- The harbor of Brissago on Lake Maggiore (4) stands still since December 25, 2026: look if it sends new pictures again.
- The Northwest Territories were seen only at night: a look by day, at homes close by and at bad lenses. In Inuvik the sun stays down until early January.
- Greece: the live videos of Rhodes, Gavrio, Batsi, Skiathos and Tinos were seen only at night. The places of metar.gr and Meteohellas are the middle of the village: compare with a map. Left out until a look by day: `kerasovo2` and `larissa` of metar.gr, `dasiko_xwrio` and `peiraias2` of Meteohellas, `loutsaforward` of Meteocam, `morpheas1` in Plakias. The picture of Camping Melissi in Sykia stood still for 7 hours: look if it is new each day.
- Not looked at in Greece: the motorways Aegean Motorway, Moreas and Egnatia Odos beyond their start pages, the rest of meteolive.gr (stravon.gr, and 20 cameras of cams.elaticam.com that were down, such as Olympus, Kissavos, Kerkini and Loupata), the videos of livecam.trikalaweb.com (its pictures are only 480 pixels wide), and the pages of single hotels and windsurf clubs.
- More live videos of Greece: 30 searches on YouTube wait for a new day (the quota was used up). Until then: the newest uploads of a channel show its live videos and cost almost nothing.
- The new cameras of the Caribbean were seen only at night: a look by day, at homes close by. In `resorts`: Belize, Bermuda, the Sea Palace, Pink House, the Westin, Casa Malca. Live videos: Marsh Harbour, the Viva Maya, Coral Bay from Sea Grape Hill. Their places are about right, not measured.
- Look again by day: Port and beach cameras of Trinidad (10 more at CSN), a second video of the Viva Maya (`Y9T7xUp6O0Q`), Frank Bay on St. John (`M3RjjMnh3wY`), the Zócalo from above (`_3HCFccLKCw`, it was close on a concert).
- Still nothing open in Cuba, Haiti, Saint Lucia, Grenada, Antigua and Dominica: YouTube searches with two or three words, when the quota is new.
- The best cameras of Beaufort County (the bridges `jpeg24` and `jpeg45`, the marina `jpeg06`, Bay Street `jpeg74`) are good enough for random (`isGood`), but a road list has no way to say so yet.
- The harbors of Húsavík and Vopnafjörður were seen only at night: a look by day, at bad lenses. In Iceland the sun comes up about 11:30 Norwegian time. Of the Outer Hebrides only `castlebay2` is left: is that a smudge on its lens?
- Hawke's Bay in New Zealand (7 cameras at its river mouths and beaches, [the page of its council](https://www.hbrc.govt.nz/webcams), pictures at `https://data.hbrc.govt.nz/webcam/<name>.jpg`) is out, because its server sent no new pictures on 2026-12-27: look again in the first week of January, and add it as a new list when it does. `maraetotaraEast` stays out: its picture has 4.9 MB.
- The server of Nobeoka in Japan refuses some questions (503) that work a moment later. When the daily check hides these cameras again and again, take them out.
- Cameras of Japan that snow, ice or fog covered on the morning of December 28, 2026, so look once more on a clear day, and take out the ones that still show nothing: Tochigi `001`, `002`, `016`; Gunma `133`, `414`, `417`; Hiroshima `105`, `132`; Shimane `0309`; Tottori `045`, `049`, `073`, `138`, `272`; Fukui `5`, `6`, `14`, `30`, `168`, `176`, `177`, `334`, `374`, `995`; Ishikawa `85`; Niigata `now_225`, `228`, `232`, `235`, `238`, `244`, `285` to `288` and `ohkawa`; the national roads `82C03365`, `86C00221` and `8118400117`. Hyogo `86` was still dark, and Gunma `510` stood still since 01:48.
- 14 junctions of Magelang stand in the middle of the city, because no map names them.
- The rivers of Japan (9,865): 30 were seen, at night, and the others never, because no tool may ask for them. Open some by day there, one at a time, and look at homes close by. About 3 in 10 lines say only "River in Hyogo", because Wikidata has no English name for the river. The list is from December 2, 2026: look for a newer copy in summer.
- The harbors around Akureyri (14) were seen only at night: a look by day, at homes close by and at bad lenses. Four more (`krossanes`, `torfunef`, `flotbryggja0`, `flotbryggja1`) did not play: try them once more.
- Semarang in Indonesia: on the morning of December 28, 2026, 39 of its 46 videos answered 404 and only two played, though its own page still names them all. Look again on another day (`node tools/look-at-road-videos.js <folder>`), at homes close by, and take the list out when they stay away.
- Gwangju has an open list of 124 (https://www.gjtic.go.kr/cctvList), but 10 seconds of its videos take 8 to 22 seconds to load in Europe. Daegu (166) was too slow that day too. Its map gets its list from https://car.daegu.go.kr/map/ajax/getCCTVList/ (a POST with `fac_typ_cd=04`).
- Seoul (the list `seoul`): 314 of its 405 were not seen by day, because its server gives one picture each 4 seconds. A look by day, at homes and schools close by. In the list of South Korea 21 of Pohang are left too. Ansan, Gimpo, Gumi and the seen part of Seoul had only the half light before sunrise: homes show in it, small faults of a lens do not.
- Bukovel (2), Kuredu, Cape Verde (2) and the Isle of Man (2) were seen only at night: a look by day, at homes close by and at bad lenses.
- Thailand: three videos at Wong Sawang in Bangkok (`charlie-new-tran-8` to `10`) stood still since 03:03 on December 28, 2026, and are out. They play again: take them off `OUT` in `tools/roads/thailand.js`.
- Toll roads of Indonesia: the page of the authority (https://bpjt.pu.go.id/cctv/) names 1,530 cameras, 384 are in. Look at it again when its list is newer: 640 of Jasa Marga and 43 of two more companies answered 404 on December 28, 2026, because their addresses in it are from May. Of West Bandung 14 videos were too slow that morning.
- Paju in South Korea: 31 of 63 live videos are in. The others did not play in time on a Monday morning: once more at a quiet hour by day there (`node tools/check-leads.js`, the list: https://www.data.go.kr/data/15175754/fileData.do).
- Asan in South Korea: its videos hardly start in Europe on a Monday morning there, so nearly all of its 103 cameras still wait for a look by day. When they stay slow, take them out, as Daegu.
- Seen only in the dark on December 28, 2026: Astrakhan, Aktau and Kyrgyzstan (`videos-of-central-asia`, all 77) and Namibia (`namibia`, all 8). Look by day at homes and at the names. The names of the views at Aktau come from the words of the index.
- The roads of Slovenia (`roads-of-slovenia`) were seen at night and at dusk: a look by day, at bad lenses. Again then: the rest areas Starine (2) and Hrušica and the two at Krška vas, which sent only black, and the viaduct Slivnica and `Pesnica/Pesnica.jpg`, which sent only a notice about personal data. All seven are out, in `OUT` of `tools/roads/roads-of-slovenia.js`.
- The roads of Hong Kong (`roads-of-hong-kong`) were seen only at night on December 28, 2026, 30 on a sheet: a look by day, at homes and at bad lenses.
- Not seen at all, because their robots.txt closes them to tools: 9 volcanoes of `kamchatka` and 25 views of `hong-kong`. Open them in the app. Of Hong Kong `klt`, `hko` and `hk2` were seen by day: the city from far.
- Try again: the traffic videos of Mauritius (38, `stream.myt.mu` answered with 503), and Yaroslavl (278, its pictures were about 16 hours old).
- Seen only in the dark on December 28, 2026: the Via Dutra (5), Câmeras do Tempo (3) and four of DAER (`daer/ftp`). Look by day at homes, at the names and at the places of the Via Dutra and of Neuquén, which are true to about 2 km. Try again: five more cameras of the Via Dutra (São José dos Campos, Jacareí, Guarulhos twice, São Paulo) that stayed black for 14 seconds, and ten of DER-SP that showed a notice or stood still.
- Uruguay: Antel shows its cameras of the coast and of Montevideo at [anteltv.com.uy](https://anteltv.com.uy/camaras). Its player seems to use a token: look before anything else.
- Lombardy: black at night, so not in: Gaver (`gaver-vista-misa`), Olginate, Civate `D`, Arlate, and Baruffini above Tirano (half a picture).
- `towns-of-north-america` (66) and the 39 newest of `alertwest` were seen only at dusk or at night on December 27, 2026: a look by day, at homes close by.
- The 258 newest of `georgia` were seen only at night on December 29, 2026: a look by day, at homes close by.
- The newest of `florida` (57), `georgia`, `alberta` (16), `saskatchewan` (7), `new-brunswick` (5) and `missouri` (24) were seen only at dusk or at night on December 27, 2026: a look by day. The same for `videos-of-iowa` (15) and the 3 newest of `virginia`.
- Pictures seen only in the dark on December 27, 2026: the airfield of Borkum, Markudjik (two), Pechinsko pass and Marconi Beach (two). Look by day if each one shows a real view (`european-views`, `american-views`).
- Live videos seen only at night on December 27, 2026, or by their replay of the day: Yiti in Oman (`lgQ8-E3rJ_4`, its place is known to about 2 km), the bonobos of Kinshasa (`gqP5nBCRbHA`), the gorillas of Kasugho (`YaDkA5CkFXk`), and most of the newest ones of Europe and Taiwan. A look by day there. Did not start in two tries, so once more: Andalo (`5e5cwBZpvfs`), Les Arcs (`BuB981VNriE`), Qixingtan (`j3l32VFi5M8`), Port of Rotterdam (`M09NaBVPjAI`, `_KVWehizoNU`), Loch Arkaig (`--l_qKzu2kE`), Kittery (`XPFYJtkl-oE`).
- Countries that still have no camera: most of Africa and of the Gulf, Pakistan, Bangladesh, Iran, Central Asia, Bolivia, Paraguay, Uruguay, Cuba and many islands of the Pacific. Next try: YouTube with two or three words for each capital and beach, and more hotels that show their own view. No search with a script on ipcamlive: its robots.txt closes it to some tools.
- Famous places and city views, where an open camera has them.
- Good right now: fresh snow, northern lights.
- Rain on the globe.
- The last 24 hours of a camera as a short film.
- A mark in the lists for the sources that allow only non-commercial use, so one switch takes them out the day ads or a price come: ALERTCalifornia, Mississippi, Alberta, Nova Scotia, the Northwest Territories, Madison, Canterbury, Ronco, Hong Kong (`hong-kong`) and Slovenia (`roads-of-slovenia`), about 3,000 cameras, and the live videos of Duluth Harbor Cam, Rovaniemi (`wT8Zhh9MBEE`), Mount Shichimen (`rZckj5mmeXc`, `54NpKx_efis`, `OEPdIuE2ZpU`), Jomsom (`49o6R8BHGBk`), San Pedro de la Paz (`ObSkuOhIqLU`) and the Naruwan Galaxy Hotel in Taitung (`Yo64T79w6Vg`).
- The daily check of the cameras, found on December 28, 2026. Nobody hears it when most sources do not answer: only the log of the job says so. It can stop for good: when more than 10% of the videos are new dead ones, for example after weeks without a key, it hides nothing new and forgets them, so each next day is the same. Pick: let in what fails three days in a row. GitHub skips a daily run now and then: an hourly run could check when the last check is older than 26 hours. Of a source with many new cameras the monthly job tries the first 150 each time, also when they failed before.

## Cameras to look at again

**foto-webcam.eu,** at `foto-webcam.eu/webcam/<name>/`, seen on 2026-12-27:

- Down, their pictures stand still: `grossvenediger`, `kuersingerhuette`, `goldbergkees`, `hochries`, `kalterersee`, and for months `rheinschlucht` and `huaraz` (Peru).

**Squares and streets of Europe,** 56 live videos of 2026-12-31, from Nevsky Avenue to Porto: all seen only at night. Look by day for homes and windows from near, first at Kluczbork (blurred lens), Issime and Middelburg (nearly black). Five older videos of Vigo (`xrYXDI5uAoA`, `ZVgz2e-wMR4`, `gfsJIcCZzlI`, `z1E5ciDe3a0`, `f5gxcYb0XCg`) stood still at 01:00 in the night, as the six that are out: see if they move by day, else take them out. The 39 of the Americas of the same day were seen at night too, but for a few.

**Streets, harbors, railways and ski slopes of Europe and the Americas,** 199 live videos of 2026-12-31 (from `Wwl0slIHKXE` to `6MNpEdsdVQk` in `more-films.json`): all seen only at night. Look by day for homes and windows from near, first at `CeDX7Wb_znU` (the front of an inn), and for small children at `lqBCMgWcDxE` (the tubing hill in Kewaskum). Nearly black at night: `WmCvQQ2eZxg`, `l1kQS8CfLc0`, `IgPTCwR-QXQ`, `v-t7uryGcgI`, `nFClIiAyvFs`, `0NiTovrThdQ`.

**Right town, but the spot is only good to about 1 km:** `n3dsS2bCPcY` (Florence), `56gp_U1l9U0` (Limanowa), `gewBaec-T9Y` (Vsetín), `JN4qZJhKOXs` (Valašské Meziříčí), `Pn0EGVVd0xo` (Sokółka), `qVFjcZGxF_I` (Suwałki), `wYTUpRjSDEI` (Natal), `WLaUIAVkHoM` (Peruíbe), `L7YPEBTgvnA` (Balneário Camboriú), `1a_LPTTnb9U` (Bettendorf), `S_52PweHMs0` (Ciudad Acuña), `A1ehiVX4Rcw` (Pharr), `f1KFEBblZ6E` and `Q8EumEW_Pew` (Montenegro), `XQ9MBlM0kCU`, `oDyk_-FQ3Ac` and `pkHBcvRuyaA` (all three at Avenida Central in Balneário Camboriú), `kSEetQAMiu8` (Davao City), `S2jBKu0D9aA` (Pontianak).

**Live videos that wait for their place:** `n3uc6vJva4I` (a crossing in Saint Petersburg), `TxBe1W07-io` (Ulyanovsk), `SJKMDU0nEHI` (Avenida Atlântica at Rua 1600 in Balneário Camboriú). `yznpQlk0exE` (the crossing of F. Bangoy and Soliman Street in Davao City) waits for room: six share its dot already.

**Volcanoes of Japan,** without a picture on 2026-12-27: 11302, 11303, 50303, 50503, 50603 and 31602 (only black, also without its text).

**Road cameras that went out on 2026-12-27 because they stood still or were broken.** They may work again: try each once more from 2026-12-29, by day, and take the good ones off `BAD_VIEWS`.

- Stood still: Spain `1339`, `162889`, `167598`; Biscay `61`, `62`, `80`; Upper Austria `11/KAM1`, `31/KAM1`, `50/KAM3`; Sweden `39626441`; Gunma `112`, `125`, Fukui `356` and the national roads of Japan `85C02062`, `85C03718`, `85C05795` (`OUT` in their tools).
- Stripes or green: Spain `1084`, `1085`, `168101`, `175019`; Czechia `2582`, `4737`.
- Black at night when they came in or were left out: Spain `164130` (in) and the fish camera `WI_Little_Menomonee_River_near_Freistadt_FISH_CAMERA` (out). Look by day.
- Friuli `baldass` sent only one picture a day, at 19:00, too dark in winter: look in spring. Black by day and by night: Friuli `pietratagliata`, `zoncolan`, Biscay `72` and Sweden `39638048`. Dirty: Spain `164260`, `164262`. Gunma `213` and `313` were seen only with the low sun in a scratched lens: look at noon. Only blur: Seoul `edge6_ch70` and London `00002.00110`.
- Surrey `TMCNVR08/enc_98_kgbv_cam1` came half grey three times on December 27, 2026, and `TMCNVR05/enc_98_152_cam1` hangs upside down with an error text: in when they are whole.
- London turns its cameras: `00001.03703` (a front door), `00001.03660` (a back yard by day, the junction at night) and `00001.04245` (windows) stay out as long as they look there by day.
- Still in, but without a picture on 2026-12-27: Iceland `arnarnesvegur_2` and `_4`, `myvatnsoraefi_1` and `_3`, `vatnsfjardarhals_1` and `_3`, `langidalur_1` and `_3`. Out when they are still empty.
- Still in, but its picture stopped on 2026-12-27 at 01:47 local time: Beaufort County `jpeg31`. Out when it still stands.

**Mount St. Helens, the Loowit fan** (`msh-loowitfan`, USGS): on 2026-12-27 its picture was white, with an error text of the camera on it. In when the text is gone.

**Paranal in Chile** (6 views, `armazones` and `paranal-...`), seen only in the evening: by day, are the first four good enough for random (`isGood`)? The large picture of the telescope on Cerro Armazones from near comes in when it moves again (`archive_webcams/armazonespanosouth` at ESO).
