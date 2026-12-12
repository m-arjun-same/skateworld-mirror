// Tops (with arms and hands), bottoms and shoes. Own shapes, built with the
// kit onto the kept skeleton's rest pose. The rider faces +Z, left is +X.
import * as THREE from 'three';
import { Build, chain, rigid, sides, mixed, lerp } from './kit.js?v=12';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// A point a fraction s of the way along a bent line (s may run past the ends).
export function along(pts, s) {
  const len = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    len.push(pts[i].distanceTo(pts[i + 1]));
    total += len[i];
  }
  let d = s * total;
  if (d <= 0) return pts[0].clone().addScaledVector(pts[1].clone().sub(pts[0]).normalize(), d);
  for (let i = 0; i < len.length; i++) {
    if (d <= len[i] || i === len.length - 1) return pts[i].clone().addScaledVector(pts[i + 1].clone().sub(pts[i]).normalize(), d);
    d -= len[i];
  }
  return pts[pts.length - 1].clone();
}
// A flat cell of the print sheet, by column and row (row 0 at the top).
export const CELLS = 4;
export const cell = (c, r) => [c / CELLS, 1 - r / CELLS, (c + 1) / CELLS, 1 - (r + 1) / CELLS];
// Print placed flat on the front: x0..x1 left to right as seen, y1 top.
// (Seen from the front, the rider's +X is on the right of the picture.)
const frontPrint = (cl, x0, x1, y0, y1) => (p) => [lerp(cl[0], cl[2], (p.x - x0) / (x1 - x0)), lerp(cl[3], cl[1], (p.y - y0) / (y1 - y0))];

// ---------- torso ----------
// The spine leans back a little on the way up; the torso follows it.
const spineZ = (y) => lerp(0.004, -0.036, smooth(0.86, 1.14, y));
// [y, half width, front depth, back depth, roundness]
const TORSO = [
  [0.8, 0.148, 0.098, 0.09, 2.6],
  [0.84, 0.156, 0.104, 0.094, 2.6],
  [0.9, 0.156, 0.104, 0.094, 2.6],
  [0.96, 0.158, 0.105, 0.094, 2.6],
  [1.02, 0.164, 0.106, 0.096, 2.7],
  [1.07, 0.168, 0.104, 0.098, 2.8],
  [1.105, 0.16, 0.098, 0.094, 2.7],
  [1.13, 0.128, 0.086, 0.084, 2.4],
  [1.15, 0.088, 0.074, 0.072, 2.2],
];
export function torsoRings(spec) {
  const fit = spec.fit || 1;
  const hem = spec.hem || 0.8;
  const rows = TORSO.filter((r) => r[0] > hem + 0.015);
  const at = (y) => {
    let k = 0;
    while (k < TORSO.length - 2 && TORSO[k + 1][0] < y) k++;
    const t = (y - TORSO[k][0]) / (TORSO[k + 1][0] - TORSO[k][0]);
    return TORSO[k].map((v, i) => lerp(v, TORSO[k + 1][i], t));
  };
  const list = [at(hem), ...rows];
  if (spec.ribHem) list.splice(1, 0, at(hem + 0.035));
  return list.map((r, i) => {
    const tuck = spec.ribHem && i === 0 ? 0.93 : 1;
    const puff = spec.quilt ? 1 + 0.035 * Math.abs(Math.sin(((r[0] - hem) / 0.075) * Math.PI)) : 1;
    const k = fit * tuck * puff * (r[0] > 1.12 ? lerp(1, 1 / fit, smooth(1.12, 1.15, r[0])) : 1);
    return { c: [0, r[0], spineZ(r[0])], r: [r[1] * k, r[2] * k, r[3] * k], n: r[4], y: r[0] };
  });
}
// Where the torso's skin is at height y and angle a (0 = front).
export function torsoAt(rings, y, a, off = 0) {
  let k = 0;
  while (k < rings.length - 2 && rings[k + 1].y < y) k++;
  const t = Math.min(1, Math.max(0, (y - rings[k].y) / (rings[k + 1].y - rings[k].y)));
  const m = (i) => lerp(rings[k].r[i], rings[k + 1].r[i], t) + off;
  const e = 2 / lerp(rings[k].n, rings[k + 1].n, t);
  const sp = (x) => Math.sign(x) * Math.pow(Math.abs(x), e);
  const cz = Math.cos(a);
  return v3(m(0) * sp(Math.sin(a)), y, spineZ(y) + (cz >= 0 ? m(1) : m(2)) * sp(cz));
}

// ---------- hands ----------
// Built in the hand joint's own frame: +Y runs along the fingers, +X is the
// palm side, +Z the thumb side. kind: 'robot' or 'glove'.
function hand(B, rig, s, kind) {
  const S = s > 0 ? 'L' : 'R';
  B.set({ slot: 4, ink: B.panel() }, rigid(`Hand${S}`));
  B.with(rig.mat('HandL'), () => {
    // wrist: a thick cuff that runs back up into the sleeve or forearm, so no
    // thin joint shows between arm and hand on any body shape
    B.set({ slot: 5, ink: B.panel() });
    B.loft(
      [
        { c: [0, -0.056, 0], r: 0.024 },
        { c: [0, -0.044, 0], r: 0.034 },
        { c: [0, -0.02, 0], r: 0.037 },
        { c: [0, -0.006, 0], r: 0.037 },
        { c: [0, 0.012, 0], r: 0.033 },
        { c: [0, 0.022, 0], r: 0.02 },
      ],
      { segs: 12, capA: true },
    );
    // palm
    B.set({ slot: 4, ink: B.panel() });
    B.loft(
      [
        { c: [0, 0.008, 0], r: [0.016, 0.026], n: 3 },
        { c: [0, 0.03, 0.002], r: [0.021, 0.043], n: 3.5 },
        { c: [0, 0.07, 0.002], r: [0.021, 0.046], n: 3.5 },
        { c: [0.002, 0.092, 0.002], r: [0.016, 0.044], n: 3.5 },
      ],
      { segs: 12, capA: true, capB: true },
    );
    // back-of-hand plate / knuckle strip
    B.set({ slot: 5, ink: B.panel() });
    B.rbox([-0.021, 0.078, 0.002], [0.012, 0.022, 0.08], { n: 4 });
    // four fingers, curled a little towards the palm
    for (let f = 0; f < 4; f++) {
      const z = -0.0345 + f * 0.0235;
      const L = [0.062, 0.07, 0.066, 0.054][3 - f] * (kind === 'glove' ? 1 : 1.04);
      const r = kind === 'glove' ? 0.0115 : 0.0105;
      B.set({ slot: 4, ink: B.panel() });
      B.loft(
        [
          { c: [0, 0.088, z], r: [r, r] },
          { c: [0.004, 0.088 + L * 0.42, z], r: [r, r] },
          { c: [0.004, 0.088 + L * 0.42, z], r: [r * 0.94, r * 0.94] },
          { c: [0.016, 0.088 + L * 0.74, z], r: [r * 0.9, r * 0.9] },
          { c: [0.016, 0.088 + L * 0.74, z], r: [r * 0.84, r * 0.84] },
          { c: [0.03, 0.088 + L * 0.98, z], r: [r * 0.74, r * 0.74] },
          { c: [0.033, 0.088 + L, z], r: [r * 0.4, r * 0.4] },
        ],
        { segs: 8, path: true, capB: true, paint: (q) => (q.i === 1 || q.i === 3 ? { skip: true } : q.i === 2 ? { slot: 5, ink: B.base.ink + 1 } : null) },
      );
      B.panel();
    }
    // thumb
    B.set({ slot: 4, ink: B.panel() });
    B.loft(
      [
        { c: [0.006, 0.026, 0.036], r: 0.014 },
        { c: [0.012, 0.05, 0.058], r: 0.013 },
        { c: [0.02, 0.074, 0.066], r: 0.0115 },
        { c: [0.026, 0.09, 0.066], r: 0.006 },
      ],
      { segs: 8, path: true, capB: true },
    );
  });
}

// ---------- tops ----------
// Slots: 0 main, 1 second (sleeves, panels), 2 trim, 3 dark, 4 hand,
// 5 joint/detail, 6 under layer.
export function makeTop(spec) {
  return {
    name: spec.name,
    slots: ['main', 'second', 'trim', 'dark', 'hand', 'detail', 'under'],
    skin: spec.skin,
    ways: spec.ways,
    note: spec.note,
    build(rig) {
      const B = new Build(rig);
      const spine = chain(rig, ['Hip', 'Spine1', 'Spine2', 'Chest', 'Neck', 'Head'], { blend: [0.03, 0.035, 0.035, 0.03, 0.03] });
      const rings = torsoRings(spec);
      const R = rings.length;
      const hem = spec.hem || 0.8;
      const pMain = B.panel();
      const pHem = B.panel();
      const pPocket = B.panel();
      const pYoke = B.panel();
      const pPanelL = B.panel();
      const pPanelR = B.panel();
      const pQuilt = B.panel();
      // under layer first (cropped tops show it)
      if (spec.under) {
        B.set({ slot: 6, ink: B.panel() }, spine);
        const under = torsoRings({ hem: 0.8, fit: 0.9 }).filter((r) => r.y < hem + 0.07);
        B.loft(under, { segs: 20, paint: (q) => (spec.under === 'glow' && q.v > 0.45 && Math.abs(q.a) < 0.5 ? { slot: 2, ink: B.base.ink + 1 } : null) });
        B.panel();
      }
      B.set({ slot: 0, ink: pMain }, spine);
      const pr = spec.print;
      B.loft(rings, {
        segs: 20,
        capA: spec.under ? false : { slot: 3 },
        paint: (q) => {
          const y = (rings[q.i].y + rings[q.i + 1].y) / 2;
          const a = Math.abs(q.a);
          const out = {};
          if (spec.ribHem && q.i === 0) return { slot: 2, ink: pHem };
          if (spec.hemStripe && q.i === 1 && spec.ribHem) Object.assign(out, { slot: 1, ink: pHem + 0 });
          if (spec.quilt) Object.assign(out, { ink: pQuilt + q.i * 3 });
          if (spec.yoke && y > 1.085) Object.assign(out, { slot: spec.yokeSlot ?? 1, ink: pYoke });
          if (spec.panels === 'chest' && y > 0.96 && y < 1.085 && a > 0.25 && a < 1.25) Object.assign(out, { slot: 1, ink: q.a > 0 ? pPanelL : pPanelR });
          if (spec.panels === 'side' && a > 1.2 && a < 2.0 && y < 1.07) Object.assign(out, { slot: 1, ink: q.a > 0 ? pPanelL : pPanelR });
          if (spec.front === 'pocket' && y > hem + 0.045 && y < hem + (spec.pocketTop || 0.15) && a < 0.95) Object.assign(out, { ink: pPocket });
          if (spec.front === 'pockets2' && y > hem + 0.04 && y < hem + 0.12 && a > 0.35 && a < 1.1) Object.assign(out, { ink: q.a > 0 ? pPanelL + 20 : pPanelR + 20 });
          if (pr && y > pr.y[0] && y < pr.y[1] && q.a > pr.a[0] && q.a < pr.a[1]) Object.assign(out, { uvfn: frontPrint(pr.cell, pr.x[0], pr.x[1], pr.y[0], pr.y[1]), pcell: pr.cell });
          return out;
        },
      });

      // front: zip or buttons, laid just proud of the skin
      if (spec.front === 'zip' || spec.zip) {
        B.set({ slot: 3, ink: B.panel() });
        const top = spec.collar === 'tall' || spec.collar === 'stand' ? 1.15 : 1.13;
        const pts = [];
        for (let y = hem + 0.004; y <= top; y += 0.03) pts.push(torsoAt(rings, y, 0, 0.004));
        const strip = [];
        for (const p of pts) strip.push({ c: [0, p.y, p.z - 0.004], r: [0.009, 0.006], n: 4 });
        B.loft(strip, { segs: 8, capA: true, capB: true });
        const pull = torsoAt(rings, lerp(hem, top, 0.72), 0, 0.012);
        B.set({ slot: 5, ink: B.panel() });
        B.rbox([0.0, pull.y, pull.z], [0.016, 0.034, 0.008], { n: 4 });
      }
      if (spec.front === 'buttons') {
        B.set({ slot: 3, ink: B.panel() });
        for (let k = 0; k < 4; k++) {
          const p = torsoAt(rings, hem + 0.06 + k * 0.075, 0, 0.004);
          B.prism(disc(0.011, 8), { at: p, u: [1, 0, 0], v: [0, 1, 0], d: 0.008, d0: -0.002 });
          B.panel();
          B.set({ ink: B.panel() });
        }
      }
      if (spec.drawstrings) {
        for (const sx of [-1, 1]) {
          B.set({ slot: 2, ink: B.panel() });
          const ds = spec.drawstrings === true ? { a: [0.3, 0.24], y: 1.0 } : spec.drawstrings;
          const a = torsoAt(rings, 1.12, sx * ds.a[0], 0.006);
          const b = torsoAt(rings, ds.y, sx * ds.a[1], 0.008);
          B.loft([{ c: a, r: 0.006 }, { c: b, r: 0.006 }], { segs: 6, path: true });
          B.set({ slot: 5, ink: B.panel() });
          B.loft([{ c: b.clone().add(v3(0, 0.004, 0)), r: 0.0085 }, { c: b.clone().add(v3(0, -0.022, 0.001)), r: 0.0075 }], { segs: 6, path: true, capA: true, capB: true });
        }
      }
      // chest badge: our own mark on a raised plate with a trim border, on
      // the rider's left chest. That side is turned to the opening view (on
      // the right chest it was all but edge-on there), and the place is
      // below the line a sling strap takes and clear of its buckle.
      if (spec.badge) {
        const y = 1.03;
        const a = 0.58;
        const p = torsoAt(rings, y, a, 0.004);
        const nrm = torsoAt(rings, y, a, 0.03).sub(p).normalize();
        const u = v3(0, 1, 0).cross(nrm).normalize();
        const w = 0.05;
        const h = 0.032;
        const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
        // Version 9 showed only a black plate in a real browser: the frame
        // was 7 mm wide and the bars 13 mm, and the ink lines round every
        // panel covered them. Now the whole badge is one ink panel (one line
        // round it, none inside), the frame is 11 mm wide, and each layer is
        // a solid slab standing 3 mm and more clear of the one below.
        const pBadge = B.panel();
        B.set({ slot: 2, ink: pBadge }); // border, in the trim colour
        B.prism(rect(-w, -h, w, h), { at: p, u, v: [0, 1, 0], d: 0.012, d0: -0.004, bevel: 0.002 });
        B.set({ slot: 3, ink: pBadge }); // dark plate
        B.prism(rect(-w + 0.011, -h + 0.011, w - 0.011, h - 0.011), { at: p, u, v: [0, 1, 0], d: 0.0115, d0: 0 });
        B.set({ slot: 0, ink: pBadge }); // three slanted bars in the main colour
        for (let k = 0; k < 3; k++) {
          const x = -0.031 + k * 0.019;
          B.prism([[x, -0.015], [x + 0.012, -0.015], [x + 0.024, 0.015], [x + 0.012, 0.015]], { at: p, u, v: [0, 1, 0], d: 0.0155, d0: 0 });
        }
      }

      // collar
      const neckZ = spineZ(1.15);
      if (spec.collar === 'stand' || spec.collar === 'tall') {
        const tall = spec.collar === 'tall';
        const topY = tall ? 1.262 : 1.205;
        const flare = tall ? 0.05 : 0.012;
        const outer = [];
        const inner = [];
        for (let k = 0; k <= 4; k++) {
          const t = k / 4;
          const y = lerp(1.128, topY, t);
          const grow = flare * Math.pow(t, 1.4);
          outer.push({ c: [0, y, neckZ - grow * 0.35], r: [0.094 + grow, 0.082 + grow * 0.6, 0.086 + grow * 1.3], n: 2.3 });
          inner.push({ c: [0, y, neckZ - grow * 0.35], r: [0.087 + grow, 0.075 + grow * 0.6, 0.079 + grow * 1.3], n: 2.3 });
        }
        const arc = [tall ? 0.5 : 0.22, Math.PI * 2 - (tall ? 0.5 : 0.22)];
        B.set({ slot: spec.collarSlot ?? 0, ink: B.panel() }, chain(rig, ['Chest', 'Neck'], { blend: 0.03 }));
        B.loft(outer, { segs: 18, arc });
        B.set({ slot: 2, ink: B.panel() });
        B.loft(inner, { segs: 18, arc, inside: true });
        // rim joining the two skins
        B.set({ slot: 2, ink: B.panel() });
        B.loft([inner[4], outer[4]], { segs: 18, arc });
      } else if (spec.collar === 'crew') {
        B.set({ slot: 2, ink: B.panel() }, chain(rig, ['Chest', 'Neck'], { blend: 0.03 }));
        B.loft(
          [
            { c: [0, 1.14, neckZ], r: [0.09, 0.076, 0.078], n: 2.2 },
            { c: [0, 1.158, neckZ], r: [0.086, 0.074, 0.076], n: 2.2 },
            { c: [0, 1.166, neckZ], r: [0.074, 0.064, 0.066], n: 2.2 },
          ],
          { segs: 18 },
        );
      } else if (spec.collar === 'hood') {
        const w = chain(rig, ['Chest', 'Neck'], { blend: 0.03 });
        B.set({ slot: 0, ink: B.panel() }, w);
        // neck opening
        B.loft(
          [
            { c: [0, 1.132, neckZ], r: [0.098, 0.084, 0.09], n: 2.3 },
            { c: [0, 1.168, neckZ - 0.004], r: [0.1, 0.082, 0.098], n: 2.3 },
            { c: [0, 1.186, neckZ - 0.006], r: [0.092, 0.07, 0.094], n: 2.3 },
            { c: [0, 1.19, neckZ - 0.006], r: [0.08, 0.06, 0.084], n: 2.3 },
          ],
          { segs: 18, paint: (q) => (q.i === 2 ? { slot: 2 } : null) },
        );
        // the hood, lying folded on the back
        B.set({ slot: 0, ink: B.panel() });
        B.loft(
          [
            { c: [0, 1.03, neckZ - 0.1], r: [0.03, 0.012], n: 2.4 },
            { c: [0, 1.06, neckZ - 0.105], r: [0.085, 0.034], n: 2.4 },
            { c: [0, 1.11, neckZ - 0.1], r: [0.112, 0.05], n: 2.4 },
            { c: [0, 1.155, neckZ - 0.088], r: [0.108, 0.05], n: 2.4 },
            { c: [0, 1.185, neckZ - 0.07], r: [0.08, 0.036], n: 2.4 },
            { c: [0, 1.196, neckZ - 0.06], r: [0.04, 0.016], n: 2.4 },
          ],
          { segs: 14, capA: true, capB: true },
        );
      }
      if (spec.under) {
        // roll-neck
        B.set({ slot: 6, ink: B.panel() }, chain(rig, ['Chest', 'Neck', 'Head'], { blend: 0.03 }));
        B.loft(
          [
            { c: [0, 1.12, neckZ], r: [0.074, 0.064], n: 2.2 },
            { c: [0, 1.165, neckZ + 0.004], r: [0.064, 0.06], n: 2.2 },
            { c: [0, 1.205, neckZ + 0.01], r: [0.062, 0.06], n: 2.2 },
            { c: [0, 1.213, neckZ + 0.011], r: [0.055, 0.053], n: 2.2 },
          ],
          { segs: 14 },
        );
      }

      // sleeves and hands
      B.mirror((s) => {
        const S = s > 0 ? 'L' : 'R';
        const sh = rig.pos('Arm_UpperL');
        const el = rig.pos('Arm_LowerL');
        const wr = rig.pos('HandL');
        const line = [sh.clone().add(v3(-0.045, 0.012, 0)), sh, el, wr];
        const total = line[0].distanceTo(sh) + sh.distanceTo(el) + el.distanceTo(wr);
        const s0 = line[0].distanceTo(sh) / total; // fraction where the shoulder joint is
        const sE = (line[0].distanceTo(sh) + sh.distanceTo(el)) / total;
        const at = (u) => along(line, u); // u: 0 inside the torso, 1 at the wrist
        const arm = chain(rig, ['Chest', `Arm_Upper${S}`, `Arm_Lower${S}`], { blend: [0.045, 0.045], end: rig.pos(`Hand${S}`) });
        const k = (spec.fit || 1) * (spec.sleeveFit || 1);
        const long = spec.sleeves !== 'short';
        const pS = B.panel();
        // [where, radius, slot, panel offset]
        const rows = long
          ? [
              [0, 0.058, 1, 0], [s0 * 0.6, 0.066, 1, 0], [s0 + 0.04, 0.066, 1, 0], [lerp(s0, sE, 0.5), 0.062, 1, 0], [sE - 0.02, 0.058, 1, 0],
              [sE + 0.03, 0.058, 1, 1], [lerp(sE, 1, 0.5), 0.054, 1, 1], [0.935, 0.05, 1, 1], [0.94, 0.044, 2, 2], [0.985, 0.042, 2, 2], [0.996, 0.037, 3, 2],
            ]
          : [[0, 0.058, 1, 0], [s0 * 0.6, 0.068, 1, 0], [s0 + 0.05, 0.068, 1, 0], [lerp(s0, sE, 0.55), 0.068, 1, 0], [lerp(s0, sE, 0.6), 0.064, 2, 1], [lerp(s0, sE, 0.66), 0.064, 2, 1], [lerp(s0, sE, 0.67), 0.04, 3, 1]];
        const puff = (u) => (spec.quilt ? 1 + 0.07 * Math.abs(Math.sin(u * 16)) : 1);
        B.set({ slot: 1, ink: pS }, arm);
        B.loft(rows.map((r) => ({ c: at(r[0]), r: r[1] * (r[2] === 1 ? k * puff(r[0]) : lerp(1, k, 0.5)) })), {
          segs: 12,
          path: true,
          paint: (q) => {
            const r = rows[q.i];
            const out = { slot: r[2], ink: pS + r[3] };
            if (spec.quilt && r[2] === 1) out.ink = pS + 40 + q.i;
            if (spec.forearm && q.i >= 5 && r[2] === 1) Object.assign(out, { slot: spec.forearm === 'dark' ? 3 : 0, ink: pS + 3 });
            if (spec.sleevePanel && q.i >= 1 && q.i <= 3 && Math.abs(q.a) > 2.2) Object.assign(out, { slot: 0, ink: pS + 4 });
            if (spec.sleeveBand && q.i === 4) Object.assign(out, { slot: 2, ink: pS + 5 });
            return out;
          },
        });
        for (let i = 0; i < 12; i++) B.panel();
        if (!long) {
          // bare robot arm below a short sleeve
          B.set({ slot: 4, ink: B.panel() }, arm);
          B.loft([{ c: at(lerp(s0, sE, 0.5)), r: 0.036 }, { c: at(sE - 0.03), r: 0.034 }], { segs: 10, path: true });
          B.set({ slot: 5, ink: B.panel() });
          B.loft([{ c: at(sE - 0.035), r: 0.02 }, { c: at(sE - 0.02), r: 0.043 }, { c: at(sE + 0.02), r: 0.043 }, { c: at(sE + 0.035), r: 0.02 }], { segs: 10, path: true });
          B.set({ slot: 4, ink: B.panel() });
          B.loft([{ c: at(sE + 0.03), r: 0.034 }, { c: at(0.9), r: 0.04 }, { c: at(0.985), r: 0.039 }, { c: at(1.0), r: 0.037 }], { segs: 10, path: true });
        }
        if (spec.rivets) {
          const d = el.clone().sub(sh).normalize();
          const outward = v3(d.y, -d.x, 0).multiplyScalar(-1).normalize(); // away from the body
          for (const [u, r] of [[s0 + 0.085, 0.066], [sE + 0.01, 0.058]]) {
            const p = at(u).addScaledVector(outward, r * k - 0.004);
            B.set({ slot: 2, ink: B.panel() }, arm);
            B.prism(disc(0.026, 10), { at: p, u: [0, 0, 1], v: d, d: 0.012, d0: 0, bevel: 0.003 });
            B.set({ slot: 3, ink: B.panel() });
            B.prism(disc(0.011, 8), { at: p, u: [0, 0, 1], v: d, d: 0.016, d0: 0 });
          }
        }
        hand(B, rig, s, spec.hands || 'robot');
      });
      return B;
    },
  };
}
export const disc = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * Math.PI * 2), r * Math.sin((i / n) * Math.PI * 2)]);

// ---------- bottoms ----------
// Slots: 0 main, 1 pockets/panels, 2 belt/trim, 3 dark, 4 bare limb, 5 joint.
export function makeBottom(spec) {
  return {
    name: spec.name,
    slots: ['main', 'second', 'trim', 'dark', 'limb', 'detail'],
    ways: spec.ways,
    build(rig) {
      const B = new Build(rig);
      const hipL = rig.pos('Leg_UpperL');
      const kneeL = rig.pos('Leg_LowerL');
      const ankL = rig.pos('footL');
      const leg = (S) => chain(rig, ['Hip', `Leg_Upper${S}`, `Leg_Lower${S}`], { blend: [0.05, 0.05], end: rig.pos(`foot${S}`) });
      const both = sides(leg('L'), leg('R'), 0.035);
      const f = spec.fit || 1;
      // pelvis
      const pMain = B.panel();
      const pBand = B.panel();
      const pFly = B.panel();
      B.set({ slot: 0, ink: pMain }, both);
      B.loft(
        [
          { c: [0, 0.885, 0.002], r: [0.132, 0.086, 0.08], n: 2.5 },
          { c: [0, 0.862, 0.002], r: [0.14, 0.092, 0.084], n: 2.5 },
          { c: [0, 0.855, 0.002], r: [0.143 * lerp(1, f, 0.5), 0.094, 0.086], n: 2.5 },
          { c: [0, 0.81, 0], r: [0.15 * lerp(1, f, 0.6), 0.098, 0.094], n: 2.6 },
          { c: [0, 0.765, -0.002], r: [0.15 * lerp(1, f, 0.7), 0.094, 0.096], n: 2.8 },
          { c: [0, 0.73, -0.004], r: [0.1, 0.078, 0.082], n: 2.6 },
          { c: [0, 0.7, -0.004], r: [0.05, 0.045, 0.05], n: 2.4 },
        ],
        { segs: 20, capB: true, paint: (q) => (q.i < 2 ? { slot: spec.belt ? 2 : 0, ink: pBand } : q.i < 4 && Math.abs(q.a) < 0.16 ? { ink: pFly } : null) },
      );
      if (spec.belt) {
        // buckle and two hanging strap ends
        B.set({ slot: 3, ink: B.panel() }, rigid('Hip'));
        B.rbox([0, 0.872, 0.094], [0.05, 0.034, 0.014], { n: 4 });
        for (const [x, len] of [[0.05, 0.16], [-0.062, 0.1]]) {
          B.set({ slot: 2, ink: B.panel() }, both);
          B.loft([{ c: [x, 0.868, 0.098], r: [0.014, 0.004], n: 4 }, { c: [x * 1.1, 0.868 - len * 0.5, 0.108], r: [0.014, 0.004], n: 4 }, { c: [x * 1.16, 0.868 - len, 0.104], r: [0.014, 0.004], n: 4 }], { segs: 6, path: true, ref: [1, 0, 0], capB: true });
          B.set({ slot: 3, ink: B.panel() });
          B.rbox([x * 1.15, 0.868 - len * 0.93, 0.106], [0.022, 0.012, 0.012], { n: 4 });
        }
      }
      B.mirror((s) => {
        const S = s > 0 ? 'L' : 'R';
        B.set({ slot: 0, ink: B.panel() }, leg(S));
        const line = [hipL.clone().add(v3(0.012, 0.03, 0.004)), kneeL, ankL];
        const total = line[0].distanceTo(kneeL) + kneeL.distanceTo(ankL);
        const sK = line[0].distanceTo(kneeL) / total;
        const at = (u) => along(line, u);
        const short = spec.len === 'short';
        const T = spec.thigh || 0.088;
        const K = spec.knee || 0.076;
        const H = spec.hemR || 0.07;
        const pLeg = B.panel();
        const pKnee = B.panel();
        const pCuff = B.panel();
        const rows = short
          ? [[0.02, T * 0.96, 0], [0.1, T, 0], [sK * 0.5, lerp(T, K, 0.35), 0], [sK * 0.86, K * 1.04, 0], [sK * 0.98, K * 1.06, 0], [sK * 0.985, K * 1.0, 2], [sK * 1.0, K * 1.0, 2], [sK * 1.005, K * 0.6, 3]]
          : spec.cuffs
            ? [[0.02, T * 0.96, 0], [0.1, T, 0], [sK * 0.55, lerp(T, K, 0.5), 0], [sK, K, 0], [lerp(sK, 1, 0.5), lerp(K, H, 0.5), 0], [0.83, H * 1.06, 0], [0.86, H * 0.84, 2], [0.93, H * 0.8, 2], [0.935, H * 0.5, 3]]
            : [[0.02, T * 0.96, 0], [0.1, T, 0], [sK * 0.55, lerp(T, K, 0.5), 0], [sK - 0.03, K, 0], [sK + 0.05, K, 0], [lerp(sK, 1, 0.5), lerp(K, H, 0.6), 0], [0.9, H, 0], [0.945, H * 1.02, 0], [0.95, H * 0.6, 3]];
        B.loft(rows.map((r) => ({ c: at(r[0]), r: [r[1], r[1] * 1.04] })), {
          segs: 14,
          path: true,
          paint: (q) => {
            const r = rows[q.i];
            const out = { slot: r[2], ink: r[2] === 0 ? pLeg : pCuff };
            if (spec.kneePanel && !short && (q.i === 3) && Math.abs(q.a) < 1.1) Object.assign(out, { slot: 1, ink: pKnee });
            if (spec.thighPrint && q.i === 2 && Math.abs(q.a) < 0.8) out.print = { cell: spec.thighPrint, a: s > 0 ? [0.8, -0.8] : [-0.8, 0.8], i: [2, 3] }; // ring 2 is the upper one: the top of the print
            if (spec.sideStripe && Math.abs(Math.abs(q.a) - Math.PI / 2) < 0.24 && r[2] === 0) Object.assign(out, { slot: 2, ink: pKnee + 30 });
            return out;
          },
        });
        for (let i = 0; i < 4; i++) B.panel();
        if (spec.thighPrint) {
          // two stitched-on bars above the printed marks, in the trim colour
          const u = sK * 0.46;
          const p = at(u);
          const r = lerp(T, lerp(T, K, 0.5), (u - 0.1) / (sK * 0.55 - 0.1)) * 1.04;
          B.set({ slot: 2, ink: B.panel() });
          B.rbox([p.x + 0.006, p.y + 0.014, p.z + r - 0.003], [0.074, 0.016, 0.01], { n: 4 });
          B.set({ slot: 2, ink: B.panel() });
          B.rbox([p.x - 0.008, p.y - 0.012, p.z + r - 0.003], [0.046, 0.016, 0.01], { n: 4 });
          B.set({ slot: 0, ink: pLeg }, leg(S));
        }
        if (short) {
          // knee joint and bare shin
          B.set({ slot: 5, ink: B.panel() });
          B.loft([{ c: at(sK - 0.05), r: 0.03 }, { c: at(sK - 0.025), r: 0.054 }, { c: at(sK + 0.025), r: 0.054 }, { c: at(sK + 0.05), r: 0.03 }], { segs: 10, path: true });
          B.set({ slot: 4, ink: B.panel() });
          B.loft([{ c: at(sK + 0.03), r: 0.04 }, { c: at(lerp(sK, 1, 0.45)), r: [0.047, 0.052] }, { c: at(0.9), r: 0.04 }, { c: at(0.99), r: 0.036 }], { segs: 10, path: true });
        }
        if (spec.cargo) {
          // a bellows pocket with a flap on the outside of the thigh
          const u = sK * (short ? 0.56 : 0.6);
          const p = at(u);
          let k = 0;
          while (k < rows.length - 2 && rows[k + 1][0] < u) k++;
          const r = lerp(rows[k][1], rows[k + 1][1], (u - rows[k][0]) / (rows[k + 1][0] - rows[k][0]));
          B.set({ slot: 1, ink: B.panel() });
          B.rbox([p.x + r - 0.008, p.y, p.z + 0.004], [0.04, 0.125, 0.112], { n: 4, bevel: 0.008 });
          B.set({ slot: 1, ink: B.panel() });
          B.rbox([p.x + r - 0.004, p.y + 0.046, p.z + 0.004], [0.042, 0.04, 0.12], { n: 4, bevel: 0.006 });
          B.set({ slot: 3, ink: B.panel() });
          B.rbox([p.x + r + 0.018, p.y + 0.036, p.z + 0.004], [0.008, 0.014, 0.02], { n: 4 });
        }
        if (spec.backPocket) {
          B.set({ slot: 0, ink: B.panel() });
          B.rbox([0.07, 0.79, -0.098], [0.07, 0.07, 0.01], { n: 4 });
        }
      });
      return B;
    },
  };
}

// ---------- shoes ----------
// Slots: 0 upper, 1 second (toe cap, heel), 2 sole, 3 stripe/midsole,
// 4 laces, 5 sock.
export function makeShoe(spec) {
  return {
    name: spec.name,
    slots: ['upper', 'second', 'sole', 'stripe', 'lace', 'sock'],
    skin: spec.skin,
    ways: spec.ways,
    build(rig) {
      const B = new Build(rig);
      const A = rig.pos('footL');
      const x = A.x;
      B.mirror((s) => {
        const S = s > 0 ? 'L' : 'R';
        const foot = chain(rig, [`foot${S}`, `toe${S}`], { blend: 0.03, dirs: { 1: [0, 0, 1] } });
        const st = spec.sole || 0.034; // sole thickness
        const w = spec.width || 0.056;
        // a shorter foot: lengths in front of the ankle line and behind it, as shares of the usual
        const kz = (z) => z * (z >= 0 ? spec.toe || 1 : spec.heel || 1);
        const slim = spec.slim || 1; // a lower, closer upper over the foot (collarSlim: the same for the ankle)
        // sole: a foot-shaped outline pushed up from the ground
        const outline = [];
        const N = 22;
        for (let k = 0; k < N; k++) {
          const a = (k / N) * Math.PI * 2;
          const cz = Math.cos(a);
          const z = cz >= 0 ? cz * (spec.pointed ? 0.186 : 0.172) : cz * 0.128;
          const wide = w * (1.06 + 0.1 * smooth(-0.2, 0.6, cz)) * (spec.chunky ? 1.08 : 1) * (spec.pointed ? 1 - 0.5 * smooth(0.55, 1, cz) : 1);
          outline.push([kz(z), Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.65) * wide]);
        }
        B.set({ slot: 2, ink: B.panel() }, foot);
        B.prism(outline, { at: [x, 0, 0.004], u: [0, 0, 1], v: [1, 0, 0], d: st * 0.55, d0: 0, bevel: 0.004 });
        B.set({ slot: 3, ink: B.panel() });
        B.prism(outline.map((p) => [p[0] * 0.985, p[1] * 0.97]), { at: [x, st * 0.5, 0.004], u: [0, 0, 1], v: [1, 0, 0], d: st * 0.55, d0: 0 });
        if (spec.tread) {
          B.set({ slot: 2, ink: B.panel() });
          for (const z of [-0.09, -0.03, 0.05, 0.11]) B.rbox([x, 0.006, z], [w * 2.25, 0.014, 0.03], { n: 4 });
        }
        // upper: rings standing across the foot, from heel to toe
        const pU = B.panel();
        const hi = spec.height === 'low' ? 0.0 : spec.height === 'boot' ? 0.012 : 0.006;
        const U = [
          [-0.122, w * 0.62, 0.05], [-0.112, w * 0.86, 0.088 + hi], [-0.07, w * 0.96, 0.1 + hi], [-0.02, w * 1.0, 0.094 + hi], [0.03, w * 1.04, 0.07],
          [0.08, w * 1.08, 0.05 + (spec.toeBox || 0)], [0.125, w * 1.02, 0.04 + (spec.toeBox || 0)], [0.155, w * 0.82, 0.03 + (spec.toeBox || 0) * 0.8], [0.168, w * 0.5, 0.016],
        ];
        if (spec.pointed) U.splice(6, 3, [0.125, w * 0.94, 0.038], [0.153, w * 0.66, 0.03], [0.172, w * 0.38, 0.022], [0.183, w * 0.16, 0.012]);
        B.set({ slot: 0, ink: pU }, foot);
        B.loft(
          U.map(([z, half, up]) => ({ c: [x, st + 0.012, kz(z)], r: [half, up * slim, 0.014], n: 2.6 })),
          {
            segs: 14,
            axis: [0, 0, 1],
            ref: [0, 1, 0],
            capA: { slot: 1 },
            capB: { slot: 1 },
            paint: (q) => {
              if (q.i >= 6 && spec.toeCap !== false) return { slot: 1, ink: pU + 1 };
              if (q.i === 0) return { slot: 1, ink: pU + 2 };
              if (spec.stripe && q.i >= 2 && q.i <= 4 && Math.abs(Math.abs(q.a) - 1.25) < 0.35) return { slot: 3, ink: pU + 3 + q.i };
              if (spec.band && q.i === 3) return { slot: 3, ink: pU + 9 };
              return null;
            },
          },
        );
        for (let i = 0; i < 10; i++) B.panel();
        // collar round the ankle, and the sock or cuff inside it
        const top = spec.top || (spec.height === 'low' ? 0.165 : spec.height === 'boot' ? 0.29 : 0.235);
        const fold = spec.fold ? 1.14 : 1; // a soft top turned over
        const cz = A.z + 0.004;
        const pC = B.panel();
        B.set({ slot: 0, ink: pC }, rigid(`foot${S}`));
        const cs = spec.collarSlim || 1;
        const col = [
          { c: [x, st + 0.04, cz + 0.012 * cs], r: [w * 0.9, 0.07 * cs, 0.058 * cs], n: 2.4 },
          { c: [x, 0.13, cz + 0.004], r: [w * 0.9, 0.062 * cs, 0.054 * cs], n: 2.4 },
          { c: [x, top - 0.03, cz], r: [w * 0.94, 0.06 * cs, 0.056 * cs], n: 2.4 },
          { c: [x, top - 0.012, cz], r: [w * 1.0 * fold, 0.064 * fold * cs, 0.06 * fold * cs], n: 2.4 },
          { c: [x, top, cz], r: [w * 0.96 * fold, 0.06 * fold * cs, 0.057 * fold * cs], n: 2.4 },
          { c: [x, top + 0.002, cz], r: [w * 0.8, 0.05 * cs, 0.046 * cs], n: 2.4 },
        ];
        B.loft(col, { segs: 14, paint: (q) => (q.i >= 2 ? { slot: spec.collarSlot ?? 1, ink: pC + 1 } : spec.height === 'boot' && q.i === 1 && Math.abs(q.a) > 2.3 ? { slot: 3, ink: pC + 2 } : null) });
        B.panel();
        B.panel();
        B.set({ slot: 5, ink: B.panel() });
        if (spec.sock !== false) B.loft(
          [
            { c: [x, top - 0.01, cz], r: [w * 0.8, 0.048, 0.046], n: 2.2 },
            { c: [x, top + 0.05, cz - 0.004], r: [w * 0.78, 0.046, 0.046], n: 2.2 },
            { c: [x, top + 0.075, cz - 0.006], r: [w * 0.76, 0.045, 0.045], n: 2.2 },
          ],
          { segs: 12, capB: { slot: 3 } },
        );
        // tongue and laces, or a strap
        if (spec.laces !== false) {
          B.set({ slot: 1, ink: B.panel() }, rigid(`foot${S}`));
          B.loft(
            [
              { c: [x, st + 0.07, 0.03], r: [w * 0.52, 0.012], n: 3 },
              { c: [x, 0.15, -0.002], r: [w * 0.56, 0.013], n: 3 },
              { c: [x, top + 0.012, -0.012], r: [w * 0.5, 0.012], n: 3 },
            ],
            { segs: 8, path: true, ref: [0, 0, 1], capB: true },
          );
          const rowsN = spec.height === 'low' ? 3 : spec.height === 'boot' ? 5 : 4;
          for (let k = 0; k < rowsN; k++) {
            const t = k / (rowsN - 1);
            const y = lerp(st + 0.07, top - 0.035, t);
            const z = lerp(0.045, 0.004, t);
            B.set({ slot: 4, ink: B.panel() });
            B.with(new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationX(-0.75 + t * 0.45)), () => {
              B.rbox([0, 0.012, 0], [w * 1.2, 0.008, 0.012], { n: 3, segs: 8 });
            });
          }
        }
        if (spec.strap) {
          B.set({ slot: 3, ink: B.panel() }, rigid(`foot${S}`));
          const sy = spec.strapY || 0.165;
          B.loft([{ c: [x, sy, cz], r: [w * 1.02, 0.068 * cs, 0.062 * cs], n: 2.4 }, { c: [x, sy + 0.03, cz], r: [w * 1.02, 0.066 * cs, 0.061 * cs], n: 2.4 }], { segs: 14 });
          B.set({ slot: 4, ink: B.panel() });
          B.rbox([x + w * 0.9, sy + 0.015, cz + 0.02 * cs], [0.012, 0.026, 0.03], { n: 4 });
        }
        if (spec.heelTab) {
          B.set({ slot: 3, ink: B.panel() }, rigid(`foot${S}`));
          B.rbox([x, top + 0.004, cz - 0.062], [0.022, 0.04, 0.008], { n: 4 });
        }
      });
      return B;
    },
  };
}
export { mixed };
