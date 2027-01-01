// The small pictures of the saved cameras that have only a live video, in a store of this browser. It has nothing to do with the store of
// the saved addresses, so a full one never costs a saved camera. Whatever fails here means only: there is no picture.
const STORE = "meanwhile-frames";
// Enough for the box of a row on a fine screen.
const WIDTH = 240;
const QUALITY = 0.8;

const getAddress = (id) => new URL(`saved-frame/${encodeURIComponent(id)}`, location.href).href;

// The picture of this moment of the video as a small JPEG. Fails when the browser may not read it.
export async function takeFrame(video) {
  const canvas = document.createElement("canvas");
  const height = Math.round((WIDTH * video.videoHeight) / video.videoWidth);
  Object.assign(canvas, { width: WIDTH, height });
  canvas.getContext("2d").drawImage(video, 0, 0, WIDTH, height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
  if (blob === null) {
    throw new Error("The video gave no picture");
  }
  return blob;
}

export async function keepFrame(id, blob) {
  try {
    const store = await caches.open(STORE);
    await store.put(getAddress(id), new Response(blob));
  } catch {
    // Full, or turned off.
  }
}

// Gives the picture, or null.
export async function readFrame(id) {
  try {
    const store = await caches.open(STORE);
    const answer = await store.match(getAddress(id));
    return answer === undefined ? null : await answer.blob();
  } catch {
    return null;
  }
}

// ids: the saved cameras. The pictures of all others go.
export async function forgetOtherFrames(ids) {
  try {
    const store = await caches.open(STORE);
    const wanted = new Set(ids.map(getAddress));
    const others = (await store.keys()).filter(({ url }) => !wanted.has(url));
    await Promise.all(others.map((request) => store.delete(request)));
  } catch {
    // A store that is turned off holds nothing.
  }
}
