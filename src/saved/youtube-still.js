// The small picture that YouTube keeps of a live video. It loads only for a saved one, when its row in the open list comes into view.
// The first one is of the stream of now, and not every video has it.
const NAMES = ["mqdefault_live", "mqdefault"];
// For a video that is gone YouTube sends a gray card, smaller than each real picture.
const CARD_WIDTH = 120;

async function load(address) {
  const image = new Image();
  image.referrerPolicy = "no-referrer";
  image.src = address;
  await image.decode();
  if (image.naturalWidth <= CARD_WIDTH) {
    throw new Error(`${address} is the card of a video that is gone`);
  }
  return image;
}

export async function getYoutubeStill(id) {
  const [now, usual] = NAMES.map((name) => `https://i.ytimg.com/vi/${id}/${name}.jpg`);
  return load(now).catch(() => load(usual));
}
