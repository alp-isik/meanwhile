// The part of a picture that its camera shows. Not every browser can crop an <img>.
import { getShownSize } from "../cameras/picture-frame.js";

export function cutOut(image, crop) {
  const { naturalWidth: width, naturalHeight: height } = image;
  const { top = 0, left = 0 } = crop;
  const cut = Object.assign(
    document.createElement("canvas"),
    getShownSize({ width, height }, crop),
  );
  cut.getContext("2d").drawImage(image, (-width * left) / 100, (-height * top) / 100);
  return cut;
}
