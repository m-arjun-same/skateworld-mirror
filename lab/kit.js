// The modelling kit. Own code. Every worn piece and the board is built from
// these few tools, straight onto the kept skeleton's rest pose:
//   loft   a skin stretched over a row of rounded rings (limbs, torsos,
//          helmets, soles); each quad can have its own colour and panel
//   prism  a flat outline pushed out to a thickness (ears, fins, claws)
//   rbox   a box with rounded edges
// and two ways to hang the result on the joints (chain, rigid).
// No page code in here, so it runs in Node for the checks.
import * as THREE from 'three';

const V3 = (a) => (a.isVector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2]));
const spow = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e);
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const lerp = (a, b, t) => a + (b - a) * t;

// ---------- the skeleton's rest pose ----------
// riderScene: the parsed rider file. Returns the joints in the order the
// file binds them, their rest places, and the inverse bind matrices.
export function readRig(riderScene) {
  let standIn = null;
  riderScene.updateMatrixWorld(true);
  riderScene.traverse((o) => {
    if (!standIn && o.isSkinnedMesh) standIn = o;
  });
  if (!standIn) throw new Error('rider: no skeleton in the file');
  const names = standIn.skeleton.bones.map((b) => b.name);
  const index = new Map(names.map((n, i) => [n, i]));
  const world = new Map();
  for (const b of standIn.skeleton.bones) world.set(b.name, b.matrixWorld.clone());
  const need = (n) => {
    if (!world.has(n)) throw new Error(`rider: no joint "${n}"`);
    return world.get(n);
  };
  return {
    names,
    index,
    inverses: standIn.skeleton.boneInverses.map((m) => m.clone()),
    bindMatrix: standIn.bindMatrix.clone(),
    pos: (n) => new THREE.Vector3().setFromMatrixPosition(need(n)),
    mat: (n) => need(n).clone(),
  };
}

// ---------- skin weights ----------
// Our own method. A chain is a row of joints (shoulder, elbow, wrist...).
// At each joint stands a plane across the limb; a vertex belongs to the
// bone before the plane or the one after it, sliding from one to the other
// over `blend` metres either side, with a smooth ramp. So a vertex's weight
// falls off with its distance along the bone from the joint.
// names: bones in order. opts.blend: metres (number or one per joint).
// opts.end: a point past the last joint, to aim the last plane.
// opts.dirs: { k: [x,y,z] } to set a joint's plane direction by hand.
export function chain(rig, names, opts = {}) {
  const P = names.map((n) => rig.pos(n));
  const blend = (k) => (Array.isArray(opts.blend) ? opts.blend[k - 1] : opts.blend) || 0.04;
  const dirs = [];
  for (let k = 1; k < P.length; k++) {
    if (opts.dirs && opts.dirs[k]) {
      dirs[k] = V3(opts.dirs[k]).normalize();
      continue;
    }
    const into = P[k].clone().sub(P[k - 1]);
    const next = k + 1 < P.length ? P[k + 1] : opts.end ? V3(opts.end) : null;
    const out = next ? next.clone().sub(P[k]) : into.clone();
    if (into.lengthSq() < 1e-8) into.copy(out);
    if (out.lengthSq() < 1e-8) out.copy(into);
    dirs[k] = into.normalize().add(out.normalize()).normalize();
  }
  const d = new THREE.Vector3();
  return (p) => {
    const out = [];
    let have = 1;
    for (let k = 1; k < P.length; k++) {
      const b = blend(k);
      const s = smooth(-b, b, d.copy(p).sub(P[k]).dot(dirs[k]));
      out.push([names[k - 1], have * (1 - s)]);
      have *= s;
    }
    out.push([names[names.length - 1], have]);
    return out;
  };
}
export const rigid = (name) => () => [[name, 1]];
// Left chain on the left, right chain on the right, mixed across the middle.
export const sides = (left, right, width = 0.03) => (p) => {
  const t = smooth(-width, width, p.x);
  return [...left(p).map(([n, w]) => [n, w * t]), ...right(p).map(([n, w]) => [n, w * (1 - t)])];
};
// Mix two weightings by a 0..1 function of the point.
export const mixed = (a, b, amount) => (p) => {
  const t = amount(p);
  return [...a(p).map(([n, w]) => [n, w * (1 - t)]), ...b(p).map(([n, w]) => [n, w * t])];
};

// ---------- the mesh being built ----------
export class Build {
  constructor(rig) {
    this.rig = rig;
    this.pos = [];
    this.nor = [];
    this.slot = [];
    this.ink = [];
    this.scr = [];
    this.uvp = [];
    this.pcl = [];
    this.fuv = [];
    this.wfn = [];
    this.idx = [];
    this.weight = null; // current weighting
    this.base = { slot: 0, ink: 0, scr: 0 }; // current paint
    this.stack = [new THREE.Matrix4()];
    this.inks = 1;
    this._n = new THREE.Matrix3();
  }
  // A fresh panel number: the ink pass draws a line where panels meet.
  panel() {
    return this.inks++;
  }
  set(attrs, weight) {
    this.base = { ...this.base, ...attrs };
    if (weight) this.weight = weight;
    return this;
  }
  with(matrix, fn) {
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(matrix));
    fn();
    this.stack.pop();
  }
  // fn(+1) for the left side as written, fn(-1) mirrored to the right.
  mirror(fn) {
    fn(1);
    this.with(new THREE.Matrix4().makeScale(-1, 1, 1), () => fn(-1));
  }
  vert(p, n, a) {
    const m = this.stack[this.stack.length - 1];
    const P = p.clone().applyMatrix4(m);
    const N = n.clone().applyMatrix3(this._n.getNormalMatrix(m)).normalize();
    this.pos.push(P.x, P.y, P.z);
    this.nor.push(N.x, N.y, N.z);
    this.slot.push(a.slot || 0);
    this.ink.push(a.ink || 0);
    this.scr.push(a.scr || 0);
    const uv = a.uvp || null;
    this.uvp.push(uv ? uv[0] : -1, uv ? uv[1] : -1);
    // the sheet cell this print may draw from: nothing outside it is shown
    const pc = uv && a.pcell ? a.pcell : null;
    if (pc) this.pcl.push(Math.min(pc[0], pc[2]), Math.min(pc[1], pc[3]), Math.max(pc[0], pc[2]), Math.max(pc[1], pc[3]));
    else this.pcl.push(-1, -1, -1, -1);
    const f = a.face ? [P.clone().sub(V3(a.face.o)).dot(V3(a.face.x)), P.clone().sub(V3(a.face.o)).dot(V3(a.face.y))] : [0, 0];
    this.fuv.push(f[0], f[1]);
    this.wfn.push(a.weight || this.weight);
    return this.pos.length / 3 - 1;
  }
  tri(a, b, c) {
    this.idx.push(a, b, c);
  }
  get triangles() {
    return this.idx.length / 3;
  }

  // rings: [{ c:[x,y,z], r: number | [side, front] | [side, front, back], n: roundness (2 round, 6 boxy), t: tangent, f: front }]
  // o.segs, o.axis ([0,1,0]) or o.path (tangents follow the centres),
  // o.ref ([0,0,1], where angle 0 points), o.arc [a0,a1] for an open strip,
  // o.capA / o.capB, o.flat (faceted), o.paint(q) -> attrs for one quad,
  //   q = { i, j, rings, segs, a (mid angle, 0 = front), v (0..1 along) }
  // a quad's paint may carry print: { cell:[u0,v0,u1,v1], a:[a0,a1], i:[i0,i1] },
  // or uvfn(point) -> [u,v] together with pcell: the cell it draws from
  loft(rings, o = {}) {
    const segs = o.segs || 16;
    const R = rings.length;
    const open = !!o.arc;
    const a0 = open ? o.arc[0] : -Math.PI;
    const a1 = open ? o.arc[1] : Math.PI;
    const cols = segs + 1;
    const C = rings.map((r) => V3(r.c));
    const ref = V3(o.ref || [0, 0, 1]);
    const axis = V3(o.axis || [0, 1, 0]).normalize();
    const grid = [];
    const T = new THREE.Vector3();
    const F = new THREE.Vector3();
    const S = new THREE.Vector3();
    for (let i = 0; i < R; i++) {
      const ring = rings[i];
      if (ring.t) T.copy(V3(ring.t)).normalize();
      else if (o.path) {
        let lo = i;
        let hi = i;
        while (lo > 0 && C[lo].distanceToSquared(C[i]) < 1e-10) lo--;
        while (hi < R - 1 && C[hi].distanceToSquared(C[i]) < 1e-10) hi++;
        if (lo === i && i > 0) lo = i - 1;
        if (hi === i && i < R - 1) hi = i + 1;
        T.copy(C[hi]).sub(C[lo]);
        if (T.lengthSq() < 1e-10) T.copy(axis);
        T.normalize();
      } else T.copy(axis);
      const want = ring.f ? V3(ring.f) : ref;
      F.copy(want).addScaledVector(T, -want.dot(T));
      if (F.lengthSq() < 1e-8) F.set(1, 0, 0).addScaledVector(T, -T.x);
      F.normalize();
      S.crossVectors(T, F);
      const r = ring.r;
      const rs = Array.isArray(r) ? r[0] : r;
      const rf = Array.isArray(r) ? r[1] : r;
      const rb = Array.isArray(r) ? (r.length > 2 ? r[2] : r[1]) : r;
      const e = 2 / (ring.n || 2);
      const row = [];
      for (let j = 0; j < cols; j++) {
        const a = lerp(a0, a1, j / segs) + (ring.roll || 0);
        const cz = Math.cos(a);
        const p = C[i].clone().addScaledVector(S, rs * spow(Math.sin(a), e)).addScaledVector(F, (cz >= 0 ? rf : rb) * spow(cz, e));
        row.push(p);
      }
      grid.push(row);
    }
    // Smooth normals from the grid, turned to face away from the centre line.
    const normal = (i, j) => {
      const jl = open ? Math.max(0, j - 1) : (j - 1 + segs) % segs;
      const jr = open ? Math.min(segs, j + 1) : (j + 1) % segs;
      let il = Math.max(0, i - 1);
      let ir = Math.min(R - 1, i + 1);
      while (il > 0 && grid[il][j].distanceToSquared(grid[ir][j]) < 1e-12) il--;
      while (ir < R - 1 && grid[il][j].distanceToSquared(grid[ir][j]) < 1e-12) ir++;
      const da = grid[i][jr].clone().sub(grid[i][jl]);
      const dt = grid[ir][j].clone().sub(grid[il][j]);
      const n = da.cross(dt);
      const out = grid[i][j].clone().sub(C[i]);
      if (n.lengthSq() < 1e-16) n.copy(out);
      if (n.dot(out) < 0) n.negate();
      if (o.inside) n.negate();
      return n.normalize();
    };
    const N = grid.map((row, i) => row.map((_, j) => normal(i, j % (open ? cols : segs))));
    const angle = (j) => lerp(a0, a1, j / segs);
    for (let i = 0; i < R - 1; i++) {
      for (let j = 0; j < segs; j++) {
        const q = { i, j, rings: R, segs, a: angle(j + 0.5), v: (i + 0.5) / (R - 1) };
        const paint = o.paint ? o.paint(q) || {} : {};
        if (paint.skip) continue;
        const attrs = { ...this.base, ...paint };
        const corner = (ii, jj) => {
          const a = { ...attrs };
          if (attrs.print) {
            const pr = attrs.print;
            const u = (angle(jj) - pr.a[0]) / (pr.a[1] - pr.a[0]);
            const v = (ii - pr.i[0]) / (pr.i[1] - pr.i[0]);
            a.uvp = [lerp(pr.cell[0], pr.cell[2], u), lerp(pr.cell[1], pr.cell[3], v)];
            a.pcell = pr.cell;
          }
          if (attrs.uvfn) a.uvp = attrs.uvfn(grid[ii][jj]);
          let n = N[ii][jj];
          if (o.flat) n = flat;
          return this.vert(grid[ii][jj], n, a);
        };
        let flat = null;
        if (o.flat) {
          flat = grid[i][j + 1].clone().sub(grid[i][j]).cross(grid[i + 1][j].clone().sub(grid[i][j]));
          if (flat.lengthSq() < 1e-16) flat = grid[i + 1][j + 1].clone().sub(grid[i][j + 1]).cross(grid[i + 1][j].clone().sub(grid[i][j + 1]));
          const mid = grid[i][j].clone().add(grid[i + 1][j + 1]).multiplyScalar(0.5).sub(C[i].clone().add(C[i + 1]).multiplyScalar(0.5));
          if (flat.dot(mid) < 0) flat.negate();
          if (o.inside) flat.negate();
          flat.normalize();
        }
        const A = corner(i, j);
        const B = corner(i, j + 1);
        const Cc = corner(i + 1, j + 1);
        const D = corner(i + 1, j);
        this.tri(A, B, Cc);
        this.tri(A, Cc, D);
      }
    }
    const cap = (i, dir, attrsIn) => {
      const attrs = { ...this.base, ...(attrsIn === true ? {} : attrsIn) };
      // tangent at this end
      let k = i === 0 ? 1 : R - 2;
      while (k > 0 && k < R - 1 && C[k].distanceToSquared(C[i]) < 1e-10) k += i === 0 ? 1 : -1;
      const n = C[i].clone().sub(C[k]);
      if (n.lengthSq() < 1e-10) n.copy(axis).multiplyScalar(dir);
      n.normalize();
      const mid = new THREE.Vector3();
      for (let j = 0; j < segs; j++) mid.add(grid[i][j]);
      mid.multiplyScalar(1 / segs);
      const c = this.vert(mid, n, attrs);
      const ring = [];
      for (let j = 0; j < cols; j++) ring.push(this.vert(grid[i][j], n, attrs));
      for (let j = 0; j < segs; j++) this.tri(c, ring[j], ring[j + 1]);
    };
    if (o.capA) cap(0, -1, o.capA);
    if (o.capB) cap(R - 1, 1, o.capB);
    return this;
  }

  // pts: outline [[u,v],...] in the plane o.at + u*o.u + v*o.v, pushed out
  // along the plane's normal from o.d0 (default -d/2) by o.d. o.bevel
  // shrinks both faces a little so edges catch the light.
  prism(pts, o) {
    const at = V3(o.at || [0, 0, 0]);
    const U = V3(o.u || [1, 0, 0]).normalize();
    const Vv = V3(o.v || [0, 1, 0]).normalize();
    const Nn = new THREE.Vector3().crossVectors(U, Vv).normalize();
    const d = o.d || 0.02;
    const d0 = o.d0 === undefined ? -d / 2 : o.d0;
    const bev = Math.min(o.bevel || 0, d / 2.01);
    const cu = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const cv = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const rad = pts.reduce((s, p) => s + Math.hypot(p[0] - cu, p[1] - cv), 0) / pts.length || 1;
    const P = (p, depth, inset) => {
      const k = 1 - inset / rad;
      return at.clone().addScaledVector(U, cu + (p[0] - cu) * k).addScaledVector(Vv, cv + (p[1] - cv) * k).addScaledVector(Nn, depth);
    };
    const layers = bev > 0 ? [[d0, bev], [d0 + bev, 0], [d0 + d - bev, 0], [d0 + d, bev]] : [[d0, 0], [d0 + d, 0]];
    const attrs = { ...this.base, ...(o.attrs || {}) };
    const n = pts.length;
    const face = (layer, dir) => {
      const nn = Nn.clone().multiplyScalar(dir);
      const c = this.vert(P([cu, cv], layer[0], 0), nn, attrs);
      const ring = pts.map((p) => this.vert(P(p, layer[0], layer[1]), nn, attrs));
      for (let j = 0; j < n; j++) this.tri(c, ring[j], ring[(j + 1) % n]);
    };
    face(layers[0], -1);
    face(layers[layers.length - 1], 1);
    const side = { ...attrs, ...(o.side || {}) };
    for (let l = 0; l < layers.length - 1; l++) {
      for (let j = 0; j < n; j++) {
        const a = P(pts[j], layers[l][0], layers[l][1]);
        const b = P(pts[(j + 1) % n], layers[l][0], layers[l][1]);
        const c = P(pts[(j + 1) % n], layers[l + 1][0], layers[l + 1][1]);
        const e = P(pts[j], layers[l + 1][0], layers[l + 1][1]);
        const nn = b.clone().sub(a).cross(e.clone().sub(a));
        if (nn.lengthSq() < 1e-16) nn.copy(c.clone().sub(b).cross(e.clone().sub(b)));
        const out = a.clone().add(c).multiplyScalar(0.5).sub(P([cu, cv], (layers[l][0] + layers[l + 1][0]) / 2, 0));
        if (nn.dot(out) < 0) nn.negate();
        nn.normalize();
        const i0 = this.vert(a, nn, side);
        const i1 = this.vert(b, nn, side);
        const i2 = this.vert(c, nn, side);
        const i3 = this.vert(e, nn, side);
        this.tri(i0, i1, i2);
        this.tri(i0, i2, i3);
      }
    }
    return this;
  }

  // A rounded box, size [x,y,z] centred at c. o.n roundness, o.bevel.
  rbox(c, size, o = {}) {
    const [sx, sy, sz] = size.map((s) => s / 2);
    const b = Math.min(o.bevel === undefined ? Math.min(sx, sy, sz) * 0.35 : o.bevel, sy * 0.95);
    const k = (r) => Math.max(r - b, r * 0.2);
    const cc = V3(c);
    const at = (y) => [cc.x, cc.y + y, cc.z];
    return this.loft(
      [
        { c: at(-sy), r: [k(sx), k(sz)], n: o.n || 5 },
        { c: at(-sy + b), r: [sx, sz], n: o.n || 5 },
        { c: at(sy - b), r: [sx, sz], n: o.n || 5 },
        { c: at(sy), r: [k(sx), k(sz)], n: o.n || 5 },
      ],
      { segs: o.segs || 12, capA: true, capB: true, paint: o.paint, flat: o.flat },
    );
  }

  // The finished piece: a geometry bound to the rig's joint order.
  finish() {
    const n = this.pos.length / 3;
    // Wind every triangle to agree with its own normals. (Mirrored halves
    // and some caps came out wound the other way; the look turns the normal
    // round on a back-wound face, so those were shaded inside out.)
    {
      const P = this.pos;
      const Nn = this.nor;
      const I = this.idx;
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t] * 3;
        const b = I[t + 1] * 3;
        const c = I[t + 2] * 3;
        const ux = P[b] - P[a];
        const uy = P[b + 1] - P[a + 1];
        const uz = P[b + 2] - P[a + 2];
        const vx = P[c] - P[a];
        const vy = P[c + 1] - P[a + 1];
        const vz = P[c + 2] - P[a + 2];
        const fx = uy * vz - uz * vy;
        const fy = uz * vx - ux * vz;
        const fz = ux * vy - uy * vx;
        const d = fx * (Nn[a] + Nn[b] + Nn[c]) + fy * (Nn[a + 1] + Nn[b + 1] + Nn[c + 1]) + fz * (Nn[a + 2] + Nn[b + 2] + Nn[c + 2]);
        if (d < 0) {
          I[t + 1] = c / 3;
          I[t + 2] = b / 3;
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('slot', new THREE.Float32BufferAttribute(this.slot, 1));
    g.setAttribute('panel', new THREE.Float32BufferAttribute(this.ink, 1));
    g.setAttribute('screen', new THREE.Float32BufferAttribute(this.scr, 1));
    g.setAttribute('uvPrint', new THREE.Float32BufferAttribute(this.uvp, 2));
    g.setAttribute('printCell', new THREE.Float32BufferAttribute(this.pcl, 4));
    g.setAttribute('uvFace', new THREE.Float32BufferAttribute(this.fuv, 2));
    const si = new Uint16Array(n * 4);
    const sw = new Float32Array(n * 4);
    const p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const fn = this.wfn[i];
      if (!fn) throw new Error('a vertex has no weighting');
      p.set(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]);
      const merged = new Map();
      for (const [name, w] of fn(p)) if (w > 1e-4) merged.set(name, (merged.get(name) || 0) + w);
      const top = [...merged].sort((a, b) => b[1] - a[1]).slice(0, 4);
      const sum = top.reduce((s, e) => s + e[1], 0);
      if (!(sum > 0)) throw new Error('a vertex has zero weight');
      top.forEach(([name, w], k) => {
        const j = this.rig.index.get(name);
        if (j === undefined) throw new Error(`no joint "${name}"`);
        si[i * 4 + k] = j;
        sw[i * 4 + k] = w / sum;
      });
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.idx), 1) : new THREE.BufferAttribute(new Uint16Array(this.idx), 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

// Colour and panel ids for one wearer, on a private copy of a piece.
// colours: one hex per slot. seed: keeps two pieces' panels apart.
// skin: the slots that are bare skin; their vertices are marked -1 in
// 'screen' (unless they already carry a drawn face), which the look reads
// to shade skin warmly.
export function dress(source, colours, seed, skin) {
  const g = source.clone();
  if (skin && skin.length) {
    const sl = g.getAttribute('slot');
    const sc = g.getAttribute('screen');
    for (let i = 0; i < sl.count; i++) if (sc.getX(i) === 0 && skin.includes(Math.round(sl.getX(i)))) sc.setX(i, -1);
  }
  const slot = g.getAttribute('slot');
  const panel = g.getAttribute('panel');
  const n = slot.count;
  const col = new Float32Array(n * 3);
  const ids = new Uint8Array(n * 3);
  const table = colours.map((h) => new THREE.Color(h));
  const miss = new THREE.Color(1, 0, 1);
  for (let i = 0; i < n; i++) {
    const c = table[Math.round(slot.getX(i))] || miss;
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
    const id = Math.round(panel.getX(i)) + seed * 37;
    ids[i * 3] = (id * 53 + 17) % 251 + 2;
    ids[i * 3 + 1] = (id * 97 + 61) % 241 + 2;
    ids[i * 3 + 2] = (id * 151 + 29) % 239 + 2;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('inkId', new THREE.BufferAttribute(ids, 3, true));
  return g;
}
