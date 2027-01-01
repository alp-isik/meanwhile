// The borders of the countries on land: thin lines that keep their width on the screen. They are light with a soft dark edge, so they show
// on forests, sand, snow and clouds, and they are fainter at night. A border that countries do not agree on is dashed. The lines come
// after the Earth, and the exact ones only when someone comes near. Both files are made by tools/build-borders.js.
import {
  GLSL3,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
} from "three";
import { askUntilHere } from "../../data/next-ask.js";
import { takeBreath } from "../../take-breath.js";
import { DEGREES, toSpherePoint } from "../sphere.js";

const FADE_MS = 900;
// The exact lines take the place of the others below so many degrees for one pixel. Both look the same there.
const NEAR_DEGREES = 0.04;
// They load a bit before that.
const LOAD_DEGREES = 0.07;
// A longer piece would leave its parallel: the graphics card draws it straight.
const LONGEST_DEGREES = 1;
const LINES_AT_ONCE = 40;
// Four numbers for each point: where it lies, and how far along its line. A dashed line starts at DASHED, and OUTSIDE is a point beside
// the end of a line.
const NUMBERS = 4;
const DASHED = 10;
const OUTSIDE = -1;

const VERTEX = `
// The two ends of this piece, and the points before and after it.
in vec4 before, start, end, after;
out float vAway, vShare, vDay, vAlong;
uniform vec2 uWindow;
uniform vec3 uSun;
uniform float uHalf;
vec2 toPixels(vec4 point) {
  vec4 at = projectionMatrix * modelViewMatrix * vec4(point.xyz, 1.0);
  return at.xy / at.w * uWindow * 0.5;
}
vec2 getWay(vec2 a, vec2 b, vec2 other) {
  vec2 way = b - a;
  float far = length(way);
  return far < 0.001 ? other : way / far;
}
void main() {
  vec4 here = position.x < 0.0 ? start : end;
  vec3 toEye = normalize(cameraPosition - here.xyz);
  vShare = smoothstep(0.04, 0.35, dot(here.xyz, toEye));
  bool isHidden = min(start.w, end.w) < 0.0 || max(dot(start.xyz, cameraPosition), dot(end.xyz, cameraPosition)) < 1.0;
  if (isHidden) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec2 a = toPixels(start), b = toPixels(end);
  vec2 way = getWay(a, b, vec2(1.0, 0.0));
  // Two pieces share the corner between them, so they never lie over each other.
  vec2 next = position.x < 0.0 ? getWay(toPixels(before), a, way) : getWay(b, toPixels(after), way);
  vec2 middle = getWay(vec2(0.0), way + next, way);
  vec2 side = vec2(-middle.y, middle.x) / max(0.6, dot(middle, way));
  vAway = position.y * uHalf;
  vAlong = here.w;
  vDay = smoothstep(-0.1, 0.16, dot(here.xyz, uSun));
  vec2 spot = (position.x < 0.0 ? a : b) + side * vAway;
  gl_Position = vec4(spot / uWindow * 2.0, 0.0, 1.0);
}`;

const FRAGMENT = `
in float vAway, vShare, vDay, vAlong;
out vec4 color;
// uPixel: how long one pixel of the page is on the Earth. uNear: from 0 to 1 on the way down.
uniform float uOn, uPixel, uNear;
const vec3 EDGE = vec3(0.02, 0.05, 0.1);
// The dashes lie still on the ground. A closer look cuts each one softly in two.
float dashAt(float along) {
  float size = log2(uPixel * 9.0);
  float part = along / exp2(ceil(size));
  float soft = 0.08;
  vec2 at = abs(fract(vec2(part, part * 2.0)) - 0.5);
  vec2 dash = smoothstep(vec2(0.27 + soft), vec2(0.27 - soft), at);
  return mix(dash.x, dash.y, ceil(size) - size);
}
void main() {
  float away = abs(vAway);
  float pixel = fwidth(vAway);
  float wide = mix(0.5, 0.7, uNear);
  float core = 1.0 - smoothstep(wide - 0.5 * pixel, wide + 0.5 * pixel, away);
  float edge = 1.0 - smoothstep(0.3, wide + 1.6, away);
  vec3 light = mix(vec3(0.72, 0.82, 0.95), vec3(1.0, 0.98, 0.93), vDay);
  float coreShare = core * mix(mix(0.36, 0.6, vDay), mix(0.42, 0.66, vDay), uNear);
  float edgeShare = edge * mix(0.2, 0.38, vDay);
  float share = vShare * uOn * (vAlong >= ${DASHED.toFixed(1)} ? dashAt(vAlong - ${DASHED.toFixed(1)}) : 1.0);
  color = mix(vec4(EDGE, 1.0) * edgeShare, vec4(light, 1.0), coreShare) * share;
}`;

// Adds a line of the file to the numbers for the graphics card, with a point outside at both ends.
function addLine(numbers, line, parts, first) {
  let [longitude, latitude] = [line[0] / parts, line[1] / parts];
  let [x, y, z] = toSpherePoint(latitude, longitude);
  let along = first;
  numbers.push(x, y, z, OUTSIDE, x, y, z, along);
  for (let i = 2; i < line.length; i += 2) {
    const [east, north] = [line[i] / parts, line[i + 1] / parts];
    const pieces = Math.ceil(Math.max(Math.abs(east), Math.abs(north)) / LONGEST_DEGREES);
    for (let piece = 1; piece <= pieces; piece++) {
      const share = piece / pieces;
      const next = toSpherePoint(latitude + north * share, longitude + east * share);
      along += Math.hypot(next[0] - x, next[1] - y, next[2] - z);
      [x, y, z] = next;
      numbers.push(x, y, z, along);
    }
    longitude += east;
    latitude += north;
  }
  numbers.push(x, y, z, OUTSIDE);
}

// All lines of a file, one behind the other. A slow phone draws between them.
export async function toNumbers({ parts, agreed, disputed }) {
  const numbers = [];
  for (const [i, line] of [...agreed, ...disputed].entries()) {
    addLine(numbers, line, parts, i < agreed.length ? 0 : DASHED);
    if (i % LINES_AT_ONCE === LINES_AT_ONCE - 1) {
      await takeBreath();
    }
  }
  return new Float32Array(numbers);
}

async function loadLines(name) {
  const response = await fetch(`./globe/${name}.json`, { priority: "low" });
  if (!response.ok) {
    throw new Error(`${name}.json answered ${response.status}`);
  }
  return toNumbers(await response.json());
}

// Each piece reads four points that follow each other, from one list of all points.
function createGeometry(numbers) {
  const corners = new PlaneGeometry(2, 2);
  const geometry = new InstancedBufferGeometry();
  geometry.index = corners.index;
  geometry.setAttribute("position", corners.getAttribute("position"));
  const points = new InstancedInterleavedBuffer(numbers, NUMBERS);
  ["before", "start", "end", "after"].forEach((name, i) =>
    geometry.setAttribute(name, new InterleavedBufferAttribute(points, NUMBERS, i * NUMBERS)),
  );
  geometry.instanceCount = numbers.length / NUMBERS - 3;
  return geometry;
}

// sun: the direction of the sun, from earth.js.
export function createBorders(globe, sun) {
  const uniforms = {
    uWindow: { value: new Vector2() },
    uSun: { value: sun },
    uHalf: { value: 2.6 },
    uPixel: { value: 0 },
    uNear: { value: 0 },
    uOn: { value: 0 },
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
  let far = null;
  let near = null;
  let isNearAsked = false;
  let startMs = null;

  async function show(name) {
    const mesh = new Mesh(createGeometry(await loadLines(name)), material);
    mesh.frustumCulled = false;
    // Over the Earth, and under the dots.
    mesh.renderOrder = 0.5;
    globe.scene.add(mesh);
    globe.requestDraw();
    return mesh;
  }

  // Without the lines the Earth is whole too, so they are only asked for again.
  const ask = (name, take) =>
    askUntilHere(() =>
      show(name).then(
        (mesh) => {
          take(mesh);
          return true;
        },
        (error) => {
          console.error(error);
          return false;
        },
      ),
    );

  globe.onFrame((nowMs) => {
    const degrees = globe.getDegreesPerPixel();
    if (far === null) {
      return false;
    }
    if (!isNearAsked && degrees < LOAD_DEGREES) {
      isNearAsked = true;
      ask("borders-near", (mesh) => (near = mesh));
    }
    const isNear = near !== null && degrees < NEAR_DEGREES;
    far.visible = !isNear;
    if (near !== null) {
      near.visible = isNear;
    }
    uniforms.uWindow.value.set(globe.size.width, globe.size.height);
    uniforms.uPixel.value = degrees * DEGREES;
    uniforms.uNear.value = Math.min(1, Math.max(0, 1.2 - degrees / 0.05));
    startMs ??= nowMs;
    uniforms.uOn.value = Math.min(1, (nowMs - startMs) / FADE_MS);
    return uniforms.uOn.value < 1;
  });

  return { load: () => ask("borders-far", (mesh) => (far = mesh)) };
}
