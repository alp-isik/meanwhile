// Answers for the open services, saved once, so pictures and tests ask nobody. It runs in the page before the app.
// The address can hold: ?at=2026-12-25T12:00Z for another moment, ?line=fast or ?line=slow for a normal line and a slow phone line, ?broken=pictures (or
// weather, or clouds, or station, or windy, deep for Sentinel-2) for a service that is down, or old for pictures of some hours ago, and ?dots=ff7f9f for another color of the camera dots.
{
  const wanted = new URLSearchParams(location.search);
  const CAMERAS = [
    "C1452601",
    "C0651008",
    "C1454405",
    "C0167400",
    "C0951208",
    "C1453507",
    "C1250907",
    "C0352307",
  ];
  // This camera is down, so the service answers a grey card, without a time.
  const CAMERA_WITHOUT_PICTURE = "C0167101";
  // Two places with a file of their own: #parainen-prostvik has a picture of only 720 pixels, and #muonio is down.
  const FILE_BY_VIEW = { C0252608: "C0162801", C1457508: CAMERA_WITHOUT_PICTURE };
  // The other hosts with a camera, and its saved file.
  const FILE_BY_HOST = {
    "next.api.npolar.no": "ny-alesund",
    "media.turismefgc.cat": "vall-de-nuria",
    "www.eso.org": "paranal",
    "images.geonet.org.nz": "raoul-island",
    "www.vegagerdin.is": "reynisfjall",
    "kamera.atlas.vegvesen.no": "C1452601",
    "phenocam.nau.edu": "vermilion-cliffs",
    "izana.aemet.es": "teide",
    "camera.mics.kaiho.mlit.go.jp": "raoul-island",
    "gml.noaa.gov": "south-pole",
    "www.nps.gov": "vermilion-cliffs",
    "app.projecte4estacions.com": "vall-de-nuria",
    "www.ctio.noirlab.edu": "paranal",
    "www.meteogalicia.gal": "teide",
    "meteo.arso.gov.si": "vall-de-nuria",
    "www.foto-webcam.eu": "warnemunde",
    "dadesobertes.fgc.cat": "vall-de-nuria",
  };
  // A volcano without a saved picture shows Redoubt.
  const VOLCANOES = ["kilauea-v1-cam", "kilauea-kw-cam", "shishaldin_brpk", "redoubt", "ys-lake"];
  const LATENCY_MS = { fast: 60, slow: 560 };
  const BYTES_PER_MS = { fast: 2500, slow: 200 };
  const PICTURE_AGE_MS = 4 * 60 * 1000;

  if (wanted.has("dots")) {
    document.documentElement.style.setProperty("--camera-dot", `#${wanted.get("dots")}`);
  }

  // The Earth asks for fewer pixels on a slow line.
  if (wanted.get("line") === "slow") {
    Object.defineProperty(navigator, "connection", { value: { effectiveType: "3g" } });
  }

  if (wanted.has("at")) {
    const RealDate = Date;
    const shift = RealDate.parse(wanted.get("at")) - RealDate.now();
    window.Date = class extends RealDate {
      constructor(...values) {
        super(...(values.length === 0 ? [RealDate.now() + shift] : values));
      }
      static now() {
        return RealDate.now() + shift;
      }
    };
  }

  // Which file answers an address, and with which part of ?broken= it goes down.
  function findAnswer({ hostname, pathname, searchParams }) {
    if (hostname === "gibs.earthdata.nasa.gov") {
      const [row, column] = pathname.match(/(\d+)\/(\d+)\.jpg$/).slice(1);
      return { file: `nasa/${row}-${column}.jpg`, part: "clouds" };
    }
    if (hostname === "tiles.maps.eox.at") {
      const name = pathname.split("/").slice(-3).join("-");
      return { file: `deep/${name}`, part: "deep" };
    }
    if (hostname === "weathercam.digitraffic.fi") {
      const view = pathname.slice(1, -4);
      const sample = CAMERAS[Number(view.slice(1)) % CAMERAS.length];
      const name = FILE_BY_VIEW[view] ?? (CAMERAS.includes(view) ? view : sample);
      const size = searchParams.has("thumbnail") ? "-small" : "";
      return { file: `cameras/${name}${size}.jpg`, part: "pictures" };
    }
    if (hostname === "volcview.wr.usgs.gov") {
      const [camera, picture] = pathname.split("/").slice(-2);
      const size = picture === "current-medium.jpg" ? "-small" : "";
      const name = VOLCANOES.includes(camera) ? camera : "redoubt";
      return { file: `cameras/${name}${size}.jpg`, part: "pictures" };
    }
    if (hostname === "usgs-nims-images.s3.amazonaws.com") {
      const size = pathname.startsWith("/thumbnail/") ? "-small" : "";
      return { file: `cameras/lees-ferry${size}.jpg`, part: "pictures" };
    }
    if (hostname === "opendata.dwd.de") {
      const size = pathname.endsWith("_400.jpg") ? "-small" : "";
      return { file: `cameras/warnemunde${size}.jpg`, part: "pictures" };
    }
    if (hostname === "www.data.jma.go.jp") {
      const file = pathname.endsWith(".jpg") ? "fuji.jpg" : "japan-page.html";
      return { file: `cameras/${file}`, part: "pictures" };
    }
    if (hostname in FILE_BY_HOST) {
      return { file: `cameras/${FILE_BY_HOST[hostname]}.jpg`, part: "pictures" };
    }
    // Every webcam of Windy is the same one, with an empty player.
    if (hostname.startsWith("meanwhile-windy.") && pathname.startsWith("/webcams/")) {
      return { file: "windy/one-webcam.json", part: "windy" };
    }
    if (hostname.startsWith("meanwhile-windy.") && pathname.startsWith("/clusters/")) {
      return { part: "windy", box: pathname };
    }
    if (hostname === "api.open-meteo.com") {
      const latitudes = searchParams.get("latitude").split(",").map(Number);
      const degrees = latitudes.map((latitude) => Math.round(30 - Math.abs(latitude) * 0.55));
      return { file: "weather.json", part: "weather", degrees };
    }
    return null;
  }

  // An image that asks another host gets the saved file too. The first time it takes as long as the line, after that the browser has it.
  const loaded = new Set();
  const realSource = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
  Object.defineProperty(HTMLImageElement.prototype, "src", {
    ...realSource,
    async set(address) {
      const url = new URL(address, location.href);
      if (url.origin === location.origin || ["blob:", "data:"].includes(url.protocol)) {
        realSource.set.call(this, address);
        return;
      }
      const answer = findAnswer(url);
      if (answer === null || wanted.get("broken") === answer.part) {
        realSource.set.call(this, "data:,");
        return;
      }
      const file = `/tests/saved-answers/${answer.file}`;
      const line = wanted.get("line");
      if (line !== null && !loaded.has(url.href)) {
        const { size } = await (await realFetch(file)).blob();
        await wait(LATENCY_MS[line] + size / BYTES_PER_MS[line]);
      }
      loaded.add(url.href);
      realSource.set.call(this, file);
    },
  });

  // Made-up webcams for one box of the Earth: up to 40 large towns in it, for a list of Windy may not be saved.
  let townsLoading = null;
  async function makeWebcams(box) {
    townsLoading ??= realFetch("/src/places/big-places.json", { headers: { accept: "*/*" } });
    const { names, latitudes, longitudes } = await (await townsLoading).clone().json();
    const [zoom, row, column] = box.split("/").slice(2).map(Number);
    const count = 8 * 2 ** (zoom - 4);
    const isInside = (_, i) =>
      Math.floor(((latitudes[i] + 90) / 180) * count) === row &&
      Math.floor(((longitudes[i] + 180) / 360) * count) === column;
    return names
      .map((name, i) => [i + 1, `${name} › North`, name, "", latitudes[i], longitudes[i]])
      .filter(isInside)
      .slice(0, 40);
  }

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const realFetch = window.fetch;
  window.fetch = async (address, options) => {
    const url = new URL(address.url ?? address, location.href);
    const line = wanted.get("line");
    // The orbit of the space station is a file of our own.
    if (wanted.get("broken") === "station" && url.pathname.endsWith("/station.json")) {
      return new Response(null, { status: 404 });
    }
    const age = wanted.get("broken") === "old" ? 5 * 60 * 60 * 1000 : PICTURE_AGE_MS;
    // The times of the pictures that we copy (savedParks in plugin.js), for the moment of ?at=.
    if (url.pathname.endsWith("/parks/parks.json")) {
      if (wanted.get("broken") === "pictures") {
        return new Response(null, { status: 404 });
      }
      const times = await (await realFetch(address, options)).json();
      const takenAt = new Date(Date.now() - age).toISOString();
      return Response.json(Object.fromEntries(Object.keys(times).map((name) => [name, takenAt])));
    }
    if (url.origin === location.origin) {
      return realFetch(address, options);
    }
    const answer = findAnswer(url);
    if (answer === null || wanted.get("broken") === answer.part) {
      throw new TypeError(`${url.hostname} is blocked here`);
    }
    if (answer.box !== undefined) {
      await wait(LATENCY_MS[line] ?? 0);
      return Response.json(await makeWebcams(answer.box));
    }
    const saved = await realFetch(`/tests/saved-answers/${answer.file}`);
    const file = await saved.blob();
    // Only a few of the many parts of the Earth are saved. For the others the server gives its page.
    if (file.type === "text/html") {
      return new Response(null, { status: 404 });
    }
    if (line !== null) {
      await wait(LATENCY_MS[line] + file.size / BYTES_PER_MS[line]);
    }
    if (answer.degrees !== undefined) {
      const weather = JSON.parse(await file.text());
      const all = answer.degrees.map((degrees) => ({
        ...weather,
        current: { ...weather.current, temperature_2m: degrees },
      }));
      return Response.json(all.length === 1 ? all[0] : all);
    }
    if (answer.file.includes(CAMERA_WITHOUT_PICTURE)) {
      return new Response(file);
    }
    return new Response(file, {
      headers: { "last-modified": new Date(Date.now() - age).toUTCString() },
    });
  };
}
