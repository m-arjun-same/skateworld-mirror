// Character lab. Own code: it reads the mirrored rider, pieces, board and
// clips as files and puts them together the way STUDY.md describes.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/meshopt/meshopt_decoder.js';
import { makeOrbit } from './orbit.js?v=4';
import { firstSkinned, firstMesh, paint, jointsOf, bindPiece } from './assemble.js?v=4';

const ASSETS = '../cdn/shopifycloud/data_stories_website/assets/';
const SLOTS = ['head', 'top', 'bottom', 'feet'];
// Head pieces made by us: plain meshes that ride on the Head joint.
const OWN_HEADS = [{ name: 'Lantern (own-made)', own: 'own/head_lantern.glb?v=4' }];

const $ = (id) => document.getElementById(id);
const statusEl = $('status');
const say = (t, bad) => {
  statusEl.textContent = t;
  statusEl.classList.toggle('bad', !!bad);
};

// ---------- scene ----------
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e7ebf0');
const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 60);
const target = new THREE.Vector3(0, 0.8, 0);
const orbit = makeOrbit(camera, canvas, target);

scene.add(new THREE.HemisphereLight(0xffffff, 0x8a93a3, 1.7));
const sun = new THREE.DirectionalLight(0xffffff, 2.3);
sun.position.set(2.2, 4.5, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -2.5;
sun.shadow.camera.right = 2.5;
sun.shadow.camera.top = 2.5;
sun.shadow.camera.bottom = -2.5;
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 12;
sun.shadow.bias = -0.0015;
scene.add(sun);
scene.add(sun.target);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(4, 64),
  new THREE.MeshStandardMaterial({ color: '#d5dae2', roughness: 1, metalness: 0 }),
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const wearMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.82,
  metalness: 0,
  side: THREE.DoubleSide,
});

function resize() {
  const w = canvas.clientWidth || 300;
  const h = canvas.clientHeight || 300;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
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

// ---------- the rider ----------
let W = null; // wearables.json
let holder = null; // the armature object the pieces sit in
let standIn = null; // the rider file's plain board
let headBone = null;
let hipBone = null;
let bones = new Map();
const worn = {}; // slot -> object in the scene
const tokens = {};
const sel = { head: [0, 0], top: [0, 0], bottom: [0, 0], feet: [0, 0], board: 0 };

function takeOff(slot) {
  const old = worn[slot];
  if (!old) return;
  old.removeFromParent();
  if (old.isSkinnedMesh && old.skeleton) old.skeleton.dispose();
  worn[slot] = null;
}

async function wear(slot) {
  const tok = (tokens[slot] = (tokens[slot] || 0) + 1);
  try {
    if (slot === 'board') {
      const gltf = await load(ASSETS + W.files.board);
      if (tok !== tokens[slot]) return;
      const deck = W.decks[sel.board];
      const probe = firstSkinned(gltf.scene);
      paint(probe.geometry, deck.colours.map((h) => [h, 0]), W.step);
      takeOff(slot);
      worn[slot] = bindPiece(slot, gltf.scene, bones, holder, wearMaterial);
      if (standIn) standIn.visible = false;
    } else {
      const item = W.slots[slot][sel[slot][0]];
      if (item.own) {
        const gltf = await load(item.own);
        if (tok !== tokens[slot]) return;
        const src = firstMesh(gltf.scene);
        if (!src) throw new Error('own head: no mesh in the file');
        if (!src.geometry.getAttribute('normal')) src.geometry.computeVertexNormals();
        const mesh = new THREE.Mesh(src.geometry, wearMaterial);
        mesh.name = `wear:${slot}`;
        mesh.castShadow = true;
        takeOff(slot);
        headBone.add(mesh); // made in the Head joint's own space
        worn[slot] = mesh;
      } else {
        const gltf = await load(ASSETS + item.file);
        if (tok !== tokens[slot]) return;
        const way = item.ways[sel[slot][1]] || item.ways[0];
        paint(firstSkinned(gltf.scene).geometry, way.colours, W.step);
        takeOff(slot);
        worn[slot] = bindPiece(slot, gltf.scene, bones, holder, wearMaterial);
      }
    }
    say('Ready');
  } catch (err) {
    console.error(err);
    say(`Could not load the ${slot}: ${err.message}`, true);
  }
  labels();
}

// ---------- clips ----------
let mixer = null;
let current = null;
const clips = new Map();
let baseNames = [];

function playClip() {
  if (!mixer) return;
  const base = $('clip').value;
  const twin = `${base}__switch`;
  const name = $('switch').checked && clips.has(twin) ? twin : base;
  const clip = clips.get(name);
  if (!clip) return;
  const next = mixer.clipAction(clip);
  if (next === current) return;
  next.reset();
  next.setLoop(THREE.LoopRepeat, Infinity);
  next.play();
  if (current) {
    next.crossFadeFrom(current, 0.2, false);
  }
  current = next;
  $('clipinfo').textContent = `${clip.duration.toFixed(2)} s, ${clip.tracks.length} tracks`;
}

// ---------- controls ----------
function labels() {
  for (const slot of SLOTS) {
    const item = W.slots[slot][sel[slot][0]];
    $(`${slot}-name`).textContent = item.name;
    const wayEl = $(`${slot}-way`);
    if (wayEl) {
      const many = item.ways && item.ways.length > 1;
      wayEl.textContent = many ? item.ways[sel[slot][1]].name : 'One colour';
      $(`${slot}-way-prev`).disabled = !many;
      $(`${slot}-way-next`).disabled = !many;
    }
  }
  $('board-name').textContent = W.decks[sel.board].name;
  let tris = 0;
  for (const key of Object.keys(worn)) {
    const g = worn[key] && worn[key].geometry;
    if (!g) continue;
    tris += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
  }
  $('tris').textContent = `${Math.round(tris).toLocaleString('en')} triangles`;
}

const wrap = (i, n) => ((i % n) + n) % n;

function hookUp() {
  for (const slot of SLOTS) {
    const step = (d) => {
      sel[slot] = [wrap(sel[slot][0] + d, W.slots[slot].length), 0];
      wear(slot);
    };
    $(`${slot}-prev`).addEventListener('click', () => step(-1));
    $(`${slot}-next`).addEventListener('click', () => step(1));
    if ($(`${slot}-way`)) {
      const way = (d) => {
        const item = W.slots[slot][sel[slot][0]];
        if (!item.ways) return;
        sel[slot][1] = wrap(sel[slot][1] + d, item.ways.length);
        wear(slot);
      };
      $(`${slot}-way-prev`).addEventListener('click', () => way(-1));
      $(`${slot}-way-next`).addEventListener('click', () => way(1));
    }
  }
  const deck = (d) => {
    sel.board = wrap(sel.board + d, W.decks.length);
    wear('board');
  };
  $('board-prev').addEventListener('click', () => deck(-1));
  $('board-next').addEventListener('click', () => deck(1));

  $('random').addEventListener('click', () => {
    for (const slot of SLOTS) {
      const i = Math.floor(Math.random() * W.slots[slot].length);
      const ways = W.slots[slot][i].ways;
      sel[slot] = [i, ways ? Math.floor(Math.random() * ways.length) : 0];
      wear(slot);
    }
    sel.board = Math.floor(Math.random() * W.decks.length);
    wear('board');
  });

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

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.1);
  if (mixer && !paused) mixer.update(dt * Number($('speed').value));
  if (hipBone) {
    hipBone.getWorldPosition(hipPos);
    target.x += (hipPos.x - target.x) * 0.08;
    target.z += (hipPos.z - target.z) * 0.08;
    sun.target.position.set(target.x, 0, target.z);
    sun.position.set(target.x + 2.2, 4.5, target.z + 3);
  }
  orbit.update();
  renderer.render(scene, camera);
}

async function start() {
  resize();
  frame();
  try {
    say('Loading the table of pieces');
    const res = await fetch('wearables.json?v=4');
    if (!res.ok) throw new Error(`wearables.json answered ${res.status}`);
    W = await res.json();
    for (const own of OWN_HEADS) W.slots.head.push(own);

    say('Loading the rider');
    const rider = await load(ASSETS + W.files.rider);
    scene.add(rider.scene);
    standIn = firstSkinned(rider.scene);
    if (!standIn) throw new Error('rider: no skinned mesh in the file');
    holder = standIn.parent;
    standIn.castShadow = true;
    bones = jointsOf(rider.scene);
    for (const b of standIn.skeleton.bones) bones.set(b.name, b);
    headBone = bones.get('Head');
    hipBone = bones.get('Hip');
    if (!headBone) throw new Error('rider: no Head joint');
    mixer = new THREE.AnimationMixer(rider.scene);

    hookUp();
    labels();
    say('Loading the pieces');
    await Promise.all([...SLOTS, 'board'].map((slot) => wear(slot)));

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
    if (clips.has('Ride Idle')) el.value = 'Ride Idle';
    $('clipcount').textContent = `${baseNames.length} moves, ${clips.size} clips with twins`;
    playClip();
    if (!statusEl.classList.contains('bad')) say('Ready');
  } catch (err) {
    console.error(err);
    say(`Stopped: ${err.message}`, true);
  }
}

start();
