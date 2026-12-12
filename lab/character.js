// One rider: its own copy of the kept skeleton, what it wears, its body
// shape and its motion. No page code in here, so it runs in Node.
import * as THREE from 'three';
import { dress } from './kit.js?v=11';
import { geometryOf } from './parts.js?v=11';
import { Shaper, Kept } from './shape.js?v=11';

export const SLOTS = ['head', 'top', 'bottom', 'feet'];
let seeds = 1;
const _v = new THREE.Vector3();
const GRAVITY = 9.8;
const DECK = 0.092; // top of the deck above the ground the rest pose stands on

// The jump the clips leave out. The clips hold the rider's and the
// board's motion around a root that never moves; in the game its physics
// moves the root. Here, two things stand in for that:
//  1. the root is lifted so no part of the board goes under the ground
//     (in a pop the tail stays on the ground and the rest rises);
//  2. over each stretch where both feet are higher than they stand on the
//     deck, the root also gets a jump arc, so rider and board rise together.
function readAir(clip, rest) {
  const track = (n) => clip.tracks.find((t) => t.name === n);
  const tl = track('Leg_IKL.position');
  const tr = track('Leg_IKR.position');
  const tb = track('Board.position');
  if (!tl || !tr) return { parked: true };
  const il = tl.createInterpolant();
  const ir = tr.createInterpolant();
  const ib = tb ? tb.createInterpolant() : null;
  const n = Math.max(2, Math.ceil(clip.duration * 60) + 1);
  const gap = new Float32Array(n);
  const arc = new Float32Array(n);
  let any = false;
  let nearest = 1e9;
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * clip.duration;
    const yl = il.evaluate(t)[1] - rest.footL;
    const yr = ir.evaluate(t)[1] - rest.footR;
    let by = 0;
    let off = 0;
    if (ib) {
      const b = ib.evaluate(t);
      by = b[1] - rest.board.y;
      off = Math.hypot(b[0] - rest.board.x, b[2] - rest.board.z);
    }
    nearest = Math.min(nearest, off);
    const g = off < 0.15 ? Math.min(yl, yr) - DECK - by : 0;
    gap[i] = Math.max(0, g);
    if (g > 0.02) any = true;
  }
  // parked: the board is never under the rider in this clip
  if (!any) return { parked: nearest > 0.25 };
  // jump arcs: one over each stretch where the board would be left behind
  let i = 0;
  while (i < n) {
    if (gap[i] <= 0.02) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < n && gap[j + 1] > 0.02) j++;
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, j + 1);
    const time = ((b - a) / (n - 1)) * clip.duration;
    const height = Math.min(0.6, Math.max(0.18, (GRAVITY * time * time) / 8)); // a jump of that length, never a mere hop
    for (let k = a; k <= b; k++) {
      const u = (k - a) / Math.max(1, b - a);
      arc[k] = height * 4 * u * (1 - u);
    }
    i = j + 1;
  }
  return { arc, n, duration: clip.duration, parked: false };
}
function sample(arr, n, x) {
  const f = Math.min(n - 1, Math.max(0, x * (n - 1)));
  const i = Math.min(n - 2, Math.floor(f));
  return arr[i] + (arr[i + 1] - arr[i]) * (f - i);
}

export class Character {
  // riderScene: the parsed skeleton file's scene (cloned, not used up).
  // rig: readRig(riderScene). materialFor(slot) returns a material.
  constructor(riderScene, rig, materialFor) {
    this.rig = rig;
    this.root = riderScene.clone(true);
    this.materialFor = materialFor;
    let standIn = null;
    this.root.traverse((o) => {
      if (!standIn && o.isSkinnedMesh) standIn = o;
    });
    if (!standIn) throw new Error('rider: no skeleton in the file');
    this.holder = standIn.parent;
    standIn.removeFromParent();
    this.bones = new Map();
    this.root.traverse((o) => {
      if (o.isBone) this.bones.set(o.name, o);
    });
    this.list = rig.names.map((n) => {
      const b = this.bones.get(n);
      if (!b) throw new Error(`rider: no joint "${n}"`);
      return b;
    });
    const B = (n) => this.bones.get(n);
    this.restAir = { footL: B('Leg_IKL').position.y, footR: B('Leg_IKR').position.y, board: B('Board').position.clone() };
    this.keptRoot = new Kept(B('Root'), 'position');
    // the board's lowest points (tail, nose, wheels) in the rest pose
    this.low = [];
    const low = (joint, x, y, z, r = 0) => this.low.push({ bone: B(joint), r, at: new THREE.Vector3(x, y, z).applyMatrix4(rig.inverses[rig.index.get(joint)]) });
    for (const x of [-0.08, 0, 0.08]) {
      low('Back_Bend', x, 0.12, -0.4);
      low('Front_Bend', x, 0.12, 0.4);
    }
    for (const x of [-0.103, 0, 0.103]) low('Deck', x, 0.09, 0);
    for (const x of [-0.086, 0.086]) {
      low('Back_Axle', x, 0.031, rig.pos('Back_Axle').z, 0.031);
      low('Front_Axle', x, 0.031, rig.pos('Front_Axle').z, 0.031);
    }
    this.shaper = new Shaper(this.bones);
    this.mixer = new THREE.AnimationMixer(this.root);
    this.current = null;
    this.air = null;
    this.airOn = true;
    this.lift = 0; // how high the jump arc has the rider now
    this.worn = {}; // slot -> { mesh, piece, way }
    this.extras = []; // [{ mesh, piece, way }]
    this.blinkSeed = Math.random();
    this.airCache = new Map();
  }

  _make(slot, piece, way) {
    const ctx = { head: this.worn.head ? this.worn.head.piece : null };
    const { geometry, triangles } = geometryOf(this.rig, piece, ctx);
    const colours = piece.ways[way] || Object.values(piece.ways)[0];
    const mesh = new THREE.SkinnedMesh(dress(geometry, colours, seeds++, piece.skin), this.materialFor(slot, piece));
    mesh.name = `${slot}:${piece.name}`;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.userData.triangles = triangles;
    mesh.userData.restInverses = this.rig.inverses.map((m) => m.clone());
    this.holder.add(mesh);
    mesh.bind(new THREE.Skeleton(this.list, this.rig.inverses.map((m) => m.clone())), this.rig.bindMatrix);
    this.shaper.fit(mesh);
    return mesh;
  }

  _drop(entry) {
    if (!entry) return;
    entry.mesh.removeFromParent();
    entry.mesh.geometry.dispose();
    entry.mesh.skeleton.dispose();
    if (entry.mesh.material && entry.mesh.material.userData.own) entry.mesh.material.dispose();
  }

  // slot: head, top, bottom, feet or deck.
  put(slot, piece, way) {
    const mesh = this._make(slot, piece, way);
    this._drop(this.worn[slot]);
    this.worn[slot] = { mesh, piece, way };
    return mesh;
  }

  // list: [[piece, way], ...]
  setExtras(list) {
    const next = (list || []).map(([piece, way]) => ({ mesh: this._make('extra', piece, way), piece, way }));
    for (const e of this.extras) this._drop(e);
    this.extras = next;
  }

  meshes() {
    const out = [];
    for (const k of Object.keys(this.worn)) if (this.worn[k]) out.push(this.worn[k].mesh);
    for (const e of this.extras) out.push(e.mesh);
    return out;
  }
  triangles() {
    return this.meshes().reduce((s, m) => s + m.userData.triangles, 0);
  }

  setShape(shape) {
    this.shaper.set(shape);
    for (const m of this.meshes()) this.shaper.fit(m);
  }

  play(clip, fade = 0.2) {
    const next = this.mixer.clipAction(clip);
    if (next === this.current) return;
    next.reset();
    next.setLoop(THREE.LoopRepeat, Infinity);
    next.play();
    if (this.current) next.crossFadeFrom(this.current, fade, false);
    this.current = next;
    if (!this.airCache.has(clip)) this.airCache.set(clip, readAir(clip, this.restAir));
    this.air = this.airCache.get(clip);
  }

  update(dt) {
    this.mixer.update(dt);
    const root = this.keptRoot.read();
    this.lift = 0;
    if (this.airOn && this.current) {
      if (this.air && !this.air.parked) {
        this.root.updateMatrixWorld(true);
        let lowest = 0;
        for (const p of this.low) lowest = Math.min(lowest, _v.copy(p.at).applyMatrix4(p.bone.matrixWorld).y - p.r);
        this.lift = -lowest;
        if (this.air.arc) this.lift += sample(this.air.arc, this.air.n, (this.current.time % this.air.duration) / this.air.duration);
      }
      root.y += this.lift;
    }
    this.keptRoot.done();
    this.shaper.after(this.root);
  }

  dispose() {
    for (const k of Object.keys(this.worn)) this._drop(this.worn[k]);
    for (const e of this.extras) this._drop(e);
    this.worn = {};
    this.extras = [];
    this.mixer.stopAllAction();
    this.root.removeFromParent();
  }
}
