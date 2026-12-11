// Heads and masks. Own shapes. Each is a rigid helmet on the Head joint
// with a neck that reaches down into the collar, and a screen for the eyes.
// Slots: 0 shell, 1 second, 2 accent, 3 dark, 4 screen, 5 metal, 6 neck.
import * as THREE from 'three';
import { Build, chain, rigid, lerp } from './kit.js?v=7';
import { disc, cell } from './body.js?v=7';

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
  { y: 1.35, spacing: 0.098, size: 0.02, style: 'bar', colour: '#9dff9a' },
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
    // chin vents
    B.set({ slot: 5, ink: B.panel() });
    for (const x of [-0.03, 0, 0.03]) {
      B.rbox([x, 1.262, 0.122], [0.018, 0.03, 0.012], { n: 4 });
      B.set({ ink: B.panel() });
    }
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
  { y: 1.366, spacing: 0.1, size: 0.02, style: 'slit', colour: '#ff5fb0' },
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
  { y: 1.36, spacing: 0.1, size: 0.024, style: 'square', colour: '#fff2a3' },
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
  { y: 1.362, spacing: 0.086, size: 0.017, style: 'tall', colour: '#ffffff' },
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
    earPods(B, 0.132, 1.33, ZC, 0.038, 1);
  },
);

// ---------- Hair: an anime-style human head, to show the rig takes people ----------
const HUMAN = [
  [1.208, 0.026, 0.05, 0.03], [1.23, 0.066, 0.088, 0.066], [1.262, 0.094, 0.108, 0.096], [1.3, 0.108, 0.116, 0.114], [1.34, 0.115, 0.118, 0.124],
  [1.38, 0.117, 0.117, 0.127], [1.42, 0.113, 0.112, 0.124], [1.455, 0.1, 0.098, 0.11], [1.485, 0.074, 0.072, 0.084], [1.503, 0.04, 0.04, 0.046],
];
function tuft(B, from, to, r, flatness = 0.45) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0.012, 0));
  B.loft([{ c: a, r: [r, r * flatness] }, { c: mid, r: [r * 0.8, r * flatness * 0.8] }, { c: b, r: [r * 0.08, r * 0.05] }], { segs: 6, path: true, ref: [0, 0, 1], capA: true, capB: true });
}
const hair = head(
  'Hair (human)',
  {
    'Black hair': ['#f0c8a8', '#23202a', '#e2483b', '#23202a', '#f0c8a8', '#3a3550', '#f0c8a8'],
    'Silver hair': ['#f3d2b8', '#c9d0e0', '#3a6fe0', '#23202a', '#f3d2b8', '#9aa4c2', '#f3d2b8'],
    'Red hair': ['#c98f6a', '#b3261e', '#f2c230', '#23202a', '#c98f6a', '#7a1712', '#c98f6a'],
  },
  null,
  (B) => {
    const rings = shellRings(HUMAN.map((r) => [...r, 2.25]), ZC);
    const pFace = B.panel();
    const fc = cell(0, 3);
    const uv = (p) => [lerp(fc[0], fc[2], (0.105 - p.x) / 0.21), lerp(fc[3], fc[1], (p.y - 1.225) / 0.21)];
    B.loft(rings, { segs: 24, capB: true, paint: (q) => (Math.abs(q.a) < 1.05 && q.i >= 1 && q.i <= 6 ? { ink: pFace, scr: 2, uvfn: uv } : null) });
    // ears
    B.mirror(() => {
      B.set({ slot: 0, ink: B.panel() });
      B.loft([{ c: [0.112, 1.31, -0.02], r: [0.012, 0.014] }, { c: [0.126, 1.34, -0.026], r: [0.012, 0.022] }, { c: [0.122, 1.37, -0.03], r: [0.008, 0.014] }], { segs: 6, path: true, ref: [0, 0, 1], capA: true, capB: true });
    });
    // hair: a cap over the top and back, then tufts
    B.set({ slot: 1, ink: B.panel() });
    const cap = rings.slice(3).map((r) => ({ c: [0, r.y + 0.006, ZC - 0.004], r: [r.r[0] + 0.014, r.r[1] + 0.012, r.r[2] + 0.018], n: 2.25, y: r.y }));
    B.loft(cap, { segs: 24, capB: true, paint: (q) => (cap[q.i].y < 1.41 && Math.abs(q.a) < 1.5 ? { skip: true } : null) });
    const T = (...args) => {
      B.set({ slot: 1, ink: B.panel() });
      tuft(B, ...args);
    };
    // fringe
    T([-0.085, 1.45, 0.07], [-0.1, 1.345, 0.098], 0.036);
    T([-0.045, 1.465, 0.09], [-0.056, 1.36, 0.118], 0.038);
    T([0.0, 1.47, 0.098], [0.012, 1.345, 0.126], 0.04);
    T([0.045, 1.465, 0.09], [0.062, 1.365, 0.116], 0.038);
    T([0.085, 1.45, 0.07], [0.104, 1.35, 0.094], 0.036);
    // side locks
    T([-0.115, 1.42, 0.02], [-0.118, 1.27, 0.05], 0.03);
    T([0.115, 1.42, 0.02], [0.118, 1.27, 0.05], 0.03);
    // crown spikes
    T([0.0, 1.49, 0.02], [0.02, 1.575, 0.05], 0.05, 0.6);
    T([-0.06, 1.48, -0.01], [-0.11, 1.56, 0.0], 0.046, 0.6);
    T([0.06, 1.48, -0.01], [0.12, 1.55, -0.02], 0.046, 0.6);
    T([0.0, 1.485, -0.06], [0.0, 1.56, -0.13], 0.05, 0.6);
    T([-0.08, 1.45, -0.08], [-0.15, 1.49, -0.14], 0.044, 0.6);
    T([0.08, 1.45, -0.08], [0.15, 1.49, -0.14], 0.044, 0.6);
    // nape
    T([-0.06, 1.33, -0.12], [-0.08, 1.225, -0.14], 0.04);
    T([0.0, 1.33, -0.13], [0.0, 1.21, -0.155], 0.044);
    T([0.06, 1.33, -0.12], [0.08, 1.225, -0.14], 0.04);
    // a hair clip
    B.set({ slot: 2, ink: B.panel() });
    B.rbox([0.104, 1.432, 0.062], [0.012, 0.016, 0.05], { n: 4 });
  },
  { neckR: 0.044, human: true },
);

export const HEADS = [pilot, cat, facet, dome, block, fin, hair];
export { disc };
