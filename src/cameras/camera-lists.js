// The camera lists: which ones are here, how each one loads, and how its dots come onto the globe. A visitor sees the best cameras and
// videos first. The plain live videos, the road cameras and the webcams of Windy fill the globe around them.
import { createDotParts, cutParts, mixParts } from "../globe/dots/dot-parts.js";
import { DEGREES, EARTH_KM, joinPoints } from "../globe/sphere.js";
import { FILMS } from "../films/films.js";
import { loadMoreFilms, looksLikeMoreFilm } from "../films/more-films.js";
import { STATION, isStation } from "../station/station.js";
import { askUntilHere } from "../data/next-ask.js";
import { takeBreath, takeRest } from "../take-breath.js";
import { NEAR, createWindyDots } from "../windy/windy-dots.js";
import { isWindyAddress } from "../windy/windy.js";
import { hasOnlyVideo, isOfKind } from "./camera-kind.js";
import { createCameras, findNearestOfAll, loadCameras } from "./cameras.js";
import counts from "./counts.json";
import { askForDown, countWithoutDown } from "./down.js";
import { canPlayStreams } from "./play-stream.js";
import { ROAD_COUNTRY_NAMES, findRoadCountry, loadRoads } from "./roads/roads.js";

// What fills the globe around the best ones of each kind, the best first. filmsAlone: the same videos as films, for who sees only
// videos, where they give way to no camera. roads: all road cameras with a picture. roadPicturesAlone and roadVideosAlone: the ones of them
// without and with a live video, for who sees only photos or only videos, so none gives its dot to one that does not show. roadVideos: the
// road cameras that have only a live video, and no picture. windy: the webcams of Windy between all of ours, only from near. windyAlone:
// the same for who sees only webcams, from any height, where they give way to no camera.
const MORE_OF_KIND = {
  all: ["films", "roads", "roadVideos", "windy"],
  pictures: ["roadPicturesAlone"],
  films: ["filmsAlone", "roadVideosAlone", "roadVideos"],
  webcams: ["windyAlone"],
};
// Two lists that grow at the same time: the new dots of each one give way to those of the other, or two would lie on each other.
const BESIDE = { roads: "roadVideos", roadVideos: "roads", roadVideosAlone: "roadVideos" };
const ROADS_ALONE = { pictures: "roadPicturesAlone", films: "roadVideosAlone" };

// windy: from createWindy(), or null when this app has no way to ask them.
// station: the space station, from createStation(), or null. It is in none of the lists: no town, no walk and no tour leads to it.
// createDots(cameras, look, inFront): gives their dots. look: "best", "film" or "road". inFront: the points that they give way to.
// onDots(): other dots show now. onList(name): the list "films" or one of the "roads" is here in full, or the "station".
export function createCameraLists({ windy, station = null, createDots, onDots, onList }) {
  // Each list here is { cameras, dots }, or null until it comes.
  const kinds = { all: null, pictures: null, films: null, webcams: null };
  const more = {
    films: null,
    filmsAlone: null,
    roads: null,
    roadPicturesAlone: null,
    roadVideosAlone: null,
    roadVideos: null,
    windy: null,
    windyAlone: null,
  };
  // The best ones of the kind that shows, and in more the lists around them.
  const shown = { kind: "all", cameras: null, dots: null, more: [] };

  // Asked before all else, so the first dots do not wait for it.
  const getDown = askForDown();
  // The addresses that do not work today. Each list leaves them out as it comes in, so nothing else has to know of them.
  let down = new Set();
  const isUp = ({ id }) => !down.has(id);
  // How many work today, of all lists, also of those that come later.
  let countsToday = counts;

  // ---------- What shows ----------

  const getMore = (kind) =>
    MORE_OF_KIND[kind].map((name) => more[name]).filter((one) => one !== null);

  function showKind(kind) {
    for (const [name, { dots }] of Object.entries(kinds)) {
      dots.setVisible(name === kind);
    }
    station?.setVisible(kind === "all" || kind === "films");
    Object.assign(shown, { kind, ...kinds[kind] });
    showMore();
    askRoadsAlone(kind);
  }

  function showMore() {
    shown.more = getMore(shown.kind);
    for (const one of Object.values(more)) {
      one?.dots.setVisible(shown.more.includes(one));
    }
    hearDots();
  }

  // By place: how far its nearest camera is, in degrees. Also of one without a dot: then the dot of another one is as near.
  const cameraWays = new Map();

  function hearDots() {
    cameraWays.clear();
    onDots();
  }

  function getCameraWay(place) {
    if (shown.cameras === null) {
      return Infinity;
    }
    if (!cameraWays.has(place)) {
      const seen = [shown, ...shown.more].filter((one) => !isWindyList(one) || one.hasDots());
      const all = seen.map(({ cameras }) => ({ cameras }));
      cameraWays.set(place, findNearestOfAll(all, place).km / EARTH_KM / DEGREES);
    }
    return cameraWays.get(place);
  }

  const isWindyList = (one) => one === more.windy || one === more.windyAlone;

  // Any other webcam of Windy that is here already, or null: for random and the tour, when no far one comes.
  function pickWebcam(here) {
    const webcams = (more.windyAlone?.cameras.all ?? []).filter(({ id }) => id !== here?.id);
    return webcams[Math.floor(Math.random() * webcams.length)] ?? null;
  }

  // ---------- The best ones ----------

  async function start() {
    const [loaded, downToday] = await Promise.all([loadCameras(), getDown()]);
    down = downToday.hidden;
    countsToday = countWithoutDown(counts, downToday, loaded.all);
    const best = [...FILMS, ...loaded.all].filter(isUp);
    // One kind at a time, or a phone stands still. Nobody sees or uses one before all of them are here.
    const ready = {};
    for (const kind of Object.keys(kinds)) {
      await takeBreath();
      const cameras = createCameras(best.filter((camera) => isOfKind(camera, kind)));
      ready[kind] = { cameras, dots: createDots(cameras, "best") };
      ready[kind].dots.setVisible(false);
    }
    Object.assign(kinds, ready);
  }

  // ---------- The plain live videos and the road cameras ----------

  // name: of a list in more. look and inFront: as in createDots(). They come in a few frames, never all in one.
  async function addToMore(name, all, look, inFront) {
    const addPart = (cameras, before) => createDots(cameras, look, before);
    for (const part of cutParts(all)) {
      await takeBreath();
      const next = createCameras(part);
      more[name] ??= { cameras: createCameras([]), dots: createDotParts(inFront, addPart) };
      more[name].dots.add(next);
      more[name].cameras.add(next);
      more[BESIDE[name]]?.dots.keepFree(next.points);
      showMore();
    }
  }

  let moreFilmsLoading = null;
  let areMoreFilmsHere = false;

  async function startMoreFilms() {
    const films = mixParts((await loadMoreFilms()).filter(isUp));
    await addToMore("films", films, "film", kinds.all.cameras.points);
    await addToMore("filmsAlone", films, "film", kinds.films.cameras.points);
    kinds.all.cameras.addToRound(films);
    kinds.films.cameras.addToRound(films);
    areMoreFilmsHere = true;
    more.windy?.giveWay();
    onList("films");
  }

  // Loads their list one time, however often it is asked. Gives true when it is here. The best ones come first.
  function askMoreFilms() {
    if (kinds.all === null) {
      return Promise.resolve(false);
    }
    moreFilmsLoading ??= startMoreFilms().then(
      () => true,
      (error) => {
        console.error(error);
        moreFilmsLoading = null;
        return false;
      },
    );
    return moreFilmsLoading;
  }

  // The countries whose road cameras are here.
  const roadCountriesHere = new Set();
  // By country: a promise that gives true when its list is here.
  const roadsLoading = new Map();
  let lastTurn = Promise.resolve();

  function getPointsBeforeRoads() {
    // Without the list of the cameras, the webcams of Windy still come.
    const points = kinds.all?.cameras.points ?? new Float32Array();
    return more.films === null ? points : joinPoints(points, more.films.cameras.points);
  }

  // All road cameras with a picture that are here, and by kind how many of them went through its list of the roads alone. A kind is in it
  // from the first time that its filter shows: most visitors never ask for one.
  const roadsHere = [];
  const roadsAlone = new Map();
  let aloneTurn = Promise.resolve();

  function getPointsBeforeRoadsAlone(kind) {
    const { points } = kinds[kind].cameras;
    return kind === "films" && more.filmsAlone !== null
      ? joinPoints(points, more.filmsAlone.cameras.points)
      : points;
  }

  async function addRoadsAlone() {
    for (const [kind, count] of roadsAlone) {
      const next = roadsHere.slice(count).filter((camera) => isOfKind(camera, kind));
      roadsAlone.set(kind, roadsHere.length);
      await addToMore(ROADS_ALONE[kind], next, "road", getPointsBeforeRoadsAlone(kind));
    }
  }

  function askRoadsAlone(kind) {
    if (ROADS_ALONE[kind] === undefined || roadsAlone.has(kind)) {
      return;
    }
    roadsAlone.set(kind, 0);
    aloneTurn = lastTurn
      .then(addRoadsAlone)
      .then(() => onList("roads"))
      .catch(console.error);
    lastTurn = aloneTurn;
  }

  async function addRoads(cameras) {
    const videos = cameras.filter(hasOnlyVideo);
    const pictures = cameras.filter((camera) => !hasOnlyVideo(camera));
    await addToMore("roads", pictures, "road", getPointsBeforeRoads());
    await addToMore("roadVideos", videos, "road", getPointsBeforeWindy());
    roadsHere.push(...pictures);
    await addRoadsAlone();
  }

  async function startRoads(country) {
    // The live videos keep their place before the roads.
    const [rows] = await Promise.all([loadRoads(country), askMoreFilms()]);
    // The dots of two countries never come in one frame.
    const added = lastTurn.then(() => addRoads(rows.filter(isUp)));
    // One that fails holds up no other country.
    lastTurn = added.catch(() => {});
    await added;
    roadCountriesHere.add(country);
    more.windy?.giveWay();
    onList("roads");
  }

  function askRoadsOf(country) {
    if (!roadsLoading.has(country)) {
      const loading = startRoads(country).then(
        () => true,
        (error) => {
          console.error(error);
          roadsLoading.delete(country);
          return false;
        },
      );
      roadsLoading.set(country, loading);
    }
    return roadsLoading.get(country);
  }

  // Loads the list of each country one time, however often it is asked. Gives true when all are here. The other cameras come first.
  async function askRoads(countries) {
    if (kinds.all === null) {
      return false;
    }
    const answers = await Promise.all(countries.map(askRoadsOf));
    await aloneTurn;
    return answers.every((isHere) => isHere);
  }

  // ---------- The webcams of Windy ----------

  // Between ours they give way to all of them, so there they come after our last list. One that comes later still, such as for who saves
  // data, takes its room from them.
  let areOurListsHere = false;

  function getPointsBeforeWindy() {
    return [more.roads, more.roadVideos]
      .filter((one) => one !== null)
      .reduce((points, { cameras }) => joinPoints(points, cameras.points), getPointsBeforeRoads());
  }

  // isOnGlobe(): false in a camera.
  function startWindy(globe, isOnGlobe) {
    more.windy = createWindyDots(globe, windy, {
      farthest: NEAR,
      mayShow: () => areOurListsHere && shown.kind === "all" && isOnGlobe(),
      getPointsBefore: getPointsBeforeWindy,
      addDots: (cameras, inFront) => createDots(cameras, "road", inFront),
      onChange: hearDots,
    });
    more.windyAlone = createWindyDots(globe, windy, {
      farthest: Infinity,
      mayShow: () => shown.kind === "webcams" && isOnGlobe(),
      getPointsBefore: () => new Float32Array(),
      addDots: (cameras, inFront) => createDots(cameras, "film", inFront),
      onChange: hearDots,
    });
    showMore();
  }

  // ---------- The space station ----------

  let stationLoading = null;

  // Gives true when it is on the globe.
  function askStation() {
    if (kinds.all === null || !isUp(STATION)) {
      return Promise.resolve(false);
    }
    stationLoading ??= station.load().then((isHere) => {
      if (isHere) {
        onList("station");
      } else {
        stationLoading = null;
      }
      return isHere;
    });
    return stationLoading;
  }

  // ---------- All of them ----------

  // One after the other, so the globe is full from the first look and no frame waits. Who saves data gets them only near. The lists that
  // do not come are asked again behind it.
  async function loadAll() {
    let missing = navigator.connection?.saveData
      ? []
      : [askMoreFilms, ...ROAD_COUNTRY_NAMES.map((country) => () => askRoads([country]))];

    async function askMissing() {
      const failed = [];
      for (const askList of missing) {
        await takeRest();
        if (!(await askList())) {
          failed.push(askList);
        }
      }
      missing = failed;
      return missing.length === 0;
    }

    await askUntilHere(askMissing);
    areOurListsHere = true;
    if (station !== null) {
      await takeRest();
      await askUntilHere(askStation);
    }
  }

  // The camera or the film with this address, or null. The lists come in any order, so each one may still be missing.
  const find = (id) =>
    kinds.all?.cameras.findByAddress(id) ??
    more.films?.cameras.findByAddress(id) ??
    more.roads?.cameras.findByAddress(id) ??
    more.roadVideos?.cameras.findByAddress(id) ??
    windy?.find(id) ??
    station?.find(id) ??
    null;

  // The address is one of a road camera, a plain live video, a webcam of Windy or the space station, and its list is not here. A list
  // comes in parts, so a camera can be here before all of its list is.
  function isWaitingFor(id) {
    if (find(id) !== null) {
      return false;
    }
    if (isStation(id)) {
      return station !== null;
    }
    const country = findRoadCountry(id);
    if (country !== null) {
      return !roadCountriesHere.has(country);
    }
    if (windy !== null && isWindyAddress(id)) {
      return true;
    }
    return !areMoreFilmsHere && looksLikeMoreFilm(id);
  }

  // Gives true when Windy answered, also when it does not have this webcam any more.
  const askWindyOf = (id) =>
    windy.askWebcam(id).then(
      () => true,
      () => false,
    );

  // Loads the list that isWaitingFor() waits for. Gives true when it is here.
  function askListOf(id) {
    if (isStation(id)) {
      return askStation();
    }
    if (windy !== null && isWindyAddress(id)) {
      return askWindyOf(id);
    }
    const country = findRoadCountry(id);
    return country === null ? askMoreFilms() : askRoads([country]);
  }

  // The lists whose cameras this browser can play. Their dots show either way, but nobody is led to one that stays dark.
  const leaveOutDead = (some) =>
    some.filter((one) => one === null || one !== more.roadVideos || canPlayStreams());

  // The nearest one of ours, also when it has no dot from so far. Of all kinds for the webcams: nobody knows all of those.
  function findNearest(place, kind) {
    const among = kind === "webcams" ? "all" : kind;
    const ours = leaveOutDead([kinds[among], ...getMore(among)]).filter(
      (one) => one !== null && one !== more.windy,
    );
    return findNearestOfAll(
      ours.map(({ cameras }) => ({ cameras })),
      place,
    );
  }

  // For a town: the nearest plain live video, else the nearest road camera of all road lists, else a webcam that is here, or null.
  function findMoreInTown(place, kind, mostKm) {
    const roadLists = [more.roads, more.roadPicturesAlone, more.roadVideosAlone, more.roadVideos];
    const found = leaveOutDead(getMore(kind))
      .map((one) => ({
        camera: one.cameras.findInTown(place, mostKm),
        isRoad: roadLists.includes(one),
      }))
      .filter(({ camera }) => camera !== null);
    if (found.length === 0 || !found[0].isRoad) {
      return found[0]?.camera ?? null;
    }
    const roads = createCameras(found.filter(({ isRoad }) => isRoad).map(({ camera }) => camera));
    return roads.findNearest(place).camera;
  }

  // Those that the search finds by their name, whatever kind shows, or null. The roads are too many for its few lines: a town leads to
  // them.
  function getNamed() {
    if (kinds.all === null) {
      return null;
    }
    const films = more.films?.cameras.all ?? [];
    const flying = station?.getCameras() ?? [];
    return [...kinds.all.cameras.all, ...films, ...flying];
  }

  // Those of the kind that shows, for the sunrise tour. The roads and Windy have no part in it.
  function getNamedShown() {
    if (shown.cameras === null) {
      return [];
    }
    const hasFilms = shown.kind === "all" || shown.kind === "films";
    return [...shown.cameras.all, ...((hasFilms && more.films?.cameras.all) || [])];
  }

  // As in createCameraDots(), for the dots of all lists.
  function showSaved(addresses, savedDots) {
    for (const one of [...Object.values(kinds), ...Object.values(more)]) {
      one?.dots.showSaved(addresses, savedDots);
    }
    station?.showSaved(addresses);
  }

  function updateOpened(ids) {
    for (const one of [...Object.values(kinds), ...Object.values(more)]) {
      one?.dots.updateOpened(ids);
    }
  }

  // How far the dot of a camera is from every more important one, on a ball of size 1. Infinity without a dot.
  function getGap({ id }) {
    for (const { cameras, dots } of [shown, ...shown.more]) {
      const index = cameras?.all.findIndex((camera) => camera.id === id) ?? -1;
      if (index !== -1) {
        return dots.getGap(index);
      }
    }
    return Infinity;
  }

  return {
    shown,
    showKind,
    showSaved,
    updateOpened,
    getGap,
    pickWebcam,
    showsWindy: () => shown.more.some((one) => isWindyList(one) && one.hasDots()),
    // Only webcams may show, and Windy does not answer.
    isWaitingForWindy: () => shown.kind === "webcams" && more.windyAlone?.isSilent() === true,
    // Loads the best ones. showKind() may come only after it.
    start,
    startWindy,
    loadAll,
    askMoreFilms,
    askRoads,
    isWaitingFor,
    askListOf,
    find,
    findNearest,
    getCameraWay,
    getNamed,
    getNamedShown,
    getBest: (kind) => kinds[kind],
    findMoreInTown,
    // The lists that a walk may lead to.
    getShownToVisit: () => (shown.cameras === null ? [] : [shown, ...leaveOutDead(shown.more)]),
    getCounts: () => countsToday,
  };
}
