// The wandering swordsman's kit: wrap tunic with a short cape-jacket and
// human arms, balloon trousers with bare shins, a rope belt and a great
// sword in two carries. Own shapes, built with the kit onto the kept
// skeleton's rest pose. The rider faces +Z, left is +X.
import * as THREE from 'three';
import { Build, chain, rigid, sides, lerp } from './kit.js?v=10';
import { torsoRings, torsoAt, along } from './body.js?v=10';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const SPINE = (rig) => chain(rig, ['Hip', 'Spine1', 'Spine2', 'Chest', 'Neck', 'Head'], { blend: [0.03, 0.035, 0.035, 0.03, 0.03] });
// Rings in between, so a painted edge has smaller steps.
function finer(rings, from) {
  const out = [];
  for (let i = 0; i < rings.length; i++) {
    out.push(rings[i]);
    const a = rings[i];
    const b = rings[i + 1];
    if (!b || a.y < from) continue;
    out.push({ c: a.c.map((v, k) => (v + b.c[k]) / 2), r: a.r.map((v, k) => (v + b.r[k]) / 2), n: (a.n + b.n) / 2, y: (a.y + b.y) / 2 });
  }
  return out;
}
// A small stitch: a short bar lying on a surface point p, along dir.
function stitch(B, p, dir, len = 0.028) {
  const d = v3(dir[0], dir[1], dir[2]).normalize();
  B.loft([{ c: p.clone().addScaledVector(d, -len / 2), r: 0.0055 }, { c: p.clone().addScaledVector(d, len / 2), r: 0.0055 }], { segs: 5, path: true, capA: true, capB: true });
}

// ---------- a human hand ----------
// Built in the hand joint's own frame: +Y runs along the fingers, +X is the
// palm side, +Z the thumb side. slot: the colour slot of the whole hand.
function humanHand(B, rig, s, slot) {
  const S = s > 0 ? 'L' : 'R';
  B.set({ slot, ink: B.panel() }, rigid(`Hand${S}`));
  B.with(rig.mat('HandL'), () => {
    // wrist, running back up into the forearm
    B.loft([{ c: [0, -0.05, 0], r: 0.022 }, { c: [0, -0.03, 0], r: [0.024, 0.028] }, { c: [0, 0.0, 0], r: [0.02, 0.029] }, { c: [0, 0.014, 0], r: [0.017, 0.03] }], { segs: 10, capA: true });
    // palm
    B.set({ ink: B.panel() });
    B.loft(
      [
        { c: [0, 0.006, 0], r: [0.015, 0.027], n: 3 },
        { c: [0, 0.03, 0.002], r: [0.019, 0.041], n: 3.2 },
        { c: [0, 0.07, 0.002], r: [0.019, 0.044], n: 3.2 },
        { c: [0.002, 0.092, 0.002], r: [0.015, 0.043], n: 3.2 },
      ],
      { segs: 12, capA: true, capB: true },
    );
    // four fingers, curled a little towards the palm
    for (let f = 0; f < 4; f++) {
      const z = -0.0335 + f * 0.0225;
      const L = [0.058, 0.068, 0.064, 0.05][3 - f];
      const r = 0.0105;
      const p0 = B.panel();
      B.set({ ink: p0 });
      B.loft(
        [
          { c: [0, 0.086, z], r },
          { c: [0.005, 0.086 + L * 0.42, z], r: r * 0.97 },
          { c: [0.017, 0.086 + L * 0.74, z], r: r * 0.9 },
          { c: [0.03, 0.086 + L * 0.98, z], r: r * 0.76 },
          { c: [0.033, 0.086 + L, z], r: r * 0.4 },
        ],
        { segs: 7, path: true, capB: true, paint: (q) => ({ ink: p0 + (slot === 5 ? q.i : 0) }) },
      );
      for (let i = 0; i < 4; i++) B.panel();
    }
    // thumb
    B.set({ ink: B.panel() });
    B.loft(
      [
        { c: [0.006, 0.024, 0.034], r: 0.0135 },
        { c: [0.012, 0.048, 0.055], r: 0.0125 },
        { c: [0.02, 0.07, 0.063], r: 0.011 },
        { c: [0.026, 0.086, 0.063], r: 0.0055 },
      ],
      { segs: 7, path: true, capB: true },
    );
  });
}

// ---------- top: wrap tunic under a short cape-jacket ----------
// Slots: 0 tunic, 1 cape, 2 stitch, 3 lining (inside of the cape),
// 4 skin, 5 bandage, 6 wrist wrap.
export const wrapTunic = {
  name: 'Wrap tunic and cape',
  slots: ['tunic', 'cape', 'stitch', 'lining', 'skin', 'bandage', 'wrap'],
  ways: {
    'Slate red': ['#a8434a', '#3b4f66', '#c9a36a', '#27364a', '#f0c8a8', '#cfcabd', '#3b4f66'],
    'Moss ochre': ['#c58a2e', '#4d5b3a', '#e9d7b0', '#343f27', '#e8b98f', '#d8d2c2', '#4d5b3a'],
    'Ash plum': ['#5a3a66', '#6d7480', '#e9d7b0', '#454b55', '#c98f6a', '#e3ded2', '#6d7480'],
  },
  note: 'Human arms: bare forearms, a bandaged left hand and forearm, a cloth wrap on the right wrist.',
  build(rig) {
    const B = new Build(rig);
    const spine = SPINE(rig);
    // --- tunic: the body, with a skin V at the neck ---
    const base = torsoRings({ hem: 0.8, fit: 1 });
    // a short skirt of the tunic below the belt
    const skirt = { c: [0, 0.765, 0.004], r: [base[0].r[0] * 1.07, base[0].r[1] * 1.08, base[0].r[2] * 1.08], n: 2.6, y: 0.765 };
    const rings = finer([skirt, ...base], 1.0);
    const vHalf = (y) => (y - 1.035) * 3.6; // half angle of the V at height y
    const pTunic = B.panel();
    const pSkin = B.panel();
    B.set({ slot: 0, ink: pTunic }, spine);
    B.loft(rings, {
      segs: 40,
      capA: { slot: 3 },
      paint: (q) => {
        const y = (rings[q.i].y + rings[q.i + 1].y) / 2;
        if (y > 1.035 && Math.abs(q.a) < vHalf(y)) return { slot: 4, ink: pSkin };
        return null;
      },
    });
    // the wrap edges: the left side lies over the right and runs on down to the belt
    const edge = (pts) => {
      B.set({ slot: 0, ink: B.panel() }, spine);
      B.loft(
        pts.map(([y, a]) => {
          const p = torsoAt(rings, y, a, 0.003);
          return { c: p, r: [0.011, 0.0045], n: 3, f: torsoAt(rings, y, a, 0.04).sub(p).normalize() };
        }),
        { segs: 6, path: true, capA: true, capB: true },
      );
    };
    const left = [];
    for (let y = 1.15; y > 0.9; y -= 0.02) left.push([y, vHalf(y) * (y > 1.035 ? 1 : 1.35)]);
    edge(left);
    const right = [];
    for (let y = 1.15; y > 1.05; y -= 0.02) right.push([y, -vHalf(y)]);
    edge(right);

    // --- cape-jacket: a short open shell over the shoulders ---
    const cape = torsoRings({ hem: 0.9, fit: 1 }).map((r) => {
      const g = lerp(0.062, 0.02, smooth(0.9, 1.11, r.y));
      return { c: [r.c[0], r.c[1], r.c[2] - g * 0.25], r: [r.r[0] + g, r.r[1] + g * 0.7, r.r[2] + g * 1.25], n: r.n, y: r.y };
    });
    const open = 0.56;
    const arc = [open, Math.PI * 2 - open];
    const pCape = B.panel();
    B.set({ slot: 1, ink: pCape }, spine);
    B.loft(cape, { segs: 22, arc });
    // its inside, a little smaller, in the lining colour
    B.set({ slot: 3, ink: B.panel() });
    B.loft(cape.map((r) => ({ ...r, r: r.r.map((x) => x - 0.006) })), { segs: 22, arc, inside: true });
    // collar: stands a little, open at the front
    B.set({ slot: 1, ink: B.panel() }, chain(rig, ['Chest', 'Neck'], { blend: 0.03 }));
    const nz = -0.036;
    B.loft(
      [
        { c: [0, 1.128, nz - 0.004], r: [0.105, 0.088, 0.1], n: 2.3 },
        { c: [0, 1.165, nz - 0.008], r: [0.1, 0.082, 0.1], n: 2.3 },
        { c: [0, 1.196, nz - 0.014], r: [0.104, 0.08, 0.108], n: 2.3 },
      ],
      { segs: 18, arc: [0.8, Math.PI * 2 - 0.8] },
    );
    // stitch marks down both front edges and across the back hem
    // (they carry the cape's own panel number, so no ink line is drawn round them and the tan shows)
    B.set({ slot: 2, ink: pCape }, spine);
    for (const sx of [-1, 1]) for (const y of [0.95, 1.01, 1.07]) stitch(B, torsoAt(cape, y, sx * (open + 0.1), 0.003), [sx * 0.9, 0.25, -0.3]);
    for (const a of [2.3, Math.PI, Math.PI * 2 - 2.3]) stitch(B, torsoAt(cape, 0.925, a, 0.003), [0, 1, 0]);

    // --- arms ---
    B.mirror((s) => {
      const S = s > 0 ? 'L' : 'R';
      const sh = rig.pos('Arm_UpperL');
      const el = rig.pos('Arm_LowerL');
      const wr = rig.pos('HandL');
      const line = [sh.clone().add(v3(-0.045, 0.012, 0)), sh, el, wr];
      const total = line[0].distanceTo(sh) + sh.distanceTo(el) + el.distanceTo(wr);
      const s0 = line[0].distanceTo(sh) / total;
      const sE = (line[0].distanceTo(sh) + sh.distanceTo(el)) / total;
      const at = (u) => along(line, u);
      const arm = chain(rig, ['Chest', `Arm_Upper${S}`, `Arm_Lower${S}`], { blend: [0.045, 0.045], end: rig.pos(`Hand${S}`) });
      // the bare arm, shoulder to wrist; on the left the forearm is bandaged
      const U = [lerp(s0, sE, 0.3), lerp(s0, sE, 0.65), sE - 0.03, sE, sE + 0.035, sE + 0.09];
      const Rr = [0.038, 0.036, 0.033, 0.034, 0.037, 0.037];
      const steps = 7;
      for (let k = 1; k <= steps; k++) {
        const u = lerp(sE + 0.09, 1, k / steps);
        U.push(u);
        Rr.push(lerp(0.037, 0.0245, Math.pow(k / steps, 1.3)));
      }
      const pArm = B.panel();
      B.set({ slot: 4, ink: pArm }, arm);
      B.loft(U.map((u, i) => ({ c: at(u), r: Rr[i] })), {
        segs: 10,
        path: true,
        paint: (q) => {
          if (s > 0 && q.i >= 4) return { slot: 5, ink: pArm + 1 + q.i };
          if (s < 0 && q.i >= U.length - 3) return { slot: 6, ink: pArm + 1 + q.i };
          return null;
        },
      });
      for (let i = 0; i < 16; i++) B.panel();
      if (s < 0) {
        // the cloth wrap stands a little proud of the wrist, with a loose end
        B.set({ slot: 6, ink: B.panel() }, arm);
        B.loft([{ c: at(0.9), r: 0.03 }, { c: at(0.93), r: 0.032 }, { c: at(0.965), r: 0.03 }], { segs: 10, path: true });
      }
      // tunic sleeve: short, to the middle of the upper arm
      const pS = B.panel();
      B.set({ slot: 0, ink: pS }, arm);
      B.loft(
        [
          { c: at(0), r: 0.056 }, { c: at(s0 * 0.6), r: 0.062 }, { c: at(s0 + 0.05), r: 0.06 }, { c: at(lerp(s0, sE, 0.5)), r: 0.057 }, { c: at(lerp(s0, sE, 0.52)), r: 0.04 },
        ],
        { segs: 12, path: true, paint: (q) => (q.i === 3 ? { slot: 3, ink: pS + 1 } : null) },
      );
      B.panel();
      // cape sleeve: wide, to just above the elbow, open at the end
      const cs = [[0, 0.064], [s0 * 0.6, 0.08], [s0 + 0.04, 0.087], [lerp(s0, sE, 0.45), 0.094], [lerp(s0, sE, 0.9), 0.104]];
      const sleeve = cs.map(([u, r]) => ({ c: at(u), r: [r, r * 0.92] }));
      const pC = B.panel();
      B.set({ slot: 1, ink: pC }, arm);
      B.loft(sleeve, { segs: 14, path: true });
      B.set({ slot: 3, ink: B.panel() });
      B.loft(sleeve.slice(2).map((r) => ({ ...r, r: r.r.map((x) => x - 0.006) })), { segs: 14, path: true, inside: true });
      // two stitches on the sleeve's outer face
      const d = el.clone().sub(sh).normalize();
      const outward = v3(-d.y, d.x, 0).normalize();
      B.set({ slot: 2, ink: pC }, arm);
      for (const [u, r] of [[lerp(s0, sE, 0.55), 0.096], [lerp(s0, sE, 0.8), 0.102]]) stitch(B, at(u).addScaledVector(outward, r * 0.93).add(v3(0, 0, 0.03)), [d.x * 0.3 + 0.2, d.y * 0.3 + 0.9, 0.2]);
      humanHand(B, rig, s, s > 0 ? 5 : 4);
    });
    return B;
  },
};

// ---------- bottom: balloon trousers gathered below the knee ----------
// Slots: 0 main, 1 cuff, 2 stitch, 3 dark, 4 skin.
export const balloon = {
  name: 'Balloon trousers',
  slots: ['main', 'cuff', 'stitch', 'dark', 'skin'],
  ways: {
    Charcoal: ['#2f3138', '#4a4458', '#c9a36a', '#1c1d22', '#f0c8a8'],
    Indigo: ['#27325e', '#1c2444', '#e9d7b0', '#141a33', '#e8b98f'],
    Rust: ['#8a4a2a', '#5a2f1a', '#e9d7b0', '#2b1a14', '#c98f6a'],
  },
  build(rig) {
    const B = new Build(rig);
    const hipL = rig.pos('Leg_UpperL');
    const kneeL = rig.pos('Leg_LowerL');
    const ankL = rig.pos('footL');
    const leg = (S) => chain(rig, ['Hip', `Leg_Upper${S}`, `Leg_Lower${S}`], { blend: [0.05, 0.05], end: rig.pos(`foot${S}`) });
    const both = sides(leg('L'), leg('R'), 0.035);
    const pMain = B.panel();
    B.set({ slot: 0, ink: pMain }, both);
    B.loft(
      [
        { c: [0, 0.885, 0.002], r: [0.134, 0.088, 0.082], n: 2.5 },
        { c: [0, 0.855, 0.002], r: [0.156, 0.102, 0.096], n: 2.5 },
        { c: [0, 0.81, 0], r: [0.176, 0.114, 0.112], n: 2.6 },
        { c: [0, 0.765, -0.002], r: [0.182, 0.118, 0.118], n: 2.8 },
        { c: [0, 0.72, -0.004], r: [0.13, 0.1, 0.104], n: 2.6 },
        { c: [0, 0.68, -0.004], r: [0.06, 0.055, 0.06], n: 2.4 },
      ],
      { segs: 20, capB: true },
    );
    B.mirror((s) => {
      const S = s > 0 ? 'L' : 'R';
      const line = [hipL.clone().add(v3(0.012, 0.03, 0.004)), kneeL, ankL];
      const total = line[0].distanceTo(kneeL) + kneeL.distanceTo(ankL);
      const sK = line[0].distanceTo(kneeL) / total;
      const at = (u) => along(line, u);
      const pLeg = B.panel();
      const pCuff = B.panel();
      // [where, radius, slot]
      const rows = [
        [0.02, 0.1, 0], [0.1, 0.114, 0], [sK * 0.42, 0.127, 0], [sK * 0.74, 0.131, 0], [sK * 0.98, 0.122, 0], [sK * 1.1, 0.102, 0], [sK * 1.17, 0.074, 0],
        [sK * 1.175, 0.071, 1], [sK * 1.27, 0.066, 1], [sK * 1.275, 0.044, 3],
      ];
      B.set({ slot: 0, ink: pLeg }, leg(S));
      B.loft(rows.map((r) => ({ c: at(r[0]), r: [r[1], r[1] * 1.05] })), {
        segs: 16,
        path: true,
        paint: (q) => {
          const r = rows[q.i];
          if (r[2] === 0) return { slot: 0, ink: pLeg + (q.i >= 5 ? 2 + (q.j % 2) : 0) }; // gathers: folds where it is pulled in
          return { slot: r[2], ink: pCuff };
        },
      });
      for (let i = 0; i < 4; i++) B.panel();
      // bare shin
      B.set({ slot: 4, ink: B.panel() });
      B.loft([{ c: at(sK * 1.2), r: 0.04 }, { c: at(lerp(sK, 1, 0.42)), r: [0.043, 0.05] }, { c: at(0.88), r: 0.035 }, { c: at(0.99), r: 0.031 }], { segs: 10, path: true });
      // stitch marks on the front of the left thigh
      if (s > 0) {
        B.set({ slot: 2, ink: pLeg });
        for (const [u, x, r] of [[sK * 0.36, 0.05, 0.127], [sK * 0.58, 0.02, 0.13], [sK * 0.8, 0.055, 0.129]]) {
          const p = at(u);
          const z = Math.sqrt(Math.max(0, (r * 1.05) ** 2 * (1 - (x / r) ** 2)));
          stitch(B, v3(p.x + x, p.y, p.z + z), [0.5, 1, 0]);
        }
      }
    });
    return B;
  },
};

// ---------- rope belt with a pouch, a cloth roll and a hanging cord ----------
// Slots: 0 rope, 1 pouch, 2 toggle, 3 roll, 4 cord, 5 dark.
export const ropeBelt = {
  name: 'Rope belt',
  slots: ['rope', 'pouch', 'toggle', 'roll', 'cord', 'dark'],
  ways: {
    Tan: ['#b08a55', '#6b4630', '#e9dfc8', '#6f8a4e', '#8a2f33', '#3a2a1e'],
    Grey: ['#9a958a', '#3a3d46', '#e9dfc8', '#3b4f66', '#23252b', '#23252b'],
  },
  build(rig) {
    const B = new Build(rig);
    const spine = SPINE(rig);
    const rings = torsoRings({ hem: 0.8, fit: 1 });
    // two turns of thick twisted rope
    for (const [y, r] of [[0.892, 0.0165], [0.862, 0.0175]]) {
      const loop = [];
      const N = 36;
      for (let k = 0; k <= N; k++) {
        const a = (k / N) * Math.PI * 2 - Math.PI;
        const p = torsoAt(rings, y + 0.004 * Math.sin(a * 2), a, r * 0.75);
        loop.push({ c: p, r: r * (1 + 0.1 * Math.sin(k * 2.1)), f: torsoAt(rings, y, a, 0.05).sub(p).normalize() });
      }
      const p0 = B.panel();
      B.set({ slot: 0, ink: p0 }, spine);
      B.loft(loop, { segs: 6, path: true, paint: (q) => ({ ink: p0 + ((q.i + q.j) % 3) }) }); // the twist: slanting strands
      B.panel();
      B.panel();
    }
    // a knot at the front right
    const kp = torsoAt(rings, 0.877, -0.42, 0.03);
    B.set({ slot: 0, ink: B.panel() });
    B.rbox(kp, [0.05, 0.05, 0.036], { n: 2.6, bevel: 0.016 });
    // leather pouch at the front left, with a flap and a pale toggle
    const hp = torsoAt(rings, 0.862, 0.62, 0.0);
    const out = torsoAt(rings, 0.862, 0.62, 0.05).sub(hp).normalize();
    const turn = new THREE.Matrix4().makeTranslation(hp.x + out.x * 0.04, hp.y, hp.z + out.z * 0.04).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(out.x, out.z)));
    B.with(turn, () => {
      B.set({ slot: 1, ink: B.panel() });
      B.rbox([0, -0.02, 0], [0.12, 0.1, 0.056], { n: 4, bevel: 0.016 });
      B.set({ slot: 1, ink: B.panel() });
      B.rbox([0, 0.014, 0.006], [0.126, 0.058, 0.058], { n: 4, bevel: 0.014 });
      B.set({ slot: 2, ink: B.panel() });
      B.loft([{ c: [-0.016, -0.008, 0.04], r: 0.008 }, { c: [0.016, -0.001, 0.04], r: 0.008 }], { segs: 6, path: true, capA: true, capB: true });
      B.set({ slot: 5, ink: B.panel() });
      B.rbox([0, -0.006, 0.034], [0.008, 0.026, 0.008], { n: 4 });
    });
    // a small cloth roll tucked in at the right hip
    const rp = torsoAt(rings, 0.868, -1.25, 0.034);
    const ro = torsoAt(rings, 0.868, -1.25, 0.08).sub(rp).normalize();
    B.set({ slot: 3, ink: B.panel() });
    B.loft(
      [{ c: rp.clone().add(v3(0, 0.05, 0)), r: 0.012 }, { c: rp.clone().add(v3(0, 0.046, 0)), r: 0.021 }, { c: rp.clone().addScaledVector(ro, 0.006).add(v3(0, -0.04, 0)), r: 0.023 }, { c: rp.clone().addScaledVector(ro, 0.006).add(v3(0, -0.046, 0)), r: 0.012 }],
      { segs: 10, path: true, capA: true, capB: true, paint: (q) => (q.i === 1 && q.j % 5 === 0 ? { slot: 5 } : null) },
    );
    // a thin braided cord hanging at the left hip, with a tassel
    const cp = torsoAt(rings, 0.862, 1.72, 0.03);
    const cord = [];
    for (let k = 0; k <= 9; k++) {
      const t = k / 9;
      cord.push({ c: [cp.x + 0.035 * t + 0.008 * Math.sin(t * 9), cp.y - 0.25 * t, cp.z - 0.02 * t], r: 0.0058 });
    }
    const pc = B.panel();
    B.set({ slot: 4, ink: pc }, rigid('Hip'));
    B.loft(cord, { segs: 5, path: true, capA: true, paint: (q) => ({ ink: pc + (q.i % 2) }) });
    B.panel();
    const end = cord[cord.length - 1].c;
    B.set({ slot: 4, ink: B.panel() });
    B.loft([{ c: end, r: 0.009 }, { c: [end[0] + 0.004, end[1] - 0.02, end[2]], r: 0.014 }, { c: [end[0] + 0.01, end[1] - 0.06, end[2]], r: 0.004 }], { segs: 6, path: true, capB: true });
    return B;
  },
};

// ---------- great sword ----------
// Drawn in its own frame: +Y from the pommel to the tip, the cutting edge
// towards +Z, the spine towards -Z; the origin is the middle of the grip.
// Slots: 0 blade, 1 spine, 2 grip wrap, 3 pommel, 4 rope, 5 edge.
export const SWORD = { pommel: -0.2, grip: [-0.14, 0.15], blade: [0.19, 0.93], spine: -0.036, edge: 0.078, thick: 0.014 };
function drawSword(B) {
  const G = SWORD;
  // grip, wrapped in cloth: bands
  const N = 10;
  const grip = [];
  for (let k = 0; k <= N; k++) grip.push({ c: [0, lerp(G.grip[0], G.grip[1], k / N), 0], r: [0.0165 + (k % 2) * 0.0016, 0.019 + (k % 2) * 0.0016] });
  const pg = B.panel();
  B.set({ slot: 2, ink: pg });
  B.loft(grip, { segs: 8, paint: (q) => ({ ink: pg + q.i }) });
  for (let i = 0; i < N; i++) B.panel();
  // pommel block
  B.set({ slot: 3, ink: B.panel() });
  B.rbox([0, (G.pommel + G.grip[0]) / 2, 0], [0.04, G.grip[0] - G.pommel, 0.05], { n: 4, bevel: 0.01 });
  // rope wound where the blade starts
  const pr = B.panel();
  B.set({ slot: 4, ink: pr });
  B.loft(
    [
      { c: [0, G.grip[1] - 0.004, 0.004], r: [0.02, 0.026] }, { c: [0, G.grip[1] + 0.006, 0.006], r: [0.027, 0.04] }, { c: [0, G.grip[1] + 0.02, 0.01], r: [0.028, 0.05] },
      { c: [0, G.grip[1] + 0.034, 0.014], r: [0.027, 0.052] }, { c: [0, G.blade[0] + 0.006, 0.018], r: [0.02, 0.05] },
    ],
    { segs: 10, capA: true, capB: true, paint: (q) => ({ ink: pr + ((q.i + q.j) % 3) }) },
  );
  B.panel();
  B.panel();
  // blade: a broad single-edged slab with a slanted tip and a nicked edge
  const y0 = G.blade[0];
  const y1 = G.blade[1];
  const e = G.edge;
  const outline = [
    [y0, G.spine], [y1 - 0.005, G.spine], [y1, G.spine + 0.012], [y1 - 0.075, e - 0.004],
    [0.7, e], [0.69, e - 0.009], [0.675, e], [0.5, e], [0.492, e - 0.007], [0.48, e], [0.33, e], [0.318, e - 0.011], [0.3, e - 0.002], [y0 + 0.03, e - 0.002], [y0, e - 0.03],
  ];
  B.set({ slot: 0, ink: B.panel() });
  B.prism(outline, { at: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], d: G.thick, bevel: 0.004, side: { slot: 5 } });
  // the darker spine: a thicker bar along the back
  B.set({ slot: 1, ink: B.panel() });
  B.prism([[y0, G.spine - 0.002], [y1 - 0.03, G.spine - 0.002], [y1 - 0.05, G.spine + 0.02], [y0, G.spine + 0.02]], { at: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], d: G.thick + 0.007, bevel: 0.003 });
}
// Where the sword sits when slung on the back: grip up over the right
// shoulder, tip down by the left hip, flat against the cape.
export const BACK = { mid: [0.055, 0.88, -0.29], dir: [0.45, -0.893, -0.075], at: 0.56 };
export function backMatrix() {
  const d = v3(...BACK.dir).normalize();
  const z = new THREE.Vector3().crossVectors(d, v3(0, 0, 1)).normalize(); // the edge, lying in the plane of the back
  const x = new THREE.Vector3().crossVectors(d, z);
  const o = v3(...BACK.mid).addScaledVector(d, -BACK.at);
  return new THREE.Matrix4().makeBasis(x, d, z).setPosition(o);
}
// Where it sits in the right hand: the grip lies across the palm, the
// blade leaves on the thumb side, the edge the way the knuckles point.
export function handMatrix(rig) {
  const m = new THREE.Matrix4().makeBasis(v3(-1, 0, 0), v3(0, 0, 1), v3(0, 1, 0)).setPosition(v3(-0.034, 0.07, 0));
  return rig.mat('HandR').multiply(m);
}
const SWORD_WAYS = {
  Steel: ['#c9ccd2', '#6d7480', '#cfcabd', '#e3ded2', '#b08a55', '#eef0f2'],
  Dark: ['#6d7480', '#2b2d33', '#3a3d46', '#8b93a6', '#8a2f33', '#aeb6bd'],
};
const SWORD_SLOTS = ['blade', 'spine', 'wrap', 'pommel', 'rope', 'edge'];
export const swordBack = {
  name: 'Sword on back',
  group: 'sword',
  slots: SWORD_SLOTS,
  ways: SWORD_WAYS,
  build(rig) {
    const B = new Build(rig);
    B.set({}, rigid('Chest'));
    B.with(backMatrix(), () => drawSword(B));
    return B;
  },
};
export const swordShoulder = {
  name: 'Sword on shoulder',
  group: 'sword',
  slots: SWORD_SLOTS,
  ways: SWORD_WAYS,
  build(rig) {
    const B = new Build(rig);
    B.set({}, rigid('HandR'));
    B.with(handMatrix(rig), () => drawSword(B));
    return B;
  },
};
export const RONIN_EXTRAS = [ropeBelt, swordBack, swordShoulder];
