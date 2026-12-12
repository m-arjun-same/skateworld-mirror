// The wandering swordsman's kit: wrap tunic with a short cape-jacket and
// human arms, balloon trousers with bare shins, a rope belt and a great
// sword in two carries. Own shapes, built with the kit onto the kept
// skeleton's rest pose. The rider faces +Z, left is +X.
import * as THREE from 'three';
import { Build, chain, rigid, sides, lerp } from './kit.js?v=12';
import { torsoRings, torsoAt, along } from './body.js?v=12';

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

// A sheet through a grid of points (rows[i][j]), with smooth normals turned
// the way out(p) points. o.inside turns them round; o.paint(i, j) gives one
// quad's own paint.
function sheet(B, rows, out, o = {}) {
  const R = rows.length;
  const C = rows[0].length;
  const N = rows.map((row, i) =>
    row.map((p, j) => {
      const du = rows[i][Math.min(C - 1, j + 1)].clone().sub(rows[i][Math.max(0, j - 1)]);
      const dv = rows[Math.min(R - 1, i + 1)][j].clone().sub(rows[Math.max(0, i - 1)][j]);
      const n = du.cross(dv);
      const want = out(p);
      if (n.lengthSq() < 1e-16) n.copy(want);
      if (n.dot(want) < 0) n.negate();
      if (o.inside) n.negate();
      return n.normalize();
    }),
  );
  for (let i = 0; i < R - 1; i++) {
    for (let j = 0; j < C - 1; j++) {
      const attrs = { ...B.base, ...(o.paint ? o.paint(i, j) || {} : {}) };
      const A = B.vert(rows[i][j], N[i][j], attrs);
      const Bv = B.vert(rows[i][j + 1], N[i][j + 1], attrs);
      const Cv = B.vert(rows[i + 1][j + 1], N[i + 1][j + 1], attrs);
      const D = B.vert(rows[i + 1][j], N[i + 1][j], attrs);
      B.tri(A, Bv, Cv);
      B.tri(A, Cv, D);
    }
  }
}
// A fold line: a thin dark thread lying on a surface, through pts.
function crease(B, pts, r = 0.0032) {
  B.loft(pts.map((p, i) => ({ c: p, r: r * (i === 0 || i === pts.length - 1 ? 0.35 : 1) })), { segs: 4, path: true, capA: true, capB: true });
}

// ---------- a human hand ----------
// Built in the hand joint's own frame: +Y runs along the fingers, +X is the
// palm side, +Z the thumb side. slot: the colour slot of the whole hand.
// The skeleton has no finger joints, so the hand is made closed: a loose
// fist. grip: the fingers leave a round gap over the palm, wide enough for
// the sword's grip to pass through (GRIP is the middle of that gap).
export const GRIP = [0.044, 0.089, 0];
const CURL = {
  fist: [[0.002, 0.088], [0.008, 0.11], [0.026, 0.121], [0.046, 0.113], [0.055, 0.095], [0.051, 0.077], [0.041, 0.067]],
  grip: [[0.002, 0.088], [0.008, 0.115], [0.031, 0.13], [0.06, 0.124], [0.077, 0.101], [0.075, 0.075], [0.061, 0.056]],
  // a loose half-closed hand: the fingers hang together, bent in a gentle arc towards the palm
  loose: [[0.002, 0.09], [0.003, 0.112], [0.008, 0.133], [0.017, 0.152], [0.029, 0.166], [0.041, 0.172], [0.051, 0.17]],
};
function humanHand(B, rig, s, slot, grip, loose) {
  const S = s > 0 ? 'L' : 'R';
  const wraps = slot === 5; // a bandaged hand: lines round each finger
  B.set({ slot, ink: B.panel() }, rigid(`Hand${S}`));
  B.with(rig.mat('HandL'), () => {
    // wrist, running back up into the forearm
    B.loft([{ c: [0, -0.05, 0], r: 0.024 }, { c: [0, -0.03, 0], r: [0.025, 0.029] }, { c: [0, 0.0, 0], r: [0.021, 0.031] }, { c: [0, 0.014, 0], r: [0.018, 0.032] }], { segs: 10, capA: true });
    // palm and the back of the hand
    B.set({ ink: B.panel() });
    B.loft(
      [
        { c: [0.002, 0.006, 0], r: [0.016, 0.029], n: 3 },
        { c: [0.003, 0.032, 0.002], r: [0.02, 0.043], n: 3.2 },
        { c: [0.003, 0.072, 0.002], r: [0.021, 0.046], n: 3.2 },
        { c: [0.004, 0.096, 0.002], r: [0.017, 0.045], n: 3.2 },
      ],
      { segs: 12, capA: true, capB: true },
    );
    // four thick fingers, curled round towards the palm
    const curl = grip ? CURL.grip : loose ? CURL.loose : CURL.fist;
    // (a loose hand: the fingers lie side by side with no gaps and nearly one length, and share one
    // ink panel, so the hand reads as one soft shape with the wraps as bands across it, not as claws)
    const pAll = B.panel();
    for (let f = 0; f < 4; f++) {
      const z = loose ? -0.0318 + f * 0.0212 : -0.0345 + f * 0.023;
      const k = (loose ? [0.84, 0.96, 1, 0.95] : [0.86, 0.97, 1, 0.94])[f]; // little finger first
      const r = (loose ? 0.0122 : 0.0128) * (f === 0 ? 0.92 : 1);
      const p0 = loose ? pAll : B.panel();
      B.set({ ink: p0 });
      B.loft(
        curl.map(([x, y], i) => ({ c: [curl[0][0] + (x - curl[0][0]) * k, curl[0][1] + (y - curl[0][1]) * k, z], r: r * (i === curl.length - 1 ? 0.82 : 1) })),
        { segs: 7, path: true, capA: true, capB: true, paint: (q) => ({ ink: p0 + (loose ? (wraps ? Math.floor(q.i / 2) % 2 : 0) : wraps ? q.i % 3 : 0) }) },
      );
      B.panel();
      B.panel();
    }
    // the gap is filled with the hand's own colour, so an empty hand reads as a closed fist;
    // the sword's grip is thicker than this filling where it shows, and hides it
    if (grip) {
      B.set({ ink: B.panel() });
      B.loft([{ c: [GRIP[0], GRIP[1], -0.044], r: [0.024, 0.03] }, { c: [GRIP[0], GRIP[1], 0.0445], r: [0.024, 0.03] }], { segs: 10, axis: [0, 0, 1], ref: [0, 1, 0], capA: true, capB: true });
    }
    // thumb: lies over the first finger
    B.set({ ink: B.panel() });
    const far = grip ? 1 : 0.8;
    B.loft(
      loose
        ? [
            // resting along the side of the first finger
            { c: [0.006, 0.024, 0.034], r: 0.0142 },
            { c: [0.012, 0.05, 0.05], r: 0.0135 },
            { c: [0.02, 0.08, 0.052], r: 0.0122 },
            { c: [0.03, 0.104, 0.047], r: 0.01 },
          ]
        : [
            { c: [0.008, 0.026, 0.036], r: 0.0145 },
            { c: [0.026 * far, 0.04, 0.056], r: 0.0138 },
            { c: [0.058 * far, 0.05, 0.058], r: 0.0128 },
            { c: [0.08 * far, 0.064, 0.05], r: 0.0105 },
          ],
      { segs: 7, path: true, capA: true, capB: true },
    );
  });
}

// ---------- top: wrap tunic under a short cape-jacket ----------
const TORSO_RINGS = torsoRings({ hem: 0.8, fit: 1 });
const outOf = (p) => v3(p.x, 0, p.z + 0.01);
// The cape-jacket's outer surface. a: angle round the body (0 front, + to
// the rider's left). v: 0 at the neck, 1 at the hem. The hem is uneven
// (longest behind the left hip) and stands off the body in soft folds.
export const CAPE = { open: 0.56, top: 1.142 };
export const HANG = [['Chest', 0.6], ['Spine2', 0.4]];
const capeHem = (a) => 0.93 - 0.045 * Math.sin(a / 2) ** 2 - 0.022 * Math.sin(a) * Math.sin(a / 2) ** 2;
export function capeAt(a, v, lift = 0) {
  const y = lerp(CAPE.top, capeHem(a), v);
  const fl = Math.pow(v, 1.25);
  const g = lerp(0.02, 0.066, fl) + 0.018 * fl * Math.max(0, Math.sin(a)) + 0.006 * v * v * Math.sin(a * 6 + 1);
  const p = torsoAt(TORSO_RINGS, y, a, g * (1 - 0.25 * Math.cos(a)) + lift);
  p.z -= g * 0.25;
  return p;
}
// Slots: 0 tunic, 1 cape, 2 stitch, 3 lining (inside of the cape),
// 4 skin, 5 bandage, 6 wrist wrap.
export const wrapTunic = {
  name: 'Wrap tunic and cape',
  slots: ['tunic', 'cape', 'stitch', 'lining', 'skin', 'bandage', 'wrap'],
  skin: [4],
  ways: {
    'Slate red': ['#a8434a', '#3b4f66', '#c9a36a', '#27364a', '#f0c8a8', '#cfcabd', '#3b4f66'],
    'Moss ochre': ['#c58a2e', '#4d5b3a', '#e9d7b0', '#343f27', '#e8b98f', '#d8d2c2', '#4d5b3a'],
    'Ash plum': ['#5a3a66', '#6d7480', '#e9d7b0', '#454b55', '#c98f6a', '#e3ded2', '#6d7480'],
  },
  note: 'Human arms and closed hands (the skeleton has no finger joints): bare right hand, a bandaged left hand and forearm, a cloth wrap on the right wrist.',
  build(rig) {
    const B = new Build(rig);
    const spine = SPINE(rig);
    // --- tunic: the whole body in cloth ---
    const base = TORSO_RINGS;
    // a short skirt of the tunic below the belt
    const skirt = { c: [0, 0.765, 0.004], r: [base[0].r[0] * 1.07, base[0].r[1] * 1.08, base[0].r[2] * 1.08], n: 2.6, y: 0.765 };
    const rings = [skirt, ...base];
    B.set({ slot: 0, ink: B.panel() }, spine);
    B.loft(rings, { segs: 40, capA: { slot: 3 } });
    // --- the neckline: a smooth V of skin lying on the chest, and over its
    // edges the two lapels of the wrap, the left one crossing over the right
    // and running on down to the belt ---
    const V0 = 1.028; // the point of the V
    const V1 = 1.168;
    const half = (y) => (y - V0) * 3.5; // half angle of the V at height y
    const skinRows = [];
    for (let i = 0; i <= 14; i++) {
      const y = lerp(V0 - 0.004, V1, i / 14);
      const h = Math.max(0.012, half(y)) + 0.03;
      const row = [];
      for (let j = 0; j <= 10; j++) row.push(torsoAt(rings, y, lerp(-h, h, j / 10), 0.004));
      skinRows.push(row);
    }
    B.set({ slot: 4, ink: B.panel() }, spine);
    sheet(B, skinRows, outOf);
    // a lapel: a raised band; inner(y) is its smooth edge on the V, wide its width as an angle
    const lapel = (ys, inner, wide) => {
      const rows = ys.map((y) => {
        const a0 = inner(y);
        const a1 = a0 + wide;
        return [torsoAt(rings, y, a0, 0.001), torsoAt(rings, y, a0, 0.0105), torsoAt(rings, y, lerp(a0, a1, 0.5), 0.0115), torsoAt(rings, y, a1, 0.0105), torsoAt(rings, y, a1, 0.001)];
      });
      B.set({ slot: 0, ink: B.panel() }, spine);
      sheet(B, rows, outOf);
    };
    const ysR = [];
    for (let i = 0; i <= 12; i++) ysR.push(lerp(V0 - 0.03, V1, i / 12));
    lapel(ysR, (y) => -Math.max(0, half(y)) - 0.004, -0.2); // the right lapel, underneath
    const ysL = [];
    for (let i = 0; i <= 22; i++) ysL.push(lerp(0.9, V1, i / 22));
    lapel(ysL, (y) => (y > V0 ? half(y) : (y - V0) * 2.6) - 0.02, 0.24); // the left lapel, on top

    // --- cape-jacket: a short open shell over the shoulders ---
    const arc = [CAPE.open, Math.PI * 2 - CAPE.open];
    const grid = (lift) => {
      const rows = [];
      for (let i = 0; i <= 9; i++) {
        const row = [];
        for (let j = 0; j <= 30; j++) row.push(capeAt(lerp(arc[0], arc[1], j / 30), i / 9, lift));
        rows.push(row);
      }
      return rows;
    };
    // (the whole shell hangs from the upper body in fixed shares, like a stiff cape: it does not
    // bend with the waist, and the sword on the back is carried the same way, so the two stay together)
    const hang = () => HANG;
    const pCape = B.panel();
    B.set({ slot: 1, ink: pCape }, hang);
    sheet(B, grid(0), outOf);
    // its inside, a little smaller, in the lining colour
    B.set({ slot: 3, ink: B.panel() });
    sheet(B, grid(-0.006), outOf, { inside: true });
    // fold lines: thin dark threads from the shoulders down to the hem
    B.set({ slot: 3, ink: B.panel() });
    for (const [a, v0] of [[1.35, 0.42], [2.1, 0.55], [2.75, 0.38], [3.5, 0.5], [4.15, 0.58], [4.9, 0.45]]) {
      const pts = [];
      for (let k = 0; k <= 5; k++) pts.push(capeAt(a + 0.05 * (k / 5), lerp(v0, 0.985, k / 5), 0.0015));
      crease(B, pts);
    }
    // collar: stands a little, open at the front
    B.set({ slot: 1, ink: B.panel() }, hang);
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
    B.set({ slot: 2, ink: pCape }, hang);
    for (const sx of [-1, 1]) for (const v of [0.3, 0.55, 0.8]) stitch(B, capeAt(sx > 0 ? CAPE.open + 0.1 : Math.PI * 2 - CAPE.open - 0.1, v, 0.003), [sx * 0.9, 0.25, -0.3]);
    for (const a of [2.3, Math.PI, Math.PI * 2 - 2.3]) stitch(B, capeAt(a, 0.9, 0.003), [0, 1, 0]);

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
      const Rr = [0.038, 0.037, 0.034, 0.035, 0.039, 0.039];
      const steps = 7;
      for (let k = 1; k <= steps; k++) {
        const u = lerp(sE + 0.09, 1, k / steps);
        U.push(u);
        Rr.push(lerp(0.039, 0.026, Math.pow(k / steps, 1.3)));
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
        // the cloth wrap stands a little proud of the wrist
        B.set({ slot: 6, ink: B.panel() }, arm);
        B.loft([{ c: at(0.9), r: 0.031 }, { c: at(0.93), r: 0.033 }, { c: at(0.965), r: 0.031 }], { segs: 10, path: true });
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
      // cape sleeve: wide and flaring, to just above the elbow, open at the end; its mouth sits a little forward of the arm,
      // which keeps its back edge off the sword when the arm swings back
      const cs = [[0, 0.064], [s0 * 0.6, 0.08], [s0 + 0.04, 0.088], [lerp(s0, sE, 0.45), 0.098], [lerp(s0, sE, 0.78), 0.108], [lerp(s0, sE, 0.96), 0.116]];
      const sleeve = cs.map(([u, r], i) => ({ c: at(u).add(v3(0, 0, i >= cs.length - 2 ? 0.014 : 0)), r: [r, r * 0.9] }));
      const pC = B.panel();
      B.set({ slot: 1, ink: pC }, arm);
      B.loft(sleeve, { segs: 14, path: true });
      B.set({ slot: 3, ink: B.panel() });
      B.loft(sleeve.slice(2).map((r) => ({ ...r, r: r.r.map((x) => x - 0.006) })), { segs: 14, path: true, inside: true });
      const d = el.clone().sub(sh).normalize();
      const outward = v3(-d.y, d.x, 0).normalize();
      // fold lines running to the sleeve's mouth, front and back
      B.set({ slot: 3, ink: B.panel() }, arm);
      for (const [turn, u0] of [[0.9, 0.5], [-0.75, 0.4], [-2.0, 0.55]]) {
        const side = outward.clone().multiplyScalar(Math.cos(turn)).add(v3(0, 0, Math.sin(turn)));
        const pts = [];
        for (let k = 0; k <= 4; k++) {
          const t = lerp(u0, 0.955, k / 4);
          const r = lerp(0.088, 0.116, smooth(0, 0.96, t)) * (Math.abs(Math.sin(turn)) > 0.5 ? 0.92 : 1);
          pts.push(at(lerp(s0, sE, t)).addScaledVector(side, r + 0.0015).add(v3(0, 0, t > 0.7 ? 0.014 * smooth(0.7, 0.8, t) : 0)));
        }
        crease(B, pts);
      }
      // two stitches on the sleeve's outer face
      B.set({ slot: 2, ink: pC }, arm);
      for (const [u, r] of [[lerp(s0, sE, 0.55), 0.101], [lerp(s0, sE, 0.8), 0.111]]) stitch(B, at(u).addScaledVector(outward, r * 0.93).add(v3(0, 0, 0.03)), [d.x * 0.3 + 0.2, d.y * 0.3 + 0.9, 0.2]);
      humanHand(B, rig, s, s > 0 ? 5 : 4, s < 0, s > 0);
    });
    return B;
  },
};

// ---------- bottom: balloon trousers gathered below the knee ----------
// Slots: 0 main, 1 cuff, 2 stitch, 3 dark, 4 skin.
export const balloon = {
  name: 'Balloon trousers',
  slots: ['main', 'cuff', 'stitch', 'dark', 'skin'],
  skin: [4],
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
        [0.02, 0.1, 0], [0.1, 0.114, 0], [sK * 0.4, 0.127, 0], [sK * 0.7, 0.131, 0], [sK * 0.92, 0.124, 0], [sK * 1.03, 0.104, 0], [sK * 1.085, 0.078, 0],
        [sK * 1.09, 0.075, 1], [sK * 1.175, 0.07, 1], [sK * 1.18, 0.05, 3],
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
      B.loft([{ c: at(sK * 1.12), r: 0.05 }, { c: at(lerp(sK, 1, 0.38)), r: [0.054, 0.062] }, { c: at(0.84), r: 0.042 }, { c: at(0.93), r: 0.035 }, { c: at(0.99), r: 0.033 }], { segs: 10, path: true });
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

// ---------- rope belt with a pouch, a cloth roll, a hanging cord and a hanging sash tail ----------
// Slots: 0 rope, 1 pouch, 2 toggle, 3 roll, 4 cord, 5 dark, 6 sash.
// Where the two tails hang (rest pose). Each lies on the left trouser leg, a few millimetres off the
// cloth: y: from where to where it falls (it starts tucked under the rope);
// turn: where on the leg it lies, as an angle from straight behind towards the rider's left, with a
// sway added for a gentle S; off: how far it stands off the cloth; kick: how far its end swings out.
export const SASH = {
  tail: { y: [0.872, 0.5], turn: 0.5, sway: 0.1, off: 0.006, kick: 0.034, n: 18 },
  cord: { y: [0.872, 0.765], turn: 0.26, sway: 0.02, off: 0.008, kick: 0.004, n: 8 },
  top: 0.02, // the extra they stand off just under the rope, where the thigh's top swells in a crouch
};
let trouserAt = null;
// The trousers' own surface: how far out the cloth reaches from the left leg's line at height y, looking
// the way `turn` says. Found by looking in from outside along that line at the trousers' triangles.
function trouserReach(rig, y, turn) {
  if (!trouserAt) {
    const T = balloon.build(rig);
    const hip = rig.pos('Leg_UpperL').add(v3(0.012, 0.03, 0.004));
    const knee = rig.pos('Leg_LowerL');
    trouserAt = { T, line: (yy) => hip.clone().lerp(knee, (hip.y - yy) / (hip.y - knee.y)) };
  }
  const { T } = trouserAt;
  const c = trouserAt.line(y);
  const d = v3(Math.sin(turn), 0, -Math.cos(turn));
  const FAR = 0.5;
  const o = c.clone().addScaledVector(d, FAR); // looking back in from here, along -d
  const A = v3(0, 0, 0), e1 = v3(0, 0, 0), e2 = v3(0, 0, 0), h = v3(0, 0, 0), q = v3(0, 0, 0), sV = v3(0, 0, 0);
  const dir = d.clone().negate();
  let first = FAR;
  for (let t = 0; t < T.idx.length; t += 3) {
    const ia = T.idx[t] * 3, ib = T.idx[t + 1] * 3, ic = T.idx[t + 2] * 3;
    A.set(T.pos[ia], T.pos[ia + 1], T.pos[ia + 2]);
    e1.set(T.pos[ib] - A.x, T.pos[ib + 1] - A.y, T.pos[ib + 2] - A.z);
    e2.set(T.pos[ic] - A.x, T.pos[ic + 1] - A.y, T.pos[ic + 2] - A.z);
    h.crossVectors(dir, e2);
    const det = e1.dot(h);
    if (Math.abs(det) < 1e-12) continue;
    sV.subVectors(o, A);
    const u = sV.dot(h) / det;
    if (u < 0 || u > 1) continue;
    q.crossVectors(sV, e1);
    const v = dir.dot(q) / det;
    if (v < 0 || u + v > 1) continue;
    const dist = e2.dot(q) / det;
    if (dist > 0 && dist < first) first = dist;
  }
  return { c, d, most: FAR - first };
}
export const ropeBelt = {
  name: 'Rope belt',
  slots: ['rope', 'pouch', 'toggle', 'roll', 'cord', 'dark', 'sash'],
  ways: {
    Tan: ['#b08a55', '#6b4630', '#e9dfc8', '#6f8a4e', '#8a2f33', '#3a2a1e', '#3b4f66'],
    Grey: ['#9a958a', '#3a3d46', '#e9dfc8', '#3b4f66', '#23252b', '#23252b', '#4a4458'],
  },
  build(rig) {
    const B = new Build(rig);
    const spine = SPINE(rig);
    const rings = TORSO_RINGS;
    // two fat coils of twisted rope: each swells and narrows along its length,
    // and its strands are inked as slanting bands
    for (const [y, r, turn] of [[0.9, 0.023, 0], [0.86, 0.025, 1.3]]) {
      const loop = [];
      const N = 44;
      for (let k = 0; k <= N; k++) {
        const a = (k / N) * Math.PI * 2 - Math.PI;
        const p = torsoAt(rings, y + 0.004 * Math.sin(a * 2 + turn), a, r * 0.7);
        loop.push({ c: p, r: r * (1 + 0.13 * Math.cos(k * Math.PI)), f: torsoAt(rings, y, a, 0.05).sub(p).normalize() });
      }
      const p0 = B.panel();
      B.set({ slot: 0, ink: p0 }, spine);
      B.loft(loop, { segs: 6, path: true, paint: (q) => ({ ink: p0 + (Math.floor((q.i + q.j + 1) / 2) % 2) }) });
      B.panel();
    }
    // a knot at the front right
    const kp = torsoAt(rings, 0.88, -0.42, 0.034);
    B.set({ slot: 0, ink: B.panel() });
    B.rbox(kp, [0.058, 0.06, 0.042], { n: 2.6, bevel: 0.018 });
    // leather pouch at the front left, with a flap and a pale toggle
    const hp = torsoAt(rings, 0.858, 0.62, 0.0);
    const out = torsoAt(rings, 0.858, 0.62, 0.05).sub(hp).normalize();
    const turn = new THREE.Matrix4().makeTranslation(hp.x + out.x * 0.05, hp.y, hp.z + out.z * 0.05).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(out.x, out.z)));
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
    // a rolled cloth tucked under the rope at the right hip: it sticks out
    // forwards and to the right, below the cape's front edge, its rolled end showing
    const ra = -0.98;
    const rp = torsoAt(rings, 0.846, ra, 0.02);
    const ro = torsoAt(rings, 0.846, ra, 0.08).sub(rp).normalize();
    const axis = ro.clone().multiplyScalar(0.55).add(v3(-0.25, -0.12, 0.8)).normalize();
    const roll = (t) => rp.clone().addScaledVector(axis, t);
    const pr = B.panel();
    B.set({ slot: 3, ink: pr });
    B.loft(
      [{ c: roll(-0.05), r: 0.018 }, { c: roll(-0.044), r: 0.034 }, { c: roll(0.02), r: 0.036 }, { c: roll(0.084), r: 0.035 }, { c: roll(0.09), r: 0.024 }],
      { segs: 12, path: true, capA: true, capB: true, paint: (q) => (q.i === 1 ? { ink: pr + 1 } : null) },
    );
    B.panel();
    // the rolled end: a darker ring and its middle
    B.set({ slot: 5, ink: B.panel() });
    B.loft([{ c: roll(0.089), r: 0.022 }, { c: roll(0.093), r: 0.02 }], { segs: 12, path: true, capB: true });
    B.set({ slot: 3, ink: B.panel() });
    B.loft([{ c: roll(0.092), r: 0.011 }, { c: roll(0.097), r: 0.009 }], { segs: 8, path: true, capB: true });
    // a tie round the roll
    B.set({ slot: 0, ink: B.panel() });
    B.loft([{ c: roll(0.012), r: 0.0385 }, { c: roll(0.03), r: 0.0385 }], { segs: 12, path: true });
    // behind the left hip: a short braided cord with a small tassel and a thin sash tail. Both hang:
    // they lie down the back of the left trouser leg, close on the cloth, and move as it does,
    // so nothing stands out sideways into the arm's swing.
    // (they are hung on the joints exactly as the trouser cloth under them is)
    const legL = chain(rig, ['Hip', 'Leg_UpperL', 'Leg_LowerL'], { blend: [0.05, 0.05], end: rig.pos('footL') });
    const fall = (T) => {
      const ctrl = [];
      const K = 12;
      for (let k = 0; k <= K; k++) {
        const t = k / K;
        const y = lerp(T.y[0], T.y[1], t);
        const turn = T.turn + T.sway * Math.sin(t * Math.PI * 2);
        // the cloth's furthest reach under the tail's whole width, and a little above and below
        let most = 0;
        for (const dy of [-0.012, 0, 0.012]) for (const da of [-0.1, 0, 0.1]) most = Math.max(most, trouserReach(rig, y + dy, turn + da).most);
        const { c, d } = trouserReach(rig, y, turn);
        ctrl.push(c.addScaledVector(d, most + T.off + SASH.top * smooth(0.79, 0.85, y) + T.kick * smooth(0.7, 1, t) ** 2));
      }
      return hang(ctrl, T.n);
    };
    const hang = (ctrl, n) => {
      // a smooth curve through the control points
      const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]];
      const out = [];
      for (let k = 0; k <= n; k++) {
        const u = (k / n) * (ctrl.length - 1);
        const i = Math.min(ctrl.length - 2, Math.floor(u));
        const t = u - i;
        const [a, b, c, d] = [P[i], P[i + 1], P[i + 2], P[i + 3]];
        const f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - 3 * c[q] + d[q] - a[q]) * t * t * t);
        out.push(v3(f('x'), f('y'), f('z')));
      }
      return out;
    };
    const cordPts = fall(SASH.cord);
    const pc = B.panel();
    B.set({ slot: 4, ink: pc }, legL);
    B.loft(cordPts.map((c, k) => ({ c, r: 0.0078 * (1 + 0.16 * Math.cos(k * Math.PI)) })), { segs: 5, path: true, capA: true, paint: (q) => ({ ink: pc + (q.i % 2) }) });
    B.panel();
    const e0 = cordPts[cordPts.length - 1];
    const eD = e0.clone().sub(cordPts[cordPts.length - 2]).normalize();
    B.set({ slot: 4, ink: B.panel() });
    B.loft([{ c: e0, r: 0.0095 }, { c: e0.clone().addScaledVector(eD, 0.014), r: 0.0135 }, { c: e0.clone().addScaledVector(eD, 0.046), r: 0.005 }], { segs: 6, path: true, capB: true });
    const sashPts = fall(SASH.tail);
    const face = v3(Math.sin(SASH.tail.turn), 0, -Math.cos(SASH.tail.turn)); // the ribbon's flat side looks out from the leg
    B.set({ slot: 6, ink: B.panel() }, legL);
    B.loft(sashPts.map((c, k) => ({ c, r: [0.0092 * (k > 15 ? lerp(1, 0.3, (k - 15) / 3) : 1), 0.0024], f: face })), { segs: 6, path: true, capA: true, capB: true });
    return B;
  },
};

// ---------- great sword ----------
// Drawn in its own frame: +Y from the pommel to the tip, the cutting edge
// towards +Z, the spine towards -Z; the origin is the middle of the grip.
// Slots: 0 blade, 1 spine, 2 grip wrap, 3 pommel, 4 rope, 5 edge, 6 strap.
export const SWORD = { pommel: -0.215, grip: [-0.15, 0.17], blade: [0.21, 1.08], spine: -0.046, edge: 0.096, thick: 0.014 };
function drawSword(B) {
  const G = SWORD;
  // grip, wrapped in cloth: bands
  const N = 11;
  const grip = [];
  for (let k = 0; k <= N; k++) grip.push({ c: [0, lerp(G.grip[0], G.grip[1], k / N), 0], r: [0.0165 + (k % 2) * 0.0016, 0.019 + (k % 2) * 0.0016] });
  const pg = B.panel();
  B.set({ slot: 2, ink: pg });
  B.loft(grip, { segs: 8, paint: (q) => ({ ink: pg + q.i }) });
  for (let i = 0; i < N; i++) B.panel();
  // pommel block
  B.set({ slot: 3, ink: B.panel() });
  B.rbox([0, (G.pommel + G.grip[0]) / 2, 0], [0.042, G.grip[0] - G.pommel, 0.054], { n: 4, bevel: 0.01 });
  // rope wound where the blade starts
  const pr = B.panel();
  B.set({ slot: 4, ink: pr });
  B.loft(
    [
      { c: [0, G.grip[1] - 0.004, 0.004], r: [0.021, 0.028] }, { c: [0, G.grip[1] + 0.006, 0.008], r: [0.03, 0.05] }, { c: [0, G.grip[1] + 0.022, 0.014], r: [0.032, 0.064] },
      { c: [0, G.grip[1] + 0.038, 0.02], r: [0.031, 0.068] }, { c: [0, G.blade[0] + 0.008, 0.024], r: [0.022, 0.066] },
    ],
    { segs: 10, capA: true, capB: true, paint: (q) => ({ ink: pr + (Math.floor((q.i * 2 + q.j) / 2) % 2) }) },
  );
  B.panel();
  // blade: a long broad single-edged slab with a slanted tip and a nicked edge
  const y0 = G.blade[0];
  const y1 = G.blade[1];
  const e = G.edge;
  const outline = [
    [y0, G.spine], [y1 - 0.005, G.spine], [y1, G.spine + 0.014], [y1 - 0.1, e - 0.004],
    [0.8, e], [0.79, e - 0.01], [0.774, e], [0.57, e], [0.561, e - 0.008], [0.548, e], [0.37, e], [0.357, e - 0.012], [0.338, e - 0.002], [y0 + 0.034, e - 0.002], [y0, e - 0.036],
  ];
  B.set({ slot: 0, ink: B.panel() });
  B.prism(outline, { at: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], d: G.thick, bevel: 0.004, side: { slot: 5 } });
  // the darker spine: a thicker bar along the back
  B.set({ slot: 1, ink: B.panel() });
  B.prism([[y0, G.spine - 0.002], [y1 - 0.034, G.spine - 0.002], [y1 - 0.058, G.spine + 0.024], [y0, G.spine + 0.024]], { at: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], d: G.thick + 0.007, bevel: 0.003 });
}
// Where the sword sits when slung on the back: grip up over the right
// shoulder, tip down behind the left hip, its flat lying on the cape. The
// place is measured from the cape's own back: the sword is laid on a line
// from the right shoulder blade to the left of the hem, then stood off just
// far enough that nothing under it touches (BACK.gap is the clearance).
// (It is carried in the same fixed shares as the cape, so the two move as one.)
// (These numbers were searched in Node for a place that nothing passes through in Ride Idle, Push, Ollie and Walk.)
export const BACK = { up: [3.9, 0.18], low: [3.1, 1.0], at: 0.3, gap: 0.012, hold: HANG };
let backAt = null;
export function backMatrix(rig) {
  if (backAt) return backAt.clone();
  const up = capeAt(...BACK.up);
  const low = capeAt(...BACK.low);
  const d = low.clone().sub(up).normalize();
  const o = up.clone().addScaledVector(d, -BACK.at);
  // everything of the cape and its sleeves that the sword could lie on (rest pose)
  const top = wrapTunic.build(rig);
  const pts = [];
  for (let i = 0; i < top.slot.length; i++) {
    if (top.slot[i] !== 1 && top.slot[i] !== 3) continue;
    if (top.pos[i * 3 + 2] > 0) continue;
    pts.push(v3(top.pos[i * 3], top.pos[i * 3 + 1], top.pos[i * 3 + 2]));
  }
  const n0 = v3(0, 0, -1);
  n0.addScaledVector(d, -n0.dot(d)).normalize();
  const side = new THREE.Vector3().crossVectors(d, n0);
  const p = v3(0, 0, 0);
  let best = null;
  // try the sword rolled a little either way about its own length, and keep the roll that lies closest
  for (let k = -12; k <= 12; k++) {
    const roll = k * 0.03;
    const x = n0.clone().multiplyScalar(Math.cos(roll)).addScaledVector(side, Math.sin(roll)); // out of the back
    const z = new THREE.Vector3().crossVectors(x, d).normalize(); // the edge, lying in the plane of the back
    const inv = new THREE.Matrix4().makeBasis(x, d, z).setPosition(o).invert();
    let most = -1;
    const under = [];
    for (const q of pts) {
      p.copy(q).applyMatrix4(inv);
      const blade = p.y > SWORD.blade[0] && p.y < SWORD.blade[1] && p.z > SWORD.spine - 0.006 && p.z < SWORD.edge + 0.006;
      const grip = p.y > SWORD.pommel && p.y <= SWORD.blade[0] && Math.abs(p.z) < 0.034;
      if (!blade && !grip) continue;
      most = Math.max(most, p.x + (grip ? 0.012 : 0));
      if (blade) under.push(p.x);
    }
    const mean = under.reduce((s, v) => s + (most - v), 0) / Math.max(1, under.length);
    if (!best || mean < best.mean) best = { mean, x, z, most };
  }
  const stand = best.most + BACK.gap + (SWORD.thick + 0.007) / 2;
  backAt = new THREE.Matrix4().makeBasis(best.x, d, best.z).setPosition(o.addScaledVector(best.x, stand));
  return backAt.clone();
}
// Where it sits in the right hand: the grip runs through the closed
// fingers, the blade leaves on the thumb side, the edge the way the
// knuckles point. The hand holds the top of the grip, under the rope.
export const HOLD = 0.1; // how far up the grip the hand is
export function handMatrix(rig) {
  const at = v3(...GRIP).applyMatrix4(rig.mat('HandL'));
  at.x = -at.x; // the same place in the right hand
  const hand = rig.mat('HandR');
  at.applyMatrix4(hand.clone().invert());
  const m = new THREE.Matrix4().makeBasis(v3(-1, 0, 0), v3(0, 0, 1), v3(0, 1, 0)).setPosition(at.add(v3(0, 0, -HOLD)));
  return hand.multiply(m);
}
const SWORD_WAYS = {
  Steel: ['#c9ccd2', '#6d7480', '#cfcabd', '#e3ded2', '#b08a55', '#eef0f2', '#5a3d2a'],
  Dark: ['#6d7480', '#2b2d33', '#3a3d46', '#8b93a6', '#8a2f33', '#aeb6bd', '#23252b'],
};
const SWORD_SLOTS = ['blade', 'spine', 'wrap', 'pommel', 'rope', 'edge', 'strap'];
export const swordBack = {
  name: 'Sword on back',
  group: 'sword',
  slots: SWORD_SLOTS,
  ways: SWORD_WAYS,
  build(rig) {
    const B = new Build(rig);
    B.set({}, () => BACK.hold);
    B.with(backMatrix(rig), () => drawSword(B));
    // the strap it hangs from: over the right shoulder by the neck, across the chest, under the left arm
    const rows = [];
    for (let k = 0; k <= 56; k++) {
      const a = (k / 56) * Math.PI * 2;
      const y = 1.035 - 0.098 * Math.sin(a);
      const row = [];
      for (const dy of [0.013, 0, -0.013]) {
        const v = Math.min(1, Math.max(0, (CAPE.top - (y + dy)) / (CAPE.top - (0.93 - 0.045 * Math.sin(a / 2) ** 2))));
        row.push(capeAt(a, v, dy === 0 ? 0.0075 : 0.004));
      }
      rows.push(row);
    }
    B.set({ slot: 6, ink: B.panel() }, () => HANG);
    sheet(B, rows, outOf);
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
