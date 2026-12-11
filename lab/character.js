// One rider: its own copy of the skeleton, what it wears, its body shape
// and its motion. No page code in here, so it can be checked in Node.
import * as THREE from 'three';
import { firstSkinned, jointsOf, bindPiece, prepare } from './assemble.js?v=6';
import { Shaper } from './shape.js?v=6';

export const SLOTS = ['head', 'top', 'bottom', 'feet'];
let seeds = 1;

export class Character {
  // riderScene: the parsed rider file's scene (it is cloned, not used up).
  // materialFor(slot, piece) returns the material for one worn mesh.
  constructor(riderScene, materialFor, step) {
    this.root = riderScene.clone(true);
    this.materialFor = materialFor;
    this.step = step;
    const standIn = firstSkinned(this.root);
    if (!standIn) throw new Error('rider: no skinned mesh in the file');
    this.holder = standIn.parent;
    standIn.removeFromParent();
    this.bones = jointsOf(this.root);
    for (const need of ['Head', 'Hip', 'Root', 'Board']) {
      if (!this.bones.get(need)) throw new Error(`rider: no ${need} joint`);
    }
    this.shaper = new Shaper(this.bones);
    this.mixer = new THREE.AnimationMixer(this.root);
    this.current = null;
    this.worn = {}; // slot -> { mesh, piece }
    this.extras = []; // add-ons: [{ mesh, piece }]
    this.blinkSeed = Math.random();
  }

  _make(slot, piece) {
    const src = firstSkinned(piece.scene);
    if (!src) throw new Error(`${slot}: no skinned mesh in the file`);
    const geometry = prepare(src.geometry, {
      colours: piece.colours,
      step: this.step,
      print: piece.print ?? 0,
      clear: piece.clear,
      graphics: piece.graphics,
      seed: seeds++,
    });
    const mesh = bindPiece(slot, piece.scene, this.bones, this.holder, this.materialFor(slot, piece), geometry);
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

  // slot: head, top, bottom, feet or board.
  put(slot, piece) {
    const mesh = this._make(slot, piece);
    this._drop(this.worn[slot]);
    this.worn[slot] = { mesh, piece };
    return mesh;
  }

  setExtras(pieces) {
    const next = (pieces || []).map((piece) => ({ mesh: this._make('extra', piece), piece }));
    for (const e of this.extras) this._drop(e);
    this.extras = next;
  }

  meshes() {
    const out = [];
    for (const k of Object.keys(this.worn)) if (this.worn[k]) out.push(this.worn[k].mesh);
    for (const e of this.extras) out.push(e.mesh);
    return out;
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
  }

  update(dt) {
    this.mixer.update(dt);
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
