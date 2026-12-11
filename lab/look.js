// The drawn look: flat colour with one hard shadow band, prints from our
// own sheet, glowing eyes on the visor screens, and ink lines.
// Own GLSL for WebGL and own numbers throughout.
import * as THREE from 'three';
import { drawSheet, SHEET } from './prints.js?v=7';

export const EYE_STYLES = ['off', 'dot', 'bar', 'slit', 'square', 'tall', 'ring', 'happy', 'sleepy', 'cross'];
export const BLINK_EVERY = 3.5; // seconds between blinks
export const BLINK_TAKES = 0.24; // seconds a blink lasts

// Our sun: 38 degrees up, from the rider's front left.
export const SUN = new THREE.Vector3(0.55, 0.78, 0.62).normalize();
const SHADE = new THREE.Color('#a4a6da');

// The print sheet as a texture. Returns null where there is no canvas.
export function makePrints() {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = SHEET;
    canvas.height = SHEET;
    drawSheet(canvas.getContext('2d'));
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  } catch (err) {
    console.error('prints', err);
    return null;
  }
}

// ---------- the wear material ----------
const VERT = /* glsl */ `
attribute vec3 color;
attribute float screen;
attribute vec2 uvPrint;
attribute vec2 uvFace;
varying vec3 vColor;
varying vec3 vNormalV;
varying vec2 vPrint;
varying vec2 vFace;
varying float vScreen;
#include <common>
#include <skinning_pars_vertex>
void main() {
  vColor = color;
  vPrint = uvPrint;
  vFace = uvFace;
  vScreen = screen;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  vNormalV = normalize(transformedNormal);
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
}
`;

const FRAG = /* glsl */ `
uniform sampler2D uPrints;
uniform float uHasPrints;
uniform vec3 uSun;
uniform vec3 uShade;
uniform float uBand;
uniform float uTime;
uniform float uBlinkAt;
uniform float uEyeOn;
uniform vec3 uEyeColour;
uniform float uEyeStyle;
uniform float uEyeSize;
uniform float uEyeGap;
uniform float uSeed;
varying vec3 vColor;
varying vec3 vNormalV;
varying vec2 vPrint;
varying vec2 vFace;
varying float vScreen;

float roundBox(vec2 p, vec2 half, float r) {
  vec2 q = abs(p) - half + vec2(r);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}
// distance to one eye's outline; p is measured from the eye's middle,
// with x pointing away from the nose. s is the eye size.
float eyeShape(vec2 p, float s) {
  float k = uEyeStyle;
  float circle = length(p) - s;
  if (k < 1.5) return circle;
  if (k < 2.5) return roundBox(p, vec2(s * 1.5, s * 0.42), s * 0.4);
  if (k < 3.5) {
    float c = cos(0.42);
    float n = sin(0.42);
    vec2 q = vec2(c * p.x - n * p.y, n * p.x + c * p.y);
    return roundBox(q, vec2(s * 1.55, s * 0.3), s * 0.12);
  }
  if (k < 4.5) return roundBox(p, vec2(s * 0.9, s * 0.9), s * 0.22);
  if (k < 5.5) return roundBox(p, vec2(s * 0.5, s * 1.25), s * 0.45);
  if (k < 6.5) return abs(length(p) - s * 0.78) - s * 0.26;
  if (k < 7.5) return max(abs(length(p + vec2(0.0, s * 0.45)) - s * 0.95) - s * 0.24, -(p.y + s * 0.2));
  if (k < 8.5) return max(circle, p.y - s * 0.12);
  float a = roundBox(vec2(p.x + p.y, p.x - p.y) * 0.7071, vec2(s * 1.2, s * 0.26), s * 0.1);
  float b = roundBox(vec2(p.x - p.y, p.x + p.y) * 0.7071, vec2(s * 1.2, s * 0.26), s * 0.1);
  return min(a, b);
}

void main() {
  vec3 base = vColor;
  // how far shut the eyes are: 0 open, 1 shut
  float t = mod(uTime + uSeed * ${BLINK_EVERY.toFixed(2)}, ${BLINK_EVERY.toFixed(2)}) / ${BLINK_TAKES.toFixed(2)};
  float u = (uTime - uBlinkAt) / ${BLINK_TAKES.toFixed(2)};
  float shut = max(1.0 - abs(clamp(t, 0.0, 1.0) * 2.0 - 1.0), 1.0 - abs(clamp(u, 0.0, 1.0) * 2.0 - 1.0));

  if (uHasPrints > 0.5 && vPrint.x >= 0.0) {
    vec2 at = vPrint;
    // a drawn face has its shut-eyed twin one cell to the right
    if (vScreen > 1.5 && shut > 0.5) at.x += 0.25;
    vec4 print = texture2D(uPrints, at);
    base = mix(base, print.rgb, print.a);
  }

  vec3 glow = vec3(0.0);
  if (vScreen > 0.5 && vScreen < 1.5 && uEyeOn > 0.5) {
    float s = uEyeSize;
    vec2 p = vec2(abs(vFace.x) - uEyeGap * 0.5, vFace.y);
    p.y /= max(1.0 - shut * 0.94, 0.06);
    float d = eyeShape(p, s);
    float aa = max(fwidth(d), 0.0004);
    float inside = 1.0 - smoothstep(-aa, aa, d);
    float halo = exp(-max(d, 0.0) / (s * 0.8)) * 0.3 * (1.0 - shut * 0.7);
    glow = mix(uEyeColour, vec3(1.0), 0.2) * inside + uEyeColour * halo * (1.0 - inside);
  }

  vec3 n = normalize(vNormalV);
  if (!gl_FrontFacing) n = -n;
  vec3 sunV = normalize(mat3(viewMatrix) * uSun);
  float facing = dot(n, sunV);
  float w = max(fwidth(facing) * 0.5, 0.0001);
  float lit = smoothstep(0.1 - w, 0.1 + w, facing);
  vec3 dark = base * uShade;
  vec3 col = mix(dark, base, mix(1.0, lit, uBand));
  gl_FragColor = vec4(col + glow, 1.0);
  #include <colorspace_fragment>
}
`;

// One material per worn piece, sharing the sheet, sun and clock.
export function makeLook(prints) {
  const base = {
    uPrints: { value: prints },
    uHasPrints: { value: prints ? 1 : 0 },
    uSun: { value: SUN.clone() },
    uShade: { value: SHADE.clone() },
    uBand: { value: 1 },
    uTime: { value: 0 },
    uBlinkAt: { value: -100 },
  };
  const wear = () => {
    const m = new THREE.ShaderMaterial({
      name: 'Wear',
      vertexShader: VERT,
      fragmentShader: FRAG,
      side: THREE.DoubleSide,
      uniforms: {
        ...base,
        uEyeOn: { value: 0 },
        uEyeColour: { value: new THREE.Color('#9cf4ff') },
        uEyeStyle: { value: 1 },
        uEyeSize: { value: 0.02 },
        uEyeGap: { value: 0.1 },
        uSeed: { value: 0 },
      },
    });
    m.userData.own = true;
    return m;
  };
  return { wear, base };
}

// eyes: { style, colour, size, spacing } or null.
export function setEyes(material, eyes, seed) {
  const u = material.uniforms;
  if (!u || !u.uEyeOn) return;
  const k = eyes ? EYE_STYLES.indexOf(eyes.style) : 0;
  u.uEyeOn.value = k > 0 ? 1 : 0;
  if (k <= 0) return;
  u.uEyeStyle.value = k;
  u.uEyeColour.value.set(eyes.colour);
  u.uEyeSize.value = eyes.size;
  u.uEyeGap.value = eyes.spacing;
  u.uSeed.value = seed || 0;
}

// ---------- ink ----------
// Every panel of every piece has its own id colour. The scene is drawn a
// second time in id colours; a line is inked wherever neighbouring pixels
// carry different ids.
const ID_VERT = /* glsl */ `
attribute vec3 inkId;
varying vec3 vId;
#include <common>
#include <skinning_pars_vertex>
void main() {
  vId = inkId;
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
}
`;
const ID_FRAG = /* glsl */ `
varying vec3 vId;
void main() {
  gl_FragColor = vec4(vId, 1.0);
}
`;
const POST_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;
const POST_FRAG = /* glsl */ `
uniform sampler2D tColour;
uniform sampler2D tId;
uniform vec2 uPixel;
uniform float uWidth;
uniform float uInk;
varying vec2 vUv;
float other(vec4 here, vec2 at) {
  vec4 d = abs(texture2D(tId, at) - here);
  return step(0.003, d.r + d.g + d.b + d.a);
}
void main() {
  vec3 colour = texture2D(tColour, vUv).rgb;
  vec4 here = texture2D(tId, vUv);
  float hits = 0.0;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7853982;
    vec2 dir = vec2(cos(a), sin(a)) * uPixel * uWidth;
    hits += other(here, vUv + dir) + 0.5 * other(here, vUv + dir * 0.5);
  }
  float ink = clamp(hits / 3.0, 0.0, 1.0) * uInk;
  gl_FragColor = vec4(mix(colour, vec3(0.012, 0.012, 0.02), ink), 1.0);
  #include <colorspace_fragment>
}
`;

// skip: objects left out of the id pass (ground, sky), so no line around them.
export function makeInk(renderer) {
  const deep = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const colour = new THREE.WebGLRenderTarget(4, 4, { type: deep ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: 4, depthBuffer: true });
  const ids = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
  const idMaterial = new THREE.ShaderMaterial({ name: 'InkId', vertexShader: ID_VERT, fragmentShader: ID_FRAG, side: THREE.DoubleSide });
  const post = new THREE.ShaderMaterial({
    name: 'InkPost',
    vertexShader: POST_VERT,
    fragmentShader: POST_FRAG,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tColour: { value: colour.texture },
      tId: { value: ids.texture },
      uPixel: { value: new THREE.Vector2(1, 1) },
      uWidth: { value: 1.5 },
      uInk: { value: 1 },
    },
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
  quad.frustumCulled = false;
  const postScene = new THREE.Scene();
  postScene.add(quad);
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const black = new THREE.Color(0, 0, 0);
  const size = new THREE.Vector2();
  const keep = new THREE.Color();

  return {
    post,
    setSize() {
      renderer.getDrawingBufferSize(size);
      const w = Math.max(2, Math.floor(size.x));
      const h = Math.max(2, Math.floor(size.y));
      colour.setSize(w, h);
      ids.setSize(w, h);
      post.uniforms.uPixel.value.set(1 / w, 1 / h);
      // about a 700th of the view's height, never under 1.2 screen pixels
      post.uniforms.uWidth.value = Math.max(1.2 * renderer.getPixelRatio(), h / 700);
    },
    render(scene, camera, skip) {
      renderer.setRenderTarget(colour);
      renderer.render(scene, camera);

      const background = scene.background;
      const shadows = renderer.shadowMap.autoUpdate;
      const hidden = [];
      for (const o of skip) {
        if (o.visible) {
          o.visible = false;
          hidden.push(o);
        }
      }
      scene.background = null;
      scene.overrideMaterial = idMaterial;
      renderer.shadowMap.autoUpdate = false;
      renderer.getClearColor(keep);
      const alpha = renderer.getClearAlpha();
      renderer.setClearColor(black, 0);
      renderer.setRenderTarget(ids);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setClearColor(keep, alpha);
      renderer.shadowMap.autoUpdate = shadows;
      scene.overrideMaterial = null;
      scene.background = background;
      for (const o of hidden) o.visible = true;

      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);
    },
  };
}

// ---------- backdrop ----------
export function makeBackdrop() {
  const group = new THREE.Group();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(40, 24, 12),
    new THREE.ShaderMaterial({
      name: 'Sky',
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTop: { value: new THREE.Color('#6a9ad8') }, uLow: { value: new THREE.Color('#9fd8e2') } },
      vertexShader: 'varying float vH; void main() { vH = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uTop; uniform vec3 uLow; varying float vH; void main() { gl_FragColor = vec4(mix(uLow, uTop, smoothstep(0.0, 0.5, vH)), 1.0);\n#include <colorspace_fragment>\n}',
    }),
  );
  sky.frustumCulled = false;
  group.add(sky);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshBasicMaterial({ color: '#c4c6ea' }));
  ground.rotation.x = -Math.PI / 2;
  group.add(ground);
  const catcher = new THREE.Mesh(new THREE.CircleGeometry(12, 32), new THREE.ShadowMaterial({ color: '#5f66ac', opacity: 0.5 }));
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.y = 0.002;
  catcher.receiveShadow = true;
  group.add(catcher);
  return { group, sky, ground, catcher };
}
