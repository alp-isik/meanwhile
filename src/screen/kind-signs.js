// The quiet sign of each kind of view: a film camera, a photo camera, and a webcam on its foot. The rows of the saved list and of the
// search show them.
import { getExpectedKind } from "../cameras/camera-kind.js";

const drawSign = (lines) => `<svg viewBox="0 0 24 24" aria-hidden="true">${lines}</svg>`;
const VIDEO = drawSign(
  '<path d="M5 7h8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM15 11l6-3v8l-6-3"/>',
);
const SIGNS = {
  live: VIDEO,
  off: VIDEO,
  camera: drawSign(
    '<path d="M5 7.5h2.5L9 5.5h6l1.5 2H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="3.25"/>',
  ),
  webcam: drawSign(
    '<circle cx="12" cy="10" r="6.5"/><circle cx="12" cy="10" r="2.5"/><path d="M12 16.5V20M8 20h8"/>',
  ),
};

export const getSign = (camera) => SIGNS[getExpectedKind(camera)];
