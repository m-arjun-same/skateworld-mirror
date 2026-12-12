// actions.js — own code-made actions for the 36-joint "Armature_V1" rider skeleton.
// No page code, no assets. Every key value below is computed from a gait model at bake time;
// nothing is copied from the original clips (their ranges/timing were used as reference only,
// see MOTION-STUDY.md).
//
// Construction mirrors what was measured in the originals:
//   - 24 keys per second, one key per frame on every animated track, LINEAR interpolation,
//     constant tracks stored as a single key, no Root track, first key == last key for loops.
//   - Hip position+rotation in Root space; Spine1/Chest/Neck/Head rotations (Spine2 constant);
//     baked FK rotations for Leg_Upper/Leg_Lower and Arm_Upper/Arm_Lower (two-bone IK solved here
//     so the shin ends on the foot joint and the forearm on the hand joint);
//     Leg_IK position+rotation (Root space) carries the foot, toe rotation, Leg_Target (knee pole);
//     Hand_IK position+rotation (Chest space) carries the hand, Arm_IK (elbow pole), Hand constant;
//     Board position+rotation constant (parked).
import * as THREE from 'three';

const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);

/** Build the rest Map from a parsed rider scene (GLTFLoader result .scene). */
export function restFromScene(riderScene) {
  riderScene.updateMatrixWorld(true);
  const bones = [];
  riderScene.traverse((o) => { if (o.isBone) bones.push(o); });
  const names = new Set(bones.map((b) => b.name));
  const rest = new Map();
  for (const b of bones) {
    rest.set(b.name, {
      p: b.position.clone(), q: b.quaternion.clone(),
      parent: b.parent && names.has(b.parent.name) ? b.parent.name : null,
      world: b.matrixWorld.clone(),
    });
  }
  return rest;
}

// ---------- small maths ----------
const wrap01 = (x) => x - Math.floor(x);
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const qAxis = (axis, deg) => new Q().setFromAxisAngle(axis, deg * RAD);
// world delta: yaw (Y) outermost, then pitch (X, + = top/toes toward +Z = forward/down), then roll (Z, + = left side up)
const ypr = (yaw, pitch, roll) => qAxis(Y, yaw).multiply(qAxis(X, pitch)).multiply(qAxis(Z, roll));
// piecewise cubic Hermite through knots [[x,y],...] with given end slopes; inner slopes by finite difference
function hermite(knots, m0, m1) {
  const n = knots.length, m = new Array(n);
  m[0] = m0; m[n - 1] = m1;
  for (let i = 1; i < n - 1; i++) m[i] = (knots[i + 1][1] - knots[i - 1][1]) / (knots[i + 1][0] - knots[i - 1][0]);
  return (x) => {
    let i = 0; while (i < n - 2 && x > knots[i + 1][0]) i++;
    const x0 = knots[i][0], x1 = knots[i + 1][0], h = x1 - x0, t = Math.min(1, Math.max(0, (x - x0) / h));
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * knots[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * knots[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
// two-bone IK: returns the middle joint position. reach is clamped just short of straight.
function twoBone(root, target, pole, l1, l2) {
  const to = target.clone().sub(root);
  const d = Math.min(Math.max(to.length(), Math.abs(l1 - l2) + 1e-4), (l1 + l2) * 0.9995);
  const axis = to.normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const pp = pole.clone().sub(root); pp.addScaledVector(axis, -pp.dot(axis));
  if (pp.lengthSq() < 1e-10) pp.set(0, 0, 1).addScaledVector(axis, -axis.z);
  pp.normalize();
  return root.clone().addScaledVector(axis, a).addScaledVector(pp, h);
}

// ---------- rig helper: rest lookup, FK over a partial local pose ----------
function makeRig(rest) {
  const restWQ = new Map(), restWP = new Map();
  for (const [n, r] of rest) {
    const p = new V3(), q = new Q(), s = new V3(); r.world.decompose(p, q, s);
    restWQ.set(n, q); restWP.set(n, p);
  }
  const len = (a, b) => restWP.get(a).distanceTo(restWP.get(b));
  return {
    rest, restWQ, restWP, len,
    // world matrix of joint n for local pose `loc` (Map name -> {p?,q?}); unkeyed joints use rest. Root's parent
    // chain above the skeleton is taken from rest (world * local^-1).
    world(loc, n, cache) {
      if (cache.has(n)) return cache.get(n);
      const r = rest.get(n), l = loc.get(n) || {};
      const local = new M4().compose(l.p || r.p, l.q || r.q, new V3(1, 1, 1));
      let parentW;
      if (r.parent) parentW = this.world(loc, r.parent, cache);
      else parentW = r.world.clone().multiply(new M4().compose(r.p, r.q, new V3(1, 1, 1)).invert());
      const w = parentW.clone().multiply(local);
      cache.set(n, w); return w;
    },
  };
}
const mPos = (m) => new V3().setFromMatrixPosition(m);
const mQuat = (m) => { const p = new V3(), q = new Q(), s = new V3(); m.decompose(p, q, s); return q; };

// ---------- WALK ----------
// All tunables in one place. Lengths in metres, angles in degrees, phases in cycles (1 cycle = 1 stride).
export const WALK = {
  fps: 24, frames: 24,            // 24 frames -> 1.000 s per stride, 25 keys (first == last)
  stride: 0.92,                   // belt travel per cycle (m) -> 0.92 m/s treadmill speed
  stance: 0.62,                   // fraction of the cycle a foot is on the ground
  footX: 0.105,                   // ankle half-spacing (rest is 0.129)
  toeOut: 7,                      // foot yaw
  zCentre: -0.035,                // middle of the stance travel (rest ankle z is -0.059)
  heelStrikePitch: 16,            // toes-up angle at heel strike
  flatAt: 0.11,                   // foot flat by this phase
  heelOffAt: 0.34,                // heel starts to lift
  toeOffPitch: 44,                // toes-down angle at toe-off (pivot on the ball; toe joint bends back)
  // foot contact points relative to the ankle joint in the flat foot (measured: sole 0.146 below the ankle,
  // toe joint 0.138 ahead; heel/tip from the shoe meshes' ground contact, heel 0.094 behind, tip ~0.26 ahead)
  sole: 0.146, heelZ: -0.094, ballZ: 0.138, tipZ: 0.26,
  swingLift: [[0.22, 0.265], [0.50, 0.235], [0.78, 0.205]],   // [swing fraction, ankle height]
  swingPitch: [[0.25, 30], [0.5, 6], [0.8, -13]],             // [swing fraction, pitch (+ = toes down)]
  hipY: 0.854, hipBob: 0.012, hipBobPhase: 0.30,              // highest at mid-stance
  hipSway: 0.017, hipSwayPhase: 0.09,                         // toward the stance foot
  hipZ: 0.012, hipSurge: 0.006, hipSurgePhase: 0.0,
  pelvisYaw: 5.0, pelvisRoll: 3.0, pelvisPitch: 3.5, pelvisPitchBob: 1.0,
  chestYaw: 4.0, chestRoll: 1.2, chestPitch: 5.0, chestPitchBob: 1.2, chestLag: 1 / 24,   // chest 1 frame behind the pelvis
  headYawShare: 0.15, headPitch: 1.5, headNod: 0.8, headLag: 2 / 24,                      // head residual 2 frames behind the chest
  armSwingFwd: 22, armSwingBack: 16, armLag: 1.5 / 24, armOut: 13,
  elbowMin: 16, elbowExtra: 16, elbowLag: 1 / 24, forearmIn: 9,
  kneeOut: 0.06,                  // knee pole: forward and slightly outward
  board: { x: 0.46, z: -0.02 },   // parked flat on the ground at the rider's left, nose forward
};

function makeWalk(rest, P = WALK) {
  const rig = makeRig(rest);
  const N = P.frames, T = N / P.fps;
  const thigh = rig.len('Leg_UpperL', 'Leg_LowerL'), shin = rig.len('Leg_LowerL', 'footL');
  const upper = rig.len('Arm_UpperL', 'Arm_LowerL'), fore = rig.len('Arm_LowerL', 'HandL');
  const rootW = rig.world(new Map(), 'Root', new Map()), rootInv = rootW.clone().invert(), rootQ = mQuat(rootW);

  // ---- foot model (side s = +1 left, -1 right; u = that foot's phase, 0 = heel strike) ----
  const s = P.stance, zHS = P.zCentre + P.stride * s / 2;
  const stancePitch = (u) => {
    if (u < P.flatAt) return -P.heelStrikePitch * (1 - smooth(u / P.flatAt));
    if (u < P.heelOffAt) return 0;
    const x = (u - P.heelOffAt) / (s - P.heelOffAt);
    return P.toeOffPitch * x * x * (1.6 - 0.6 * x);
  };
  // ankle position (y,z in the foot's own vertical plane) for a planted foot at phase u with pitch th
  const stanceAnkle = (u) => {
    const th = stancePitch(u) * RAD, zref = zHS - P.stride * u;
    const pz = th < 0 ? P.heelZ : P.ballZ;                   // pivot: heel when toes are up, ball when the heel is up
    // vector pivot->ankle in the flat foot is (y = sole, z = -pz); rotate about X by th
    const y = P.sole * Math.cos(th) + pz * Math.sin(th);
    const z = P.sole * Math.sin(th) - pz * Math.cos(th);
    return { y, z: zref + pz + z, th: th / RAD };
  };
  const du = 1e-4;
  const a0 = stanceAnkle(s), a0b = stanceAnkle(s - du), a1 = stanceAnkle(0), a1b = stanceAnkle(du);
  const sw = 1 - s; // swing duration in cycles; slopes below are per unit swing fraction
  const yS = hermite([[0, a0.y], ...P.swingLift, [1, a1.y]], (a0.y - a0b.y) / du * sw, (a1b.y - a1.y) / du * sw);
  const zS = hermite([[0, a0.z], [1, a1.z]], (a0.z - a0b.z) / du * sw, (a1b.z - a1.z) / du * sw);
  const pS = hermite([[0, a0.th], ...P.swingPitch, [1, a1.th]], (a0.th - a0b.th) / du * sw, 0);
  // sideways offset (per unit sin(yaw)) of the ankle from the reference line at toe-off and heel strike, blended across the swing
  const offTO = a0.z - (zHS - P.stride * s), offHS = a1.z - zHS;
  const swingOffX = (w) => offTO + (offHS - offTO) * smooth(w);
  const foot = (u, side) => {
    let y, z, th, toe;
    if (u < s) { const a = stanceAnkle(u); y = a.y; z = a.z; th = a.th; toe = th > 0 ? -th : 0; }
    else { const w = (u - s) / sw; y = yS(w); z = zS(w); th = pS(w); toe = -P.toeOffPitch * (1 - smooth(w / 0.4)); }
    const yaw = side * P.toeOut;
    // (y, z) above are measured in the shoe's own vertical plane from the flat-ankle reference point on the belt.
    // The shoe is turned out by `yaw`, so the offset from that reference is turned too; this keeps the heel/ball
    // contact point fixed on the belt while the foot rolls.
    const zref = u < s ? zHS - P.stride * u : 0;
    const swingIn = u < s ? 0 : -0.012 * Math.sin(Math.PI * (u - s) / sw);
    const off = u < s ? new V3(0, 0, z - zref).applyAxisAngle(Y, yaw * RAD).add(new V3(0, 0, zref))
      : new V3(Math.sin(yaw * RAD) * swingOffX((u - s) / sw), 0, z);
    return {
      ankle: new V3(side * (P.footX + swingIn) + off.x, y, off.z),
      q: ypr(yaw, th, 0),          // world delta of the foot from rest
      toe, th, planted: u < s,
    };
  };

  // ---- body curves (ph = cycle phase, left heel strike at 0, right at 0.5) ----
  const body = (ph) => {
    const c = (x) => Math.cos(TAU * x), sn = (x) => Math.sin(TAU * x);
    const hipP = new V3(
      P.hipSway * sn(ph - P.hipSwayPhase),
      P.hipY + P.hipBob * c(2 * (ph - P.hipBobPhase)),
      P.hipZ + P.hipSurge * sn(2 * (ph - P.hipSurgePhase)));
    const hipD = ypr(-P.pelvisYaw * c(ph - 0.02), P.pelvisPitch + P.pelvisPitchBob * c(2 * (ph - 0.10)), P.pelvisRoll * sn(ph + 0.05));
    const pc = ph - P.chestLag;
    const chestYaw = P.chestYaw * c(pc - 0.02);
    const chestD = ypr(chestYaw, P.chestPitch + P.chestPitchBob * c(2 * (pc - 0.10)), -P.chestRoll * sn(pc + 0.05));
    const phd = pc - P.headLag;
    const headD = ypr(P.headYawShare * P.chestYaw * c(phd - 0.02), P.headPitch + P.headNod * c(2 * (phd - 0.10)), -0.4 * P.chestRoll * sn(phd + 0.05));
    return { hipP, hipD, chestD, headD };
  };
  // arm: swing angle (+ = forward) and elbow flex for the arm on `side`; it goes forward with the opposite leg
  const arm = (ph, side) => {
    const pa = ph - (side > 0 ? 0.5 : 0) - P.armLag;
    const k = Math.cos(TAU * pa);                               // +1 = fully forward
    // forward reach is larger than the back swing; amp*k + mid*k*k keeps the curve smooth through k = 0
    const mid = (P.armSwingFwd - P.armSwingBack) / 2, amp = (P.armSwingFwd + P.armSwingBack) / 2;
    const sw2 = amp * k + mid * k * k;
    const k2 = 0.5 + 0.5 * Math.cos(TAU * (pa - P.elbowLag));
    return { swing: sw2, elbow: P.elbowMin + P.elbowExtra * k2 * k2, fwd: k2 };
  };

  // ---- bake ----
  const names = {
    q: ['Hip', 'Spine1', 'Chest', 'Neck', 'Head', 'Leg_UpperL', 'Leg_LowerL', 'Leg_UpperR', 'Leg_LowerR', 'Arm_UpperL', 'Arm_LowerL', 'Arm_UpperR', 'Arm_LowerR',
      'Leg_IKL', 'Leg_IKR', 'toeL', 'toeR', 'Hand_IKL', 'Hand_IKR'],
    p: ['Hip', 'Leg_IKL', 'Leg_IKR', 'Leg_TargetL', 'Leg_TargetR', 'Hand_IKL', 'Hand_IKR', 'Arm_IKL', 'Arm_IKR'],
  };
  const out = { q: {}, p: {} };
  for (const n of names.q) out.q[n] = [];
  for (const n of names.p) out.p[n] = [];

  const toLocalQ = (parentWQ, worldQ) => parentWQ.clone().invert().multiply(worldQ);
  // shortest-arc swing that takes unit vector a to unit vector b
  const arc = (a, b) => new Q().setFromUnitVectors(a, b);

  for (let f = 0; f < N; f++) {
    const ph = f / N, loc = new Map();
    const set = (n, v) => loc.set(n, Object.assign(loc.get(n) || {}, v));
    const B = body(ph);

    // pelvis
    const hipWQ = B.hipD.clone().multiply(rig.restWQ.get('Hip'));
    set('Hip', { p: B.hipP.clone().applyMatrix4(rootInv), q: toLocalQ(rootQ, hipWQ) });

    // spine: Spine1 takes 40% of the way from pelvis to chest, Spine2 stays at rest, Chest reaches the chest target
    const s1D = B.hipD.clone().slerp(B.chestD, 0.4);
    const s1WQ = s1D.multiply(rig.restWQ.get('Spine1'));
    set('Spine1', { q: toLocalQ(hipWQ, s1WQ) });
    const s2WQ = s1WQ.clone().multiply(rest.get('Spine2').q);
    const chestWQ = B.chestD.clone().multiply(rig.restWQ.get('Chest'));
    set('Chest', { q: toLocalQ(s2WQ, chestWQ) });
    const neckWQ = B.chestD.clone().slerp(B.headD, 0.5).multiply(rig.restWQ.get('Neck'));
    set('Neck', { q: toLocalQ(chestWQ, neckWQ) });
    const headWQ = B.headD.clone().multiply(rig.restWQ.get('Head'));
    set('Head', { q: toLocalQ(neckWQ, headWQ) });

    let cache = new Map();
    for (const [S, side] of [['L', 1], ['R', -1]]) {
      // ---- leg ----
      const F = foot(wrap01(ph - (side > 0 ? 0 : 0.5)), side);
      const hipJ = mPos(rig.world(loc, 'Leg_Upper' + S, cache));
      const pole = hipJ.clone().lerp(F.ankle, 0.5).add(new V3(side * P.kneeOut, 0, 1));
      const knee = twoBone(hipJ, F.ankle, pole, thigh, shin);
      // thigh: swing its rest direction onto hip->knee; shin: carried by the thigh, then swung onto knee->ankle
      const rU = rig.restWQ.get('Leg_Upper' + S), rL = rig.restWQ.get('Leg_Lower' + S);
      const dU0 = new V3(0, 1, 0).applyQuaternion(rU), dU = knee.clone().sub(hipJ).normalize();
      const thighD = arc(dU0, dU);
      const upWQ = thighD.clone().multiply(rU);
      const carried = thighD.clone().multiply(rL);
      const dL0 = new V3(0, 1, 0).applyQuaternion(carried), dL = F.ankle.clone().sub(knee).normalize();
      const loWQ = arc(dL0, dL).multiply(carried);
      set('Leg_Upper' + S, { q: toLocalQ(hipWQ, upWQ) });
      set('Leg_Lower' + S, { q: toLocalQ(upWQ, loWQ) });
      // foot control (Root space), toe, knee pole
      const ikWQ = F.q.clone().multiply(rig.restWQ.get('Leg_IK' + S));
      set('Leg_IK' + S, { p: F.ankle.clone().applyMatrix4(rootInv), q: toLocalQ(rootQ, ikWQ) });
      // toe bend is a rotation about the foot's own side axis: world delta = yaw * pitch(th + toe)
      const footWQ = ikWQ.clone().multiply(rest.get('foot' + S).q);
      const toeWQ = ypr(side * P.toeOut, F.th + F.toe, 0).multiply(rig.restWQ.get('toe' + S));
      set('toe' + S, { q: toLocalQ(footWQ, toeWQ) });
      const kdir = knee.clone().sub(hipJ.clone().lerp(F.ankle, thigh / (thigh + shin)));
      if (kdir.lengthSq() < 1e-8) kdir.set(0, 0, 1); kdir.normalize();
      set('Leg_Target' + S, { p: knee.clone().addScaledVector(kdir, 0.135).applyMatrix4(rootInv) });

      // ---- arm ----
      const A = arm(ph, side);
      const chestW = rig.world(loc, 'Chest', cache), shoulder = mPos(rig.world(loc, 'Arm_Upper' + S, cache));
      // directions are built hanging from the shoulder, then carried by the chest's rotation delta
      const down = new V3(0, -1, 0);
      const uDir = down.clone().applyAxisAngle(Z, side * P.armOut * RAD).applyAxisAngle(X, -A.swing * RAD);
      const fDir = down.clone().applyAxisAngle(Z, side * (P.armOut - P.forearmIn * A.fwd) * RAD).applyAxisAngle(X, -(A.swing + A.elbow) * RAD);
      uDir.applyQuaternion(B.chestD); fDir.applyQuaternion(B.chestD);
      const hand = shoulder.clone().addScaledVector(uDir, upper).addScaledVector(fDir, fore);
      const elbowGuess = shoulder.clone().addScaledVector(uDir, upper);
      const elbow = twoBone(shoulder, hand, elbowGuess, upper, fore);
      const rAU = rig.restWQ.get('Arm_Upper' + S), rAL = rig.restWQ.get('Arm_Lower' + S);
      const aU0 = new V3(0, 1, 0).applyQuaternion(rAU), aU = elbow.clone().sub(shoulder).normalize();
      const upD = arc(aU0, aU), aUpWQ = upD.clone().multiply(rAU), aCarried = upD.clone().multiply(rAL);
      const aL0 = new V3(0, 1, 0).applyQuaternion(aCarried), aL = hand.clone().sub(elbow).normalize();
      const foreD = arc(aL0, aL), aLoWQ = foreD.clone().multiply(aCarried);
      set('Arm_Upper' + S, { q: toLocalQ(chestWQ, aUpWQ) });
      set('Arm_Lower' + S, { q: toLocalQ(aUpWQ, aLoWQ) });
      // hand follows the forearm: same world delta as the forearm, applied to the hand's rest world rotation
      const foreDelta = aLoWQ.clone().multiply(rAL.clone().invert());
      const handWQ = foreDelta.multiply(rig.restWQ.get('Hand' + S));
      const handIKWQ = handWQ.multiply(rest.get('Hand' + S).q.clone().invert());
      const chestInv = chestW.clone().invert();
      set('Hand_IK' + S, { p: hand.clone().applyMatrix4(chestInv), q: toLocalQ(chestWQ, handIKWQ) });
      set('Arm_IK' + S, { p: elbow.clone().applyMatrix4(chestInv) });
    }
    for (const n of names.q) out.q[n].push(loc.get(n).q.clone().normalize());
    for (const n of names.p) out.p[n].push(loc.get(n).p.clone());
  }

  // ---- tracks ----
  const times = new Float32Array(N + 1); for (let i = 0; i <= N; i++) times[i] = i / P.fps;
  const tracks = [];
  for (const n of names.p) {
    const v = new Float32Array((N + 1) * 3);
    for (let i = 0; i <= N; i++) out.p[n][i % N].toArray(v, i * 3);
    tracks.push(new THREE.VectorKeyframeTrack(n + '.position', times, v));
  }
  for (const n of names.q) {
    const v = new Float32Array((N + 1) * 4), a = out.q[n];
    for (let i = 1; i < N; i++) if (a[i].dot(a[i - 1]) < 0) a[i].set(-a[i].x, -a[i].y, -a[i].z, -a[i].w);
    for (let i = 0; i <= N; i++) a[i % N].toArray(v, i * 4);
    tracks.push(new THREE.QuaternionKeyframeTrack(n + '.quaternion', times, v));
  }
  // constant tracks, one key each (as in the originals): Spine2 and Hands at rest, Board parked
  const one = new Float32Array([0]);
  for (const n of ['Spine2', 'HandL', 'HandR']) tracks.push(new THREE.QuaternionKeyframeTrack(n + '.quaternion', one, new Float32Array(rest.get(n).q.toArray())));
  // Board is a child of Root (Root sits 0.279 m above the ground), so "on the ground" is y = -Root height in Root space
  const boardW = new V3(P.board.x, 0, P.board.z).applyMatrix4(rootInv);
  tracks.push(new THREE.VectorKeyframeTrack('Board.position', one, new Float32Array(boardW.toArray())));
  tracks.push(new THREE.QuaternionKeyframeTrack('Board.quaternion', one, new Float32Array(rootQ.clone().invert().toArray())));

  const clip = new THREE.AnimationClip('Walk', T, tracks);
  return {
    name: 'Walk', clip, board: 'hidden',
    note: 'Treadmill walk, 1.000 s per stride (24 frames, 25 keys, first = last), belt speed ' + (P.stride / T).toFixed(2) +
      ' m/s toward -Z. Board flag is "hidden"; the clip also keys the board parked flat on the ground at the rider\'s left ' +
      '(x ' + P.board.x + ' m) so it is never under the feet if the flag is ignored. Code-made, not yet seen rendered.',
  };
}

// ---------- PICTURE POSE ----------
// A still pose to match the swordsman picture: weight on the left leg, the right foot a little forward,
// the right hand up in front of the right shoulder at collarbone height holding the sword's grip, elbow
// up and out, the blade rising steeply (about 40 degrees) up and back over that shoulder and out to the
// rider's right, clear of the hair, the left arm hanging, the head turned to the viewer on the rider's left.
// Lengths in metres, angles in degrees. Arm values are measured from the shoulder joint, in the chest's turn.
export const PICTURE = {
  hip: [0.03, 0.838, 0.0], hipYaw: -5, hipPitch: 1, hipRoll: -3,
  chestYaw: 2, chestPitch: -3, chestRoll: 2.5,
  headYaw: 26, headPitch: 5, headRoll: 3,
  feet: { L: { x: 0.135, z: -0.07, yaw: 40 }, R: { x: -0.15, z: 0.075, yaw: -14 } },
  sole: 0.146, kneeOut: 0.05,
  // right arm: where the hand joint is, where the elbow leans, the way the blade points and the way its flat side looks
  right: { hand: [-0.075, -0.045, 0.175], pole: [-0.34, -0.03, 0.06], blade: [-0.3, 0.72, -0.62], flat: [0.55, 0.76, 0.36] },
  // left arm: hanging, a little out and forward, elbow leaning back
  left: { hand: [0.085, -0.378, 0.065], pole: [0.14, -0.2, -0.1] },
  board: { x: 0.62, z: -0.12 },
};
export function makePicture(rest, P = PICTURE) {
  const rig = makeRig(rest);
  const thigh = rig.len('Leg_UpperL', 'Leg_LowerL'), shin = rig.len('Leg_LowerL', 'footL');
  const upper = rig.len('Arm_UpperL', 'Arm_LowerL'), fore = rig.len('Arm_LowerL', 'HandL');
  const rootW = rig.world(new Map(), 'Root', new Map()), rootInv = rootW.clone().invert(), rootQ = mQuat(rootW);
  const toLocalQ = (parentWQ, worldQ) => parentWQ.clone().invert().multiply(worldQ);
  const arc = (a, b) => new Q().setFromUnitVectors(a, b);
  const loc = new Map();
  const set = (n, v) => loc.set(n, Object.assign(loc.get(n) || {}, v));

  const hipD = ypr(P.hipYaw, P.hipPitch, P.hipRoll), chestD = ypr(P.chestYaw, P.chestPitch, P.chestRoll);
  const headD = ypr(P.headYaw, P.headPitch, P.headRoll);
  const hipWQ = hipD.clone().multiply(rig.restWQ.get('Hip'));
  set('Hip', { p: new V3(...P.hip).applyMatrix4(rootInv), q: toLocalQ(rootQ, hipWQ) });
  const s1WQ = hipD.clone().slerp(chestD, 0.4).multiply(rig.restWQ.get('Spine1'));
  set('Spine1', { q: toLocalQ(hipWQ, s1WQ) });
  const s2WQ = s1WQ.clone().multiply(rest.get('Spine2').q);
  const chestWQ = chestD.clone().multiply(rig.restWQ.get('Chest'));
  set('Chest', { q: toLocalQ(s2WQ, chestWQ) });
  const neckWQ = chestD.clone().slerp(headD, 0.45).multiply(rig.restWQ.get('Neck'));
  set('Neck', { q: toLocalQ(chestWQ, neckWQ) });
  const headWQ = headD.clone().multiply(rig.restWQ.get('Head'));
  set('Head', { q: toLocalQ(neckWQ, headWQ) });

  const cache = new Map();
  for (const [S, side] of [['L', 1], ['R', -1]]) {
    // ---- leg: foot flat on the ground ----
    const F = P.feet[S];
    const ankle = new V3(F.x, P.sole, F.z);
    const hipJ = mPos(rig.world(loc, 'Leg_Upper' + S, cache));
    const pole = hipJ.clone().lerp(ankle, 0.5).add(new V3(side * P.kneeOut + Math.sin(F.yaw * RAD) * 0.5, 0, 1));
    const knee = twoBone(hipJ, ankle, pole, thigh, shin);
    const rU = rig.restWQ.get('Leg_Upper' + S), rL = rig.restWQ.get('Leg_Lower' + S);
    const thighD = arc(new V3(0, 1, 0).applyQuaternion(rU), knee.clone().sub(hipJ).normalize());
    const upWQ = thighD.clone().multiply(rU), carried = thighD.clone().multiply(rL);
    const loWQ = arc(new V3(0, 1, 0).applyQuaternion(carried), ankle.clone().sub(knee).normalize()).multiply(carried);
    set('Leg_Upper' + S, { q: toLocalQ(hipWQ, upWQ) });
    set('Leg_Lower' + S, { q: toLocalQ(upWQ, loWQ) });
    const ikWQ = ypr(F.yaw, 0, 0).multiply(rig.restWQ.get('Leg_IK' + S));
    set('Leg_IK' + S, { p: ankle.clone().applyMatrix4(rootInv), q: toLocalQ(rootQ, ikWQ) });
    const footWQ = ikWQ.clone().multiply(rest.get('foot' + S).q);
    set('toe' + S, { q: toLocalQ(footWQ, ypr(F.yaw, 0, 0).multiply(rig.restWQ.get('toe' + S))) });
    const kdir = knee.clone().sub(hipJ.clone().lerp(ankle, thigh / (thigh + shin)));
    if (kdir.lengthSq() < 1e-8) kdir.set(0, 0, 1); kdir.normalize();
    set('Leg_Target' + S, { p: knee.clone().addScaledVector(kdir, 0.135).applyMatrix4(rootInv) });

    // ---- arm ----
    const A = side > 0 ? P.left : P.right;
    const chestW = rig.world(loc, 'Chest', cache), shoulder = mPos(rig.world(loc, 'Arm_Upper' + S, cache));
    const hand = shoulder.clone().add(new V3(...A.hand).applyQuaternion(chestD));
    const elbow = twoBone(shoulder, hand, shoulder.clone().add(new V3(...A.pole).applyQuaternion(chestD)), upper, fore);
    // the hand may be out of reach of the clamped arm: put it where the forearm really ends
    const rAU = rig.restWQ.get('Arm_Upper' + S), rAL = rig.restWQ.get('Arm_Lower' + S);
    const upD = arc(new V3(0, 1, 0).applyQuaternion(rAU), elbow.clone().sub(shoulder).normalize());
    const aUpWQ = upD.clone().multiply(rAU), aCarried = upD.clone().multiply(rAL);
    const foreDir = hand.clone().sub(elbow).normalize();
    const aLoWQ = arc(new V3(0, 1, 0).applyQuaternion(aCarried), foreDir).multiply(aCarried);
    const wrist = elbow.clone().addScaledVector(foreDir, fore);
    set('Arm_Upper' + S, { q: toLocalQ(chestWQ, aUpWQ) });
    set('Arm_Lower' + S, { q: toLocalQ(aUpWQ, aLoWQ) });
    let handWQ;
    if (A.blade) {
      // the grip lies across the palm: the hand's thumb side (its Z) points along the blade, its fingers'
      // root direction (its Y) carries on from the forearm as nearly as that allows
      const z = new V3(...A.blade).normalize().applyQuaternion(chestD);
      let y = foreDir.clone().addScaledVector(z, -foreDir.dot(z)).normalize();
      let x = new V3().crossVectors(y, z);
      if (A.flat) {
        // the way the blade's flat side looks is given: the wrist is turned about the blade to suit
        const f = new V3(...A.flat).applyQuaternion(chestD);
        x = f.addScaledVector(z, -f.dot(z)).normalize();
        y = new V3().crossVectors(z, x);
        if (y.dot(foreDir) < 0) { x.negate(); y.negate(); }
      }
      handWQ = new Q().setFromRotationMatrix(new M4().makeBasis(x, y, z));
    } else {
      handWQ = aLoWQ.clone().multiply(rAL.clone().invert()).multiply(rig.restWQ.get('Hand' + S));
    }
    const handIKWQ = handWQ.multiply(rest.get('Hand' + S).q.clone().invert());
    const chestInv = chestW.clone().invert();
    set('Hand_IK' + S, { p: wrist.clone().applyMatrix4(chestInv), q: toLocalQ(chestWQ, handIKWQ) });
    set('Arm_IK' + S, { p: elbow.clone().applyMatrix4(chestInv) });
  }

  // one key per track: nothing moves
  const one = new Float32Array([0]);
  const tracks = [];
  for (const [n, l] of loc) {
    if (l.p) tracks.push(new THREE.VectorKeyframeTrack(n + '.position', one, new Float32Array(l.p.toArray())));
    if (l.q) tracks.push(new THREE.QuaternionKeyframeTrack(n + '.quaternion', one, new Float32Array(l.q.clone().normalize().toArray())));
  }
  for (const n of ['Spine2', 'HandL', 'HandR']) tracks.push(new THREE.QuaternionKeyframeTrack(n + '.quaternion', one, new Float32Array(rest.get(n).q.toArray())));
  const boardW = new V3(P.board.x, 0, P.board.z).applyMatrix4(rootInv);
  tracks.push(new THREE.VectorKeyframeTrack('Board.position', one, new Float32Array(boardW.toArray())));
  tracks.push(new THREE.QuaternionKeyframeTrack('Board.quaternion', one, new Float32Array(rootQ.clone().invert().toArray())));
  return {
    name: 'Picture pose', clip: new THREE.AnimationClip('Picture pose', 1, tracks), board: 'hidden',
    say: 'A still pose made in our own code to match the swordsman picture. A worn sword moves to the shoulder for it and back to the back for every other motion. The hands are made closed (there are no finger joints), and the grip passes through the right fist.',
    note: 'Static pose, one key per track. Code-made, not yet seen rendered in a browser.',
  };
}

export function makeOwnActions(rest) {
  return [makeWalk(rest), makePicture(rest)];
}
