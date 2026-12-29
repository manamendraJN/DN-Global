/**
 * Builds the 3D AC for the Home page: src/assets/hero/ac-model.bin
 * A wall unit, 900 x 285 x 210 mm (1 unit here = 100 mm). The shape is made from curves, the soft shading in the
 * corners is worked out once, and everything is packed small.
 * The website draws it live with src/scripts/ac-3d.ts and does not need this file or three.js.
 */
import * as THREE from "three";
import { mergeVertices, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { MeshBVH } from "three-mesh-bvh";
import { gzipSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const OUT = process.argv[2];
const PART = { still: 0, flap: 1, fan: 2, vane: 3 };
const MAT = { shell: 0, flap: 1, dark: 2, fin: 3, trim: 4 };
/** Half the width, and where the end pieces begin */
const HALF = 4.5, SEAM = 4.2;
// Keep these the same as in src/scripts/ac-3d.ts
const HINGE = { y: -1.39, z: 1.0, open: 1.14 };
const FAN = { y: -0.4, z: 0.98 };
const VANES = { count: 17, step: 0.4875, z: 1.25 };

/* ---------- Side view. Points are [depth z, height y] ---------- */
const path = (draw, detail = 13) => {
  const p = new THREE.Path();
  draw(p);
  return p.getPoints(detail).map((v) => [v.x, v.y]).filter((v, i, a) => !i || Math.hypot(v[0] - a[i - 1][0], v[1] - a[i - 1][1]) > 1e-4);
};
const front = path((p) => {
  p.moveTo(0, 1.42); p.lineTo(1.2, 1.42);
  p.bezierCurveTo(1.72, 1.42, 1.97, 1.24, 2.04, 0.84); p.bezierCurveTo(2.1, 0.46, 2.11, 0.02, 2.06, -0.5);
});
const chin = path((p) => { p.moveTo(2.06, -0.5); p.bezierCurveTo(2.01, -0.92, 1.66, -1.32, 1.0, -1.42); }, 20);
const duct = path((p) => {
  p.moveTo(1.98, -0.56); p.lineTo(1.74, -0.55);
  p.bezierCurveTo(1.45, -0.53, 1.3, -0.1, 0.98, -0.02); p.bezierCurveTo(0.66, 0.06, 0.5, -0.3, 0.62, -0.7); p.bezierCurveTo(0.7, -1.0, 0.8, -1.2, 0.84, -1.38);
}, 9);

/** Moves every point of a line sideways. Positive = to the left of the direction of travel */
const shift = (line, by, closed = false) => line.map((q, i) => {
  const a = line[closed ? (i + line.length - 1) % line.length : Math.max(0, i - 1)], b = line[closed ? (i + 1) % line.length : Math.min(line.length - 1, i + 1)];
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, d = typeof by === "function" ? by(i / (line.length - 1)) : by;
  return [q[0] - (dy / l) * d, q[1] + (dx / l) * d];
});

/** Pulls a closed side view along the width. r0 and r1 round the two ends off. */
const loft = (outline, x0, x1, r0 = 0, r1 = 0, spans = 12) => {
  let line = outline;
  if (THREE.ShapeUtils.area(line.map((q) => new THREE.Vector2(...q))) < 0) line = [...line].reverse(); // now anticlockwise: left = inside
  const at = [], round = (r) => (r > 0.1 ? 7 : r ? 2 : 0);
  for (let i = 0; i < round(r0); i++) { const a = (1 - i / round(r0)) * (Math.PI / 2); at.push([x0 + r0 * (1 - Math.sin(a)), r0 * (1 - Math.cos(a))]); }
  // Closer together near the ends, where the soft shading changes most
  for (let i = 0; i <= spans; i++) { const t = i / spans, e = spans > 4 ? t - Math.sin(t * Math.PI * 2) * 0.11 : t; at.push([x0 + r0 + (x1 - r1 - x0 - r0) * e, 0]); }
  for (let i = 1; i <= round(r1); i++) { const a = (i / round(r1)) * (Math.PI / 2); at.push([x1 - r1 * (1 - Math.sin(a)), r1 * (1 - Math.cos(a))]); }
  const rings = at.map(([x, d]) => (d ? shift(line, d, true) : line).map(([z, y]) => [x, y, z])), out = [], n = line.length;
  for (let s = 0; s + 1 < rings.length; s++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [a, b, c, d] = [rings[s][i], rings[s][j], rings[s + 1][j], rings[s + 1][i]];
    out.push(...a, ...c, ...b, ...a, ...d, ...c);
  }
  for (const [ring, flip] of [[rings[0], false], [rings.at(-1), true]])
    for (const f of THREE.ShapeUtils.triangulateShape(ring.map(([, y, z]) => new THREE.Vector2(z, y)), [])) out.push(...(flip ? [f[0], f[2], f[1]] : f).flatMap((i) => ring[i]));
  return toCreasedNormals(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(out, 3)), 0.5);
};

const pieces = [];
const add = (g, mat, part = PART.still) => {
  g = g.index ? g.toNonIndexed() : g;
  g.deleteAttribute("uv");
  pieces.push({ g, mat, part });
};

/* ---------- The parts ---------- */
const lip = path((p) => { p.moveTo(2.06, -0.5); p.quadraticCurveTo(2.05, -0.56, 1.98, -0.56); }, 5);
add(loft([...front, ...lip.slice(1), ...duct.slice(1), [0, -1.36]], -SEAM, SEAM), MAT.shell);
const end = [...front, ...chin.slice(1), [0, -1.36]];
add(loft(end, -HALF, -SEAM, 0.17, 0, 2), MAT.shell);
add(loft(end, SEAM, HALF, 0, 0.17, 2), MAT.shell);
add(new THREE.BoxGeometry(SEAM * 2, 0.026, 0.03, 12).translate(0, -0.452, 2.053), MAT.trim);

// Inside: a dark duct with closed ends, a drum fan at the back and upright vanes that steer the air
add(loft([...shift(duct, 0.006), ...shift(duct, 0.03).reverse()], -SEAM, SEAM), MAT.dark);
for (const x of [-SEAM, SEAM - 0.012]) add(loft(duct, x + 0.001, x + 0.011, 0, 0, 1), MAT.dark);
add(new THREE.CylinderGeometry(0.2, 0.2, 8.3, 24, 1).rotateZ(Math.PI / 2).translate(0, FAN.y, FAN.z), MAT.dark, PART.fan);
for (let i = 0; i < 30; i++) {
  const a = (i / 30) * Math.PI * 2;
  add(new THREE.BoxGeometry(8.3, 0.01, 0.085).rotateX(-a + 0.7).translate(0, FAN.y + Math.sin(a) * 0.25, FAN.z + Math.cos(a) * 0.25), MAT.fin, PART.fan);
}
const vane = path((p) => { p.moveTo(1.62, -0.7); p.quadraticCurveTo(1.28, -0.62, 1.12, -0.72); p.quadraticCurveTo(0.86, -0.92, 0.9, -1.16); p.quadraticCurveTo(1.16, -1.16, 1.3, -1.06); p.quadraticCurveTo(1.52, -0.9, 1.62, -0.7); }, 5).slice(0, -1);
for (let i = 0; i < VANES.count; i++) { const x = (i - (VANES.count - 1) / 2) * VANES.step; add(loft(vane, x - 0.013, x + 0.013, 0.006, 0.006, 1), MAT.fin, PART.vane); }

// The flap is cut from the same curve as the ends, so it closes flush
const skin = chin.slice(1, -1);
add(loft([...skin, ...shift(skin, (t) => -(0.03 + 0.05 * Math.sin(Math.PI * t))).reverse()], -SEAM + 0.014, SEAM - 0.014, 0.012, 0.012), MAT.flap, PART.flap);

/* ---------- Soft corner shading, once with the flap shut and once with it open ---------- */
const openFlap = new THREE.Matrix4().makeTranslation(0, HINGE.y, HINGE.z).multiply(new THREE.Matrix4().makeRotationX(HINGE.open)).multiply(new THREE.Matrix4().makeTranslation(0, -HINGE.y, -HINGE.z));
const posed = (p, open) => (open && p.part === PART.flap ? p.g.clone().applyMatrix4(openFlap) : p.g);
const shade = (open) => {
  const all = [...new THREE.PlaneGeometry(40, 40).translate(0, 0, -0.01).toNonIndexed().attributes.position.array]; // the wall
  for (const p of pieces) for (const v of posed(p, open).attributes.position.array) all.push(v);
  const bvh = new MeshBVH(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(all, 3)));
  const ray = new THREE.Ray(), n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), N = 256, seen = new Map();
  return pieces.map((p) => {
    const g = posed(p, open), pos = g.attributes.position, nor = g.attributes.normal;
    return Array.from({ length: pos.count }, (_, i) => {
      const key = [pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i)].map((v) => v.toFixed(3)).join();
      if (seen.has(key)) return seen.get(key);
      n.fromBufferAttribute(nor, i).normalize();
      t.set(Math.abs(n.x) > 0.8 ? 0 : 1, Math.abs(n.x) > 0.8 ? 1 : 0, 0).cross(n).normalize(); b.crossVectors(n, t);
      let free = 0;
      for (let k = 0; k < N; k++) {
        const r = Math.sqrt((k + 0.5) / N), a = k * 2.399963;
        ray.direction.copy(n).multiplyScalar(Math.sqrt(1 - r * r)).addScaledVector(t, r * Math.cos(a)).addScaledVector(b, r * Math.sin(a));
        ray.origin.fromBufferAttribute(pos, i).addScaledVector(n, 0.012);
        const hit = bvh.raycastFirst(ray, THREE.DoubleSide);
        free += hit && hit.distance < 5 ? Math.min(1, hit.distance / 5) ** 0.8 * 0.5 : 1;
      }
      seen.set(key, free / N);
      return free / N;
    });
  });
};
const shut = shade(false), open = shade(true);

/* ---------- Pack: whole numbers instead of decimals, same kind of data side by side, then gzip ---------- */
const pos = [], nor = [], info = [], ao = [], index = [];
let base = 0;
pieces.forEach((p, k) => {
  const g = p.g.clone();
  g.setAttribute("ao", new THREE.Float32BufferAttribute(shut[k].flatMap((v, i) => [v, open[k][i]]), 2));
  const m = mergeVertices(g, 1e-3), P = m.attributes.position, N = m.attributes.normal, A = m.attributes.ao;
  for (let i = 0; i < P.count; i++) {
    pos.push(...[P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.round(v * 6000)));
    nor.push(...[N.getX(i), N.getY(i), N.getZ(i), 0].map((v) => Math.round(v * 127)));
    info.push(p.mat, p.part);
    ao.push(Math.round(A.getX(i) * 255), Math.round(A.getY(i) * 255));
  }
  for (const i of m.index.array) index.push(i + base);
  base += P.count;
});
if (base > 65535) throw new Error("too many points");
const raw = Buffer.concat([new Uint32Array([base, index.length]), new Int16Array(pos.length % 2 ? [...pos, 0] : pos), new Int8Array(nor), new Uint8Array(info), new Uint8Array(ao), new Uint16Array(index)].map((a) => Buffer.from(a.buffer)));
const small = gzipSync(raw, { level: 9 });
writeFileSync(OUT, small);
console.log(`${base} points, ${index.length / 3} triangles, ${(small.length / 1024).toFixed(1)} KB`);
