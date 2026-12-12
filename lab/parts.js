// The kit list: every piece that can be worn, with its colourways.
// All of it is our own; nothing here comes from the mirrored game.
import { makeTop, makeBottom, makeShoe, cell } from './body.js?v=12';
import { HEADS } from './heads.js?v=12';
import { EXTRAS, DECKS } from './extras.js?v=12';
import { wrapTunic, balloon, RONIN_EXTRAS } from './ronin.js?v=12';

const ROBOT = '#9aa3b5';
const JOINT = '#5b6275';
// (the print must sit inside the rows of chest quads it is laid on: 0.96 to 1.07)
const chest = (c, r, w = 0.075, y0 = 0.962, y1 = 1.07, a = 0.66) => ({ cell: cell(c, r), x: [-w, w], y: [y0, y1], a: [-a, a] });

// main, second (sleeves/panels), trim, dark, hand, detail, under
const TOPS = [
  makeTop({
    name: 'Flight jacket', collar: 'tall', collarSlot: 0, zip: true, ribHem: true, hemStripe: true, yoke: true, yokeSlot: 0, sleeves: 'long', forearm: 'dark', sleevePanel: true, rivets: true, badge: true, under: true, hands: 'glove', fit: 1.04, sleeveFit: 1.08, front: 'pockets2',
    ways: {
      'White orange': ['#f3f1ec', '#f26a1b', '#f26a1b', '#2b2d33', '#23252b', '#f26a1b', '#2b2d33'],
      'Black lime': ['#2a2c33', '#3a3d46', '#b7e23a', '#15161a', '#3a3d46', '#b7e23a', '#15161a'],
      'Sand blue': ['#e8dcc0', '#2b62c9', '#2b62c9', '#2b2d33', '#23252b', '#f2a51b', '#2b2d33'],
      'Red white': ['#d9413a', '#f4f1ea', '#f4f1ea', '#2b2d33', '#23252b', '#f4f1ea', '#2b2d33'],
    },
  }),
  makeTop({
    name: 'Hoodie', collar: 'hood', front: 'pocket', pocketTop: 0.12, ribHem: true, drawstrings: { a: [0.5, 0.52], y: 1.085 }, sleeves: 'long', print: chest(0, 0, 0.146, 0.899, 1.105, 1.05), // the sun, about 18 cm across, in the middle of the chest; the drawstrings are short and hang either side of it
    ways: {
      Purple: ['#6a3fb5', '#6a3fb5', '#55309a', '#22202a', ROBOT, JOINT, '#22202a'],
      Green: ['#3fae5a', '#3fae5a', '#2f8a46', '#1c2a20', ROBOT, JOINT, '#1c2a20'],
      Grey: ['#aeb6bd', '#aeb6bd', '#858e96', '#23252b', ROBOT, JOINT, '#23252b'],
      Orange: ['#f28a1b', '#f28a1b', '#c96a10', '#2b2016', ROBOT, JOINT, '#2b2016'],
      Black: ['#2b2d33', '#2b2d33', '#3d4048', '#15161a', ROBOT, JOINT, '#15161a'],
    },
  }),
  makeTop({
    name: 'Crop bomber', collar: 'tall', zip: true, hem: 0.955, ribHem: true, under: 'glow', sleeves: 'long', sleeveBand: true, fit: 1.05, sleeveFit: 1.06,
    ways: {
      'Night pink': ['#4a2590', '#4a2590', '#ff3fa0', '#15101f', '#8b93a6', '#5d6475', '#15101f'],
      'Olive orange': ['#6b6a3a', '#6b6a3a', '#f26a1b', '#23252b', ROBOT, JOINT, '#23252b'],
      'Ice': ['#cfe6f2', '#cfe6f2', '#2f62d6', '#1d2b4a', ROBOT, JOINT, '#1d2b4a'],
      'Red': ['#c7362f', '#c7362f', '#f4f1ea', '#23252b', ROBOT, JOINT, '#23252b'],
    },
  }),
  makeTop({
    name: 'Panel jacket', collar: 'stand', zip: true, panels: 'chest', yoke: true, sleeves: 'long', sleevePanel: true, ribHem: true,
    ways: {
      Signal: ['#1f6f7a', '#aeb6bd', '#f28a1b', '#14262b', ROBOT, JOINT, '#14262b'],
      Rust: ['#b5482a', '#e9d7b0', '#23252b', '#2b1a14', ROBOT, JOINT, '#2b1a14'],
      Navy: ['#22386e', '#f4f1ea', '#e2483b', '#141c33', ROBOT, JOINT, '#141c33'],
      Moss: ['#5a7a3a', '#d8d2a8', '#f2c230', '#1c2614', ROBOT, JOINT, '#1c2614'],
    },
  }),
  makeTop({
    name: 'Work shirt', collar: 'crew', front: 'buttons', sleeves: 'short', print: { cell: cell(1, 0), x: [0.03, 0.118], y: [0.972, 1.068], a: [0.1, 1.0] }, panels: 'side',
    ways: {
      Yellow: ['#f2c230', '#f2c230', '#f4f1ea', '#23252b', ROBOT, JOINT, '#23252b'],
      Blue: ['#3a7bd9', '#3a7bd9', '#f4f1ea', '#141c33', ROBOT, JOINT, '#141c33'],
      White: ['#f4f1ea', '#f4f1ea', '#e2483b', '#23252b', ROBOT, JOINT, '#23252b'],
      Pink: ['#ff8fb4', '#ff8fb4', '#f4f1ea', '#3a2733', ROBOT, JOINT, '#3a2733'],
    },
  }),
  makeTop({
    name: 'Tee', collar: 'crew', sleeves: 'short', print: chest(2, 0, 0.085),
    ways: {
      Orange: ['#f26a1b', '#f26a1b', '#23252b', '#23252b', ROBOT, JOINT, '#23252b'],
      White: ['#f4f1ea', '#f4f1ea', '#23252b', '#23252b', ROBOT, JOINT, '#23252b'],
      Teal: ['#22b8b0', '#22b8b0', '#f4f1ea', '#12302e', ROBOT, JOINT, '#12302e'],
      Black: ['#2b2d33', '#2b2d33', '#f2c230', '#15161a', ROBOT, JOINT, '#15161a'],
    },
  }),
  makeTop({
    name: 'Puffer', collar: 'stand', zip: true, quilt: true, sleeves: 'long', fit: 1.1, sleeveFit: 1.16,
    ways: {
      Green: ['#2f9a5a', '#2f9a5a', '#23252b', '#14261c', ROBOT, JOINT, '#14261c'],
      Purple: ['#7a4fd0', '#7a4fd0', '#ffd23f', '#22183a', ROBOT, JOINT, '#22183a'],
      Red: ['#d9413a', '#d9413a', '#23252b', '#2b1414', ROBOT, JOINT, '#2b1414'],
      Sky: ['#6fc3f2', '#6fc3f2', '#f4f1ea', '#1d2b4a', ROBOT, JOINT, '#1d2b4a'],
    },
  }),
  makeTop({
    name: 'School blazer', collar: 'stand', front: 'buttons', sleeves: 'long', badge: true, under: true, hands: 'glove', skin: [4, 5], fit: 0.97, sleeveFit: 0.92,
    ways: {
      Navy: ['#27325e', '#27325e', '#e9d7b0', '#141a33', '#f0c8a8', '#f0c8a8', '#f4f1ea'],
      Black: ['#2b2d33', '#2b2d33', '#e2483b', '#15161a', '#f0c8a8', '#f0c8a8', '#f4f1ea'],
      Maroon: ['#6e2430', '#6e2430', '#f2c230', '#2b1016', '#f0c8a8', '#f0c8a8', '#f4f1ea'],
    },
  }),
  wrapTunic,
];

// main, second, trim/belt, dark, bare limb, joint
const BOTTOMS = [
  makeBottom({
    name: 'Cargo trousers', len: 'long', cargo: true, belt: true, thigh: 0.096, knee: 0.084, hemR: 0.076, fit: 1.03, kneePanel: true, thighPrint: cell(3, 0),
    ways: {
      Olive: ['#6b6238', '#5a5230', '#f26a1b', '#23252b', ROBOT, JOINT],
      Charcoal: ['#3a3d46', '#2b2d33', '#b7e23a', '#15161a', ROBOT, JOINT],
      Sand: ['#c9b88a', '#b3a274', '#2b62c9', '#23252b', ROBOT, JOINT],
      Ice: ['#b9d6ea', '#9cc0d8', '#f4f1ea', '#1d2b4a', ROBOT, JOINT],
    },
  }),
  makeBottom({
    name: 'Cargo shorts', len: 'short', cargo: true, thigh: 0.098, knee: 0.094,
    ways: {
      Blue: ['#2f6fd6', '#e9eef7', '#1f4fa8', '#1b2233', ROBOT, JOINT],
      Pink: ['#ff8fb4', '#f6f2f4', '#e0608c', '#3a2733', ROBOT, JOINT],
      Beige: ['#d8c9a0', '#f4f1ea', '#b3a274', '#2b261a', ROBOT, JOINT],
      Black: ['#2b2d33', '#3d4048', '#15161a', '#15161a', ROBOT, JOINT],
    },
  }),
  makeBottom({
    name: 'Baggy', len: 'long', thigh: 0.104, knee: 0.098, hemR: 0.092, fit: 1.06, backPocket: true,
    ways: {
      Grey: ['#8b93a0', '#8b93a0', '#6d7480', '#23252b', ROBOT, JOINT],
      Denim: ['#3a5f9e', '#3a5f9e', '#e9d7b0', '#141c33', ROBOT, JOINT],
      Brown: ['#7a5a3a', '#7a5a3a', '#5a4028', '#2b2016', ROBOT, JOINT],
      Cream: ['#e9e2d0', '#e9e2d0', '#c9c0aa', '#23252b', ROBOT, JOINT],
    },
  }),
  makeBottom({
    name: 'Skinny', len: 'long', thigh: 0.078, knee: 0.062, hemR: 0.054, kneePanel: true,
    ways: {
      Black: ['#23252b', '#33363e', '#15161a', '#15161a', ROBOT, JOINT],
      Green: ['#2f7a4a', '#3f8e5a', '#1c4a2c', '#142016', ROBOT, JOINT],
      Red: ['#b3261e', '#c93a30', '#7a1712', '#2b1010', ROBOT, JOINT],
      Navy: ['#22305e', '#2f3f74', '#141c33', '#141c33', ROBOT, JOINT],
    },
  }),
  makeBottom({
    name: 'Joggers', len: 'long', cuffs: true, thigh: 0.092, knee: 0.08, hemR: 0.07, sideStripe: true,
    ways: {
      Rock: ['#6d7480', '#6d7480', '#f4f1ea', '#23252b', ROBOT, JOINT],
      Black: ['#2b2d33', '#2b2d33', '#e2483b', '#15161a', ROBOT, JOINT],
      Teal: ['#1f8a84', '#1f8a84', '#ffd23f', '#12302e', ROBOT, JOINT],
      Plum: ['#5a2a6e', '#5a2a6e', '#ff8fb4', '#22102b', ROBOT, JOINT],
    },
  }),
  balloon,
];

// upper, second, sole, stripe, lace, sock
const FEET = [
  makeShoe({
    name: 'Flight boots', height: 'boot', sole: 0.042, chunky: true, tread: true, strap: true, heelTab: true, band: true,
    ways: {
      'White orange': ['#f3f1ec', '#2b2d33', '#2b2d33', '#f26a1b', '#f26a1b', '#2b2d33'],
      'Black lime': ['#2a2c33', '#3a3d46', '#15161a', '#b7e23a', '#b7e23a', '#15161a'],
      Tan: ['#b89a6a', '#5a4a34', '#2b2016', '#e9d7b0', '#e9d7b0', '#2b2016'],
      Purple: ['#4a2590', '#22123f', '#15101f', '#ff3fa0', '#ff3fa0', '#15101f'],
    },
  }),
  makeShoe({
    name: 'Runners', height: 'low', sole: 0.04, stripe: true,
    ways: {
      'Red green': ['#e5483b', '#f4f1ea', '#f4f1ea', '#35b36b', '#f4f1ea', '#22202a'],
      Blue: ['#2f62d6', '#f4f1ea', '#f4f1ea', '#ffd23f', '#f4f1ea', '#141c33'],
      Purple: ['#7a4fd0', '#f4f1ea', '#e9e2f4', '#22b8b0', '#f4f1ea', '#22183a'],
      Black: ['#2b2d33', '#3d4048', '#f4f1ea', '#e2483b', '#f4f1ea', '#15161a'],
    },
  }),
  makeShoe({
    name: 'High-tops', height: 'high', sole: 0.032, toeBox: 0.004, stripe: false, band: true,
    ways: {
      White: ['#f4f1ea', '#f4f1ea', '#f4f1ea', '#e2483b', '#f4f1ea', '#23252b'],
      'Blue orange': ['#2f62d6', '#f4f1ea', '#f4f1ea', '#f28a1b', '#f4f1ea', '#141c33'],
      Black: ['#2b2d33', '#f4f1ea', '#f4f1ea', '#f4f1ea', '#f4f1ea', '#15161a'],
      Green: ['#3fae5a', '#f4f1ea', '#e9d7b0', '#23252b', '#f4f1ea', '#142016'],
    },
  }),
  makeShoe({
    name: 'Slip-ons', height: 'low', sole: 0.028, laces: false, stripe: false, band: true, toeCap: false,
    ways: {
      Checker: ['#23252b', '#f4f1ea', '#f4f1ea', '#f4f1ea', '#f4f1ea', '#f4f1ea'],
      Blue: ['#6fc3f2', '#f4f1ea', '#f4f1ea', '#2f62d6', '#f4f1ea', '#f4f1ea'],
      Green: ['#3fae5a', '#f4f1ea', '#e9d7b0', '#f2c230', '#f4f1ea', '#23252b'],
      Brown: ['#7a5a3a', '#e9d7b0', '#e9d7b0', '#5a4028', '#f4f1ea', '#2b2016'],
    },
  }),
  // soft ankle boots: turned-over top, pointed toe, a strap at the ankle; no sock, the bare shin runs down into it.
  // Its own proportions: a shorter toe and heel and a closer shell than the other shoes.
  makeShoe({
    name: 'Ankle boots', height: 'high', top: 0.215, fold: true, pointed: true, sole: 0.02, laces: false, sock: false, stripe: false, toeCap: false, strap: true, strapY: 0.14, collarSlot: 0, width: 0.05, toe: 0.76, heel: 0.88, slim: 0.86, collarSlim: 0.95, skin: [5],
    ways: {
      Slate: ['#353c4a', '#2a303c', '#1f232b', '#6b4630', '#8a6a4a', '#f0c8a8'],
      Brown: ['#6b4630', '#523524', '#2b2016', '#2b2016', '#b08a55', '#e8b98f'],
      Black: ['#23252b', '#1b1c21', '#15161a', '#8a2f33', '#c8ced6', '#c98f6a'],
    },
  }),
];

export const KIT = { head: HEADS, top: TOPS, bottom: BOTTOMS, feet: FEET, extra: [...EXTRAS, ...RONIN_EXTRAS], deck: DECKS };
export const find = (slot, name) => {
  const it = KIT[slot].find((p) => p.name === name);
  if (!it) throw new Error(`no ${slot} called "${name}"`);
  return it;
};
// Built pieces are kept: one geometry per piece (per head for fitted add-ons).
const built = new Map();
// How wide a head is at the ears and how high over the crown, read from
// its own geometry, so headphones can be made to fit it.
function fitOf(rig, head) {
  const pos = geometryOf(rig, head).geometry.getAttribute('position');
  let earX = 0.1;
  let topY = 1.4;
  for (let i = 0; i < pos.count; i++) {
    const x = Math.abs(pos.getX(i));
    const y = pos.getY(i);
    const z = pos.getZ(i) + 0.016;
    if (Math.abs(z) > 0.045) continue;
    if (Math.abs(y - 1.345) < 0.04 && x > earX) earX = x;
    if (x < 0.05 && y > topY) topY = y;
  }
  return { earX: Math.min(earX, 0.2), topY: Math.min(topY, 1.6) };
}
export function geometryOf(rig, piece, ctx) {
  const fitted = piece.perHead && ctx && ctx.head;
  const key = fitted ? `${piece.name}|${ctx.head.name}` : piece.name;
  if (!built.has(key)) {
    const B = piece.build(rig, fitted ? { head: { ...ctx.head, ...fitOf(rig, ctx.head) } } : ctx);
    built.set(key, { geometry: B.finish(), triangles: B.triangles });
  }
  return built.get(key);
}
