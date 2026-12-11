// Line-up of the whole cast: one straight row across the screen, or two
// straight rows on a narrow screen, the camera square-on and fitted.
// No page code in here, so it runs in Node. Own code.
import * as THREE from 'three';

export const TURN = 0.38; // each rider's slight three-quarter turn
export const LINE_YAW = Math.PI / 2; // the camera stands on +X and looks along -X: the rows run along Z
const PAD = 0.03; // room for the idle sway around a measured box
const NARROW = 1.0; // views taller than they are wide get two rows

const _v = new THREE.Vector3();
const _b = new THREE.Box3();

const _l = new THREE.Vector3();
const _r = new THREE.Vector3();
// Turn a rider, as posed now, so its chest faces the line-up camera (+X)
// but for the slight three-quarter turn. In the riding idle the chest
// faces along the board's side, not along +X, so this is worked out from
// the shoulders: forward = (left - right) x up.
export function faceCamera(ch) {
  ch.root.rotation.y = 0;
  ch.root.updateMatrixWorld(true);
  ch.bones.get('Arm_UpperL').getWorldPosition(_l);
  ch.bones.get('Arm_UpperR').getWorldPosition(_r);
  _l.sub(_r);
  const now = Math.atan2(-_l.z, _l.x); // the way the chest faces, from +Z round to +X
  ch.root.rotation.y = Math.PI / 2 - TURN - now;
  ch.root.updateMatrixWorld(true);
}

// The box round everything a rider wears, in the world, as posed now.
export function boxOf(ch) {
  const box = new THREE.Box3();
  ch.root.updateMatrixWorld(true);
  for (const m of ch.meshes()) {
    m.skeleton.update();
    m.computeBoundingBox();
    box.union(_b.copy(m.boundingBox).applyMatrix4(m.matrixWorld));
  }
  return box.expandByScalar(PAD);
}

// The box round a rider through one whole loop of its motion, so the sway
// of an idle cannot carry it into its neighbour. at: where in the loop the
// rider is left afterwards (seconds).
export function boxThrough(ch, duration, at = 0, samples = 8) {
  const box = new THREE.Box3();
  for (let k = 0; k < samples; k++) {
    ch.mixer.setTime((k / samples) * duration);
    ch.update(0);
    box.union(boxOf(ch));
  }
  ch.mixer.setTime(at);
  ch.update(0);
  return box;
}

// Where each rider's root goes. boxes: measured with the root at the
// origin. Seen from +X, the left of the screen is +Z.
function place(boxes, rows, gap, depth) {
  const front = rows === 2 ? Math.ceil(boxes.length / 2) : boxes.length;
  const out = boxes.map(() => new THREE.Vector3());
  const row = (from, to, x) => {
    let total = -gap;
    for (let i = from; i < to; i++) total += boxes[i].max.z - boxes[i].min.z + gap;
    let z = total / 2;
    for (let i = from; i < to; i++) {
      out[i].set(x, 0, z - boxes[i].max.z); // this rider's left edge on the cursor
      z -= boxes[i].max.z - boxes[i].min.z + gap;
    }
  };
  row(0, front, rows === 2 ? depth / 2 : 0);
  if (rows === 2) row(front, boxes.length, -depth / 2);
  return out;
}

function setCamera(camera, target, yaw, pitch, dist) {
  const cp = Math.cos(pitch);
  camera.position.set(target.x + dist * cp * Math.sin(yaw), target.y + dist * Math.sin(pitch), target.z + dist * cp * Math.cos(yaw));
  camera.lookAt(target);
  camera.updateMatrixWorld(true);
}

// Each box as a rectangle on the screen, in -1..1 both ways.
export function screenBoxes(camera, boxes) {
  return boxes.map((b) => {
    const r = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (let k = 0; k < 8; k++) {
      _v.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).project(camera);
      r.x0 = Math.min(r.x0, _v.x);
      r.x1 = Math.max(r.x1, _v.x);
      r.y0 = Math.min(r.y0, _v.y);
      r.y1 = Math.max(r.y1, _v.y);
    }
    return r;
  });
}

// The worst overlap between two riders' rectangles, as a share of the smaller one.
export function worstOverlap(rects) {
  let worst = 0;
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
      const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      if (w <= 0 || h <= 0) continue;
      const small = Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
      worst = Math.max(worst, (w * h) / small);
    }
  }
  return worst;
}

// boxes: each rider's box measured with its root at the origin.
// Returns where the roots go and the camera that shows them all:
// { at: [Vector3], rows, yaw, pitch, dist, target, overlap }.
export function lineUp(boxes, aspect, fov) {
  const rows = aspect < NARROW ? 2 : 1;
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.05, 200);
  const pitch = rows === 2 ? 0.5 : 0.1;
  const edge = 0.92; // how much of the view the cast may fill
  let best = null;
  // widen the gaps (and push the back row away) until hardly any rider.s
  // rectangle touches another's
  for (let step = 0; step < 40; step++) {
    const at = place(boxes, rows, 0.14 + step * 0.04, 3 + step * 0.35);
    const moved = boxes.map((b, i) => b.clone().translate(at[i]));
    const all = new THREE.Box3();
    for (const b of moved) all.union(b);
    const target = all.getCenter(new THREE.Vector3());
    // the nearest distance from which everything is inside the view
    let lo = 1;
    let hi = 120;
    for (let k = 0; k < 40; k++) {
      const mid = (lo + hi) / 2;
      setCamera(camera, target, LINE_YAW, pitch, mid);
      const fits = screenBoxes(camera, moved).every((r) => r.x0 > -edge && r.x1 < edge && r.y0 > -edge && r.y1 < edge);
      if (fits) hi = mid;
      else lo = mid;
    }
    setCamera(camera, target, LINE_YAW, pitch, hi);
    const overlap = worstOverlap(screenBoxes(camera, moved));
    best = { at, rows, yaw: LINE_YAW, pitch, dist: hi, target, overlap };
    if (overlap <= 0.02) break; // rectangles are drawn round whole boxes, so this is already cautious
  }
  return best;
}
