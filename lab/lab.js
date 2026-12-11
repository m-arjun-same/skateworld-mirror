// Character lab. Own code: it reads the mirrored rider, pieces, board and
// clips as files, puts them together the way STUDY.md describes, and draws
// them with our own version of the game's look (look.js).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/meshopt/meshopt_decoder.js';
import { makeOrbit } from './orbit.js?v=6';
import { Character, SLOTS } from './character.js?v=6';
import { makeLook, makeInk, makeBackdrop, setEyes, aimEyes, SUN, EYE_STYLES_DONE } from './look.js?v=6';
import { SHAPE_KEYS, SHAPE_LABELS, SHAPE_RANGE, SHAPE_PRESETS, shapeOf } from './shape.js?v=6';
import { CAST as ALL_CAST } from './cast.js?v=6';

const ASSETS = '../cdn/shopifycloud/data_stories_website/assets/';
const V = '?v=6';
const EYE_COLOURS = ['#a5ffa3', '#ffa3f5', '#a3f3ff', '#fff2a3', '#ffc5a3', '#ff5fb0', '#ffffff', '#ff6b5e'];

const $ = (id) => document.getElementById(id);
const statusEl = $('status');
const say = (t, bad) => {
  statusEl.textContent = t;
  statusEl.classList.toggle('bad', !!bad);
};
const wrap = (i, n) => ((i % n) + n) % n;

// ---------- scene ----------
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#8fd2e0');
const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 120);
const target = new THREE.Vector3(0, 0.8, 0);
const orbit = makeOrbit(camera, canvas, target);
orbit.state.max = 16;

const backdrop = makeBackdrop();
scene.add(backdrop.group);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a93a3, 0);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 30;
sun.shadow.bias = -0.0015;
scene.add(sun);
scene.add(sun.target);
function shadowReach(r) {
  const c = sun.shadow.camera;
  c.left = -r;
  c.right = r;
  c.top = r;
  c.bottom = -r;
  c.updateProjectionMatrix();
}
shadowReach(2.5);

let look = null; // drawn look, made once the textures are in
let ink = null;
let drawn = true; // false: plain shading (also the fallback if a shader fails)
const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
const materialFor = () => (drawn && look ? look.wear() : plain);

renderer.debug.onShaderError = (gl, program, vs, fs) => {
  const log = (gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(program) || 'no log').trim();
  console.error('Shader error', log);
  if (!drawn) return;
  drawn = false;
  $('drawn').checked = false;
  setMode();
  redress();
  say(`The drawn look could not start on this device, so plain shading is shown. ${log.slice(0, 260)}`, true);
};

function setMode() {
  hemi.intensity = drawn ? 0 : 1.7;
  backdrop.catcher.material.opacity = drawn ? 0.55 : 0.3;
}

function resize() {
  const w = canvas.clientWidth || 300;
  const h = canvas.clientHeight || 300;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (ink) ink.setSize();
}
window.addEventListener('resize', resize);

// ---------- loading ----------
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
const load = (url) => {
  if (!cache.has(url)) cache.set(url, loader.loadAsync(url));
  return cache.get(url);
};
const texture = (url, srgb) =>
  new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(
      url,
      (t) => {
        t.flipY = false; // glTF texture coordinates start at the top
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.generateMipmaps = true;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.anisotropy = 4;
        t.needsUpdate = true;
        resolve(t);
      },
      undefined,
      () => reject(new Error(`could not load ${url}`)),
    );
  });

// ---------- catalogue ----------
let W = null; // wearables.json (their pieces)
let CAT = { head: [], top: [], bottom: [], feet: [], extra: [] };
let DECKS = [];
let EXTRA_SETS = [{ name: 'None', pieces: [] }];
let riderScene = null;
let CAST = []; // cast members whose pieces are all present
const clips = new Map();
let baseNames = [];

const sel = {
  head: [0, 0], top: [0, 0], bottom: [0, 0], feet: [0, 0], board: 0, extras: 0,
  eyeStyle: -1, eyeColour: -1, castEyes: null, shape: shapeOf(),
};

const byName = (list, name) => Math.max(0, list.findIndex((x) => x.name === name));

async function pieceOf(slot, pick) {
  const item = CAT[slot][pick[0]];
  const gltf = await load(item.own ? item.own + V : ASSETS + item.file);
  const way = item.ways[pick[1]] || item.ways[0];
  return { scene: gltf.scene, colours: way.colours, print: way.print ?? -1, clear: item.clear, eyes: item.eyes, screen: item.screen, name: item.name };
}
async function deckOf(i) {
  const d = DECKS[i];
  const gltf = await load(ASSETS + W.files.board);
  return { scene: gltf.scene, colours: d.colours.map((h) => [h, 0]), graphics: d.graphics, clear: d.graphics[0].slice(2) };
}
async function extrasOf(i) {
  const set = EXTRA_SETS[i] || EXTRA_SETS[0];
  return Promise.all(
    set.pieces.map(([name, wayName]) => {
      const idx = byName(CAT.extra, name);
      return pieceOf('extra', [idx, byName(CAT.extra[idx].ways, wayName)]);
    }),
  );
}

function eyesFor(piece, pick) {
  if (!piece.eyes || !piece.screen) return null;
  const e = { ...piece.eyes, ...(pick.castEyes || {}) };
  if (pick.eyeStyle >= 0) e.style = EYE_STYLES_DONE[pick.eyeStyle];
  if (pick.eyeColour >= 0) e.colour = EYE_COLOURS[pick.eyeColour];
  return e;
}
function giveEyes(ch, pick) {
  const head = ch.worn.head;
  if (!head || !head.mesh.material.uniforms) return;
  setEyes(head.mesh.material, head.piece.screen && head.piece.screen.shell, eyesFor(head.piece, pick), ch.blinkSeed);
}

// Put a whole selection on a character.
async function dress(ch, pick) {
  const [head, top, bottom, feet, board, extras] = await Promise.all([
    pieceOf('head', pick.head), pieceOf('top', pick.top), pieceOf('bottom', pick.bottom), pieceOf('feet', pick.feet),
    deckOf(pick.board), extrasOf(pick.extras),
  ]);
  ch.put('head', head);
  ch.put('top', top);
  ch.put('bottom', bottom);
  ch.put('feet', feet);
  ch.put('board', board);
  ch.setExtras(extras);
  ch.setShape(pick.shape);
  giveEyes(ch, pick);
  for (const m of ch.meshes()) m.castShadow = true;
}

function pickOfCast(c) {
  const at = (slot, pair) => {
    const i = byName(CAT[slot], pair[0]);
    return [i, pair[1] ? byName(CAT[slot][i].ways, pair[1]) : 0];
  };
  return {
    head: at('head', c.head), top: at('top', c.top), bottom: at('bottom', c.bottom), feet: at('feet', c.feet),
    board: byName(DECKS, c.deck), extras: c.extras ? byName(EXTRA_SETS, c.extras) : 0,
    eyeStyle: -1, eyeColour: -1, castEyes: c.eyes || null,
    shape: shapeOf(typeof c.shape === 'string' ? SHAPE_PRESETS[c.shape] : c.shape),
  };
}

// ---------- the main rider ----------
let main = null;
let token = 0;

async function redress() {
  if (!main) return;
  const tok = ++token;
  try {
    await dress(main, sel);
    if (tok === token && !statusEl.classList.contains('bad')) say('Ready');
  } catch (err) {
    console.error(err);
    say(`Could not load a piece: ${err.message}`, true);
  }
  labels();
}

async function wear(slot) {
  if (!main) return;
  try {
    if (slot === 'board') main.put('board', await deckOf(sel.board));
    else if (slot === 'extras') main.setExtras(await extrasOf(sel.extras));
    else {
      main.put(slot, await pieceOf(slot, sel[slot]));
      if (slot === 'head') giveEyes(main, sel);
    }
    for (const m of main.meshes()) m.castShadow = true;
    if (!statusEl.classList.contains('bad')) say('Ready');
  } catch (err) {
    console.error(err);
    say(`Could not load the ${slot}: ${err.message}`, true);
  }
  labels();
}

function currentClip() {
  const base = $('clip').value;
  const twin = `${base}__switch`;
  return clips.get($('switch').checked && clips.has(twin) ? twin : base);
}
function playClip() {
  const clip = currentClip();
  if (!clip || !main) return;
  main.play(clip);
  $('clipinfo').textContent = `${clip.duration.toFixed(2)} s, ${clip.tracks.length} tracks`;
}

// ---------- line-up ----------
let lineup = [];
let lineToken = 0;
const SPACING = 0.95;

async function showLineup(on) {
  const tok = ++lineToken;
  for (const ch of lineup) ch.dispose();
  lineup = [];
  main.root.visible = !on;
  $('lineup').textContent = on ? 'Back to one rider' : 'Line-up of the whole cast';
  $('lineup').setAttribute('aria-pressed', on ? 'true' : 'false');
  shadowReach(on ? 6 : 2.5);
  if (!on) {
    orbit.state.dist = Math.min(orbit.state.dist, 5);
    target.set(0, 0.8, 0);
    return;
  }
  say('Building the line-up');
  const idle = clips.get('Stand Idle') || currentClip();
  const mid = (CAST.length - 1) / 2;
  for (let i = 0; i < CAST.length; i++) {
    const ch = new Character(riderScene, materialFor, W.step);
    // Riders face +X when standing, so the row runs along Z.
    ch.root.position.set(0, 0, (mid - i) * SPACING);
    try {
      await dress(ch, pickOfCast(CAST[i]));
    } catch (err) {
      console.error(err);
      say(`Line-up: ${CAST[i].name} could not be built: ${err.message}`, true);
    }
    if (tok !== lineToken) {
      ch.dispose();
      return;
    }
    if (idle) {
      ch.play(idle, 0);
      ch.mixer.setTime((i * 1.37) % idle.duration);
    }
    scene.add(ch.root);
    lineup.push(ch);
  }
  target.set(0, 0.85, 0);
  const s = orbit.state;
  s.yaw = Math.PI / 2;
  s.pitch = 0.1;
  // Far enough back to fit the row across the view.
  const half = (CAST.length * SPACING) / 2 + 0.4;
  s.dist = Math.min(s.max, Math.max(4, half / (Math.tan((camera.fov * Math.PI) / 360) * camera.aspect)));
  if (!statusEl.classList.contains('bad')) say('Ready');
}

// ---------- controls ----------
function labels() {
  for (const slot of SLOTS) {
    const item = CAT[slot][sel[slot][0]];
    if (!item) continue;
    $(`${slot}-name`).textContent = item.name;
    const wayEl = $(`${slot}-way`);
    if (wayEl) {
      const many = item.ways.length > 1;
      wayEl.textContent = many ? item.ways[sel[slot][1]].name : 'One colour';
      $(`${slot}-way-prev`).disabled = !many;
      $(`${slot}-way-next`).disabled = !many;
    }
  }
  if (DECKS[sel.board]) $('board-name').textContent = DECKS[sel.board].name;
  $('extras-name').textContent = EXTRA_SETS[sel.extras].name;
  $('eye-style').textContent = sel.eyeStyle < 0 ? "Head's own" : EYE_STYLES_DONE[sel.eyeStyle];
  $('eye-colour').textContent = sel.eyeColour < 0 ? "Head's own" : EYE_COLOURS[sel.eyeColour];
  $('eye-colour').style.borderColor = sel.eyeColour < 0 ? '' : EYE_COLOURS[sel.eyeColour];
  for (const k of SHAPE_KEYS) {
    $(`shape-${k}`).value = sel.shape[k];
    $(`shape-${k}-val`).textContent = Number(sel.shape[k]).toFixed(2);
  }
  let tris = 0;
  if (main) {
    for (const m of main.meshes()) {
      const g = m.geometry;
      tris += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
    }
  }
  $('tris').textContent = `${Math.round(tris).toLocaleString('en')} triangles`;
}

function applyCast(i) {
  const c = CAST[i];
  Object.assign(sel, pickOfCast(c));
  $('shape-preset').value = typeof c.shape === 'string' ? c.shape : '';
  $('castnote').textContent = c.ours.length ? `${c.name}: ours are the ${c.ours.join(', ')}. The rest are Shopify's pieces.` : `${c.name}: every piece is Shopify's, as in the screenshot.`;
  for (const b of document.querySelectorAll('#cast button')) b.setAttribute('aria-pressed', b.dataset.i === String(i) ? 'true' : 'false');
  if (i === 0) {
    const s = orbit.state;
    s.yaw = 1.7;
    s.pitch = 0.1;
    s.dist = 3.9;
    if (clips.has('Stand Idle')) {
      $('clip').value = 'Stand Idle';
      playClip();
    }
  }
  redress();
}

function hookUp() {
  for (const slot of SLOTS) {
    const step = (d) => {
      sel[slot] = [wrap(sel[slot][0] + d, CAT[slot].length), 0];
      if (slot === 'head') sel.castEyes = null;
      wear(slot);
    };
    $(`${slot}-prev`).addEventListener('click', () => step(-1));
    $(`${slot}-next`).addEventListener('click', () => step(1));
    if ($(`${slot}-way`)) {
      const way = (d) => {
        const item = CAT[slot][sel[slot][0]];
        sel[slot][1] = wrap(sel[slot][1] + d, item.ways.length);
        wear(slot);
      };
      $(`${slot}-way-prev`).addEventListener('click', () => way(-1));
      $(`${slot}-way-next`).addEventListener('click', () => way(1));
    }
  }
  // lowest is -1 for the eye rows, where -1 means "the head's own".
  const cycle = (key, n, d, lowest) => {
    sel[key] = wrap(sel[key] - lowest + d, n - lowest) + lowest;
  };
  $('board-prev').addEventListener('click', () => { cycle('board', DECKS.length, -1, 0); wear('board'); });
  $('board-next').addEventListener('click', () => { cycle('board', DECKS.length, 1, 0); wear('board'); });
  $('extras-prev').addEventListener('click', () => { cycle('extras', EXTRA_SETS.length, -1, 0); wear('extras'); });
  $('extras-next').addEventListener('click', () => { cycle('extras', EXTRA_SETS.length, 1, 0); wear('extras'); });
  const eyes = () => {
    if (main) giveEyes(main, sel);
    labels();
  };
  $('eye-style-prev').addEventListener('click', () => { cycle('eyeStyle', EYE_STYLES_DONE.length, -1, -1); eyes(); });
  $('eye-style-next').addEventListener('click', () => { cycle('eyeStyle', EYE_STYLES_DONE.length, 1, -1); eyes(); });
  $('eye-colour-prev').addEventListener('click', () => { cycle('eyeColour', EYE_COLOURS.length, -1, -1); eyes(); });
  $('eye-colour-next').addEventListener('click', () => { cycle('eyeColour', EYE_COLOURS.length, 1, -1); eyes(); });

  $('random').addEventListener('click', () => {
    for (const slot of SLOTS) {
      const i = Math.floor(Math.random() * CAT[slot].length);
      sel[slot] = [i, Math.floor(Math.random() * CAT[slot][i].ways.length)];
    }
    sel.board = Math.floor(Math.random() * DECKS.length);
    sel.castEyes = null;
    redress();
  });

  // Cast
  const row = $('cast');
  CAST.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = c.name;
    b.dataset.i = String(i);
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => applyCast(i));
    row.appendChild(b);
  });
  $('lineup').addEventListener('click', () => showLineup($('lineup').getAttribute('aria-pressed') !== 'true'));

  // Body shape
  const presetEl = $('shape-preset');
  for (const name of ['', ...Object.keys(SHAPE_PRESETS)]) {
    const o = document.createElement('option');
    o.value = name;
    o.textContent = name || 'Custom';
    presetEl.appendChild(o);
  }
  presetEl.value = 'Standard';
  presetEl.addEventListener('change', () => {
    if (!presetEl.value) return;
    sel.shape = shapeOf(SHAPE_PRESETS[presetEl.value]);
    if (main) main.setShape(sel.shape);
    labels();
  });
  const box = $('shape');
  for (const k of SHAPE_KEYS) {
    const line = document.createElement('div');
    line.className = 'slide';
    const lab = document.createElement('label');
    lab.htmlFor = `shape-${k}`;
    lab.textContent = SHAPE_LABELS[k];
    const input = document.createElement('input');
    input.type = 'range';
    input.id = `shape-${k}`;
    input.min = SHAPE_RANGE[k][0];
    input.max = SHAPE_RANGE[k][1];
    input.step = 0.01;
    input.value = 1;
    const val = document.createElement('span');
    val.id = `shape-${k}-val`;
    val.textContent = '1.00';
    input.addEventListener('input', () => {
      sel.shape[k] = Number(input.value);
      val.textContent = Number(input.value).toFixed(2);
      presetEl.value = '';
      if (main) main.setShape(sel.shape);
    });
    line.append(lab, input, val);
    box.appendChild(line);
  }

  // Look
  $('drawn').addEventListener('change', () => {
    drawn = $('drawn').checked && !!look;
    setMode();
    redress();
    if ($('lineup').getAttribute('aria-pressed') === 'true') showLineup(true);
  });
  $('inklines').addEventListener('change', () => {
    if (ink) ink.post.uniforms.uInk.value = $('inklines').checked ? 1 : 0;
  });
  $('bands').addEventListener('change', () => {
    if (look) look.base.uFlat.value = $('bands').checked ? 1 : 0;
  });

  // Motion
  $('clip').addEventListener('change', playClip);
  $('switch').addEventListener('change', playClip);
  const move = (d) => {
    const el = $('clip');
    el.selectedIndex = wrap(el.selectedIndex + d, el.options.length);
    playClip();
  };
  $('clip-prev').addEventListener('click', () => move(-1));
  $('clip-next').addEventListener('click', () => move(1));
  $('speed').addEventListener('input', () => {
    $('speed-val').textContent = `${Number($('speed').value).toFixed(2)}x`;
  });
  $('pause').addEventListener('click', () => {
    paused = !paused;
    $('pause').textContent = paused ? 'Play' : 'Pause';
  });
}

// ---------- run ----------
let paused = false;
const clock = new THREE.Clock();
const hipPos = new THREE.Vector3();
let time = 0;

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.1);
  time += dt;
  const lined = lineup.length > 0;
  if (main && !lined) {
    main.update(paused ? 0 : dt * Number($('speed').value));
    main.bones.get('Hip').getWorldPosition(hipPos);
    target.x += (hipPos.x - target.x) * 0.08;
    target.z += (hipPos.z - target.z) * 0.08;
  }
  for (const ch of lineup) ch.update(paused ? 0 : dt);
  sun.target.position.set(target.x, 0, target.z);
  sun.position.copy(sun.target.position).addScaledVector(SUN, 9);
  orbit.update();
  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  if (drawn && look) {
    look.base.uTime.value = time;
    if (main && !lined && main.worn.head) aimEyes(main.worn.head.mesh, camera);
    for (const ch of lineup) if (ch.worn.head) aimEyes(ch.worn.head.mesh, camera);
    ink.render(scene, camera, [backdrop.group], time);
  } else {
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }
}

async function start() {
  resize();
  setMode();
  try {
    say('Loading the tables');
    const res = await fetch(`wearables.json${V}`);
    if (!res.ok) throw new Error(`wearables.json answered ${res.status}`);
    W = await res.json();
    CAT = { head: [...W.slots.head], top: [...W.slots.top], bottom: [...W.slots.bottom], feet: [...W.slots.feet], extra: [] };
    DECKS = [...W.decks];
    try {
      const own = await (await fetch(`own/own.json${V}`)).json();
      for (const slot of Object.keys(CAT)) CAT[slot].push(...(own.slots[slot] || []));
      const clear = W.decks[0].graphics[0];
      for (const d of own.decks || []) DECKS.push({ ...d, graphics: W.decks[0].graphics.map(() => clear) });
      EXTRA_SETS = [{ name: 'None', pieces: [] }, ...(own.extraSets || [])];
    } catch (err) {
      console.warn('own pieces not loaded', err);
    }

    const has = (list, name) => list.some((x) => x.name === name);
    CAST = ALL_CAST.filter(
      (c) => SLOTS.every((slot) => has(CAT[slot], c[slot][0])) && has(DECKS, c.deck) && (!c.extras || has(EXTRA_SETS, c.extras)),
    );

    say('Loading the textures');
    try {
      const [logos, scratch] = await Promise.all([
        texture(`${ASSETS}Logos_and_Patterns-D1_CXiN2.webp`, true),
        texture(`${ASSETS}Skratchmask_1k-Db_434sm.webp`, false),
      ]);
      look = makeLook({ logos, scratch });
      ink = makeInk(renderer);
      ink.setSize();
    } catch (err) {
      console.error(err);
      drawn = false;
      $('drawn').checked = false;
      $('drawn').disabled = true;
      setMode();
      say(`Prints could not load, so plain shading is shown: ${err.message}`, true);
    }

    say('Loading the rider');
    const rider = await load(ASSETS + W.files.rider);
    riderScene = rider.scene;
    main = new Character(riderScene, materialFor, W.step);
    scene.add(main.root);

    hookUp();
    Object.assign(sel, pickOfCast(CAST[0]));
    labels();

    say('Loading the clips');
    const pack = await load(ASSETS + W.files.clips);
    for (const clip of pack.animations) clips.set(clip.name, clip);
    baseNames = [...clips.keys()].filter((n) => !n.includes('__'));
    const el = $('clip');
    el.textContent = '';
    for (const name of baseNames) {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      el.appendChild(opt);
    }
    $('clipcount').textContent = `${baseNames.length} moves, ${clips.size} clips with twins`;

    say('Loading the pieces');
    applyCast(0); // Screenshot outfit, Stand Idle, screenshot camera
    frame();
  } catch (err) {
    console.error(err);
    say(`Stopped: ${err.message}`, true);
  }
}

start();
