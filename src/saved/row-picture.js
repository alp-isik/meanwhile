// The small picture of a row in the saved list, from the best place that each kind of camera has. All give an image that is ready to show,
// or fail.
import { hasOnlyVideo } from "../cameras/camera-kind.js";
import { getTilePicture } from "../data/camera-pictures.js";
import { isFilm } from "../films/films.js";
import { getFirstFrame } from "./first-frame.js";
import { keepFrame, readFrame } from "./kept-frames.js";
import { getYoutubeStill } from "./youtube-still.js";

async function loadImage(address) {
  const image = new Image();
  image.src = address;
  await image.decode();
  return image;
}

async function getFrameImage(camera, signal) {
  let frame = await readFrame(camera.id);
  if (frame === null) {
    frame = await getFirstFrame(camera, signal);
    await keepFrame(camera.id, frame);
  }
  const address = URL.createObjectURL(frame);
  return loadImage(address).finally(() => URL.revokeObjectURL(address));
}

// signal: ends a video that loads for its first picture.
export async function getRowPicture(camera, signal) {
  if (isFilm(camera)) {
    return getYoutubeStill(camera.youtube);
  }
  if (hasOnlyVideo(camera)) {
    return getFrameImage(camera, signal);
  }
  return loadImage((await getTilePicture(camera)).address);
}
