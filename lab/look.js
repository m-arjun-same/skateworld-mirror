// The drawn look: flat colour with one hard shadow band, prints from our
// own sheet, glowing eyes on the visor screens, and ink lines.
// Own GLSL for WebGL and own numbers throughout.
import * as THREE from 'three';
import { drawSheet, SHEET } from './prints.js?v=11';

export const EYE_STYLES = ['off', 'dot', 'bar', 'slit', 'square', 'tall', 'ring', 'happy', 'sleepy', 'cross'];
export const BLINK_EVERY = 3.5; // seconds between blinks
const BLINK_CLOSE = 0.06; // seconds to shut
const BLINK_HOLD = 0.17; // seconds held shut
const BLINK_OPEN = 0.09; // seconds to open again
export const BLINK_ASKED = 1.2; // "Blink now" holds the eyes shut this long, so it can be seen

// How far shut the eyes are (0 open, 1 shut). Worked out here and handed
// to the shader as one number, so the page can show the same number.
// time: seconds. seed: 0..1, so riders do not blink together.
// askedAt: when "Blink now" was last pressed.
export function blinkAt(time, seed, askedAt) {
  const since = time - askedAt;
  if (since >= 0 && since < BLINK_ASKED) return Math.min(1, since / BLINK_CLOSE, (BLINK_ASKED - since) / BLINK_OPEN);
  const t = (time + seed * BLINK_EVERY) % BLINK_EVERY;
  if (t < BLINK_CLOSE) return t / BLINK_CLOSE;
  if (t < BLINK_CLOSE + BLINK_HOLD) return 1;
  return Math.max(0, 1 - (t - BLINK_CLOSE - BLINK_HOLD) / BLINK_OPEN);
}

// Our sun: 38 degrees up, from the rider's front left.
export const SUN = new THREE.Vector3(0.55, 0.78, 0.62).normalize();
const SHADE = new THREE.Color('#8a8fd0'); // the shadow tone: colours are multiplied by it
// the same for bare skin: warm, and much lighter (working-space numbers, not a screen colour)
const SKIN_SHADE = new THREE.Vector3(0.78, 0.6, 0.6);

// The print sheet as a texture. Returns null where there is no canvas.
export function makePrints() {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = SHEET;
    canvas.height = SHEET;
    const c = canvas.getContext('2d');
    drawSheet(c);
    let painted = -1;
    // Hand the picture over as plain bytes, rows turned so v = 0 is the
    // bottom of the sheet. (Version 7 gave the canvas itself to the
    // graphics card and the prints did not show in a real browser.)
    let t = null;
    try {
      const px = c.getImageData(0, 0, SHEET, SHEET).data;
      const bytes = new Uint8Array(px.length);
      const row = SHEET * 4;
      let n = 0;
      for (let y = 0; y < SHEET; y++) bytes.set(px.subarray(y * row, (y + 1) * row), (SHEET - 1 - y) * row);
      for (let i = 3; i < px.length; i += 16) if (px[i] > 0) n++;
      painted = Math.round((n / (px.length / 16)) * 100);
      t = new THREE.DataTexture(bytes, SHEET, SHEET, THREE.RGBAFormat, THREE.UnsignedByteType);
      t.userData.how = 'bytes';
    } catch (err) {
      console.warn('prints: could not read the sheet back, using the canvas itself', err);
      t = new THREE.CanvasTexture(canvas);
      t.userData.how = 'canvas';
    }
    t.userData.painted = painted;
    t.userData.canvas = canvas;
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
attribute vec4 printCell;
attribute vec2 uvFace;
varying vec3 vColor;
varying vec4 vCell;
varying vec3 vNormalV;
varying vec2 vPrint;
varying vec2 vFace;
varying float vScreen;
#include <common>
#include <skinning_pars_vertex>
void main() {
  vColor = color;
  vPrint = uvPrint;
  vCell = printCell;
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
uniform vec3 uSkinShade;
uniform float uBand;
uniform float uShut;
uniform float uEyeOn;
uniform vec3 uEyeColour;
uniform float uEyeStyle;
uniform float uEyeSize;
uniform float uEyeGap;
varying vec3 vColor;
varying vec4 vCell;
varying vec3 vNormalV;
varying vec2 vPrint;
varying vec2 vFace;
varying float vScreen;

float roundBox(vec2 p, vec2 size, float r) {
  vec2 q = abs(p) - size + vec2(r);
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

// 1 inside a shape whose outline is where d = 0, with a clean edge
float fillOf(float d) {
  float w = max(fwidth(d), 0.00001);
  return 1.0 - smoothstep(-w, w, d);
}
float oval(vec2 p, vec2 r) {
  return (length(p / r) - 1.0) * min(r.x, r.y);
}
float stroke(vec2 p, vec2 a, vec2 b, float w) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - w;
}
// The human face, drawn here with no texture: f is in metres from the
// middle of the eye line, x to the rider's left, y up.
vec3 drawFace(vec3 skin, vec2 f, float shut) {
  vec3 dark = vec3(0.137, 0.125, 0.165);
  vec3 col = skin;
  float side = f.x < 0.0 ? -1.0 : 1.0;
  vec2 e = vec2(f.x - side * 0.044, f.y);
  float open = max(1.0 - shut, 0.0);
  // blush
  col = mix(col, vec3(0.94, 0.47, 0.47), 0.3 * fillOf(oval(vec2(abs(f.x) - 0.058, f.y + 0.034), vec2(0.016, 0.008))));
  // brows
  col = mix(col, dark, fillOf(stroke(vec2(abs(f.x), f.y), vec2(0.022, 0.039), vec2(0.064, 0.036), 0.0028)));
  // heavy upper lash: a dark oval behind the eye that the white leaves a rim of
  float lash = oval(e - vec2(0.0, 0.003 * open), vec2(0.026, max(0.027 * open, 0.0032)));
  col = mix(col, dark, fillOf(lash));
  if (open > 0.12) {
    vec2 rw = vec2(0.022, 0.024 * open);
    float white = fillOf(oval(e, rw));
    col = mix(col, vec3(1.0), white);
    col = mix(col, vec3(0.227, 0.435, 0.878), white * fillOf(oval(e + vec2(0.0, 0.004), vec2(0.016, 0.021))));
    col = mix(col, vec3(0.086, 0.137, 0.31), white * fillOf(oval(e + vec2(0.0, 0.002), vec2(0.0085, 0.0125))));
    col = mix(col, vec3(0.5, 0.71, 1.0), white * fillOf(oval(e + vec2(0.0, 0.017), vec2(0.0105, 0.006))));
    col = mix(col, vec3(1.0), white * fillOf(length(e - vec2(0.0072, 0.0085)) - 0.0056));
    col = mix(col, vec3(1.0), white * fillOf(length(e - vec2(-0.0076, -0.0105)) - 0.0028));
  }
  // nose and mouth
  col = mix(col, vec3(0.69, 0.48, 0.37), fillOf(stroke(f, vec2(0.0, -0.027), vec2(0.0034, -0.037), 0.0016)));
  float smile = max(abs(length(f - vec2(0.0, -0.036)) - 0.024) - 0.0019, f.y + 0.054);
  col = mix(col, dark, fillOf(smile));
  return col;
}

// The stern face: thick brows slanting down to the nose, narrow dark eyes
// under a straight lid, a small frown. Same measures as drawFace.
vec3 drawStern(vec3 skin, vec2 f, float shut) {
  // (these are working-space values: they come out lighter on screen, so they are set darker than drawFace's)
  vec3 dark = vec3(0.018, 0.016, 0.024);
  vec3 col = skin;
  float ax = abs(f.x);
  float open = max(1.0 - shut, 0.0);
  // e: measured from the middle of this eye, x pointing away from the nose
  vec2 e = vec2(ax - 0.044, f.y);
  // the lid line: lower at the nose end, higher at the outer end
  float lidY = 0.006 + e.x * 0.36;
  // brows: thick, inner end low
  col = mix(col, dark, fillOf(stroke(vec2(ax, f.y), vec2(0.017, 0.024), vec2(0.07, 0.047), 0.0052)));
  if (open > 0.12) {
    // the white: an almond, cut flat along the lid line
    float almond = max(oval(e, vec2(0.024, 0.017 * open)), e.y - lidY * open);
    float white = fillOf(almond);
    col = mix(col, vec3(0.97, 0.96, 0.94), white);
    col = mix(col, vec3(0.045, 0.028, 0.022), white * fillOf(oval(e - vec2(-0.002, 0.0), vec2(0.0115, 0.0135))));
    col = mix(col, vec3(0.004, 0.004, 0.006), white * fillOf(length(e - vec2(-0.002, 0.0)) - 0.0062));
    col = mix(col, vec3(1.0), white * fillOf(length(e - vec2(0.0035, 0.0045 * open)) - 0.0026));
    // heavy upper lid along the cut, and a thin lower line
    col = mix(col, dark, fillOf(stroke(e, vec2(-0.025, (0.006 - 0.025 * 0.36) * open - 0.001), vec2(0.027, (0.006 + 0.027 * 0.36) * open), 0.0034)));
    col = mix(col, dark, 0.7 * fillOf(max(abs(oval(e, vec2(0.024, 0.017 * open))) - 0.0009, e.y + 0.004)));
  } else {
    col = mix(col, dark, fillOf(stroke(e, vec2(-0.024, -0.004), vec2(0.026, 0.002), 0.003)));
  }
  // nose, and a small frown: the top of a circle whose middle is below the mouth
  col = mix(col, vec3(0.5, 0.29, 0.19), fillOf(stroke(f, vec2(0.0, -0.03), vec2(0.0036, -0.04), 0.0016)));
  float frown = max(abs(length(f - vec2(0.0, -0.085)) - 0.026) - 0.0019, -(f.y + 0.0635));
  col = mix(col, dark, fillOf(frown));
  col = mix(col, vec3(0.5, 0.29, 0.19), 0.6 * fillOf(stroke(f, vec2(-0.006, -0.071), vec2(0.006, -0.071), 0.0011)));
  return col;
}

void main() {
  vec3 base = vColor;
  // how far shut the eyes are: 0 open, 1 shut
  float shut = clamp(uShut, 0.0, 1.0);

  // a print shows only inside the sheet cell it was given
  if (uHasPrints > 0.5 && vPrint.x > vCell.x && vPrint.x < vCell.z && vPrint.y > vCell.y && vPrint.y < vCell.w) {
    vec4 print = texture2D(uPrints, vPrint);
    base = mix(base, print.rgb, print.a);
  }
  // skin: bare skin is marked -1, and the two drawn faces (2 and 3) are skin too
  float isFace = step(1.5, vScreen);
  float isSkin = max(isFace, step(vScreen, -0.5));

  vec3 glow = vec3(0.0);
  float lamp = 0.0;
  if (vScreen > 0.5 && vScreen < 1.5 && uEyeOn > 0.5) {
    float s = uEyeSize;
    vec2 p = vec2(abs(vFace.x) - uEyeGap * 0.5, vFace.y);
    p.y /= max(1.0 - shut * 0.96, 0.04);
    float d = eyeShape(p, s);
    float aa = max(fwidth(d), 0.0004);
    float inside = 1.0 - smoothstep(-aa, aa, d);
    float halo = exp(-max(d, 0.0) / (s * 1.1)) * 0.6 * (1.0 - shut * 0.85);
    glow = mix(uEyeColour, vec3(1.0), 0.45) * 1.25 * inside + uEyeColour * halo * (1.0 - inside);
    lamp = inside;
  }

  vec3 n = normalize(vNormalV);
  if (!gl_FrontFacing) n = -n;
  vec3 sunV = normalize(mat3(viewMatrix) * uSun);
  float facing = dot(n, sunV);
  float w = max(fwidth(facing) * 0.5, 0.0001);
  // the shadow band starts later on a face, so it only takes the side turned well away from the sun
  float edge = mix(0.1, -0.22, isFace);
  float lit = smoothstep(edge - w, edge + w, facing);
  // skin goes to a warm darker skin tone in shadow, not the cool tone the clothes take
  vec3 dark = base * mix(uShade, uSkinShade, isSkin);
  vec3 col = mix(dark, base, mix(1.0, lit, uBand));
  // the human face is drawn on top of the shaded skin, so its lines keep their own colours
  if (vScreen > 2.5) col = drawStern(col, vFace, shut);
  else if (vScreen > 1.5) col = drawFace(col, vFace, shut);
  // a lit eye is a lamp: it is not shaded
  col = mix(col, vec3(0.0), lamp);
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
    uSkinShade: { value: SKIN_SHADE.clone() },
    uBand: { value: 1 },
  };
  const wear = () => {
    const m = new THREE.ShaderMaterial({
      name: 'Wear',
      vertexShader: VERT,
      fragmentShader: FRAG,
      side: THREE.DoubleSide,
      uniforms: {
        ...base,
        uShut: { value: 0 },
        uEyeOn: { value: 0 },
        uEyeColour: { value: new THREE.Color('#9cf4ff') },
        uEyeStyle: { value: 1 },
        uEyeSize: { value: 0.02 },
        uEyeGap: { value: 0.1 },
      },
    });
    m.userData.own = true;
    return m;
  };
  return { wear, base };
}

// eyes: { style, colour, size, spacing } or null.
export function setEyes(material, eyes) {
  const u = material.uniforms;
  if (!u || !u.uEyeOn) return;
  const k = eyes ? EYE_STYLES.indexOf(eyes.style) : 0;
  u.uEyeOn.value = k > 0 ? 1 : 0;
  if (k <= 0) return;
  u.uEyeStyle.value = k;
  u.uEyeColour.value.set(eyes.colour);
  u.uEyeSize.value = eyes.size;
  u.uEyeGap.value = eyes.spacing;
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
  float ink = clamp(hits / 2.0, 0.0, 1.0) * uInk;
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
      // The line is drawn this far either side of an edge, so it comes out
      // about twice as thick: a 380th of the view's height each side,
      // never under 1.6 screen pixels.
      this.full = Math.max(1.6 * renderer.getPixelRatio(), h / 380);
      post.uniforms.uWidth.value = this.full;
    },
    // k: 1 at the single-rider distance, smaller as the view pulls back.
    // A line of fixed width swallowed a small, far figure in ink.
    thin(k) {
      post.uniforms.uWidth.value = Math.max(0.8 * renderer.getPixelRatio(), (this.full || 1.5) * Math.min(1, k));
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
  return { group, sky, ground };
}

// ---------- ground shadow ----------
// A clean contact shadow: one flat ellipse under each rider, crisp with a
// slightly soft rim. No shadow map.
const BLOB_VERT = /* glsl */ `
varying vec2 vAt;
void main() {
  vAt = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const BLOB_FRAG = /* glsl */ `
uniform vec3 uTint;
uniform float uStrength;
varying vec2 vAt;
void main() {
  float d = length(vAt);
  float a = (1.0 - smoothstep(0.82, 1.0, d)) * uStrength;
  gl_FragColor = vec4(uTint, a);
  #include <colorspace_fragment>
}
`;
const blobShape = new THREE.CircleGeometry(1, 40);
export function makeBlob() {
  const m = new THREE.Mesh(
    blobShape,
    new THREE.ShaderMaterial({
      name: 'Blob',
      vertexShader: BLOB_VERT,
      fragmentShader: BLOB_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: { uTint: { value: new THREE.Color('#6a70b8') }, uStrength: { value: 0.55 } },
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.004;
  m.renderOrder = 1;
  m.frustumCulled = false;
  return m;
}

// The shader texts, for the checks.
export const SHADERS = { VERT, FRAG, ID_VERT, ID_FRAG, POST_VERT, POST_FRAG, BLOB_VERT, BLOB_FRAG };
