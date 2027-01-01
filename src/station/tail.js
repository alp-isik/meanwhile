// The tail of the space station: a thin line over the way that it just flew, fading to nothing, so people see that it moves. It faces
// the eye, and goes behind the Earth together with the dot.
import { Color, DoubleSide, GLSL3, Mesh, PlaneGeometry, ShaderMaterial } from "three";
import { COVER, getPixelShare } from "./station-dot.js";

// So many points of the way make a smooth line.
export const TAIL_POINTS = 8;
// The length in pixels of the page, from far as from near: seven times the width of the dot.
export const TAIL_PIXELS = 42;
const WIDTH_PIXELS = 1.2;
// Over the dots on the ground, and under the dot of the station.
const ORDER = 1.4;

// Two corners for each point of the way, one on each side.
const VERTEX = `
out float vShare;
out vec3 vSpot;
uniform vec3 uWay[${TAIL_POINTS}];
uniform float uPixel;
void main() {
  int at = gl_VertexID / 2;
  vec3 place = (viewMatrix * vec4(uWay[at], 1.0)).xyz;
  vec3 along = mat3(viewMatrix) * (uWay[max(at - 1, 0)] - uWay[min(at + 1, ${TAIL_POINTS - 1})]);
  vec3 aside = normalize(cross(along, place));
  vSpot = place + aside * position.x * ${WIDTH_PIXELS.toFixed(1)} * uPixel * -place.z;
  // uv.y is 1 at the dot and 0 at the end.
  vShare = 0.9 * pow(uv.y, 1.5);
  gl_Position = projectionMatrix * vec4(vSpot, 1.0);
}`;

const FRAGMENT = `
in float vShare;
in vec3 vSpot;
out vec4 color;
uniform vec3 uColor;
${COVER}
void main() {
  color = vec4(uColor, 1.0) * vShare * getShown(vSpot);
}`;

// way: x, y and z of each point, the newest first. After a change of its numbers the next drawing shows them.
export function createTail(globe, way, color) {
  const uniforms = {
    uWay: { value: way },
    uSight: { value: globe.camera.matrixWorldInverse },
    uPixel: { value: 0 },
    uColor: { value: new Color(color).convertLinearToSRGB() },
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
    side: DoubleSide,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1, 1, TAIL_POINTS - 1), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = ORDER;
  mesh.onBeforeRender = () => {
    uniforms.uPixel.value = getPixelShare(globe);
    material.uniformsNeedUpdate = true;
  };
  globe.scene.add(mesh);
  return { setVisible: (isVisible) => (mesh.visible = isVisible) };
}
