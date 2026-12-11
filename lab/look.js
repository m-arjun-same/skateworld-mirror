// The drawn look: flat band shading, prints, visor eyes and ink lines.
// Own GLSL for WebGL. The rules and numbers are the ones read out of the
// game's scripts (see STUDY.md, "How the look is made"); none of its
// shader code is used.
import * as THREE from 'three';

export const EYE_STYLES = ['dot', 'ring', 'line', 'sleepy', 'happy', 'sad', 'angry', 'shard', 'wink', 'cross', 'heart', 'star', 'hypno', 'bars', 'laugh'];
export const EYE_STYLES_DONE = ['dot', 'ring', 'line', 'sleepy', 'happy', 'sad', 'angry', 'shard', 'wink', 'cross', 'bars'];
export const BLINK_EVERY = 3.5;
export const BLINK_TAKES = 0.16;

// Their sun: 24 degrees up. Its compass direction is turned here so it
// lights the front of a rider who faces +X, as in the screenshot.
export const SUN = new THREE.Vector3(Math.cos(0.419) * Math.cos(0.5), Math.sin(0.419), Math.cos(0.419) * Math.sin(0.5)).normalize();
const SHADE = new THREE.Color('#9ba8d8');

// ---------- eyes: where they sit on the visor ----------
function bandAt(band, lon) {
  const last = band.bottom.length - 1;
  const a = Math.max(0, Math.min(last, ((lon - band.lon[0]) / (band.lon[1] - band.lon[0])) * last));
  const i = Math.min(last - 1, Math.floor(a));
  const f = a - i;
  return [band.bottom[i] + f * (band.bottom[i + 1] - band.bottom[i]), band.top[i] + f * (band.top[i + 1] - band.top[i])];
}

// shell: { centre, axes, band } in the piece's rest space.
// eyes: { spacing, height, size, depth, tilt }.
// Returns matrices that take a rest-space point to the unit sphere of the
// shell, and a unit-sphere point to each eye's flat frame (metres).
export function eyeFrames(shell, eyes) {
  const depth = eyes.depth || 0;
  const ax = new THREE.Vector3(...shell.axes).subScalar(depth).max(new THREE.Vector3(0.01, 0.01, 0.01));
  const c = new THREE.Vector3(...shell.centre);
  const toShell = new THREE.Matrix4().makeScale(1 / ax.x, 1 / ax.y, 1 / ax.z).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
  const band = shell.band;
  const at = (lon, out = new THREE.Vector3()) => {
    const [lo, hi] = bandAt(band, lon);
    const lat = lo + eyes.height * (hi - lo);
    return out.set(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
  };
  const span = band.lon[1] - band.lon[0];
  const STEPS = 512;
  const frame = (side) => {
    const step = (side * span) / STEPS;
    let lon = (band.lon[0] + band.lon[1]) / 2;
    let left = eyes.spacing / 2;
    const prev = at(lon).multiply(ax);
    const next = new THREE.Vector3();
    for (let i = 0; i < 2 * STEPS && left > 0; i++) {
      const d = prev.distanceTo(at(lon + step, next).multiply(ax));
      if (d >= left) {
        lon += (step * left) / d;
        break;
      }
      left -= d;
      lon += step;
      prev.copy(next);
    }
    const dir = at(lon);
    const point = dir.clone().multiply(ax);
    const normal = dir.clone().divide(ax).normalize();
    const pitch = (2 * span) / (band.bottom.length - 1);
    const along = eyes.tilt
      ? at(lon + pitch).multiply(ax).sub(at(lon - pitch).multiply(ax))
      : new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), normal);
    const x = along.addScaledVector(normal, -along.dot(normal)).normalize();
    const sx = x.clone().multiplyScalar(side);
    const y = new THREE.Vector3().crossVectors(normal, x);
    const row = (v) => [v.x * ax.x, v.y * ax.y, v.z * ax.z, -v.dot(point)];
    return new THREE.Matrix4().set(...row(sx), ...row(y), ...row(normal), 0, 0, 0, 1);
  };
  const box = shell.box ? shell.box[1] : 1;
  return { toShell, left: frame(1), right: frame(-1), size: Math.max(Math.min(eyes.size, box * 0.45), 5e-4) };
}

const _m = new THREE.Matrix4();
const _v = new THREE.Vector3();

// Camera position in the head's rest space, then in shell space.
export function cameraInShell(mesh, camera, toShell, out) {
  _m.copy(mesh.matrixWorld);
  if (mesh.isSkinnedMesh) {
    const i = Math.max(0, mesh.skeleton.bones.findIndex((b) => b.name === 'Head'));
    _m.multiply(mesh.bindMatrixInverse).multiply(mesh.skeleton.bones[i].matrixWorld).multiply(mesh.skeleton.boneInverses[i]).multiply(mesh.bindMatrix);
  }
  _v.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(_m.invert()).applyMatrix4(toShell);
  return out.copy(_v);
}

// ---------- the wear material ----------
const VERT = /* glsl */ `
attribute vec3 color;
attribute vec3 inkId;
attribute float screen;
attribute vec2 uvPrint;
attribute vec2 uvScratch;
uniform mat4 uToShell;
varying vec3 vColor;
varying vec3 vNormalV;
varying vec2 vPrint;
varying vec2 vScratch;
varying float vScreen;
varying vec3 vShell;
#include <common>
#include <skinning_pars_vertex>
void main() {
  vColor = color;
  vPrint = uvPrint;
  vScratch = uvScratch;
  vScreen = screen;
  vShell = (uToShell * vec4(position, 1.0)).xyz;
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
uniform sampler2D uLogos;
uniform sampler2D uScratch;
uniform vec3 uSun;
uniform vec3 uShade;
uniform float uFlat;
uniform float uEyeOn;
uniform mat4 uEyeL;
uniform mat4 uEyeR;
uniform vec3 uCam;
uniform vec3 uEyeColour;
uniform float uEyeStyle;
uniform float uEyeSize;
uniform float uEyeGlow;
uniform float uTime;
uniform float uSeed;
varying vec3 vColor;
varying vec3 vNormalV;
varying vec2 vPrint;
varying vec2 vScratch;
varying float vScreen;
varying vec3 vShell;

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0);
}
float sdArc(vec2 p, float aperture, float ra, float rb) {
  vec2 sc = vec2(sin(aperture), cos(aperture));
  p.x = abs(p.x);
  float d = (sc.y * p.x > sc.x * p.y) ? length(p - sc * ra) : abs(length(p) - ra);
  return d - rb;
}
float sdEdge(vec2 p, vec2 a, vec2 b) {
  vec2 e = b - a;
  vec2 w = p - a;
  return -(e.x * w.y - e.y * w.x) / length(e);
}
vec2 turn(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}
float eyeShape(vec2 b, float d, float side) {
  float circle = length(b) - d;
  float arc = sdArc(vec2(b.x, b.y + d * 0.3), 1.75, d * 0.75, d * 0.22);
  float s = uEyeStyle;
  if (s < 0.5) return circle;
  if (s < 1.5) return abs(length(b) - d * 0.7) - d * 0.3;
  if (s < 2.5) return sdBox(b, vec2(d * 1.2, d * 0.2)) - d * 0.1;
  if (s < 3.5) return max(circle, b.y - d * 0.1);
  if (s < 4.5) return arc;
  if (s < 5.5) return sdArc(vec2(b.x, -b.y + d * 0.3), 1.75, d * 0.75, d * 0.22);
  if (s < 6.5) {
    vec2 p0 = vec2(-1.1, -0.5) * d;
    vec2 p1 = vec2(1.1, -0.1) * d;
    vec2 p2 = vec2(1.1, 0.6) * d;
    return max(sdEdge(b, p0, p1), max(sdEdge(b, p1, p2), sdEdge(b, p2, p0)));
  }
  if (s < 7.5) {
    vec2 q0 = vec2(-1.0, -0.35) * d;
    vec2 q1 = vec2(0.25, -1.0) * d;
    vec2 q2 = vec2(1.0, 0.35) * d;
    vec2 q3 = vec2(-0.25, 1.0) * d;
    return max(max(sdEdge(b, q0, q1), sdEdge(b, q1, q2)), max(sdEdge(b, q2, q3), sdEdge(b, q3, q0)));
  }
  if (s < 8.5) return side > 0.0 ? arc : circle;
  if (s < 9.5) {
    vec2 e = vec2(d * 1.3, d * 0.2);
    return min(sdBox(turn(b, 0.7853982), e), sdBox(turn(b, -0.7853982), e));
  }
  if (s > 12.5 && s < 13.5) return sdBox(b, vec2(d * 0.475, d * 0.85)) - d * 0.15;
  return circle;
}

void main() {
  vec3 base = vColor;
  vec4 logo = texture2D(uLogos, vPrint);
  base = mix(base, logo.rgb, logo.a);
  base *= texture2D(uScratch, vScratch).r;

  float onScreen = step(0.5, vScreen) * uEyeOn;
  vec3 glow = vec3(0.0);
  if (onScreen > 0.5) {
    base = vec3(0.0);
    // View ray against the shell (a unit sphere in shell space).
    vec3 ray = vShell - uCam;
    float a = dot(ray, ray);
    float o = dot(uCam, ray);
    float c = o * o - a * (dot(uCam, uCam) - 1.0);
    float l = (-o - sqrt(max(c, 0.0))) / a;
    vec3 hit = uCam + ray * l;
    vec3 eL = (uEyeL * vec4(hit, 1.0)).xyz;
    vec3 eR = (uEyeR * vec4(hit, 1.0)).xyz;
    float pick = step(length(eL), length(eR));
    vec3 eye = mix(eR, eL, pick);
    float side = pick * 2.0 - 1.0;
    float d = uEyeSize;
    float close = step(abs(eye.z), d * 2.0) * step(0.0, c) * step(1.0, l);
    // Blink: every BLINK_EVERY seconds the eye is squashed for a moment.
    float t = mod(uTime + uSeed * ${BLINK_EVERY.toFixed(2)}, ${BLINK_EVERY.toFixed(2)});
    float g = clamp(t / ${BLINK_TAKES.toFixed(2)}, 0.0, 1.0);
    float shut = 1.0 - abs(g * 2.0 - 1.0);
    float squash = max(1.0 - shut * 1.1, 0.03);
    vec2 b = vec2(eye.x, eye.y / squash);
    float sd = eyeShape(b, d, side);
    float aa = max(fwidth(sd), 0.0005);
    float inside = (1.0 - smoothstep(-aa, aa, sd)) * close;
    float halo = exp(-max(sd, 0.0) / (d * 0.9)) * 0.28 * close;
    vec3 core = mix(uEyeColour, vec3(1.0), 0.12 * min(uEyeGlow, 2.5));
    glow = core * inside + uEyeColour * halo * (1.0 - inside);
  }

  vec3 n = normalize(vNormalV);
  if (!gl_FrontFacing) n = -n;
  vec3 sunV = normalize(mat3(viewMatrix) * uSun);
  float ndl = dot(n, sunV);
  float w = max(fwidth(ndl) * 0.5, 0.0001);
  float lit = smoothstep(0.18 - w, 0.18 + w, ndl);
  vec3 dark = base * uShade;
  float luma = dot(dark, vec3(0.2126, 0.7152, 0.0722));
  dark = max(mix(vec3(luma), dark, 1.15), vec3(0.0));
  vec3 col = mix(dark, base, mix(1.0, lit, uFlat));
  gl_FragColor = vec4(col + glow, 1.0);
  #include <colorspace_fragment>
}
`;

// Shared by every worn piece; each piece gets its own copy so a head can
// carry its own eyes.
export function makeLook(textures) {
  const base = {
    uLogos: { value: textures.logos },
    uScratch: { value: textures.scratch },
    uSun: { value: SUN.clone() },
    uShade: { value: SHADE.clone() },
    uFlat: { value: 1 },
    uTime: { value: 0 },
  };
  const all = new Set();
  const wear = () => {
    const m = new THREE.ShaderMaterial({
      name: 'Wear',
      vertexShader: VERT,
      fragmentShader: FRAG,
      side: THREE.DoubleSide,
      uniforms: {
        uLogos: base.uLogos,
        uScratch: base.uScratch,
        uSun: base.uSun,
        uShade: base.uShade,
        uFlat: base.uFlat,
        uTime: base.uTime,
        uToShell: { value: new THREE.Matrix4() },
        uEyeOn: { value: 0 },
        uEyeL: { value: new THREE.Matrix4() },
        uEyeR: { value: new THREE.Matrix4() },
        uCam: { value: new THREE.Vector3(0, 0, 5) },
        uEyeColour: { value: new THREE.Color('#9cf4ff') },
        uEyeStyle: { value: 0 },
        uEyeSize: { value: 0.02 },
        uEyeGlow: { value: 2 },
        uSeed: { value: 0 },
      },
    });
    m.userData.own = true;
    all.add(m);
    const dispose = m.dispose.bind(m);
    m.dispose = () => {
      all.delete(m);
      dispose();
    };
    return m;
  };
  return { wear, base, all };
}

// Give a head's material its eyes. eyes may be null (no screen).
export function setEyes(material, shell, eyes, seed) {
  const u = material.uniforms;
  if (!u || !u.uEyeOn) return;
  if (!shell || !eyes) {
    u.uEyeOn.value = 0;
    material.userData.toShell = null;
    return;
  }
  const f = eyeFrames(shell, eyes);
  u.uEyeOn.value = 1;
  u.uToShell.value.copy(f.toShell);
  u.uEyeL.value.copy(f.left);
  u.uEyeR.value.copy(f.right);
  u.uEyeColour.value.set(eyes.colour);
  u.uEyeStyle.value = Math.max(0, EYE_STYLES.indexOf(eyes.style));
  u.uEyeSize.value = f.size;
  u.uEyeGlow.value = eyes.glow ?? 2;
  u.uSeed.value = seed || 0;
  material.userData.toShell = f.toShell;
}

export function aimEyes(mesh, camera) {
  const m = mesh.material;
  if (!m.userData || !m.userData.toShell) return;
  cameraInShell(mesh, camera, m.userData.toShell, m.uniforms.uCam.value);
}

// ---------- ink ----------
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
uniform float uBeat;
varying vec2 vUv;
float differs(vec4 here, vec2 at) {
  vec4 there = texture2D(tId, at);
  vec4 d = abs(there - here);
  return step(0.004, d.r + d.g + d.b + d.a);
}
void main() {
  vec3 colour = texture2D(tColour, vUv).rgb;
  // A slow hand-drawn wobble, a fraction of a pixel.
  vec2 wob = vec2(sin(vUv.y * 190.0 + uBeat * 1.7), cos(vUv.x * 170.0 + uBeat * 2.3)) * uPixel * 0.45;
  vec2 uv = vUv + wob;
  vec4 here = texture2D(tId, uv);
  vec2 r = uPixel * uWidth;
  float outer = 0.0;
  outer += differs(here, uv + vec2(r.x, 0.0));
  outer += differs(here, uv - vec2(r.x, 0.0));
  outer += differs(here, uv + vec2(0.0, r.y));
  outer += differs(here, uv - vec2(0.0, r.y));
  outer += differs(here, uv + r * 0.7071);
  outer += differs(here, uv - r * 0.7071);
  outer += differs(here, uv + vec2(r.x, -r.y) * 0.7071);
  outer += differs(here, uv + vec2(-r.x, r.y) * 0.7071);
  float inner = 0.0;
  inner += differs(here, uv + vec2(r.x, 0.0) * 0.5);
  inner += differs(here, uv - vec2(r.x, 0.0) * 0.5);
  inner += differs(here, uv + vec2(0.0, r.y) * 0.5);
  inner += differs(here, uv - vec2(0.0, r.y) * 0.5);
  float ink = clamp((outer * 0.5 + inner) / 3.0, 0.0, 1.0) * uInk;
  gl_FragColor = vec4(mix(colour, vec3(0.006, 0.006, 0.012), ink), 1.0);
  #include <colorspace_fragment>
}
`;

// Draws the scene with ink lines. skip: objects left out of the id pass
// (ground, shadow catcher), so no line is drawn around them.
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
      uWidth: { value: 1.7 },
      uInk: { value: 1 },
      uBeat: { value: 0 },
    },
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
  quad.frustumCulled = false;
  const postScene = new THREE.Scene();
  postScene.add(quad);
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const clear = new THREE.Color(0, 0, 0);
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
      // Theirs is 1.7 px on a tall screen. Scaled to this smaller view and
      // kept between 1.1 and 2 CSS pixels so the lines stay readable.
      const ratio = renderer.getPixelRatio();
      post.uniforms.uWidth.value = Math.min(2, Math.max(1.1, (1.7 * h) / ratio / 800)) * ratio;
    },
    render(scene, camera, skip, time) {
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
      renderer.setClearColor(clear, 0);
      renderer.setRenderTarget(ids);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setClearColor(keep, alpha);
      renderer.shadowMap.autoUpdate = shadows;
      scene.overrideMaterial = null;
      scene.background = background;
      for (const o of hidden) o.visible = true;

      post.uniforms.uBeat.value = Math.floor(time * 6);
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);
    },
  };
}

// ---------- backdrop ----------
// Pale lilac ground, sky-blue backdrop with a soft band at the horizon.
export function makeBackdrop() {
  const group = new THREE.Group();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(40, 24, 12),
    new THREE.ShaderMaterial({
      name: 'Sky',
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTop: { value: new THREE.Color('#5f93d6') }, uLow: { value: new THREE.Color('#8fd2e0') } },
      vertexShader: 'varying float vH; void main() { vH = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uTop; uniform vec3 uLow; varying float vH; void main() { gl_FragColor = vec4(mix(uLow, uTop, smoothstep(0.0, 0.55, vH)), 1.0);\n#include <colorspace_fragment>\n}',
    }),
  );
  sky.frustumCulled = false;
  group.add(sky);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshBasicMaterial({ color: '#bcbfe8' }));
  ground.rotation.x = -Math.PI / 2;
  group.add(ground);
  const catcher = new THREE.Mesh(new THREE.CircleGeometry(12, 32), new THREE.ShadowMaterial({ color: '#5a62a8', opacity: 0.55 }));
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.y = 0.002;
  catcher.receiveShadow = true;
  group.add(catcher);
  return { group, sky, ground, catcher };
}
