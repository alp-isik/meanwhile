// Makes the Earth calm and dark, and then takes it away, so what lies under the canvas shows through. The dots come after it and stay.
import {
  AddEquation,
  CustomBlending,
  GLSL3,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  SrcColorFactor,
  Vector3,
  ZeroFactor,
} from "three";

// After the Earth and its borders, and before the dots.
export const VEIL_ORDER = 0.9;

// What is left of each color of the Earth by day just before the map comes: about the blue of the map.
const DUSK = new Vector3(0.26, 0.36, 0.6);
const [DARK_AT, FADES_FROM] = [0.6, 0.45];

const toSoft = (from, to, value) => {
  const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return share * share * (3 - 2 * share);
};

export function createVeil(globe) {
  const uniforms = { uDusk: { value: new Vector3(1, 1, 1) }, uEarth: { value: 1 } };
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `out vec4 color; uniform vec3 uDusk; uniform float uEarth;
      void main() { color = vec4(uDusk * uEarth, uEarth); }`,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    // What is there, times the color of the veil.
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: ZeroFactor,
    blendDst: SrcColorFactor,
  });
  const mesh = new Mesh(new PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = VEIL_ORDER;
  mesh.visible = false;
  globe.scene.add(mesh);
  return {
    // share: 0 for the Earth as it is, 1 for only what lies under the canvas. day: 0 in the night, when the Earth is dark by itself.
    // Gives how much of the map shows.
    setShare(share, day) {
      const map = toSoft(FADES_FROM, 1, share);
      uniforms.uDusk.value.set(1, 1, 1).lerp(DUSK, day * toSoft(0, DARK_AT, share));
      uniforms.uEarth.value = 1 - map;
      mesh.visible = share > 0;
      return map;
    },
  };
}
