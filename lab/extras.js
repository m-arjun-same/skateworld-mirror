// Add-ons and the board. Own shapes.
import * as THREE from 'three';
import { Build, chain, rigid, lerp } from './kit.js?v=12';
import { torsoRings, torsoAt, along, cell } from './body.js?v=12';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ---------- gauntlets: forearm armour with a claw over each finger ----------
// Slots: 0 plate, 1 second, 2 accent, 3 dark.
const gauntlets = {
  name: 'Gauntlets',
  slots: ['plate', 'second', 'accent', 'dark'],
  ways: { Steel: ['#8b93a6', '#5d6475', '#ff3fa0', '#23252b'], Bone: ['#e9e2d0', '#b9b09a', '#e23a2e', '#23252b'], Black: ['#2b2d33', '#3d4048', '#f2c230', '#15161a'] },
  build(rig) {
    const B = new Build(rig);
    B.mirror((s) => {
      const S = s > 0 ? 'L' : 'R';
      const el = rig.pos('Arm_LowerL');
      const wr = rig.pos('HandL');
      const at = (u) => el.clone().lerp(wr, u);
      const arm = chain(rig, [`Arm_Upper${S}`, `Arm_Lower${S}`], { blend: 0.04, end: rig.pos(`Hand${S}`) });
      const p0 = B.panel();
      B.set({ slot: 0, ink: p0 }, arm);
      B.loft([{ c: at(0.2), r: 0.05 }, { c: at(0.24), r: 0.07 }, { c: at(0.55), r: 0.068 }, { c: at(0.86), r: 0.06 }, { c: at(0.9), r: 0.064 }, { c: at(0.97), r: 0.062 }, { c: at(0.98), r: 0.044 }], {
        segs: 10,
        path: true,
        flat: true,
        paint: (q) => (q.i >= 4 ? { slot: 2, ink: p0 + 1 } : q.i === 2 && q.j % 2 ? { slot: 1, ink: p0 + 2 + q.j } : null),
      });
      for (let i = 0; i < 14; i++) B.panel();
      // elbow spur
      B.set({ slot: 2, ink: B.panel() });
      B.loft([{ c: at(0.3).add(v3(0.03, 0.03, -0.05)), r: 0.02 }, { c: at(0.12).add(v3(0.05, 0.06, -0.1)), r: 0.004 }], { segs: 6, path: true, capA: true, capB: true });
      // back-of-hand plate and three claws, in the hand's own frame
      B.with(rig.mat('HandL'), () => {
        B.set({ slot: 0, ink: B.panel() }, rigid(`Hand${S}`));
        B.loft([{ c: [-0.02, 0.0, 0.002], r: [0.014, 0.046], n: 3 }, { c: [-0.026, 0.05, 0.002], r: [0.016, 0.052], n: 3 }, { c: [-0.024, 0.098, 0.002], r: [0.012, 0.048], n: 3 }], { segs: 10, path: true, ref: [0, 0, 1], capA: true, capB: true });
        for (const z of [-0.03, 0.002, 0.034]) {
          B.set({ slot: 3, ink: B.panel() });
          B.loft([{ c: [-0.026, 0.086, z], r: 0.013 }, { c: [-0.03, 0.1, z], r: 0.013 }], { segs: 8, path: true, capA: true });
          B.set({ slot: 2, ink: B.panel() });
          // a round, hooked claw: thick at the root, bending towards the palm
          B.loft(
            [
              { c: [-0.03, 0.098, z], r: 0.0115 },
              { c: [-0.034, 0.126, z], r: 0.0105 },
              { c: [-0.03, 0.152, z], r: 0.0085 },
              { c: [-0.018, 0.172, z], r: 0.006 },
              { c: [-0.002, 0.183, z], r: 0.0032 },
              { c: [0.008, 0.186, z], r: 0.0008 },
            ],
            { segs: 8, path: true, capB: true },
          );
        }
      });
    });
    return B;
  },
};

// ---------- headphones: fitted to whichever head is worn ----------
const headphones = {
  name: 'Headphones',
  slots: ['cup', 'pad', 'band', 'accent'],
  ways: { Teal: ['#22b8b0', '#23252b', '#2b2d33', '#f4f1ea'], Orange: ['#f26a1b', '#23252b', '#f4f1ea', '#23252b'], White: ['#f4f1ea', '#8b9098', '#d9d6cf', '#e2483b'], Pink: ['#ff5fa2', '#3a2733', '#3a2733', '#ffd23f'] },
  perHead: true,
  build(rig, ctx) {
    const B = new Build(rig);
    const X = (ctx && ctx.head && ctx.head.earX) || 0.15;
    const top = (ctx && ctx.head && ctx.head.topY) || 1.515;
    B.set({ slot: 2, ink: B.panel() }, rigid('Head'));
    const band = [];
    for (let k = 0; k <= 12; k++) {
      const t = lerp(-Math.PI / 2, Math.PI / 2, k / 12);
      band.push({ c: [Math.sin(t) * (X + 0.012), 1.345 + Math.cos(t) * (top + 0.012 - 1.345), -0.016], r: [0.018, 0.007], n: 3, f: [Math.sin(t), Math.cos(t), 0] });
    }
    B.loft(band, { segs: 8, path: true });
    B.mirror(() => {
      B.set({ slot: 1, ink: B.panel() });
      B.loft([{ c: [X - 0.016, 1.34, -0.014], r: [0.05, 0.056] }, { c: [X + 0.004, 1.34, -0.014], r: [0.054, 0.06] }], { segs: 14, axis: [1, 0, 0], ref: [0, 1, 0] });
      B.set({ slot: 0, ink: B.panel() });
      B.loft([{ c: [X + 0.004, 1.34, -0.014], r: [0.05, 0.056] }, { c: [X + 0.03, 1.34, -0.014], r: [0.05, 0.056] }, { c: [X + 0.042, 1.34, -0.014], r: [0.036, 0.042] }], { segs: 14, axis: [1, 0, 0], ref: [0, 1, 0], capB: { slot: 3 } });
    });
    return B;
  },
};

// ---------- sling: chest strap with a buckle and a pouch at the right hip ----------
const sling = {
  name: 'Sling pouch',
  slots: ['strap', 'pouch', 'accent', 'metal'],
  ways: { Orange: ['#f26a1b', '#3a3d46', '#f26a1b', '#c8ced6'], Black: ['#23252b', '#3a3d46', '#b7e23a', '#c8ced6'], Olive: ['#6b6a3a', '#4a4a2c', '#f4f1ea', '#c8ced6'] },
  build(rig) {
    const B = new Build(rig);
    const rings = torsoRings({ fit: 1.04, hem: 0.8 });
    const spine = chain(rig, ['Hip', 'Spine1', 'Spine2', 'Chest', 'Neck'], { blend: [0.03, 0.035, 0.035, 0.03] });
    // once round the body: left shoulder, across the chest to the right hip, up the back
    const pathAt = (t) => {
      const front = t < 0.5;
      const u = front ? t / 0.5 : (t - 0.5) / 0.5;
      const a = front ? lerp(0.82, -1.75, u) : lerp(-1.75, 0.82 - Math.PI * 2, u);
      const y = front ? lerp(1.118, 0.875, Math.pow(u, 1.15)) : lerp(0.875, 1.118, Math.pow(u, 0.85));
      const p = torsoAt(rings, y, a, 0.012);
      const out = torsoAt(rings, y, a, 0.05).sub(p).normalize();
      return { p, out };
    };
    const strap = [];
    for (let k = 0; k <= 40; k++) {
      const { p, out } = pathAt(k / 40);
      strap.push({ c: p, r: [0.02, 0.0045], n: 4, f: out });
    }
    B.set({ slot: 0, ink: B.panel() }, spine);
    B.loft(strap, { segs: 6, path: true });
    const b = pathAt(0.17);
    B.set({ slot: 3, ink: B.panel() });
    B.loft([{ c: b.p.clone().addScaledVector(b.out, 0.0), r: [0.03, 0.02], n: 4 }, { c: b.p.clone().addScaledVector(b.out, 0.014), r: [0.03, 0.02], n: 4 }], { segs: 8, path: true, capB: { slot: 1 } });
    B.set({ slot: 1, ink: B.panel() });
    B.rbox(b.p.clone().addScaledVector(b.out, 0.02).add(v3(0, -0.04, 0)), [0.022, 0.05, 0.012], { n: 4 });
    // pouch, hung on the hip
    const h = pathAt(0.47);
    const c = h.p.clone().addScaledVector(h.out, 0.036).add(v3(0, -0.01, 0.01));
    B.set({ slot: 1, ink: B.panel() }, chain(rig, ['Hip', 'Spine1'], { blend: 0.05 }));
    const rot = new THREE.Matrix4().makeTranslation(c.x, c.y, c.z).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(h.out.x, h.out.z)));
    B.with(rot, () => {
      B.rbox([0, 0, 0], [0.105, 0.125, 0.06], { n: 4, bevel: 0.012 });
      B.set({ slot: 1, ink: B.panel() });
      B.rbox([0, 0.036, 0.008], [0.11, 0.06, 0.062], { n: 4, bevel: 0.01 });
      B.set({ slot: 2, ink: B.panel() });
      B.rbox([0, 0.006, 0.036], [0.03, 0.05, 0.012], { n: 4 });
      B.set({ slot: 3, ink: B.panel() });
      B.rbox([0, -0.012, 0.042], [0.036, 0.016, 0.01], { n: 4 });
    });
    return B;
  },
};

// ---------- holster: a pouch strapped to the left thigh ----------
const holster = {
  name: 'Thigh holster',
  slots: ['pouch', 'strap', 'accent', 'metal'],
  ways: { Charcoal: ['#3a3d46', '#23252b', '#f26a1b', '#c8ced6'], Olive: ['#6b6a3a', '#3a3d46', '#f4f1ea', '#c8ced6'], Tan: ['#b89a6a', '#5a4a34', '#23252b', '#c8ced6'] },
  build(rig) {
    const B = new Build(rig);
    const hip = rig.pos('Leg_UpperL').add(v3(0.012, 0.03, 0.004));
    const knee = rig.pos('Leg_LowerL');
    const at = (u) => hip.clone().lerp(knee, u);
    const leg = chain(rig, ['Hip', 'Leg_UpperL', 'Leg_LowerL'], { blend: [0.05, 0.05], end: rig.pos('footL') });
    for (const u of [0.3, 0.58]) {
      B.set({ slot: 1, ink: B.panel() }, leg);
      B.loft([{ c: at(u - 0.035), r: [0.1, 0.104] }, { c: at(u + 0.035), r: [0.098, 0.102] }], { segs: 14, path: true });
    }
    const c = at(0.44).add(v3(0.1, 0, 0.012));
    B.set({ slot: 0, ink: B.panel() }, rigid('Leg_UpperL'));
    B.rbox([c.x, c.y, c.z], [0.05, 0.15, 0.09], { n: 4, bevel: 0.01 });
    B.set({ slot: 0, ink: B.panel() });
    B.rbox([c.x + 0.004, c.y + 0.05, c.z], [0.054, 0.055, 0.096], { n: 4, bevel: 0.008 });
    B.set({ slot: 2, ink: B.panel() });
    B.rbox([c.x + 0.028, c.y + 0.03, c.z], [0.008, 0.03, 0.03], { n: 4 });
    B.set({ slot: 3, ink: B.panel() });
    B.rbox([c.x + 0.03, c.y - 0.04, c.z], [0.008, 0.016, 0.05], { n: 4 });
    // drop strap up to the belt
    B.set({ slot: 1, ink: B.panel() }, leg);
    B.loft([{ c: [c.x - 0.02, 0.87, c.z], r: [0.004, 0.014], n: 4 }, { c: [c.x + 0.004, c.y + 0.07, c.z], r: [0.004, 0.014], n: 4 }], { segs: 6, path: true, ref: [0, 0, 1] });
    return B;
  },
};

export const EXTRAS = [headphones, gauntlets, sling, holster];

// ---------- the board ----------
// Hung on the skeleton's own board joints, so every clip moves it.
// Slots: 0 top, 1 underside, 2 edge, 3 truck, 4 wheel, 5 hub.
function makeDeck(name, colours, top, under) {
  return {
    name,
    slots: ['top', 'under', 'edge', 'truck', 'wheel', 'hub'],
    ways: { [name]: colours },
    build(rig) {
      const B = new Build(rig);
      const fb = rig.pos('Front_Bend').z;
      const w = (p) => {
        const nose = smooth(fb - 0.03, fb + 0.03, p.z);
        const tail = smooth(fb - 0.03, fb + 0.03, -p.z);
        const mid = (1 - nose) * (1 - tail);
        const flex = mid * (1 - smooth(0.02, 0.16, Math.abs(p.z))) * 0.6;
        return [['Front_Bend', nose], ['Back_Bend', tail], ['Center_Bend', flex], ['Deck', mid - flex]];
      };
      const L = 0.408;
      const rings = [];
      for (let k = 0; k <= 22; k++) {
        const z = lerp(-L, L, k / 22);
        const az = Math.abs(z);
        const kick = Math.max(0, az - 0.25);
        const y = 0.0845 + kick * 0.2 + kick * kick * 0.35;
        const end = smooth(L - 0.085, L, az);
        const half = 0.103 * Math.sqrt(Math.max(0.02, 1 - end * end * 0.985));
        rings.push({ c: [0, y, z], r: [half, 0.0075, 0.0075], n: 5, t: [0, 0, 1] });
      }
      const pTop = B.panel();
      const pEdge = B.panel();
      const pUnder = B.panel();
      // The graphic lies along the board: the cell's width across it, its
      // height along it. The underside carries it nose to tail; the top
      // carries it on the flat between the kicks, with the kicks left in
      // the underside colour, so a change of deck shows from above too.
      const flat = 0.262;
      const uvOf = (cl, half) => (p) => [lerp(cl[0], cl[2], (p.x + 0.103) / 0.206), lerp(cl[3], cl[1], (p.z + half) / (2 * half))];
      B.set({ slot: 0, ink: pTop }, w);
      B.loft(rings, {
        segs: 12,
        ref: [0, 1, 0],
        capA: { slot: 2, ink: pEdge },
        capB: { slot: 2, ink: pEdge },
        paint: (q) => {
          const c = Math.cos(q.a);
          const z = (rings[q.i].c[2] + rings[q.i + 1].c[2]) / 2;
          if (c > 0.5) {
            if (Math.abs(z) > flat) return { slot: 1, ink: pTop + (z > 0 ? 3 : 4) };
            return top ? { uvfn: uvOf(top, flat), pcell: top } : null;
          }
          if (c < -0.5) return { slot: 1, ink: pUnder, ...(under ? { uvfn: uvOf(under, L), pcell: under } : {}) };
          return { slot: 2, ink: pEdge };
        },
      });
      B.panel();
      B.panel();
      for (const [joint, z] of [['Front_Axle', rig.pos('Front_Axle').z], ['Back_Axle', rig.pos('Back_Axle').z]]) {
        B.set({ slot: 3, ink: B.panel() }, rigid('Deck'));
        B.rbox([0, 0.071, z], [0.06, 0.012, 0.07], { n: 4 });
        B.set({ slot: 3, ink: B.panel() }, rigid(joint));
        B.loft([{ c: [0, 0.066, z], r: [0.02, 0.016], n: 3 }, { c: [0, 0.04, z], r: [0.03, 0.014], n: 3 }], { segs: 8, capB: true });
        B.loft([{ c: [-0.07, 0.031, z], r: 0.01 }, { c: [0.07, 0.031, z], r: 0.01 }], { segs: 8, axis: [1, 0, 0], ref: [0, 1, 0] });
        B.mirror(() => {
          B.set({ slot: 4, ink: B.panel() });
          B.loft([{ c: [0.066, 0.031, z], r: 0.024 }, { c: [0.071, 0.031, z], r: 0.031 }, { c: [0.101, 0.031, z], r: 0.031 }, { c: [0.106, 0.031, z], r: 0.024 }], { segs: 14, axis: [1, 0, 0], ref: [0, 1, 0], capA: true, capB: { slot: 5 } });
          B.set({ slot: 5, ink: B.panel() });
          B.loft([{ c: [0.106, 0.031, z], r: 0.012 }, { c: [0.11, 0.031, z], r: 0.01 }], { segs: 8, axis: [1, 0, 0], ref: [0, 1, 0], capB: true });
        });
      }
      return B;
    },
  };
}
// name, [top, underside, edge, truck, wheel, hub], top print, underside print
export const DECKS = [
  makeDeck('Sunrise', ['#2b2d33', '#f26a1b', '#e9d7b0', '#c8ced6', '#f4f1ea', '#f26a1b'], cell(1, 1), cell(1, 1)),
  makeDeck('Tide', ['#1d2b4a', '#2f62d6', '#e9d7b0', '#c8ced6', '#f4f1ea', '#35b8a6'], cell(2, 1), cell(2, 1)),
  makeDeck('Arrow', ['#23252b', '#35b36b', '#e9d7b0', '#c8ced6', '#ffd23f', '#23252b'], cell(3, 1), cell(3, 1)),
  makeDeck('Night grid', ['#1a1030', '#3a1d6e', '#ff3fa0', '#8b93a6', '#ff3fa0', '#1a1030'], cell(0, 2), cell(0, 2)),
  makeDeck('Checker', ['#f4f1ea', '#e2483b', '#e9d7b0', '#c8ced6', '#23252b', '#e2483b'], cell(1, 2), cell(1, 2)),
  makeDeck('Split', ['#23252b', '#f2c230', '#e9d7b0', '#c8ced6', '#22b8b0', '#f4f1ea'], cell(2, 2), cell(2, 2)),
  makeDeck('Plain wood', ['#2b2d33', '#d8b98a', '#e9d7b0', '#c8ced6', '#f4f1ea', '#8b9098'], null, null),
];
export { along };
