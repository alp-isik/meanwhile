// The dot of the space station: a small warm light that floats outside of the Earth. It is no camera on the ground, so it faces the eye
// and does not lie flat, and it goes away only where the Earth really covers it. A saved one has a thin ring, and the one that a press
// would open a white one, as the cameras have.
import { Color, GLSL3, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { VIEW_DEGREES } from "../globe/seat.js";
import { DEGREES } from "../globe/sphere.js";

// Over the dots on the ground and the tail.
const ORDER = 1.5;
const COME_MS = 600;

// spot: a point as the eye sees it. Gives 0 where the Earth is before it, with a soft edge of one pixel.
export const COVER = `
uniform mat4 uSight;
float getShown(vec3 spot) {
  vec3 earth = (uSight * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 way = normalize(spot);
  float pass = length(cross(way, earth));
  float pixel = max(fwidth(pass), 1e-6);
  return length(spot) < dot(way, earth) ? 1.0 : smoothstep(1.0 - pixel, 1.0 + pixel, pass);
}`;

// How long one pixel of the page is, for each step away from the eye.
export const getPixelShare = ({ size }) =>
  (2 * Math.tan((VIEW_DEGREES / 2) * DEGREES)) / size.height;

const VERTEX = `
const float REACH = 16.0;
out vec2 vAt;
out vec3 vSpot;
uniform vec3 uPlace;
uniform float uPixel;
void main() {
  vAt = position.xy * REACH;
  vec4 spot = viewMatrix * vec4(uPlace, 1.0);
  spot.xy += vAt * uPixel * -spot.z;
  vSpot = spot.xyz;
  gl_Position = projectionMatrix * spot;
}`;

const FRAGMENT = `
const float CORE = 3.0;
const float LIGHT = 15.0;
const float SAVED_RING = 7.0;
const float CHOSEN_RING = 9.0;
const vec3 RIM_COLOR = vec3(0.012, 0.03, 0.075);
in vec2 vAt;
in vec3 vSpot;
out vec4 color;
uniform vec3 uColor;
uniform float uOn, uSaved, uChosen;
${COVER}
void main() {
  float away = length(vAt);
  float pixel = fwidth(away);
  float core = 1.0 - smoothstep(CORE - 0.6 * pixel, CORE + 0.6 * pixel, away);
  float halo = 0.6 * pow(max(0.0, 1.0 - away / LIGHT), 2.2);
  // It takes the light away around the core, so the dot shows on snow and clouds too.
  float rim = 0.7 * (1.0 - smoothstep(CORE + 0.6, CORE + 3.0, away));
  vec4 around = vec4(uColor, 0.6) * halo * (1.0 - 0.6 * rim);
  around += vec4(RIM_COLOR, 1.0) * rim * (1.0 - around.a);
  float saved = 0.85 * uSaved * (1.0 - uChosen) * (1.0 - smoothstep(0.4 * pixel, 1.4 * pixel, abs(away - SAVED_RING)));
  float chosen = uChosen * (1.0 - smoothstep(0.4 * pixel, 1.4 * pixel, abs(away - CHOSEN_RING)));
  around = mix(mix(around, vec4(uColor, 1.0), saved), vec4(1.0), chosen);
  color = mix(around, vec4(uColor, 1.0), core) * getShown(vSpot) * uOn;
}`;

// point: x, y and z of the dot. After a change of its numbers the next drawing shows them.
export function createStationDot(globe, point, color) {
  const uniforms = {
    uPlace: { value: new Vector3() },
    uSight: { value: globe.camera.matrixWorldInverse },
    uPixel: { value: 0 },
    uColor: { value: new Color(color).convertLinearToSRGB() },
    uOn: { value: 0 },
    uSaved: { value: 0 },
    uChosen: { value: 0 },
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
  const mesh = new Mesh(new PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = ORDER;
  mesh.onBeforeRender = () => {
    uniforms.uPlace.value.fromArray(point);
    uniforms.uPixel.value = getPixelShare(globe);
    material.uniformsNeedUpdate = true;
  };
  globe.scene.add(mesh);

  let lastMs = 0;
  globe.onFrame((nowMs) => {
    const { uOn } = uniforms;
    uOn.value = Math.min(1, uOn.value + Math.min(50, nowMs - lastMs) / COME_MS);
    lastMs = nowMs;
    return uOn.value < 1;
  });
  globe.requestDraw();

  function set(uniform, isOn) {
    uniform.value = isOn ? 1 : 0;
    globe.requestDraw();
  }

  return {
    showSaved: (isSaved) => set(uniforms.uSaved, isSaved),
    choose: (isChosen) => set(uniforms.uChosen, isChosen),
    setVisible(isVisible) {
      mesh.visible = isVisible;
      globe.requestDraw();
    },
  };
}
