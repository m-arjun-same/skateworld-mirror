// How the pieces go together. No page code in here, so it can be checked
// on its own.
import * as THREE from 'three';

export const firstSkinned = (root) => {
  let found = null;
  root.traverse((o) => {
    if (!found && o.isSkinnedMesh) found = o;
  });
  return found;
};

export const firstMesh = (root) => {
  let found = null;
  root.traverse((o) => {
    if (!found && o.isMesh) found = o;
  });
  return found;
};

// Same rule as the game's table: shade n scales a colour by step^n and
// keeps the hue when it would clip.
export function shaded(rgb, n, step) {
  if (!n) return rgb;
  const r = Math.pow(step, n);
  const top = Math.max(rgb[0], rgb[1], rgb[2], 0.001);
  const o = top * r;
  const out = o <= 1 ? rgb.map((e) => e * r) : rgb.map((e) => 1 - (1 - e / top) / o);
  return out.map((e) => Math.min(1, Math.max(0, e)));
}

const hexRgb = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) || 0) / 255);

// Each vertex carries a colour index in uv.x; write real colours from it.
// Returns how many vertices had an index the list does not cover.
export function paint(geometry, colours, step) {
  const uv = geometry.getAttribute('uv');
  if (!uv) return -1;
  const scale = uv.normalized ? 65535 : 1;
  const table = colours.map(([hex, n]) => {
    const [r, g, b] = shaded(hexRgb(hex), n, step);
    return new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
  });
  const miss = new THREE.Color(1, 0, 1);
  const data = new Float32Array(uv.count * 3);
  let missed = 0;
  for (let i = 0; i < uv.count; i++) {
    let c = table[Math.round(uv.getX(i) * scale)];
    if (!c) {
      c = miss;
      missed++;
    }
    data[i * 3] = c.r;
    data[i * 3 + 1] = c.g;
    data[i * 3 + 2] = c.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return missed;
}

// Every joint of the rider, by name.
export function jointsOf(riderScene) {
  const bones = new Map();
  riderScene.traverse((o) => {
    if (o.isBone) bones.set(o.name, o);
  });
  return bones;
}

// A piece's file has its own copy of the armature. Keep only its geometry
// and bind it to the rider's joints, matched by name.
export function bindPiece(slot, pieceScene, bones, holder, material) {
  const src = firstSkinned(pieceScene);
  if (!src) throw new Error(`${slot}: no skinned mesh in the file`);
  const joints = src.skeleton.bones.map((b) => {
    const mine = bones.get(b.name);
    if (!mine) throw new Error(`${slot}: the rider has no joint "${b.name}"`);
    return mine;
  });
  const skeleton = new THREE.Skeleton(joints, src.skeleton.boneInverses.map((m) => m.clone()));
  const mesh = new THREE.SkinnedMesh(src.geometry, material);
  mesh.name = `wear:${slot}`;
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  holder.add(mesh);
  mesh.bind(skeleton, src.bindMatrix);
  return mesh;
}
