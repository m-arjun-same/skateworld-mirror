// Body shapes on the one skeleton. Own code.
//
// Nothing in the piece files is changed. A shape does three things:
//  1. moves joints apart in the rest pose (longer legs, wider shoulders);
//  2. scales each piece around its joints by changing the inverse bind
//     matrices (inverse' = scale x inverse), so thickness and length do
//     not pass down the chain the way a joint's own scale would;
//  3. after every animation step, lifts the hips for the new leg length,
//     moves the hand targets with the new arms and shoulders, and bends
//     knees and elbows again so legs still end at the feet and arms at
//     the hands. Feet and board are left exactly where the clip put them.
import * as THREE from 'three';

export const SHAPE_KEYS = ['height', 'legs', 'torso', 'shoulders', 'arms', 'limbs', 'build', 'head', 'hands', 'feet'];
export const SHAPE_LABELS = {
  height: 'Height', legs: 'Leg length', torso: 'Torso length', shoulders: 'Shoulder width', arms: 'Arm length',
  limbs: 'Limb thickness', build: 'Body width', head: 'Head size', hands: 'Hand size', feet: 'Foot size',
};
export const SHAPE_RANGE = {
  height: [0.7, 1.3], legs: [0.7, 1.35], torso: [0.75, 1.3], shoulders: [0.75, 1.4], arms: [0.75, 1.3],
  limbs: [0.7, 1.5], build: [0.75, 1.45], head: [0.75, 1.4], hands: [0.75, 1.5], feet: [0.8, 1.35],
};
export const neutralShape = () => Object.fromEntries(SHAPE_KEYS.map((k) => [k, 1]));
export const SHAPE_PRESETS = {
  Standard: {},
  'Tall lanky': { height: 1.12, legs: 1.14, torso: 1.04, shoulders: 0.92, arms: 1.1, limbs: 0.82, build: 0.88, head: 0.94 },
  'Short stocky': { height: 0.88, legs: 0.84, torso: 0.95, shoulders: 1.16, limbs: 1.28, build: 1.26, head: 1.08, hands: 1.15, feet: 1.1 },
  Broad: { shoulders: 1.3, torso: 1.06, limbs: 1.22, build: 1.14, hands: 1.2, arms: 1.04 },
  Slim: { shoulders: 0.86, limbs: 0.78, build: 0.82, head: 0.96, hands: 0.9 },
  'Kid size': { height: 0.78, legs: 0.86, torso: 0.9, arms: 0.9, shoulders: 0.9, head: 1.3, hands: 1.1, feet: 1.05, limbs: 1.05 },
};
export const shapeOf = (partial) => ({ ...neutralShape(), ...(partial || {}) });
export const isNeutral = (s) => SHAPE_KEYS.every((k) => Math.abs((s[k] ?? 1) - 1) < 1e-4);

const SIDES = ['L', 'R'];
const STILL = ['Spine2', 'Chest', 'Neck'];
for (const side of SIDES) for (const n of ['Arm_Upper', 'Arm_Lower', 'Leg_Upper', 'Leg_Lower', 'toe']) STILL.push(`${n}${side}`);
const mix = (a, b, t) => a + (b - a) * t;

// Scale of each joint in its own rest frame: [across, along, depth].
// Joint Y runs along the limb or spine in this rig.
function jointScales(s) {
  const legs = s.legs * s.height;
  const torso = s.torso * s.height;
  const arms = s.arms * s.height;
  const out = {
    Hip: [s.build, 1, s.build],
    Spine1: [mix(s.build, s.shoulders, 0.3), torso, s.build],
    Spine2: [mix(s.build, s.shoulders, 0.65), torso, s.build],
    Chest: [s.shoulders, torso, s.build],
    Head: [s.head, s.head, s.head],
  };
  for (const side of SIDES) {
    out[`Arm_Upper${side}`] = [s.limbs, arms, s.limbs];
    out[`Arm_Lower${side}`] = [s.limbs, arms, s.limbs];
    out[`Hand${side}`] = [s.hands, s.hands, s.hands];
    out[`Leg_Upper${side}`] = [s.limbs, legs, s.limbs];
    out[`Leg_Lower${side}`] = [s.limbs, legs, s.limbs];
    out[`foot${side}`] = [s.feet, s.feet, s.feet];
    out[`toe${side}`] = [s.feet, s.feet, s.feet];
  }
  return { out, legs, torso, arms };
}

const _m = new THREE.Matrix4();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _d = new THREE.Vector3();
const _e = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _q3 = new THREE.Quaternion();
const _t = new THREE.Vector3();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _r = new THREE.Vector3();

function turnInWorld(bone, q) {
  bone.getWorldQuaternion(_q2);
  bone.parent.getWorldQuaternion(_q3);
  bone.quaternion.copy(_q3.invert()).multiply(q).multiply(_q2);
}

// Bend the middle joint and swing the root joint so the limb's end lands
// on the target. Keeps the limb's own twist and bend plane.
// Returns how far the end still is from the target (0 unless out of reach).
export function reachLimb(upper, lower, endLength, target, pole) {
  const R = _a.setFromMatrixPosition(upper.matrixWorld);
  const K = _b.setFromMatrixPosition(lower.matrixWorld);
  const dir = _c.setFromMatrixColumn(lower.matrixWorld, 1).normalize();
  const a = K.distanceTo(R);
  const b = endLength;
  const want = R.distanceTo(target);
  const d = Math.min(Math.max(want, Math.abs(a - b) + 1e-4), a + b - 1e-4);
  const toRoot = _d.copy(R).sub(K).normalize();
  const now = Math.acos(Math.min(1, Math.max(-1, toRoot.dot(dir))));
  const need = Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - d * d) / (2 * a * b))));
  const axis = _e.crossVectors(toRoot, dir);
  if (axis.lengthSq() < 1e-8) {
    // Dead straight: bend towards the pole.
    axis.crossVectors(_d.copy(pole).sub(R), toRoot);
    if (axis.lengthSq() < 1e-8) axis.set(1, 0, 0);
  }
  axis.normalize();
  _q.setFromAxisAngle(axis, need - now);
  turnInWorld(lower, _q);
  dir.applyQuaternion(_q);
  const end = _d.copy(K).addScaledVector(dir, b).sub(R).normalize();
  const aim = _e.copy(target).sub(R).normalize();
  _q.setFromUnitVectors(end, aim);
  turnInWorld(upper, _q);
  return Math.abs(want - d);
}

// The mixer only writes a property when its value changes, so a value we
// have adjusted may still be sitting there next frame. Remember what the
// mixer last wrote (raw) and what we turned it into (mine) to tell.
export class Kept {
  constructor(bone, prop) {
    this.v = bone[prop];
    this.raw = this.v.clone();
    this.mine = this.v.clone();
  }
  // Put the mixer's own value back and return it.
  read() {
    if (this.v.equals(this.mine)) this.v.copy(this.raw);
    else this.raw.copy(this.v);
    return this.v;
  }
  done() {
    this.mine.copy(this.v);
  }
}

// Holds a rider's rest pose and applies a shape to it.
export class Shaper {
  constructor(bones) {
    this.bones = bones;
    this.rest = new Map();
    for (const [name, b] of bones) {
      this.rest.set(name, { p: b.position.clone(), q: b.quaternion.clone(), s: b.scale.clone() });
    }
    this.shape = neutralShape();
    this.active = false;
    this.scales = {};
    this.shaped = new Map(); // joint name -> rest position under the shape
    const len = (a, b) => {
      const A = new THREE.Vector3();
      const B = new THREE.Vector3();
      bones.get(a).getWorldPosition(A);
      bones.get(b).getWorldPosition(B);
      return A.distanceTo(B);
    };
    const any = bones.values().next().value;
    any.updateWorldMatrix(true, false);
    let top = any;
    while (top.parent) top = top.parent;
    top.updateMatrixWorld(true);
    this.shin = len('Leg_LowerL', 'footL');
    this.forearm = len('Arm_LowerL', 'HandL');
    this.ankle = 0.146; // ankle joint above the sole: the rest pose stands on y = 0
    this.gap = 0;
    this.kept = new Map();
    for (const side of SIDES) {
      for (const n of ['Leg_IK', 'Hand_IK', 'Arm_IK']) this.kept.set(`${n}${side}.p`, new Kept(bones.get(`${n}${side}`), 'position'));
      for (const n of ['Leg_Upper', 'Leg_Lower', 'Arm_Upper', 'Arm_Lower']) this.kept.set(`${n}${side}.q`, new Kept(bones.get(`${n}${side}`), 'quaternion'));
    }
    this.kept.set('Hip.p', new Kept(bones.get('Hip'), 'position'));
    this.set(this.shape);
  }

  set(shape) {
    this.shape = shapeOf(shape);
    this.active = !isNeutral(this.shape);
    const { out, legs, torso, arms } = jointScales(this.shape);
    this.scales = out;
    this.legs = legs;
    this.arms = arms;
    const s = this.shape;
    this.shaped.clear();
    for (const [name, r] of this.rest) this.shaped.set(name, r.p.clone());
    const P = (n) => this.shaped.get(n);
    P('Spine2').multiplyScalar(torso);
    P('Chest').multiplyScalar(torso);
    P('Neck').multiplyScalar(torso);
    for (const side of SIDES) {
      const sh = P(`Arm_Upper${side}`);
      sh.set(sh.x * s.shoulders, sh.y * torso, sh.z * s.build);
      P(`Arm_Lower${side}`).multiplyScalar(arms);
      const hip = P(`Leg_Upper${side}`);
      hip.set(hip.x * s.build, hip.y, hip.z);
      P(`Leg_Lower${side}`).multiplyScalar(legs);
      P(`toe${side}`).multiplyScalar(s.feet);
    }
    // Joints no clip moves: place them now. (Hip and the IK targets are
    // animated and handled in after().)
    for (const n of STILL) this.bones.get(n).position.copy(P(n));
  }

  // Scale a bound piece around its joints.
  fit(mesh) {
    const rest = mesh.userData.restInverses;
    if (!rest) return;
    const list = mesh.skeleton.bones;
    for (let i = 0; i < list.length; i++) {
      const sc = this.scales[list[i].name];
      if (sc && this.active) mesh.skeleton.boneInverses[i].copy(_m.makeScale(sc[0], sc[1], sc[2])).multiply(rest[i]);
      else mesh.skeleton.boneInverses[i].copy(rest[i]);
    }
  }

  // After the mixer.
  after(root) {
    this.gap = 0;
    for (const k of this.kept.values()) k.read();
    if (!this.active) {
      for (const k of this.kept.values()) k.done();
      return;
    }
    const B = (n) => this.bones.get(n);
    const s = this.shape;
    // One clip pair moves every joint; put the shaped offsets back.
    for (const n of STILL) B(n).position.copy(this.shaped.get(n));
    const hip = B('Hip');
    const ikL = B('Leg_IKL');
    const ikR = B('Leg_IKR');
    const ankle = (ikL.position.y + ikR.position.y) / 2;
    const lift = (s.feet - 1) * this.ankle;
    ikL.position.y += lift;
    ikR.position.y += lift;
    const c = -Math.abs(this.rest.get('Leg_UpperL').p.y); // hip joints sit a little below the Hip joint
    hip.position.y = ankle + lift + (hip.position.y - ankle - c) * this.legs + c;
    for (const side of SIDES) {
      const from = this.rest.get(`Arm_Upper${side}`).p;
      const to = this.shaped.get(`Arm_Upper${side}`);
      for (const n of [`Hand_IK${side}`, `Arm_IK${side}`]) B(n).position.sub(from).multiplyScalar(this.arms).add(to);
    }
    root.updateMatrixWorld(true);
    // Legs too short for where the feet are (wide stances, a foot down on
    // the ground): move the hips towards that foot instead of leaving a gap.
    for (let pass = 0; pass < 4; pass++) {
      _s.set(0, 0, 0);
      for (const side of SIDES) {
        _t.setFromMatrixPosition(B(`foot${side}`).matrixWorld);
        _p.setFromMatrixPosition(B(`Leg_Upper${side}`).matrixWorld);
        const reach = _p.distanceTo(B(`Leg_Lower${side}`).getWorldPosition(_r)) + this.shin * this.legs - 0.004;
        const want = _p.distanceTo(_t);
        if (want > reach) _s.addScaledVector(_t.sub(_p).normalize(), want - reach);
      }
      if (_s.lengthSq() < 1e-10) break;
      hip.position.add(_s);
      root.updateMatrixWorld(true);
    }
    // Arms too short for the hand target: bring the hand in.
    for (const side of SIDES) {
      const ik = B(`Hand_IK${side}`);
      _t.setFromMatrixPosition(ik.matrixWorld);
      _p.setFromMatrixPosition(B(`Arm_Upper${side}`).matrixWorld);
      const reach = _p.distanceTo(B(`Arm_Lower${side}`).getWorldPosition(_r)) + this.forearm * this.arms - 0.004;
      const want = _p.distanceTo(_t);
      if (want > reach) {
        _t.sub(_p).multiplyScalar(reach / want).add(_p);
        ik.position.copy(ik.parent.worldToLocal(_t));
        ik.updateMatrixWorld(true);
      }
    }
    for (const side of SIDES) {
      _t.setFromMatrixPosition(B(`foot${side}`).matrixWorld);
      _p.setFromMatrixPosition(B(`Leg_Target${side}`).matrixWorld);
      this.gap = Math.max(this.gap, reachLimb(B(`Leg_Upper${side}`), B(`Leg_Lower${side}`), this.shin * this.legs, _t, _p));
      _t.setFromMatrixPosition(B(`Hand${side}`).matrixWorld);
      _p.setFromMatrixPosition(B(`Arm_IK${side}`).matrixWorld);
      this.gap = Math.max(this.gap, reachLimb(B(`Arm_Upper${side}`), B(`Arm_Lower${side}`), this.forearm * this.arms, _t, _p));
    }
    for (const k of this.kept.values()) k.done();
  }
}
