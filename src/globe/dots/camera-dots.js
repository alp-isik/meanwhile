// A dot for each camera, flat on the ground at its real place: thinner towards the edge of the Earth. It has the same size from far as
// from near, as long as it has the room (dot-size.js): in a crowd the saved ones and the good ones stay large, the others are fine points
// that grow as someone gets closer. The cores of two dots never touch. A saved one has a thin ring. The one that a press would open is
// chosen: it stands out with a white ring, and the dots beside it make room. All of one list are drawn in one go.
//
// The plain live videos and the road cameras are dots of their own, smaller and quieter, and they give way to all the dots before them.
import {
  Color,
  GLSL3,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from "three";
import { DEGREES, EARTH_KM } from "../sphere.js";
import { getGaps, getWays } from "./dot-gaps.js";
import { createDotNumbers } from "./dot-numbers.js";
import { DOT_SIZE, getFullRadius, getGrowth, getRoom, hasRoom } from "./dot-size.js";
import { DOT_STYLE, RIM_END, SPREAD } from "./dot-style.js";

// How large the dots of a list are, and how much of them shows.
export const DOT_LOOKS = {
  best: { size: 1, share: 1 },
  film: { size: 0.9, share: 0.95 },
  road: { size: 0.75, share: 0.9 },
};
// How long new dots take to come, and an entire list to go.
const COME_MS = 180;
const NOWHERE = [9, 9, 9];
const NO_POINTS = new Float32Array();

const isSameList = (a, b) => a.length === b.length && a.every((one, i) => one === b[i]);

const VERTEX = `
in vec3 place;
in float full, saved, gap, ringGap, start, opened;
out vec2 vAt;
out vec3 vTint;
out float vRadius, vDay, vSaved, vShare, vChosen;
uniform float uPixel, uMost, uOn, uClock;
// Where the chosen dot lies, of this list or of another one. Far away from every dot when there is none.
uniform vec3 uChosen, uSun, uColor, uOpenedColor;
// Where the eye is, in two parts: one number of the graphics card is not fine enough at the streets, and the dots would shake.
uniform vec3 uEye, uEyeRest;
uniform int uIndex;
${DOT_SIZE}
void main() {
  vChosen = gl_InstanceID == uIndex ? 1.0 : 0.0;
  vec3 toEye = normalize(cameraPosition - place);
  float room = getRoom(gap / uPixel, ringGap / uPixel);
  float away = distance(place, uChosen) / uPixel;
  float alone = getRadius(room, full);
  float beside = getRadiusBeside(alone, away);
  float on = min(uOn, clamp((uClock - start) / ${COME_MS.toFixed(1)}, 0.0, 1.0));
  float share = getShare(room) * uMost * on * beside / max(0.001, alone) * mix(0.55, 1.0, smoothstep(12.0, 40.0, away));
  vRadius = mix(beside, CHOSEN_RADIUS, vChosen);
  vShare = mix(share, 1.0, vChosen) * smoothstep(0.02, 0.2, dot(place, toEye));
  vSaved = saved * (1.0 - vChosen);
  vTint = mix(uColor, uOpenedColor, opened);
  vDay = smoothstep(-0.1, 0.16, dot(place, uSun));
  vec3 east = normalize(vec3(place.z, 0.0, -place.x));
  vAt = position.xy * max(vRadius * ${SPREAD.toFixed(1)}, vRadius + ${RIM_END.toFixed(1)});
  vec3 fromEye = (place - uEye) - uEyeRest + (east * vAt.x + cross(place, east) * vAt.y) * uPixel;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * fromEye, 1.0);
  if (vShare < 0.01) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
}`;

const FRAGMENT = `
in vec2 vAt;
in vec3 vTint;
in float vRadius, vDay, vSaved, vShare, vChosen;
out vec4 color;
${DOT_SIZE}
${DOT_STYLE}
void main() {
  float away = length(vAt);
  float pixel = fwidth(away);
  color = dotAt(away / vRadius, pixel / vRadius, vRadius, vDay, vSaved, vTint);
  float ring = vChosen * (1.0 - smoothstep(0.4 * pixel, 1.4 * pixel, abs(away - CHOSEN_RING)));
  color = mix(color, vec4(1.0), ring) * vShare;
}`;

// cameras: { all, points } of the first dots. sun: the direction of the sun, from earth.js. look: one of DOT_LOOKS. inFront: the dots that
// these give way to, from now() of a crowd in dot-gaps.js. openedColor: of a camera that the visitor opened before. isOpened(id): if this one
// is such a camera.
export function createCameraDots(
  globe,
  cameras,
  { dotColor, openedColor, isOpened, sun, look, inFront },
) {
  const corners = new PlaneGeometry(2, 2);
  const geometry = new InstancedBufferGeometry();
  geometry.index = corners.index;
  geometry.setAttribute("position", corners.getAttribute("position"));
  // ringGap: how far the ring of a saved camera is. start: when the dot came, on the clock of this list. opened: 1 for a visited one.
  const numbers = createDotNumbers(geometry, {
    place: 3,
    full: 1,
    saved: 1,
    gap: 1,
    ringGap: 1,
    start: 1,
    opened: 1,
  });
  // The dots that came together: { start, all, points, good, inFront, addresses, saved, gap, rings }. addresses and rings: of all saved
  // cameras, as this part heard them last. saved and gap: which of its dots are saved, and their room.
  const parts = [];
  // By address, the number of each dot.
  const numberOf = new Map();

  const uniforms = {
    // How long one pixel of a dot is on the Earth.
    uPixel: { value: 0 },
    uMost: { value: look.share },
    // How much of the entire list shows, while it comes or goes.
    uOn: { value: 0 },
    // In ms. It goes on only while new dots come.
    uClock: { value: 0 },
    uChosen: { value: new Vector3(...NOWHERE) },
    uEye: { value: new Vector3() },
    uEyeRest: { value: new Vector3() },
    uIndex: { value: -1 },
    uSun: { value: sun },
    uColor: { value: new Color(dotColor).convertLinearToSRGB() },
    uOpenedColor: { value: new Color(openedColor).convertLinearToSRGB() },
  };
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  // A pixel of a dot, on a ball of size 1. A dot that grows has larger ones, so its room and its ring grow with it.
  const getPixel = () =>
    globe.getDegreesPerPixel() * DEGREES * getGrowth((globe.view.distance - 1) * EARTH_KM);
  // The size of each dot follows the height alone, and the graphics card does that work. So a zoom costs nothing here for any number of
  // dots.
  mesh.onBeforeRender = () => {
    uniforms.uPixel.value = getPixel();
    const eye = globe.camera.position;
    uniforms.uEye.value.set(Math.fround(eye.x), Math.fround(eye.y), Math.fround(eye.z));
    uniforms.uEyeRest.value.subVectors(eye, uniforms.uEye.value);
    material.uniformsNeedUpdate = true;
  };
  globe.scene.add(mesh);

  // Only new dots, and a list that comes or goes, change with the time.
  let isOn = true;
  let lastMs = 0;
  let allHereAt = 0;
  const endFrames = globe.onFrame((nowMs) => {
    const { uOn, uClock } = uniforms;
    const stepMs = Math.min(50, nowMs - lastMs);
    const step = stepMs / COME_MS;
    lastMs = nowMs;
    uClock.value = Math.min(allHereAt, uClock.value + stepMs);
    uOn.value = isOn ? Math.min(1, uOn.value + step) : Math.max(0, uOn.value - step);
    return uClock.value < allHereAt || uOn.value !== (isOn ? 1 : 0);
  });

  // More dots of this list. They give way to all in front of them, and the ones that are here stay as they are.
  function add({ all, points }, before) {
    const good = Float32Array.from(all, ({ isGood }) => (isGood ? 1 : 0));
    const gap = getGaps(points, good, before);
    const now = uniforms.uClock.value;
    const start = numbers.add(all.length, {
      place: points,
      full: good.map((one) => getFullRadius(look.size, one === 1)),
      gap,
      ringGap: getWays(points, []),
      start: new Float32Array(all.length).fill(now),
      opened: Float32Array.from(all, ({ id }) => (isOpened(id) ? 1 : 0)),
    });
    all.forEach(({ id }, i) => numberOf.set(id, start + i));
    const saved = new Float32Array(all.length);
    const heard = { addresses: [], rings: NO_POINTS, saved, gap };
    parts.push({ start, all, points, good, inFront: before, ...heard });
    allHereAt = now + COME_MS;
    globe.requestDraw();
  }
  add(cameras, inFront);

  // Each list that comes in tells all parts of all lists. Most of the time nothing changed, and that costs no look at the dots.
  function showSavedOfPart(part, addresses, savedDots) {
    const { start, all, points, good, saved } = part;
    if (isSameList(addresses, part.addresses) && isSameList(savedDots.points, part.rings)) {
      return;
    }
    const next = Float32Array.from(all, ({ id }) => (addresses.includes(id) ? 1 : 0));
    if (!isSameList(next, saved)) {
      const ranks = good.map((one, i) => one + 2 * next[i]);
      part.gap = getGaps(points, ranks, part.inFront);
    }
    const gap = part.gap.slice();
    const ringGap = getWays(points, savedDots.points);
    all.forEach((camera, i) => {
      if (next[i] === 1) {
        // Two saved ones side by side: the more important one keeps its place.
        gap[i] = savedDots.getGap(camera) ?? gap[i];
        ringGap[i] = gap[i];
      }
    });
    numbers.put(start, { saved: next, gap, ringGap });
    Object.assign(part, { addresses, saved: next, rings: savedDots.points });
  }

  return {
    add,
    // addresses: of all saved cameras, also of other lists. These get the ring, and room before all others. savedDots: from
    // createSavedDots() in dot-gaps.js.
    showSaved(addresses, savedDots) {
      parts.forEach((part) => showSavedOfPart(part, addresses, savedDots));
      globe.requestDraw();
    },
    // ids: of cameras of any list that were opened now, or are forgotten. Only their own dots change.
    updateOpened(ids) {
      for (const id of ids.filter((one) => numberOf.has(one))) {
        numbers.put(numberOf.get(id), { opened: [isOpened(id) ? 1 : 0] });
      }
      globe.requestDraw();
    },
    // Only one kind of dots shows at a time: those of the cameras or those of the films.
    setVisible(isVisible) {
      mesh.visible = isVisible;
      globe.requestDraw();
    },
    // The same, but they come and go softly.
    setOn(nextIsOn) {
      isOn = nextIsOn;
      globe.requestDraw();
    },
    // For dots that never come back.
    remove() {
      endFrames();
      globe.scene.remove(mesh);
      geometry.dispose();
      material.dispose();
      globe.requestDraw();
    },
    // If the camera with this number in the list has a dot, from where we look now.
    isShown(index) {
      const pixel = getPixel();
      return (
        isOn &&
        hasRoom(getRoom(numbers.get("gap", index) / pixel, numbers.get("ringGap", index) / pixel))
      );
    },
    // How far the camera with this number is from every more important one, on a ball of size 1.
    getGap: (index) => Math.min(numbers.get("gap", index), numbers.get("ringGap", index)),
    // The one dot that stands out. index: its number in this list, or -1 when it is in another one. point: where it lies, or null when
    // none stands out.
    choose(index, point) {
      uniforms.uIndex.value = index;
      uniforms.uChosen.value.set(...(point ?? NOWHERE));
      globe.requestDraw();
    },
  };
}
