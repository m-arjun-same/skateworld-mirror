// How the pieces go together. No page code in here, so it can be checked
// on its own.
import * as THREE from 'three';

export const firstSkinned = (root) => {
  let found = null;
  root.traverse((o) => {
    if (!found && o.isSkinnedMesh) found = o;
  });
  return found;
};

export const firstMesh = (root) => {
  let found = null;
  root.traverse((o) => {
    if (!found && o.isMesh) found = o;
  });
  return found;
};

// Same rule as the game's table: shade n scales a colour by step^n and
// keeps the hue when it would clip.
export function shaded(rgb, n, step) {
  if (!n) return rgb;
  const r = Math.pow(step, n);
  const top = Math.max(rgb[0], rgb[1], rgb[2], 0.001);
  const o = top * r;
  const out = o <= 1 ? rgb.map((e) => e * r) : rgb.map((e) => 1 - (1 - e / top) / o);
  return out.map((e) => Math.min(1, Math.max(0, e)));
}

const hexRgb = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) || 0) / 255);

// Each vertex carries a colour index in uv.x; write real colours from it.
// Returns how many vertices had an index the list does not cover.
export function paint(geometry, colours, step) {
  const uv = geometry.getAttribute('uv');
  if (!uv) return -1;
  const scale = uv.normalized ? 65535 : 1;
  const table = colours.map(([hex, n]) => {
    const [r, g, b] = shaded(hexRgb(hex), n, step);
    return new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
  });
  const miss = new THREE.Color(1, 0, 1);
  const data = new Float32Array(uv.count * 3);
  let missed = 0;
  for (let i = 0; i < uv.count; i++) {
    let c = table[Math.round(uv.getX(i) * scale)];
    if (!c) {
      c = miss;
      missed++;
    }
    data[i * 3] = c.r;
    data[i * 3 + 1] = c.g;
    data[i * 3 + 2] = c.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return missed;
}

// Vertex data the look needs, written onto a private copy of a piece's
// geometry so two riders can wear the same piece in different colours.
//   color     base colour from the colour index (see paint)
//   inkId     which panel a vertex belongs to; the ink pass draws a line
//             wherever this changes. Their pieces carry it in COLOR_1.rgb,
//             ours in _INKID.
//   screen    1 on a visor's screen, 0 elsewhere (their COLOR_1.a >= 0.75,
//             our _SCREEN)
//   uvPrint   where to read the print atlas (clear texel when no print)
//   uvScratch where to read the drawn-detail mask
// opts: { colours, step, print, clear, seed, graphics }
export function prepare(source, opts) {
  const g = source.clone();
  const n = g.getAttribute('position').count;
  paint(g, opts.colours, opts.step);

  const c1 = g.getAttribute('color_1');
  const own = g.getAttribute('_inkid');
  const ownScreen = g.getAttribute('_screen');
  const seed = opts.seed || 0;
  const ids = new Uint8Array(n * 3);
  const screen = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let r = 40;
    let gg = 40;
    let b = 40;
    if (c1) {
      r = Math.round(c1.getX(i) * 255);
      gg = Math.round(c1.getY(i) * 255);
      b = Math.round(c1.getZ(i) * 255);
      screen[i] = c1.itemSize > 3 && c1.getW(i) >= 0.75 ? 1 : 0;
    } else if (own) {
      r = Math.round(own.getX(i) * 255);
      gg = Math.round(own.getY(i) * 255);
      b = Math.round(own.getZ(i) * 255);
    }
    if (ownScreen) screen[i] = ownScreen.getX(i) >= 0.5 ? 1 : 0;
    // The seed keeps two pieces from sharing an id where they touch.
    ids[i * 3] = (r + seed * 53) % 256;
    ids[i * 3 + 1] = (gg + seed * 97) % 256;
    ids[i * 3 + 2] = (b + seed * 151) % 256;
  }
  g.setAttribute('inkId', new THREE.BufferAttribute(ids, 3, true));
  g.setAttribute('screen', new THREE.BufferAttribute(screen, 1));

  const clear = opts.clear || [0, 0];
  const out = new Float32Array(n * 2);
  const uv = g.getAttribute('uv');
  const uv1 = g.getAttribute('uv1');
  if (opts.graphics && uv && uv1) {
    // The board: uv.y is an island number, each island has its own
    // placement [scaleX, scaleY, offsetX, offsetY] on the atlas.
    const scale = uv.normalized ? 65535 : 1;
    for (let i = 0; i < n; i++) {
      const place = opts.graphics[Math.round(uv.getY(i) * scale)] || [0, 0, clear[0], clear[1]];
      out[i * 2] = uv1.getX(i) * place[0] + place[2];
      out[i * 2 + 1] = uv1.getY(i) * place[1] + place[3];
    }
  } else {
    const set = opts.print > 0 ? g.getAttribute(`_print_${opts.print}`) : opts.print === 0 ? uv1 : null;
    for (let i = 0; i < n; i++) {
      out[i * 2] = set ? set.getX(i) : clear[0];
      out[i * 2 + 1] = set ? set.getY(i) : clear[1];
    }
  }
  g.setAttribute('uvPrint', new THREE.BufferAttribute(out, 2));

  const uv2 = g.getAttribute('uv2');
  const scratch = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    // No detail UVs (our own pieces): point at a blank corner of the mask.
    scratch[i * 2] = uv2 ? uv2.getX(i) : 0.004;
    scratch[i * 2 + 1] = uv2 ? uv2.getY(i) : 0.004;
  }
  g.setAttribute('uvScratch', new THREE.BufferAttribute(scratch, 2));
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  for (const name of Object.keys(g.attributes)) {
    if (/^(_print_\d+|uv1|uv2|color_1|_inkid|_screen)$/.test(name)) g.deleteAttribute(name);
  }
  return g;
}

// Every joint of the rider, by name.
export function jointsOf(riderScene) {
  const bones = new Map();
  riderScene.traverse((o) => {
    if (o.isBone) bones.set(o.name, o);
  });
  return bones;
}

// A piece's file has its own copy of the armature. Keep only its geometry
// and bind it to the rider's joints, matched by name.
export function bindPiece(slot, pieceScene, bones, holder, material, geometry) {
  const src = firstSkinned(pieceScene);
  if (!src) throw new Error(`${slot}: no skinned mesh in the file`);
  const joints = src.skeleton.bones.map((b) => {
    const mine = bones.get(b.name);
    if (!mine) throw new Error(`${slot}: the rider has no joint "${b.name}"`);
    return mine;
  });
  const skeleton = new THREE.Skeleton(joints, src.skeleton.boneInverses.map((m) => m.clone()));
  const mesh = new THREE.SkinnedMesh(geometry || src.geometry, material);
  mesh.name = `wear:${slot}`;
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  holder.add(mesh);
  mesh.bind(skeleton, src.bindMatrix);
  mesh.userData.restInverses = src.skeleton.boneInverses.map((m) => m.clone());
  return mesh;
}
