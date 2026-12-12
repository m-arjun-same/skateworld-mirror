// Character lab. Everything worn and drawn here is made by our own code
// (kit.js, body.js, heads.js, extras.js, prints.js, look.js). The only
// outside files are the kept skeleton and its motions in rig/.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/meshopt/meshopt_decoder.js';
import { makeOrbit } from './orbit.js?v=12';
import { readRig } from './kit.js?v=12';
import { KIT } from './parts.js?v=12';
import { Character, SLOTS } from './character.js?v=12';
import { makeLook, makeInk, makeBackdrop, makeBlob, makePrints, setEyes, blinkAt, SUN, EYE_STYLES } from './look.js?v=12';
import { SHAPE_KEYS, SHAPE_LABELS, SHAPE_RANGE, SHAPE_PRESETS, shapeOf } from './shape.js?v=12';
import { CAST } from './cast.js?v=12';
import { makeOwnActions, restFromScene } from './actions.js?v=12';
import { lineUp, boxOf, boxThrough, faceCamera } from './lineup.js?v=12';

const V = '?v=12';
const EYE_COLOURS = ['#a5ffa3', '#ffa3f5', '#a3f3ff', '#fff2a3', '#ffc5a3', '#ff5fb0', '#ffffff', '#ff6b5e'];
const OFF_BOARD = new Set(['Stand Idle', 'Step Off', 'Stand Pivot', 'Jump on Board']);

const $ = (id) => document.getElementById(id);
const statusEl = $('status');
// A fault (a shader that would not compile, prints that could not be
// drawn) stays on show: later progress messages must not hide it.
const faults = [];
let lastSaid = 'Starting';
let lastBad = false;
function showStatus() {
  statusEl.textContent = faults.length ? `${faults.join(' ')}${lastBad ? ` ${lastSaid}` : ''}` : lastSaid;
  statusEl.classList.toggle('bad', lastBad || faults.length > 0);
}
const say = (t, bad) => {
  lastSaid = t;
  lastBad = !!bad;
  showStatus();
};
const fault = (t) => {
  if (!faults.includes(t)) faults.push(t);
  showStatus();
};
const ok = () => say('Ready');
const wrap = (i, n) => ((i % n) + n) % n;
const indexOf = (list, name) => Math.max(0, list.findIndex((x) => x.name === name));

// ---------- scene ----------
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color('#9fd8e2');
const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 120);
const target = new THREE.Vector3(0, 0.85, 0);
const orbit = makeOrbit(camera, canvas, target);
orbit.state.max = 16;

const backdrop = makeBackdrop();
scene.add(backdrop.group);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a93a3, 0);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.3); // lights the plain look only
scene.add(sun);
scene.add(sun.target);
// Ground shadows: one flat ellipse under each rider (no shadow map).
const blobs = new THREE.Group();
scene.add(blobs);
const blobOf = new Map(); // character -> its ellipse
const _hip = new THREE.Vector3();
function placeBlob(ch) {
  let b = blobOf.get(ch);
  if (!b) {
    b = makeBlob();
    blobs.add(b);
    blobOf.set(ch, b);
  }
  b.visible = ch.root.visible;
  ch.bones.get('Hip').getWorldPosition(_hip);
  const board = ch.bones.get('Board').getWorldPosition(new THREE.Vector3());
  // between the rider and the board, drawn out along the board (Z)
  const k = Math.max(0.55, 1 - ch.lift * 0.6);
  b.position.set((_hip.x + board.x) / 2, 0.004, (_hip.z + board.z) / 2);
  // the ellipse turns with the rider; its size comes from how far the hip is from the board, measured in the rider's own directions
  const turn = ch.root.rotation.y;
  const dx = _hip.x - board.x;
  const dz = _hip.z - board.z;
  const across = Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn));
  const along = Math.abs(dx * Math.sin(turn) + dz * Math.cos(turn));
  b.rotation.z = turn;
  b.scale.set((0.3 + across * 0.5) * k, (0.5 + along * 0.5) * k, 1);
  b.material.uniforms.uStrength.value = 0.55 * k;
}
function dropBlob(ch) {
  const b = blobOf.get(ch);
  if (!b) return;
  b.removeFromParent();
  b.material.dispose();
  blobOf.delete(ch);
}

let look = null;
let ink = null;
let drawn = true; // false: plain shading (also the fallback if a shader fails)
let shaderLog = ''; // the compiler's words, if a shader failed
let prints = null;
let askedBlink = -100; // when "Blink now" was last pressed
const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
const materialFor = () => (drawn && look ? look.wear() : plain);

renderer.debug.onShaderError = (gl, program, vs, fs) => {
  const log = (gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(program) || 'no log').trim();
  console.error('Shader error', log);
  shaderLog = log;
  fault(`The drawn look could not start on this device, so plain shading is shown. ${log.slice(0, 260)}`);
  if (!drawn) return;
  drawn = false;
  $('drawn').checked = false;
  setMode();
  redress();
};

function setMode() {
  hemi.intensity = drawn ? 0 : 1.7;
}

function resize() {
  const w = canvas.clientWidth || 300;
  const h = canvas.clientHeight || 300;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (ink) ink.setSize();
  if (lineup.length) placeLineup();
}
window.addEventListener('resize', resize);

// ---------- state ----------
let riderScene = null;
let rig = null;
const clips = new Map(); // name -> clip
const ownNotes = new Map(); // own action name -> note
let main = null;
let paused = false;

// A selection: piece index and colourway index per slot.
const sel = { head: [0, 0], top: [0, 0], bottom: [0, 0], feet: [0, 0], deck: 0, extras: new Map(), eyeStyle: -1, eyeColour: -1, shape: shapeOf() };

function pickOfCast(c) {
  const at = (slot, pair) => {
    const i = indexOf(KIT[slot], pair[0]);
    return [i, Math.max(0, Object.keys(KIT[slot][i].ways).indexOf(pair[1]))];
  };
  return {
    head: at('head', c.head), top: at('top', c.top), bottom: at('bottom', c.bottom), feet: at('feet', c.feet),
    deck: indexOf(KIT.deck, c.deck),
    extras: new Map((c.extras || []).map(([name, way]) => [name, way])),
    eyeStyle: -1, eyeColour: -1,
    shape: shapeOf(typeof c.shape === 'string' ? SHAPE_PRESETS[c.shape] : c.shape),
  };
}
const pieceOf = (slot, pick) => KIT[slot][pick[slot][0]];
const wayOf = (slot, pick) => Object.keys(pieceOf(slot, pick).ways)[pick[slot][1]];
const extrasOf = (pick) => KIT.extra.filter((p) => pick.extras.has(p.name)).map((p) => [p, pick.extras.get(p.name)]);

function giveEyes(ch, pick) {
  const head = ch.worn.head;
  if (!head || !head.mesh.material.uniforms) return;
  const own = head.piece.eyes;
  if (!own) return setEyes(head.mesh.material, null);
  const eyes = { ...own };
  if (pick.eyeStyle >= 0) eyes.style = EYE_STYLES[pick.eyeStyle];
  if (pick.eyeColour >= 0) eyes.colour = EYE_COLOURS[pick.eyeColour];
  setEyes(head.mesh.material, eyes);
}

// Put a whole selection on a character.
function dress(ch, pick) {
  for (const slot of SLOTS) ch.put(slot, pieceOf(slot, pick), wayOf(slot, pick));
  const deck = KIT.deck[pick.deck];
  ch.put('deck', deck, deck.name);
  ch.setExtras(extrasOf(pick));
  ch.setShape(pick.shape);
  giveEyes(ch, pick);
}

function redress() {
  if (!main) return;
  try {
    dress(main, sel);
    ok();
  } catch (err) {
    console.error(err);
    say(`Could not build a piece: ${err.message}`, true);
  }
  labels();
}

function wear(slot) {
  if (!main) return;
  try {
    if (slot === 'deck') main.put('deck', KIT.deck[sel.deck], KIT.deck[sel.deck].name);
    else if (slot === 'extras') main.setExtras(extrasOf(sel));
    else {
      main.put(slot, pieceOf(slot, sel), wayOf(slot, sel));
      if (slot === 'head') {
        main.setExtras(extrasOf(sel)); // headphones are fitted to the head
        giveEyes(main, sel);
      }
    }
    ok();
  } catch (err) {
    console.error(err);
    say(`Could not build the ${slot}: ${err.message}`, true);
  }
  labels();
}

function currentClip() {
  const base = $('clip').value;
  const twin = `${base}__switch`;
  return clips.get($('switch').checked && clips.has(twin) ? twin : base);
}
// The sword has two carries, each its own add-on: on the back for every
// motion, on the shoulder for the picture pose. Changing to or from that
// pose moves a worn sword across, and a carry picked by hand that does
// not fit the motion showing is put where it does fit.
const SWORD_BACK = 'Sword on back';
const SWORD_SHOULDER = 'Sword on shoulder';
const PICTURE_POSE = 'Picture pose';
let wasPicture = false;
function carrySword(pick, picture) {
  const from = picture ? SWORD_BACK : SWORD_SHOULDER;
  const to = picture ? SWORD_SHOULDER : SWORD_BACK;
  if (!pick.extras.has(from)) return false;
  const way = pick.extras.get(from);
  pick.extras.delete(from);
  pick.extras.set(to, way);
  return true;
}
function playClip() {
  const clip = currentClip();
  if (!clip || !main) return;
  main.play(clip);
  const base = $('clip').value;
  const picture = base === PICTURE_POSE;
  if (picture !== wasPicture) {
    wasPicture = picture;
    if (carrySword(sel, picture)) wear('extras');
    // the picture pose faces straight ahead (the riding stance stands turned on the board), so it
    // gets its own front three-quarter view; leaving it goes back to the usual one
    if (picture) pictureView();
    else frontView();
  }
  const note = ownNotes.get(base) || (OFF_BOARD.has(base) ? 'An off-board motion: the rider stands on the ground and the board is beside them.' : '');
  $('clipinfo').textContent = `${clip.duration.toFixed(2)} s, ${clip.tracks.length} tracks`;
  $('clipnote').textContent = note;
}

// ---------- camera ----------
// The picture pose's view: from the rider's front left, the side the head is turned to.
function pictureView() {
  const s = orbit.state;
  s.yaw = 0.5;
  s.pitch = 0.12;
  s.dist = 3.6;
  target.set(0, 0.9, 0);
}
// The front three-quarter view every cast member opens in.
function frontView() {
  const s = orbit.state;
  s.yaw = 1.05;
  s.pitch = 0.17;
  s.dist = 3.6;
  target.set(0, 0.85, 0);
}

// ---------- line-up ----------
let lineup = [];
const sunDir = SUN.clone(); // where the light comes from now

// One straight row of the whole cast across the screen (two straight rows
// on a narrow screen), each rider a little turned, the camera square-on.
function showLineup(on) {
  for (const ch of lineup) {
    dropBlob(ch);
    ch.dispose();
  }
  lineup = [];
  main.root.visible = !on;
  $('lineup').textContent = on ? 'Back to one rider' : 'Line-up of the whole cast';
  $('lineup').setAttribute('aria-pressed', on ? 'true' : 'false');
  // the line-up gets the whole width of a wide window, so the row is not small
  document.body.classList.toggle('lined', on);
  resize();
  if (!on) {
    orbit.state.max = 16;
    sunDir.copy(SUN);
    frontView();
    return;
  }
  const idle = clips.get('Ride Idle') || currentClip();
  CAST.forEach((c, i) => {
    const ch = new Character(riderScene, rig, materialFor);
    try {
      dress(ch, pickOfCast(c));
    } catch (err) {
      console.error(err);
      say(`Line-up: ${c.name} could not be built: ${err.message}`, true);
    }
    scene.add(ch.root);
    // measured where it was made, at the origin, through the whole idle
    if (idle) {
      ch.play(idle, 0);
      ch.mixer.setTime((i * 1.37) % idle.duration);
      ch.update(0);
      faceCamera(ch); // chest to the camera, a little turned
      ch.lineBox = boxThrough(ch, idle.duration, (i * 1.37) % idle.duration);
    } else {
      ch.update(0);
      ch.lineBox = boxOf(ch);
    }
    lineup.push(ch);
  });
  placeLineup();
  ok();
}

// Stand the riders in their places and fit the camera to them. Done again
// when the view changes size.
function placeLineup() {
  if (!lineup.length) return;
  const plan = lineUp(lineup.map((ch) => ch.lineBox), camera.aspect, camera.fov);
  lineup.forEach((ch, i) => ch.root.position.copy(plan.at[i]));
  const s = orbit.state;
  s.max = Math.max(16, plan.dist * 1.6);
  s.yaw = plan.yaw;
  s.pitch = plan.pitch;
  s.dist = plan.dist;
  target.copy(plan.target);
}

// ---------- controls ----------
function labels() {
  for (const slot of SLOTS) {
    const item = pieceOf(slot, sel);
    const ways = Object.keys(item.ways);
    $(`${slot}-name`).textContent = item.name;
    $(`${slot}-way`).textContent = ways[sel[slot][1]];
    $(`${slot}-way-prev`).disabled = ways.length < 2;
    $(`${slot}-way-next`).disabled = ways.length < 2;
  }
  $('deck-name').textContent = KIT.deck[sel.deck].name;
  const hasScreen = !!pieceOf('head', sel).eyes;
  $('eye-style').textContent = !hasScreen ? 'Drawn face' : sel.eyeStyle < 0 ? `Head's own (${pieceOf('head', sel).eyes.style})` : EYE_STYLES[sel.eyeStyle];
  $('eye-colour').textContent = sel.eyeColour < 0 ? "Head's own" : EYE_COLOURS[sel.eyeColour];
  $('eye-colour').style.borderColor = sel.eyeColour < 0 ? '' : EYE_COLOURS[sel.eyeColour];
  for (const b of document.querySelectorAll('#extras button')) b.setAttribute('aria-pressed', sel.extras.has(b.dataset.name) ? 'true' : 'false');
  for (const k of SHAPE_KEYS) {
    $(`shape-${k}`).value = sel.shape[k];
    $(`shape-${k}-val`).textContent = Number(sel.shape[k]).toFixed(2);
  }
  $('tris').textContent = `${(main ? main.triangles() : 0).toLocaleString('en')} triangles`;
}

function applyCast(i) {
  const c = CAST[i];
  Object.assign(sel, pickOfCast(c));
  if (wasPicture) carrySword(sel, true);
  $('shape-preset').value = typeof c.shape === 'string' ? c.shape : '';
  $('castnote').textContent = c.note ? `${c.name}: ${c.note}` : c.name;
  for (const b of document.querySelectorAll('#cast button')) b.setAttribute('aria-pressed', b.dataset.i === String(i) ? 'true' : 'false');
  redress();
  if (!lineup.length) frontView(); // every cast member opens from the front, whatever the view was before
}

function hookUp() {
  for (const slot of SLOTS) {
    const step = (d) => {
      sel[slot] = [wrap(sel[slot][0] + d, KIT[slot].length), 0];
      wear(slot);
    };
    $(`${slot}-prev`).addEventListener('click', () => step(-1));
    $(`${slot}-next`).addEventListener('click', () => step(1));
    const way = (d) => {
      sel[slot][1] = wrap(sel[slot][1] + d, Object.keys(pieceOf(slot, sel).ways).length);
      wear(slot);
    };
    $(`${slot}-way-prev`).addEventListener('click', () => way(-1));
    $(`${slot}-way-next`).addEventListener('click', () => way(1));
  }
  // lowest is -1 for the eye rows, where -1 means "the head's own".
  const cycle = (key, n, d, lowest) => {
    sel[key] = wrap(sel[key] - lowest + d, n - lowest) + lowest;
  };
  $('deck-prev').addEventListener('click', () => { cycle('deck', KIT.deck.length, -1, 0); wear('deck'); });
  $('deck-next').addEventListener('click', () => { cycle('deck', KIT.deck.length, 1, 0); wear('deck'); });
  const eyes = () => {
    if (main) giveEyes(main, sel);
    labels();
  };
  $('eye-style-prev').addEventListener('click', () => { cycle('eyeStyle', EYE_STYLES.length, -1, -1); eyes(); });
  $('eye-style-next').addEventListener('click', () => { cycle('eyeStyle', EYE_STYLES.length, 1, -1); eyes(); });
  $('eye-colour-prev').addEventListener('click', () => { cycle('eyeColour', EYE_COLOURS.length, -1, -1); eyes(); });
  $('eye-colour-next').addEventListener('click', () => { cycle('eyeColour', EYE_COLOURS.length, 1, -1); eyes(); });
  $('blink').addEventListener('click', () => {
    askedBlink = time;
  });
  $('dbg').addEventListener('change', () => {
    $('debug').hidden = !$('dbg').checked;
    const holder = $('sheet');
    holder.hidden = !$('dbg').checked;
    if ($('dbg').checked && prints && prints.userData.canvas && !holder.firstChild) holder.appendChild(prints.userData.canvas);
    debugLine(true);
  });

  // Add-ons: tap to wear, tap again to take off; a worn one steps through its colours first.
  const ex = $('extras');
  for (const p of KIT.extra) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = p.name;
    b.dataset.name = p.name;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      const ways = Object.keys(p.ways);
      // only one of a group at a time (the two sword carries): the new one takes over the other's colour
      let took = false;
      if (p.group && !sel.extras.has(p.name)) {
        for (const o of KIT.extra) {
          if (o === p || o.group !== p.group || !sel.extras.has(o.name)) continue;
          const way = sel.extras.get(o.name);
          sel.extras.delete(o.name);
          sel.extras.set(p.name, ways.includes(way) ? way : ways[0]);
          took = true;
        }
      }
      if (took) {
        // worn as it is
      } else if (!sel.extras.has(p.name)) sel.extras.set(p.name, ways[0]);
      else {
        const next = ways.indexOf(sel.extras.get(p.name)) + 1;
        if (next >= ways.length) sel.extras.delete(p.name);
        else sel.extras.set(p.name, ways[next]);
      }
      // the shoulder carry only fits the picture pose (in a moving clip the blade would swing through
      // the head), so outside that pose a sword picked for the shoulder is worn on the back instead,
      // and the other way round in the pose
      if (p.group && carrySword(sel, wasPicture)) $('clipnote').textContent = wasPicture ? 'In the picture pose the sword is carried on the shoulder.' : 'The sword rests on the shoulder only in the picture pose; in this motion it is worn on the back.';
      wear('extras');
    });
    ex.appendChild(b);
  }

  $('random').addEventListener('click', () => {
    for (const slot of SLOTS) {
      const i = Math.floor(Math.random() * KIT[slot].length);
      sel[slot] = [i, Math.floor(Math.random() * Object.keys(KIT[slot][i].ways).length)];
    }
    sel.deck = Math.floor(Math.random() * KIT.deck.length);
    sel.extras = new Map();
    for (const p of KIT.extra) if (Math.random() < 0.3) sel.extras.set(p.name, Object.keys(p.ways)[Math.floor(Math.random() * Object.keys(p.ways).length)]);
    if (sel.extras.has(SWORD_BACK)) sel.extras.delete(SWORD_SHOULDER);
    carrySword(sel, wasPicture);
    sel.eyeStyle = -1;
    sel.eyeColour = -1;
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
    if (lineup.length) showLineup(true);
  });
  $('inklines').addEventListener('change', () => {
    if (ink) ink.post.uniforms.uInk.value = $('inklines').checked ? 1 : 0;
  });
  $('bands').addEventListener('change', () => {
    if (look) look.base.uBand.value = $('bands').checked ? 1 : 0;
  });

  // Motion
  $('clip').addEventListener('change', playClip);
  $('switch').addEventListener('change', playClip);
  $('jump').addEventListener('change', () => {
    if (main) main.airOn = $('jump').checked;
  });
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

function fillClips(ownNames) {
  const el = $('clip');
  el.textContent = '';
  const group = (label, names) => {
    const g = document.createElement('optgroup');
    g.label = label;
    for (const name of names) {
      const o = document.createElement('option');
      o.value = name;
      o.textContent = OFF_BOARD.has(name) ? `${name} (off the board)` : name;
      g.appendChild(o);
    }
    el.appendChild(g);
  };
  const base = [...clips.keys()].filter((n) => !n.includes('__') && !ownNames.includes(n));
  group('Own actions', ownNames);
  group('Skeleton motions', base);
  el.value = 'Ride Idle';
  $('clipcount').textContent = `${ownNames.length} own actions, ${base.length} skeleton motions (${clips.size - ownNames.length} clips with their mirrored twins)`;
}

// ---------- run ----------
const clock = new THREE.Clock();
const hipPos = new THREE.Vector3();
let time = 0;

// The debug line: what is really switched on, in words a check can read.
let debugAt = 0;
function debugLine(now) {
  if ($('debug').hidden) return;
  if (!now && time - debugAt < 0.1) return;
  debugAt = time;
  const head = main && main.worn.head;
  const u = head && head.mesh.material.uniforms;
  let patches = 0;
  if (main) {
    for (const m of main.meshes()) {
      const a = m.geometry.getAttribute('uvPrint');
      let n = 0;
      for (let i = 0; i < a.count; i++) if (a.getX(i) >= 0) n++;
      patches += n / 4;
    }
  }
  const onGpu = prints ? renderer.properties.get(prints).__webglTexture !== undefined : false;
  const eyes = !head ? '-' : !head.piece.eyes ? (head.piece.human ? 'human face drawn by the shader (no print needed)' : 'none on this head') : u && u.uEyeOn && u.uEyeOn.value > 0.5 ? `${EYE_STYLES[u.uEyeStyle.value]} #${u.uEyeColour.value.getHexString()} on` : 'off';
  $('debug').textContent = [
    `look: ${drawn && look ? 'drawn (own shaders running)' : 'PLAIN (drawn look is off)'}`,
    `shaders: ${shaderLog ? `FAILED: ${shaderLog.slice(0, 300)}` : 'no error reported'}`,
    `prints: sheet ${prints ? `drawn, ${prints.userData.painted}% of it painted, sent as ${prints.userData.how}` : 'NOT drawn'}; sheet on the graphics card: ${onGpu ? 'yes' : 'no'}; printed patches on this rider: ${Math.round(patches)}`,
    `textures drawn: ${renderer.info.memory.textures}`,
    `blink uniform (0 open, 1 shut): ${u && u.uShut ? u.uShut.value.toFixed(2) : 'none'}`,
    `eye style in use: ${eyes}`,
    `ink: ${ink && $('inklines').checked ? `on, ${ink.post.uniforms.uWidth.value.toFixed(1)} px each side of an edge` : 'off'}; shadow band: ${$('bands').checked ? 'on' : 'off'}`,
  ].join('\n');
}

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
  // In the line-up the light comes from over the viewer's shoulder, so the
  // cast stays lit from whichever side it is looked at. (With the light
  // fixed in the world, turning the view to the far side showed only the
  // shadow tone.)
  if (lined) {
    const a = orbit.state.yaw - 0.6;
    sunDir.set(Math.sin(a) * 0.73, 0.684, Math.cos(a) * 0.73).normalize();
  }
  if (look) look.base.uSun.value.copy(sunDir);
  sun.target.position.set(target.x, 0, target.z);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 9);
  // ink lines thin out as the view pulls back, so small figures are not filled in with ink
  if (ink) ink.thin(3.6 / orbit.state.dist);
  orbit.update();
  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  // eyes and ground shadows, rider by rider
  for (const ch of main ? [main, ...lineup] : lineup) {
    const head = ch.worn.head;
    const u = head && head.mesh.material.uniforms;
    if (u && u.uShut) u.uShut.value = blinkAt(time, ch.blinkSeed, askedBlink);
    placeBlob(ch);
  }
  scene.updateMatrixWorld();
  if (drawn && look) {
    ink.render(scene, camera, [backdrop.group, blobs]);
  } else {
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }
  debugLine(false);
}

async function start() {
  resize();
  setMode();
  try {
    say('Drawing the prints');
    prints = makePrints();
    look = makeLook(prints);
    ink = makeInk(renderer);
    ink.setSize();
    if (!prints) fault('Prints could not be drawn on this device, so pieces show without them.');

    say('Loading the skeleton');
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const rider = await loader.loadAsync(`rig/rider.glb${V}`);
    riderScene = rider.scene;
    rig = readRig(riderScene);
    main = new Character(riderScene, rig, materialFor);
    scene.add(main.root);

    hookUp();
    applyCast(0); // the hero, seen from the front
    frame();

    say('Loading the motions');
    const pack = await loader.loadAsync(`rig/clips.glb${V}`);
    for (const clip of pack.animations) clips.set(clip.name, clip);
    let ownNames = [];
    try {
      const own = makeOwnActions(restFromScene(riderScene));
      for (const a of own) {
        clips.set(a.name, a.clip);
        ownNotes.set(a.name, a.say || 'Made in our own code, not from the motion file. The board is parked on the ground beside the rider.');
      }
      ownNames = own.map((a) => a.name);
    } catch (err) {
      console.error(err);
      fault(`Own actions could not be made: ${err.message}`);
    }
    fillClips(ownNames);
    playClip();
    ok();
  } catch (err) {
    console.error(err);
    say(`Stopped: ${err.message}`, true);
  }
}

start();
