// Heads and masks. Own shapes. Each is a rigid helmet on the Head joint
// with a neck that reaches down into the collar, and a screen for the eyes.
// Slots: 0 shell, 1 second, 2 accent, 3 dark, 4 screen, 5 metal, 6 neck.
import * as THREE from 'three';
import { Build, chain, rigid, lerp } from './kit.js?v=12';
import { disc, cell } from './body.js?v=12';

const SLOTS = ['shell', 'second', 'accent', 'dark', 'screen', 'metal', 'neck'];
const ZC = -0.01; // helmet centre line, a little behind the neck

// The neck: follows chest, neck and head so nothing opens when the head turns.
function neck(B, rig, r = 0.052, seat = true) {
  B.set({ slot: 6, ink: B.panel() }, chain(rig, ['Chest', 'Neck', 'Head'], { blend: 0.03 }));
  B.loft(
    [
      { c: [0, 1.1, -0.036], r: r * 1.05 },
      { c: [0, 1.15, -0.04], r },
      { c: [0, 1.2, -0.032], r },
      { c: [0, 1.25, -0.024], r: r * 0.96 },
    ],
    { segs: 12 },
  );
  if (!seat) return;
  // a seat ring under the helmet, so it reads as sitting on the collar
  B.set({ slot: 3, ink: B.panel() }, rigid('Head'));
  B.loft(
    [
      { c: [0, 1.196, -0.03], r: [0.062, 0.06] },
      { c: [0, 1.204, -0.03], r: [0.08, 0.078] },
      { c: [0, 1.222, -0.028], r: [0.082, 0.08] },
      { c: [0, 1.23, -0.028], r: [0.066, 0.064] },
    ],
    { segs: 14 },
  );
}
// rows: [y, half width, front, back, roundness]
const shellRings = (rows, zc = ZC) => rows.map((r) => ({ c: [0, r[0], zc], r: [r[1], r[2], r[3]], n: r[4] || 2.4, y: r[0] }));
const face = (cy) => ({ o: [0, cy, 0], x: [1, 0, 0], y: [0, 1, 0] });
const HELMET = [
  [1.208, 0.07, 0.082, 0.07], [1.236, 0.1, 0.112, 0.096], [1.272, 0.122, 0.13, 0.12], [1.305, 0.136, 0.14, 0.136], [1.34, 0.145, 0.146, 0.148], [1.375, 0.148, 0.146, 0.152],
  [1.41, 0.145, 0.142, 0.15], [1.445, 0.134, 0.13, 0.14], [1.475, 0.114, 0.11, 0.12], [1.498, 0.084, 0.08, 0.09], [1.512, 0.046, 0.044, 0.05],
];
function earPods(B, x, y, z, r, slot = 5) {
  B.mirror(() => {
    B.set({ slot, ink: B.panel() });
    B.loft([{ c: [x - 0.01, y, z], r }, { c: [x + 0.014, y, z], r }, { c: [x + 0.022, y, z], r: r * 0.7 }], { segs: 12, axis: [1, 0, 0], ref: [0, 1, 0], capB: { slot: 3 } });
  });
}

function head(name, ways, eyes, make, extra = {}) {
  return {
    name,
    slots: SLOTS,
    ways,
    eyes,
    ...extra,
    build(rig) {
      const B = new Build(rig);
      neck(B, rig, extra.neckR, !extra.human);
      B.set({ slot: 0, ink: B.panel() }, rigid('Head'));
      make(B, rig);
      return B;
    },
  };
}

// ---------- Pilot: capped flight helmet with a smooth face plate ----------
const pilot = head(
  'Pilot helmet',
  {
    'White orange': ['#f3f1ec', '#d9d6cf', '#f26a1b', '#2b2d33', '#2f8fd6', '#8b9098', '#23252b'],
    'Black lime': ['#2a2c33', '#3a3d46', '#b7e23a', '#15161a', '#38d6c0', '#8b9098', '#15161a'],
    'Sand blue': ['#e8dcc0', '#cdbf9f', '#2b62c9', '#2b2d33', '#f2a51b', '#8b9098', '#23252b'],
  },
  { y: 1.3, spacing: 0.085, size: 0.016, style: 'off', colour: '#bfe9ff' },
  (B) => {
    const rings = shellRings(HELMET);
    const pS = B.base.ink;
    const pJaw = B.panel();
    const pPlate = B.panel();
    B.loft(rings, {
      segs: 24,
      capB: true,
      paint: (q) => {
        const y = (rings[q.i].y + rings[q.i + 1].y) / 2;
        const a = Math.abs(q.a);
        if (y < 1.38 && y > 1.25 && a < 0.8) return { slot: 4, ink: pPlate, scr: 1, face: face(1.3) };
        if (y < 1.29) return { slot: 5, ink: pJaw };
        if (y < 1.34 && a < 1.35) return { slot: 5, ink: pJaw };
        if (a > 2.75 && y < 1.44) return { slot: 1, ink: pS + 3 };
        return null;
      },
    });
    B.panel();
    // chin guard
    B.set({ slot: 5, ink: B.panel() });
    B.loft([{ c: [0, 1.214, 0.085], r: [0.05, 0.03], n: 3 }, { c: [0, 1.244, 0.1], r: [0.066, 0.036], n: 3 }, { c: [0, 1.268, 0.108], r: [0.05, 0.03], n: 3 }], { segs: 10, capA: true, capB: true });
    // brim: a cap peak over the face plate
    B.set({ slot: 0, ink: B.panel() });
    const brim = [];
    for (let k = 0; k <= 12; k++) {
      const a = lerp(-1.25, 1.25, k / 12);
      brim.push([Math.sin(a) * 0.15, Math.cos(a) * 0.185 - 0.03]);
    }
    brim.push([0.128, -0.06], [-0.128, -0.06]);
    B.with(new THREE.Matrix4().makeTranslation(0, 1.392, 0.1).multiply(new THREE.Matrix4().makeRotationX(0.3)), () => {
      B.prism(brim, { at: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], d: 0.016, bevel: 0.004, side: { slot: 1 } });
    });
    // goggle band across the top, with pods at the sides
    B.set({ slot: 3, ink: B.panel() });
    B.loft(
      rings.slice(6, 9).map((r) => ({ c: [0, r.y + 0.004, ZC], r: [r.r[0] + 0.012, r.r[1] + 0.012], n: 2.4 })),
      { segs: 14, arc: [-1.15, 1.15], paint: (q) => (q.j >= 4 && q.j < 10 && q.i === 0 ? { slot: 4, ink: B.base.ink + 1 } : null) },
    );
    B.panel();
    B.mirror(() => {
      B.set({ slot: 2, ink: B.panel() });
      B.with(new THREE.Matrix4().makeTranslation(0.128, 1.452, 0.056).multiply(new THREE.Matrix4().makeRotationY(1.0)), () => {
        B.rbox([0, 0, 0], [0.05, 0.036, 0.03], { n: 4 });
      });
    });
    // ear unit and antenna on the left
    B.set({ slot: 5, ink: B.panel() });
    B.loft([{ c: [0.138, 1.33, -0.02], r: 0.044 }, { c: [0.162, 1.33, -0.02], r: 0.044 }, { c: [0.17, 1.33, -0.02], r: 0.03 }], { segs: 12, axis: [1, 0, 0], ref: [0, 1, 0], capB: { slot: 2 } });
    B.set({ slot: 5, ink: B.panel() });
    B.loft([{ c: [-0.138, 1.33, -0.02], r: 0.036 }, { c: [-0.156, 1.33, -0.02], r: 0.036 }, { c: [-0.162, 1.33, -0.02], r: 0.024 }], { segs: 12, axis: [-1, 0, 0], ref: [0, 1, 0], capB: { slot: 3 } });
    B.set({ slot: 3, ink: B.panel() });
    B.loft([{ c: [0.165, 1.35, -0.04], r: 0.007 }, { c: [0.168, 1.5, -0.06], r: 0.005 }, { c: [0.168, 1.6, -0.075], r: 0.004 }], { segs: 6, path: true, capB: true });
    B.set({ slot: 2, ink: B.panel() });
    B.loft([{ c: [0.168, 1.5, -0.06], r: 0.009 }, { c: [0.168, 1.53, -0.064], r: 0.009 }], { segs: 6, path: true, capA: true, capB: true });
  },
);

// ---------- Cat ears: round helmet, wrap screen, two ears ----------
const cat = head(
  'Cat ears',
  {
    'Cream black': ['#f1ead8', '#23252b', '#35b8a6', '#23252b', '#101216', '#8b9098', '#3a3d46'],
    'Pink white': ['#ff8fb4', '#f6f2f4', '#ffd23f', '#3a2733', '#1a1016', '#8b9098', '#3a2733'],
    'Blue orange': ['#2f62d6', '#e9eef7', '#ff8a2a', '#182544', '#0c1220', '#8b9098', '#182544'],
  },
  { y: 1.35, spacing: 0.104, size: 0.026, style: 'bar', colour: '#9dff9a' },
  (B) => {
    const rings = shellRings(HELMET.map((r) => [r[0], r[1] * 1.02, r[2], r[3], 2.3]));
    const pS = B.base.ink;
    const pLow = B.panel();
    const pScr = B.panel();
    B.loft(rings, {
      segs: 24,
      capB: true,
      paint: (q) => {
        const y = (rings[q.i].y + rings[q.i + 1].y) / 2;
        const a = Math.abs(q.a);
        if (y > 1.3 && y < 1.41 && a < 1.18) return { slot: 4, ink: pScr, scr: 1, face: face(1.35) };
        if (y > 1.27 && y < 1.445 && a < 1.45) return { slot: 3, ink: pScr + 1 };
        if (y < 1.3) return { slot: 1, ink: pLow };
        if (q.i >= 7 && a < 0.14) return { slot: 2, ink: pS + 5 };
        return null;
      },
    });
    B.panel();
    B.panel();
    // ears
    B.mirror(() => {
      B.with(new THREE.Matrix4().makeTranslation(0.088, 1.455, -0.01).multiply(new THREE.Matrix4().makeRotationZ(-0.32)), () => {
        B.set({ slot: 0, ink: B.panel() });
        B.prism([[-0.05, 0], [0.05, 0], [0.012, 0.125], [-0.008, 0.128]], { u: [1, 0, 0], v: [0, 1, 0], d: 0.05, bevel: 0.008 });
        B.set({ slot: 2, ink: B.panel() });
        B.prism([[-0.028, 0.014], [0.03, 0.014], [0.006, 0.094], [-0.004, 0.096]], { u: [1, 0, 0], v: [0, 1, 0], d: 0.012, d0: 0.02 });
      });
    });
    earPods(B, 0.146, 1.33, -0.012, 0.04);
  },
);

// ---------- Facet: angular mask with slit eyes and a jaw respirator ----------
const FACET = [
  [1.21, 0.05, 0.07, 0.06], [1.25, 0.092, 0.118, 0.09], [1.3, 0.12, 0.13, 0.118], [1.345, 0.142, 0.15, 0.14], [1.385, 0.146, 0.156, 0.15],
  [1.43, 0.13, 0.118, 0.146], [1.475, 0.098, 0.07, 0.126], [1.505, 0.05, 0.03, 0.08],
];
const facet = head(
  'Facet mask',
  {
    'Night pink': ['#3a1d6e', '#22123f', '#ff3fa0', '#15101f', '#0b0812', '#7d8496', '#15101f'],
    'Bone red': ['#e9e2d0', '#b9b09a', '#e23a2e', '#23252b', '#101216', '#7d8496', '#23252b'],
    'Steel cyan': ['#5d6b82', '#3a4558', '#2fe0e6', '#171c26', '#0b0f16', '#aab2c2', '#171c26'],
  },
  { y: 1.366, spacing: 0.108, size: 0.021, style: 'slit', colour: '#ff5fb0' },
  (B) => {
    const rings = shellRings(FACET, ZC);
    const pS = B.base.ink;
    const pBrow = B.panel();
    const pScr = B.panel();
    B.loft(rings, {
      segs: 10,
      flat: true,
      capB: true,
      paint: (q) => {
        const a = Math.abs(q.a);
        if (q.i === 3 && a < 1.3) return { slot: 4, ink: pScr, scr: 1, face: face(1.366) };
        if (q.i >= 4 && a < 1.3) return { slot: 1, ink: pBrow + q.i * 7 + (q.a > 0 ? 1 : 0) };
        if (q.i <= 1) return { slot: 3, ink: pS + 9 };
        return { ink: pS + 20 + q.j };
      },
    });
    for (let i = 0; i < 120; i++) B.panel();
    // brow ridge and cheek blades
    B.mirror(() => {
      B.set({ slot: 2, ink: B.panel() });
      B.prism([[0.0, 0], [0.13, 0.02], [0.15, 0.05], [0.02, 0.022]], { at: [0.012, 1.388, 0.132], u: [0.86, 0, -0.5], v: [0, 1, 0], d: 0.02, bevel: 0.004 });
      B.set({ slot: 2, ink: B.panel() });
      B.prism([[0, 0], [0.09, 0.02], [0.13, 0.12], [0.05, 0.06]], { at: [0.1, 1.44, -0.06], u: [0, 0.35, -1], v: [0, 1, 0.3], d: 0.016, bevel: 0.004 });
    });
    // respirator: jaw block, grille and two filter cans
    B.set({ slot: 5, ink: B.panel() });
    B.loft([{ c: [0, 1.214, 0.1], r: [0.05, 0.04], n: 4 }, { c: [0, 1.25, 0.116], r: [0.07, 0.05], n: 4 }, { c: [0, 1.292, 0.118], r: [0.06, 0.042], n: 4 }, { c: [0, 1.31, 0.11], r: [0.04, 0.03], n: 4 }], { segs: 10, capA: true, capB: true });
    B.set({ slot: 3, ink: B.panel() });
    for (const y of [1.236, 1.256, 1.276]) {
      B.rbox([0, y, 0.166], [0.07, 0.009, 0.012], { n: 4 });
      B.set({ ink: B.panel() });
    }
    B.mirror(() => {
      B.set({ slot: 5, ink: B.panel() });
      B.loft([{ c: [0.07, 1.244, 0.118], r: 0.022 }, { c: [0.094, 1.24, 0.124], r: 0.034 }, { c: [0.132, 1.236, 0.13], r: 0.034 }, { c: [0.14, 1.235, 0.131], r: 0.026 }], { segs: 10, path: true, ref: [0, 1, 0], capB: { slot: 2 } });
    });
  },
);

// ---------- Dome: glass ball on a metal collar, with an aerial ----------
const DOME = [];
for (let k = 0; k <= 10; k++) {
  const t = lerp(-1.02, Math.PI / 2 - 0.12, k / 10);
  DOME.push([1.372 + Math.sin(t) * 0.152, Math.cos(t) * 0.152, Math.cos(t) * 0.152, Math.cos(t) * 0.152, 2]);
}
const dome = head(
  'Dome',
  {
    'White teal': ['#eef1f4', '#cfd6de', '#22b8b0', '#23252b', '#0e1418', '#9aa3b5', '#3a3d46'],
    'Yellow black': ['#ffd23f', '#e0b020', '#23252b', '#23252b', '#14110a', '#9aa3b5', '#3a3d46'],
    'Mint coral': ['#b8f0d8', '#8fd6b8', '#ff6f61', '#23352f', '#0d1614', '#9aa3b5', '#23352f'],
  },
  { y: 1.365, spacing: 0.1, size: 0.024, style: 'dot', colour: '#a3f3ff' },
  (B) => {
    const rings = shellRings(DOME, ZC);
    const pScr = B.panel();
    B.loft(rings, {
      segs: 24,
      capB: true,
      paint: (q) => {
        const y = (rings[q.i].y + rings[q.i + 1].y) / 2;
        if (y > 1.285 && y < 1.45 && Math.abs(q.a) < 1.32) return { slot: 4, ink: pScr, scr: 1, face: face(1.365) };
        if (y > 1.265 && y < 1.47 && Math.abs(q.a) < 1.6) return { slot: 2, ink: pScr + 1 };
        return null;
      },
    });
    B.panel();
    B.set({ slot: 5, ink: B.panel() });
    B.loft([{ c: [0, 1.214, ZC - 0.006], r: 0.1 }, { c: [0, 1.224, ZC - 0.006], r: 0.124 }, { c: [0, 1.25, ZC - 0.004], r: 0.128 }, { c: [0, 1.262, ZC - 0.004], r: 0.112 }], { segs: 20 });
    earPods(B, 0.148, 1.36, ZC, 0.034, 2);
    B.set({ slot: 5, ink: B.panel() });
    B.loft([{ c: [-0.07, 1.49, -0.04], r: 0.008 }, { c: [-0.085, 1.6, -0.055], r: 0.005 }], { segs: 6, path: true });
    B.set({ slot: 2, ink: B.panel() });
    B.loft([{ c: [-0.085, 1.592, -0.054], r: 0.006 }, { c: [-0.086, 1.604, -0.055], r: 0.016 }, { c: [-0.088, 1.622, -0.057], r: 0.016 }, { c: [-0.089, 1.634, -0.058], r: 0.006 }], { segs: 8, path: true, capA: true, capB: true });
  },
);

// ---------- Block: a boxy monitor head with a carry handle ----------
const block = head(
  'Block',
  {
    'Yellow': ['#f2c230', '#c99a18', '#f26a1b', '#23252b', '#14161a', '#8b9098', '#3a3d46'],
    'Red': ['#d9413a', '#a82c28', '#f4f1ea', '#23252b', '#14161a', '#8b9098', '#3a3d46'],
    'Grey green': ['#aeb6bd', '#858e96', '#4fd66b', '#23252b', '#0e1a10', '#5d646c', '#3a3d46'],
  },
  { y: 1.36, spacing: 0.094, size: 0.028, style: 'square', colour: '#fff2a3' },
  (B) => {
    const rows = [[1.222, 0.09, 0.07, 0.07, 5], [1.24, 0.156, 0.118, 0.112, 6], [1.3, 0.16, 0.122, 0.116, 7], [1.42, 0.16, 0.122, 0.116, 7], [1.48, 0.156, 0.118, 0.112, 6], [1.496, 0.13, 0.096, 0.09, 5]];
    const rings = shellRings(rows, ZC);
    const pScr = B.panel();
    B.loft(rings, {
      segs: 24,
      capB: true,
      paint: (q) => {
        const a = Math.abs(q.a);
        if (q.i === 2 && a < 0.66) return { slot: 4, ink: pScr, scr: 1, face: face(1.36) };
        if ((q.i === 1 || q.i === 3) && a < 0.8) return { slot: 3, ink: pScr + 1 };
        if (q.i === 2 && a < 0.8) return { slot: 3, ink: pScr + 1 };
        if (q.i === 0 || q.i === 4) return { slot: 1, ink: pScr + 2 + q.i };
        return null;
      },
    });
    for (let i = 0; i < 8; i++) B.panel();
    // handle
    B.set({ slot: 2, ink: B.panel() });
    const arc = [];
    for (let k = 0; k <= 8; k++) {
      const t = lerp(-1.25, 1.25, k / 8);
      arc.push({ c: [Math.sin(t) * 0.085, 1.49 + Math.cos(t) * 0.07, ZC], r: [0.012, 0.016], n: 3 });
    }
    B.loft(arc, { segs: 8, path: true, ref: [0, 0, 1] });
    // dials on the right side, speaker slots on the left
    B.set({ slot: 5, ink: B.panel() });
    B.loft([{ c: [-0.158, 1.4, ZC + 0.03], r: 0.024 }, { c: [-0.178, 1.4, ZC + 0.03], r: 0.024 }], { segs: 10, axis: [-1, 0, 0], ref: [0, 1, 0], capB: { slot: 3 } });
    B.set({ slot: 5, ink: B.panel() });
    B.loft([{ c: [-0.158, 1.33, ZC + 0.03], r: 0.016 }, { c: [-0.174, 1.33, ZC + 0.03], r: 0.016 }], { segs: 10, axis: [-1, 0, 0], ref: [0, 1, 0], capB: { slot: 2 } });
    B.set({ slot: 3, ink: B.panel() });
    for (const y of [1.33, 1.36, 1.39]) {
      B.rbox([0.162, y, ZC + 0.01], [0.008, 0.012, 0.09], { n: 4 });
      B.set({ ink: B.panel() });
    }
  },
);

// ---------- Fin: tall narrow helmet with a crest and a T-shaped screen ----------
const fin = head(
  'Fin',
  {
    'Blue white': ['#2f62d6', '#e9eef7', '#f4f1ea', '#141c33', '#0c1220', '#9aa3b5', '#141c33'],
    'Green black': ['#3fae5a', '#23252b', '#f2c230', '#142016', '#0b120c', '#9aa3b5', '#142016'],
    'Orange grey': ['#f26a1b', '#8b9098', '#f4f1ea', '#23252b', '#14161a', '#c8ced6', '#23252b'],
  },
  { y: 1.362, spacing: 0.09, size: 0.021, style: 'tall', colour: '#ffffff' },
  (B) => {
    const rows = HELMET.map((r) => [r[0] * 1.012 - 0.014, r[1] * 0.9, r[2] * 1.02, r[3] * 1.04, 2.6]);
    const rings = shellRings(rows, ZC);
    const pScr = B.panel();
    B.loft(rings, {
      segs: 24,
      capB: true,
      paint: (q) => {
        const y = (rings[q.i].y + rings[q.i + 1].y) / 2;
        const a = Math.abs(q.a);
        if (y > 1.325 && y < 1.4 && a < 1.05) return { slot: 4, ink: pScr, scr: 1, face: face(1.362) };
        if (y > 1.25 && y <= 1.325 && a < 0.27) return { slot: 4, ink: pScr, scr: 1, face: face(1.362) };
        if (y < 1.325 && a < 1.3) return { slot: 1, ink: pScr + 1 + (q.a > 0 ? 1 : 0) };
        return null;
      },
    });
    B.panel();
    B.panel();
    // crest
    B.set({ slot: 2, ink: B.panel() });
    B.prism([[0.1, 0.0], [0.07, 0.07], [-0.02, 0.11], [-0.16, 0.06], [-0.19, -0.05], [-0.1, -0.02]], { at: [0, 1.488, ZC], u: [0, 0, 1], v: [0, 1, 0], d: 0.026, bevel: 0.006 });
    earPods(B, 0.132, 1.33, ZC, 0.03, 5);
  },
);

// ---------- Hair: an anime-style human head, to show the rig takes people ----------
const HUMAN = [
  [1.208, 0.026, 0.05, 0.03], [1.23, 0.066, 0.088, 0.066], [1.262, 0.094, 0.108, 0.096], [1.3, 0.108, 0.116, 0.114], [1.34, 0.115, 0.118, 0.124],
  [1.38, 0.117, 0.117, 0.127], [1.42, 0.113, 0.112, 0.124], [1.455, 0.1, 0.098, 0.11], [1.485, 0.074, 0.072, 0.084], [1.503, 0.04, 0.04, 0.046],
];
// Where the skull's skin is at height y and angle a (0 = front), d metres out.
function skull(y, a, d = 0) {
  const rows = HUMAN;
  const yy = Math.min(rows[rows.length - 1][0], Math.max(rows[0][0], y));
  let k = 0;
  while (k < rows.length - 2 && rows[k + 1][0] < yy) k++;
  const t = (yy - rows[k][0]) / (rows[k + 1][0] - rows[k][0]);
  const m = (i) => lerp(rows[k][i], rows[k + 1][i], t) + d;
  const sp = (x) => Math.sign(x) * Math.pow(Math.abs(x), 2 / 2.25);
  const cz = Math.cos(a);
  return new THREE.Vector3(m(1) * sp(Math.sin(a)), y, ZC + (cz >= 0 ? m(2) : m(3)) * sp(cz));
}
// One lock of hair: a flat, curved strip that swells and then tapers to a
// soft point. pts: three points it bends through. w: its width.
const LOCK = [0.55, 0.92, 1, 0.84, 0.52, 0.14];
function lock(B, pts, w, thick = 0.3) {
  const [p0, p1, p2] = pts;
  const mid = new THREE.Vector3(0, 1.36, ZC);
  const rings = LOCK.map((k, i) => {
    const t = i / (LOCK.length - 1);
    const c = p0.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(p1, 2 * t * (1 - t)).addScaledVector(p2, t * t);
    const out = c.clone().sub(mid);
    if (out.lengthSq() < 1e-8) out.set(0, 1, 0);
    return { c, r: [w * 0.5 * k, Math.max(0.004, w * thick * 0.5 * k)], f: out.normalize(), n: 2.4 };
  });
  B.set({ slot: 1, ink: B.panel() });
  B.loft(rings, { segs: 6, path: true, capA: true, capB: true });
}
const hair = head(
  'Hair (human)',
  {
    'Black hair': ['#f0c8a8', '#2a2633', '#e2483b', '#23202a', '#f0c8a8', '#3a3550', '#f0c8a8'],
    'Silver hair': ['#f3d2b8', '#c9d0e0', '#3a6fe0', '#23202a', '#f3d2b8', '#9aa4c2', '#f3d2b8'],
    'Red hair': ['#c98f6a', '#b3261e', '#f2c230', '#23202a', '#c98f6a', '#7a1712', '#c98f6a'],
  },
  null,
  (B) => {
    const rings = shellRings(HUMAN.map((r) => [...r, 2.25]), ZC);
    const pFace = B.panel();
    // the face is drawn by the look's shader on these quads (screen kind 2),
    // measured from the middle of the eye line
    B.loft(rings, { segs: 24, capB: true, paint: (q) => (Math.abs(q.a) < 1.05 && q.i >= 1 && q.i <= 6 ? { ink: pFace, scr: 2, face: face(1.324) } : null) });
    // ears
    B.mirror(() => {
      B.set({ slot: 0, ink: B.panel() });
      B.loft([{ c: [0.112, 1.31, -0.02], r: [0.012, 0.014] }, { c: [0.126, 1.34, -0.026], r: [0.012, 0.022] }, { c: [0.122, 1.37, -0.03], r: [0.008, 0.014] }], { segs: 6, path: true, ref: [0, 0, 1], capA: true, capB: true });
    });
    // hair: a close cap over the top and back, then layers of locks over it
    B.set({ slot: 1, ink: B.panel() });
    const cap = rings.slice(3).map((r) => ({ c: [0, r.y + 0.006, ZC - 0.004], r: [r.r[0] + 0.012, r.r[1] + 0.01, r.r[2] + 0.016], n: 2.25, y: r.y }));
    B.loft(cap, { segs: 24, capB: true, paint: (q) => (cap[q.i].y < 1.41 && Math.abs(q.a) < 1.5 ? { skip: true } : null) });
    // under layer: long locks down the back and sides to the nape
    for (let k = 0; k < 9; k++) {
      const a = lerp(1.75, Math.PI * 2 - 1.75, k / 8);
      const side = Math.abs(Math.cos(a)); // 0 at the sides... 1 at the very back
      const low = lerp(1.275, 1.225, side);
      lock(B, [skull(1.45, a, 0.012), skull(1.345, a + 0.05, 0.03), skull(low, a - 0.04, 0.03)], 0.062);
    }
    // crown layer: locks falling from the whorl, each ending over the layer below
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * Math.PI * 2 + 0.28;
      const front = Math.cos(a) > 0.3;
      const tip = front ? 1.435 : 1.385 + 0.012 * (k % 2);
      lock(B, [skull(1.5, a, 0.004), skull(1.47, a + 0.16, 0.026), skull(tip, a + 0.34, 0.022)], 0.07, 0.34);
    }
    // fringe: five locks swept a little to one side, stopping above the brows
    for (let k = 0; k < 5; k++) {
      const a = (k - 2) * 0.36;
      const tip = [1.384, 1.372, 1.39, 1.374, 1.386][k];
      lock(B, [skull(1.478, a, 0.014), skull(1.44, a + 0.05, 0.032), skull(tip, a + 0.13, 0.014)], 0.062, 0.3);
    }
    // side locks in front of the ears
    for (const sx of [-1, 1]) lock(B, [skull(1.435, sx * 1.22, 0.012), skull(1.35, sx * 1.14, 0.024), skull(1.268, sx * 1.2, 0.008)], 0.04, 0.34);
    // one loose lock standing up from the crown
    lock(B, [new THREE.Vector3(0.01, 1.5, -0.02), new THREE.Vector3(0.03, 1.565, -0.03), new THREE.Vector3(0.075, 1.548, 0.0)], 0.03, 0.4);
  },
  { neckR: 0.044, human: true, skin: [0, 6] },
);

// ---------- Spiky hair: a stern youth, hair in big swept tufts, a low tail tied at the nape ----------
// One tuft: a thick, flat-sided clump with a broad root sunk into the
// hair mass, bending outwards on its way to a point. w: its width at the
// root. flat: its thickness as a share of that. bend: how far the middle
// bows out from the straight line. face: the way its broad side looks
// (default: away from the middle of the head).
const TUFT = [0.82, 1, 0.96, 0.8, 0.56, 0.3, 0.05];
const SHARP = [0.74, 1, 0.9, 0.7, 0.46, 0.23, 0.04]; // a more pointed one
function tuft(B, base, tip, w, o = {}) {
  const mid = new THREE.Vector3(0, 1.37, ZC);
  const out = o.face ? o.face.clone().normalize() : base.clone().lerp(tip, 0.4).sub(mid).normalize();
  const ctrl = base.clone().lerp(tip, 0.5).addScaledVector(o.bow || out, o.bend === undefined ? 0.03 : o.bend);
  const flat = o.flat || 0.56;
  const shape = o.sharp ? SHARP : TUFT;
  const rings = shape.map((k, i) => {
    const t = i / (shape.length - 1);
    const c = base.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(ctrl, 2 * t * (1 - t)).addScaledVector(tip, t * t);
    return { c, r: [w * 0.5 * k, Math.max(0.004, w * 0.5 * flat * k)], f: out, n: 3 };
  });
  B.set({ slot: o.slot === undefined ? 1 : o.slot, ink: B.panel() });
  B.loft(rings, { segs: 8, path: true, capA: true, capB: true });
}
// The swordsman's hair. Angles: 0 front, + to the rider's left, pi behind.
export const SPIKES = [
  // back: the big mass, long points going back and up
  [1.405, Math.PI + 0.22, 0.23, 0.125, 1, 0.34, -0.05],
  [1.455, Math.PI - 0.55, 0.19, 0.115, 1, 0.55, 0.12],
  [1.445, -(Math.PI - 0.7), 0.22, 0.115, 1, 0.36, -0.25],
  [1.365, Math.PI + 0.5, 0.15, 0.1, 1, 0.0, -0.2],
  [1.38, Math.PI - 0.95, 0.11, 0.095, 0.9, 0.12, 0.6],
  [1.425, Math.PI - 0.1, 0.16, 0.11, 1, 0.75, 0.0],
  // sides: lying back along the head, the right one long, the left one short
  [1.41, -1.8, 0.17, 0.095, 0.5, 0.2, -1.0],
  [1.432, 2.0, 0.115, 0.09, 0.45, 0.38, 0.95],
  [1.385, -2.25, 0.14, 0.09, 0.8, -0.05, -0.6],
  // upper: swept back from the temples
  [1.47, -1.15, 0.13, 0.085, 0.25, 0.55, -1.0],
  [1.476, 1.4, 0.095, 0.08, 0.25, 0.5, 1.0],
  [1.48, -2.3, 0.2, 0.105, 0.7, 0.9, -0.1],
  [1.484, 2.55, 0.14, 0.1, 0.75, 0.75, 0.25],
  // crown: over the top and back
  [1.495, -0.4, 0.12, 0.09, 0.1, 0.7, -1.0],
  [1.496, Math.PI + 0.6, 0.19, 0.11, 0.65, 1.0, 0],
  [1.497, 1.0, 0.1, 0.085, 0.15, 0.8, 0.8],
  [1.5, 0.1, 0.085, 0.08, 0.3, 1.0, -0.3],
];
// [root angle, tip angle, tip height, width]
export const FRINGE = [
  [-0.86, -0.98, 1.414, 0.07],
  [-0.5, -0.56, 1.392, 0.094],
  [-0.14, -0.1, 1.372, 0.074],
  [0.2, 0.12, 1.4, 0.09],
  [0.56, 0.5, 1.388, 0.07],
  [0.9, 0.96, 1.42, 0.062],
];
export const TAIL = { y: 1.262, a: Math.PI - 0.42, way: [0.86, -0.06, -0.5], len: 0.132 };
const spiky = head(
  'Spiky hair (human)',
  {
    Charcoal: ['#f0c8a8', '#4d4b50', '#8a2f33', '#23202a', '#f0c8a8', '#3a3550', '#f0c8a8'],
    Brown: ['#e8b98f', '#6a4630', '#e9d7b0', '#23202a', '#e8b98f', '#3a3550', '#e8b98f'],
    White: ['#c98f6a', '#e3e6ee', '#3b4f66', '#23202a', '#c98f6a', '#9aa4c2', '#c98f6a'],
  },
  null,
  (B) => {
    const rings = shellRings(HUMAN.map((r) => [...r, 2.25]), ZC);
    const pFace = B.panel();
    // the stern face is drawn by the look's shader on these quads (screen kind 3)
    B.loft(rings, { segs: 24, capB: true, paint: (q) => (Math.abs(q.a) < 1.05 && q.i >= 1 && q.i <= 6 ? { ink: pFace, scr: 3, face: face(1.324) } : null) });
    // ears, in the skin colour
    B.mirror(() => {
      B.set({ slot: 0, ink: B.panel() });
      B.loft([{ c: [0.112, 1.305, -0.02], r: [0.012, 0.014] }, { c: [0.128, 1.336, -0.026], r: [0.012, 0.023] }, { c: [0.123, 1.368, -0.03], r: [0.008, 0.014] }], { segs: 6, path: true, ref: [0, 0, 1], capA: true, capB: true });
    });
    // the hair mass: a thick cap over the top, the sides down to the ears and the back down to the nape
    const pMass = B.panel();
    B.set({ slot: 1, ink: pMass });
    const cap = rings.slice(2).map((r) => ({ c: [0, r.y + 0.01, ZC - 0.008], r: [r.r[0] + 0.02, r.r[1] + 0.014, r.r[2] + 0.03], n: 2.3, y: r.y }));
    B.loft(cap, {
      segs: 24,
      capB: true,
      paint: (q) => {
        const y = cap[q.i].y;
        const a = Math.abs(q.a);
        if (a < 1.3 && y < 1.44) return { skip: true }; // the face
        if (a < 1.75 && y < 1.36) return { skip: true }; // the ears
        return null;
      },
    });
    const up = new THREE.Vector3(0, 1, 0);
    const outAt = (y, a) => skull(y, a, 0.05).sub(skull(y, a, 0)).normalize();
    // around: the way round the head at angle a (towards a growing)
    const around = (a) => new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    // a tuft rooted on the skull at height y, angle a, leaving out / up / round by those shares
    const grow = (y, a, len, w, outK, upK, roundK = 0, o = {}) => {
      const base = skull(y, a, 0.012);
      const dir = outAt(y, a).multiplyScalar(outK).addScaledVector(up, upK).addScaledVector(around(a), roundK).normalize();
      tuft(B, base, base.clone().addScaledVector(dir, len), w, o);
    };
    // The tufts are placed one by one and not mirrored: swept back and to the sides in different
    // lengths and angles, the biggest at the back and crown, few standing straight out sideways.
    // [height, angle, length, width, out, up, round, thickness]
    for (const [y, a, len, w, outK, upK, roundK, flat] of SPIKES) grow(y, a, len, w, outK, upK, roundK, { sharp: true, flat: flat || 0.5 });
    // the cowlick: one thin strand standing clear of the rest, curving over forwards at its tip
    tuft(B, new THREE.Vector3(-0.012, 1.497, -0.02), new THREE.Vector3(0.03, 1.628, 0.036), 0.03, { flat: 0.7, bend: 0.06, bow: new THREE.Vector3(-0.45, 0.45, -0.77).normalize(), face: new THREE.Vector3(0.3, 0, 1) });
    // fringe: pointed locks of uneven length and width over the brow, swept a little to the rider's
    // right; they stop above the eyes, only the one between the brows comes lower
    for (const [a0, a1, tipY, w] of FRINGE) tuft(B, skull(1.484, a0, 0.016), skull(tipY, a1, 0.02), w, { flat: 0.34, bend: 0.024 });
    // locks in front of the ears, the left one shorter
    tuft(B, skull(1.45, 1.22, 0.014), skull(1.318, 1.14, 0.014), 0.052, { flat: 0.4, bend: 0.014 });
    tuft(B, skull(1.45, -1.22, 0.014), skull(1.288, -1.1, 0.014), 0.06, { flat: 0.4, bend: 0.014 });
    // the tail: a separate bundle tied low at the nape, under the hair mass, standing out behind and
    // well to the rider's left so it shows beside the neck from the front; a tie round its root
    const p0 = skull(TAIL.y, TAIL.a, 0.002);
    const way = new THREE.Vector3(...TAIL.way).normalize();
    const at = (d, lift = 0) => p0.clone().addScaledVector(way, d).add(new THREE.Vector3(0, lift, 0));
    B.set({ slot: 1, ink: B.panel() });
    B.loft([{ c: at(-0.02), r: 0.02 }, { c: at(0.02), r: 0.021 }], { segs: 8, path: true, capA: true, capB: true });
    B.set({ slot: 2, ink: B.panel() });
    B.loft([{ c: at(0.012), r: 0.0245 }, { c: at(0.022), r: 0.027 }, { c: at(0.034), r: 0.0245 }], { segs: 10, path: true, capA: true, capB: true });
    const side = new THREE.Vector3(-way.z, 0, way.x).normalize();
    const tailTuft = (d, w, sideK, lift, bend) =>
      tuft(B, at(0.026), at(0.03 + d, lift).addScaledVector(side, sideK), w, { flat: 0.72, bend, bow: new THREE.Vector3(0, -1, 0), face: new THREE.Vector3(0, 1, 0) });
    tailTuft(TAIL.len, 0.074, 0, 0.004, 0.02);
    tailTuft(TAIL.len * 0.8, 0.052, 0.036, 0.03, 0.012);
    tailTuft(TAIL.len * 0.72, 0.05, -0.032, -0.018, 0.016);
  },
  { neckR: 0.044, human: true, skin: [0, 6] },
);

export const HEADS = [pilot, cat, facet, dome, block, fin, hair, spiky];
export { disc };
