// The Earth in the globe: its maps, and the sun of this moment on it. A small copy of the maps comes first, so the Earth stands at
// once. The fine maps take its place, and then the newest clouds fade in.
import {
  CanvasTexture,
  DataTexture,
  GLSL3,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  Texture,
  Vector3,
} from "three";
import { loadEarthPhoto } from "../../data/earth-photo.js";
import { EARTH_FRAGMENT, EARTH_VERTEX } from "./earth-shader.js";
import { createSharpGround } from "./sharp-ground.js";
import { toSpherePoint } from "../sphere.js";
import { getSunPoint } from "../sky/sun.js";

const MAPS = { uEarth: "earth", uLights: "lights", uSeasons: "seasons" };
// A tone that changes nothing: the middle of each color.
const EVEN_TONE = new Uint8Array([128, 128, 128, 255]);
const CLOUDS_FADE_MS = 1500;
// Newer clouds come in more slowly, so nobody sees a jump.
const NEWER_CLOUDS_MS = 6000;

// The maps have the north in their first row, so nothing is turned over.
function setUp(texture, { hasSmallCopies, sharpness }) {
  texture.flipY = false;
  texture.wrapS = RepeatWrapping;
  texture.generateMipmaps = hasSmallCopies;
  texture.minFilter = hasSmallCopies ? LinearMipmapLinearFilter : LinearFilter;
  texture.anisotropy = sharpness;
  texture.needsUpdate = true;
  return texture;
}

// The picture is unpacked beside the page, so the globe keeps moving.
async function loadMap(folder, name, { sharpness, priority }) {
  const response = await fetch(`${folder}${name}.webp`, { priority });
  if (!response.ok) {
    throw new Error(`${folder}${name}.webp answered ${response.status}`);
  }
  const picture = await createImageBitmap(await response.blob());
  return setUp(new Texture(picture), {
    hasSmallCopies: ["earth", "lights"].includes(name),
    sharpness,
  });
}

export function createEarth(globe) {
  const sharpness = globe.renderer.capabilities.getMaxAnisotropy();
  const uniforms = {
    uEarth: { value: null },
    uLights: { value: null },
    uSeasons: { value: null },
    uPhoto: { value: null },
    uPhotoShare: { value: 0 },
    uNewerPhoto: { value: null },
    uNewerShare: { value: 0 },
    uSun: { value: new Vector3() },
    uMonth: { value: 0 },
    uGround: { value: null },
    uLamps: { value: null },
    uTable: { value: null },
    uTone: { value: null },
  };
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: EARTH_VERTEX,
    fragmentShader: EARTH_FRAGMENT,
    uniforms,
  });
  const mesh = new Mesh(new SphereGeometry(1, 192, 96), material);
  const sharp = createSharpGround(globe, uniforms, loadTone);
  const missingFineMaps = { ...MAPS };
  let shownPhoto = null;

  function setTime(date) {
    const sun = getSunPoint(date);
    uniforms.uSun.value.set(...toSpherePoint(sun.latitude, sun.longitude));
    uniforms.uMonth.value = date.getUTCMonth() + (date.getUTCDate() - 15) / 30 + 12;
    globe.requestDraw();
  }

  // Each map that comes shows, also when another one does not, and leaves maps. Without a map of the ground there is no Earth.
  async function showMaps(folder, maps, priority) {
    const answers = await Promise.allSettled(
      Object.entries(maps).map(async ([uniform, name]) => {
        const map = await loadMap(folder, name, { sharpness, priority });
        uniforms[uniform].value?.dispose();
        uniforms[uniform].value = map;
        delete maps[uniform];
      }),
    );
    if (uniforms.uEarth.value !== null) {
      globe.scene.add(mesh);
    }
    globe.requestDraw();
    const failed = answers.find(({ status }) => status === "rejected");
    if (failed !== undefined) {
      throw failed.reason;
    }
  }

  // Only the finest land needs it, so it loads on the way there. Without it that land keeps its own tone.
  async function loadTone() {
    try {
      uniforms.uTone.value = await loadMap("./globe/", "tone", { sharpness, priority: "low" });
    } catch (error) {
      console.error(error);
      const even = new DataTexture(EVEN_TONE, 1, 1);
      even.needsUpdate = true;
      uniforms.uTone.value = even;
    }
  }

  // Takes a uniform from 0 to 1.
  async function fadeIn(uniform, ms) {
    let startMs = null;
    let end;
    await new Promise((resolve) => {
      end = globe.onFrame((nowMs) => {
        startMs ??= nowMs;
        uniform.value = Math.min(1, (nowMs - startMs) / ms);
        if (uniform.value === 1) {
          resolve();
        }
        return uniform.value < 1;
      });
      globe.requestDraw();
    });
    end();
  }

  // The older photo stays until the newer one shows whole, so the sky is never empty.
  async function changeClouds(texture) {
    uniforms.uNewerPhoto.value = texture;
    await fadeIn(uniforms.uNewerShare, NEWER_CLOUDS_MS);
    uniforms.uPhoto.value.dispose();
    uniforms.uPhoto.value = texture;
    uniforms.uNewerPhoto.value = null;
    uniforms.uNewerShare.value = 0;
  }

  // Shows the newest photo, and gives its days in words.
  async function showClouds() {
    const photo = await loadEarthPhoto(Date.now(), shownPhoto?.newness);
    if (photo === null) {
      return shownPhoto.days;
    }
    const texture = setUp(new CanvasTexture(photo.picture), { hasSmallCopies: true, sharpness });
    if (shownPhoto === null) {
      uniforms.uPhoto.value = texture;
      fadeIn(uniforms.uPhotoShare, CLOUDS_FADE_MS);
    } else {
      changeClouds(texture);
    }
    shownPhoto = photo;
    return photo.days;
  }

  return {
    uniforms,
    // True as soon as there is a map to show.
    isHere: () => uniforms.uEarth.value !== null,
    setTime,
    showFirst: () => showMaps("./globe/first/", { ...MAPS }, "high"),
    // Who calls it again gets only the maps that did not come.
    async showFine() {
      await showMaps("./globe/", missingFineMaps, "low");
      sharp.start();
    },
    showClouds,
  };
}
