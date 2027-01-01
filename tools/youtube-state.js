// Asks the YouTube Data API which live videos still play. The key comes only from the environment, and stands in no error.
const API = "https://www.googleapis.com/youtube/v3/";
const ANSWER_MS = 20000;
// So many ids fit into one question.
const MOST_IDS = 50;

async function ask(what, options) {
  const response = await fetch(`${API}${what}?${new URLSearchParams(options)}`, {
    headers: { "X-Goog-Api-Key": process.env.YOUTUBE_KEY },
    signal: AbortSignal.timeout(ANSWER_MS),
  });
  const answer = await response.json();
  if (!response.ok) {
    throw new Error(`YouTube says: ${answer.error.message}`);
  }
  return answer.items;
}

async function askVideos(ids) {
  const videos = [];
  for (let start = 0; start < ids.length; start += MOST_IDS) {
    const id = ids.slice(start, start + MOST_IDS).join(",");
    videos.push(...(await ask("videos", { part: "snippet,status", id })));
  }
  return videos;
}

function findProblem(video) {
  if (video === undefined) {
    return "is gone";
  }
  if (video.snippet.liveBroadcastContent !== "live") {
    return "is not live";
  }
  return video.status.embeddable ? null : "may not be shown here any more";
}

// The newest films of a channel stand in a playlist, with the id of the channel in its name: "UCabc" has "UUabc".
async function findLiveOfChannel(channelId) {
  const playlistId = channelId.replace(/^UC/, "UU");
  const newest = await ask("playlistItems", {
    part: "contentDetails",
    playlistId,
    maxResults: MOST_IDS,
  });
  const videos = await askVideos(newest.map(({ contentDetails }) => contentDetails.videoId));
  return videos.filter((video) => findProblem(video) === null);
}

// films: { id, youtube, source } of each. Gives { film, problem, channelId } of each one that does not play. channelId is null for a
// video that is gone: YouTube does not say any more whose it was.
export async function findDeadFilms(films) {
  const videos = new Map(
    (await askVideos(films.map(({ youtube }) => youtube))).map((v) => [v.id, v]),
  );
  return films
    .map((film) => {
      const video = videos.get(film.youtube);
      const { channelId = null, title = "" } = video?.snippet ?? {};
      return { film, problem: findProblem(video), channelId, title };
    })
    .filter(({ problem }) => problem !== null);
}

// What a title says about its place: without its dates, times, signs and the words that each stream has.
const EMPTY_WORDS =
  /\b(?:live|stream|streaming|livestream|cam|camera|webcam|now|24|7|hd|4k|uhd|hours?|the)\b/g;
const toWords = (text) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\d+/g, " ")
    .replace(EMPTY_WORDS, " ")
    .split(/[^\p{L}]+/u)
    .filter((word) => word.length > 0);
const LEAST_LETTERS = 4;

// If a title names the town or the spot of the camera.
function namesPlace(title, { name, spot }) {
  const words = new Set(toWords(title));
  return toWords(`${name} ${spot}`).some((word) => word.length >= LEAST_LETTERS && words.has(word));
}

// The new video of a stream that came back, or null when it is not clear: the same channel, the same title, our place in it, and no second
// video that fits as well.
export function findNewVideo({ film, title }, others) {
  const words = toWords(title).join(" ");
  const same = others.filter((other) => toWords(other.snippet.title).join(" ") === words);
  return same.length === 1 && namesPlace(title, film) ? same[0].id : null;
}

// Names the dead films. When the channel of one sends other live films now, their ids stand under it: often it is the same camera with
// a new id. Gives { the old id: the new one } where that is clear. tools/refresh-lists.js puts them in the lists. After endsAt it asks no
// channel more.
export async function printDeadFilms(dead, films, endsAt = Infinity) {
  const used = new Set(films.map(({ youtube }) => youtube));
  const found = [];
  for (const one of dead) {
    const { film, problem, channelId } = one;
    console.log(`${film.id} (${film.youtube}, ${film.source.name}) ${problem}`);
    // A channel can hide its list. The other films still count.
    const mayAsk = channelId !== null && Date.now() < endsAt;
    const live = mayAsk ? await findLiveOfChannel(channelId).catch(() => []) : [];
    const others = live.filter(({ id }) => !used.has(id));
    const newVideo = findNewVideo(one, others);
    for (const other of others) {
      const end = other.id === newVideo ? " (the same camera)" : "";
      console.log(`  live now: ${other.id} ${other.snippet.title}${end}`);
    }
    if (newVideo !== null) {
      found.push([film.youtube, newVideo]);
    }
  }
  // Two dead films with the same title: nobody knows which one came back.
  const counts = Map.groupBy(found, ([, newVideo]) => newVideo);
  return Object.fromEntries(found.filter(([, newVideo]) => counts.get(newVideo).length === 1));
}
