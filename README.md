# Meanwhile

A calm window on the entire world: the Earth as it is right now, with over 100,000 cameras that are open to everybody, and the webcams of Windy on top.

**Live:** [alp.isik.no/meanwhile](https://alp.isik.no/meanwhile/)

![The globe of Meanwhile: the Earth with its clouds, day and night, and blue dots for the cameras](docs/globe.webp)

![A camera in the app: the still water of the Doñana marshes in Spain, with the local time and the weather](docs/camera.webp)

Picture in the camera: [PhenoCam Network](https://phenocam.nau.edu/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped, with the bar of the app under it.

## What you can do

- **See the Earth of this moment:** day and night, the newest clouds from space, the city lights, and the sun and the moon where they really are.
- **Press a dot and look in.** Each light blue dot is a photo, a live video or a webcam: a volcano, a harbor, a road on the Arctic Circle, the South Pole. A small picture comes out of the dot while you turn the globe, and a press on the picture fills the window with it.
- **Find the small warm dot outside of the globe:** the International Space Station, over the place where it is right now, with the live video of NASA.
- **Walk from camera to camera** with two arrows: right through the town, then wider and wider, and left back to the ones that just showed. They work in the small picture over the globe and in a camera that fills the window.
- **Find a view again:** back on the globe the last camera has a ring and its name, and the last 20 stand under your saved ones.
- **Search** 65,000 places, or a thing such as "beach", "trains" or "volcano". A place without a camera shows its clock and its weather.
- **Lean back:** press "Tour" for a tour of the world, follow the sunrise around the Earth, or save your favorites and play them. The bar says when the next place comes. After 10 quiet seconds the buttons go away, on a phone after 30 to 60. In a tour the screen of the phone stays on.

## The hard parts

- **The globe stands at once.** A first Earth of only 40 KB shows before the fine one. From near, [2,402 small pieces](src/globe/earth/sharp-ground.js) make it sharp, and they come in for the whole window at once. [How the Earth loads](src/globe/earth/earth.js)
- **104,713 open cameras, and no two dots touch.** Each dot is as large as the [room around it](src/globe/dots/dot-size.js), and the graphics card does that work. [A test](tests/dot-gaps.test.js) checks all real cameras at five heights.
- **Dead cameras hide themselves, and a broken check cannot empty the globe.** A job asks them once a day, a camera with only a video for its playlist. It cannot judge a few servers that turn it away. When more than half of a source fails, or more than 5% of everything would go, [it hides nothing new](tools/down-list.js), and a source that is out for three days [brings a warning](tools/source-warnings.js).
- **The secret key never reaches the browser.** The app has no server, but for [one small file](windy/worker.js) that adds the key for the webcams of Windy. It answers two kinds of questions, and only for the pages of the app.

## Run it and test it

You need Node.js 22 (from 22.12) or 24 and newer. No key and no account.

```bash
npm install
npm run dev        # the app with the live cameras
npm run dev:saved  # the same app with saved answers, and no other host is asked
npm test           # all tests, they ask no live service
npm run lint
npm run build
```

Built with plain JavaScript modules, [three.js](https://threejs.org/) and Vite, with no framework, [MapLibre](https://maplibre.org/) for the street map, and [hls.js](https://github.com/video-dev/hls.js) for the live videos in Firefox. Vitest, ESLint and Prettier check it.

For another moment or place, add this to the address:

- `?view=night` or `?view=62,26,1.9` (latitude, longitude, distance) opens another side of the Earth, and `#rovaniemi-napapiiri` a camera.
- Only with `npm run dev:saved`: `?at=2026-12-25T21:30Z` shows another moment, `?line=slow` (or `fast`) the wait of a real line, `?broken=pictures` (or `weather`, `clouds`, `station`, `windy`, `deep`, `old`) a service that is down, and `?dots=ff7f9f` another color of the dots.

## Find your way in the project

- [What was decided, and why](docs/decisions.md), by topic.
- [What comes next](PLAN.md).
- [How it came to be](devlog/README.md), with pictures.
- [The scripts that make the maps and the lists](docs/tools.md).
- [The small server part for Windy](windy/README.md), and how to get a key of your own for it while you work on the app.

## More to know

- **Where the dots stand:** at volcanoes, on coasts, in national parks, in the Alps, at telescopes and at the South Pole, and along the roads of whole countries. Cameras close together share one dot, and its label says how many there are. Come down to the streets, and each has its own.
- **The 67,000 webcams of Windy** show when you choose "Webcams" at the top right, spread over the side of the Earth that you see, and more come when you zoom in. Under "All" their dots come only when you zoom in. They show the last 24 hours, not now.
- **By hand:** drag the globe or throw it, and zoom with the wheel or two fingers. Close to the ground the Earth goes over into a dark street map, down to single streets. In a photo that is wider than your phone, a drag looks around, and two fingers or a double tap show it whole.
- **By keyboard:** `/` searches, the arrow keys turn the globe and walk from camera to camera, `+` and `-` zoom, Enter shows the small picture of the camera in the middle and then opens it, the left and right keys lead from one small picture to the next, `R` a random one, `T` starts and stops the tour, `S` saves the camera, `V` changes between all, photos, live videos and webcams, Escape goes back.
- **Nothing starts by itself:** no sound, no video and no jump to another place.

## Your data

No account, no cookies from the app, no counting of visitors. What you save and the addresses of the last 5,000 cameras that you looked at stay in your browser, and one press clears those. When a live video opens, YouTube gets your internet address and data from your browser (its [terms](https://www.youtube.com/t/terms), and the [privacy policy of Google](https://policies.google.com/privacy)). Before that, only small stills load from there: of a live video whose small picture you look at on the globe, and of those that you saved or saw last, when you open the list of your saved cameras. A webcam of Windy loads from windy.com when you open it, and the short video of a camera of feratel from feratel.com: each then gets your internet address. **About** in the app says the rest.

## Where it all comes from

More than 50 sources: weather services, road offices, volcano watchers, observatories and NASA. Many have an open license. Others write none, or strict ones: their cameras are in because the owner shows them to everybody, and go out the same day when the owner asks. [The list of sources](docs/sources.md) has every name, link and license. The finest land is by [EOX](https://cloudless.eox.at) and contains modified Copernicus Sentinel data 2016. The live videos of YouTube, the webcams of Windy and the short videos of feratel show only in their own players.

## License

© 2026 Alp Işık. All rights reserved. No license, on purpose: you can read the code and learn from it, but not reuse it. The pictures and the data belong to [their sources](docs/sources.md).
