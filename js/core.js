// Shared helpers: renderer-independent maths, geometry, materials, pathfinding.
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const scene = new THREE.Scene();

// ---------- materials ----------
const matCache = {};
function M(color, rough = .75, metal = 0, extra) {
  const key = color + '|' + rough + '|' + metal + (extra ? JSON.stringify(extra) : '');
  return matCache[key] ||= new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
}
const glow = (color, i = 1.6) => M(color, .5, 0, { emissive: color, emissiveIntensity: i });

// ---------- geometry ----------
const geoCache = {};
// Box with properly rounded edges and smooth normals.
function rbox(w, h, d) { const key = [w, h, d].join(); return geoCache[key] ||= new THREE.BoxGeometry(w, h, d); }
function add(parent, geo, mat, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
  parent.add(m); return m;
}
const box = (p, w, h, d, mat, x, y, z, r) => add(p, rbox(w, h, d, r), mat, x, y, z);
const cyl = (p, r1, r2, h, mat, x, y, z, seg = 28) => add(p, new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);
const ball = (p, r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = add(p, new THREE.SphereGeometry(r, 24, 18), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
const caps = (p, r, len, mat, x, y, z) => add(p, new THREE.CapsuleGeometry(r, len, 8, 18), mat, x, y, z);
const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };

// Collapse all static meshes under a node into one mesh per material. Nodes flagged `keep` stay separate.
function merge(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), buckets = new Map(), dead = [];
  (function walk(o) {
    for (const c of o.children) {
      if (c.userData.keep) continue;
      if (c.isMesh && !c.isInstancedMesh) {
        const k = c.material.uuid + c.castShadow;
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(c); dead.push(c);
      }
      walk(c);
    }
  })(root);
  const v = V(), nm = new THREE.Matrix3(), m4 = new THREE.Matrix4(), out = [];
  for (const list of buckets.values()) {
    const P = [], N = [], U = [], I = [];
    for (const m of list) {
      const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, base = P.length / 3;
      m4.multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(m4);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m4); P.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
        U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i));
      else for (let i = 0; i < p.count; i++) I.push(base + i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    const m = new THREE.Mesh(g, list[0].material);
    m.castShadow = list[0].castShadow; m.receiveShadow = true; out.push(m);
  }
  dead.forEach(m => m.parent.remove(m));
  out.forEach(m => root.add(m));
  return root;
}

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// ---------- pathfinding: A* on a quarter-metre grid ----------
const GX = 104, GZ = 64, CELL = .25, OX = -13, OZ = -8;
const blocked = new Uint8Array(GX * GZ);
const BODY = .22;
function block(x, z, w, d) {
  const x0 = Math.floor((x - w / 2 - BODY - OX) / CELL), x1 = Math.floor((x + w / 2 + BODY - OX) / CELL);
  const z0 = Math.floor((z - d / 2 - BODY - OZ) / CELL), z1 = Math.floor((z + d / 2 + BODY - OZ) / CELL);
  for (let j = Math.max(0, z0); j <= Math.min(GZ - 1, z1); j++) for (let i = Math.max(0, x0); i <= Math.min(GX - 1, x1); i++) blocked[j * GX + i] = 1;
}
const cellOf = (x, z) => [clamp(Math.floor((x - OX) / CELL), 0, GX - 1), clamp(Math.floor((z - OZ) / CELL), 0, GZ - 1)];
const walkable = (x, z) => { const [i, j] = cellOf(x, z); return x > OX && z > OZ && x < -OX && z < -OZ && !blocked[j * GX + i]; };
function freeCell(x, z) {
  const [i, j] = cellOf(x, z);
  for (let r = 0; r < 14; r++) {
    let best = -1, bd = 1e9;
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
      const p = i + a, q = j + b;
      if (p < 0 || q < 0 || p >= GX || q >= GZ || blocked[q * GX + p]) continue;
      const d = a * a + b * b; if (d < bd) { bd = d; best = q * GX + p; }
    }
    if (best >= 0) return best;
  }
  return j * GX + i;
}
function clearLine(ax, az, bx, bz) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .1);
  for (let i = 0; i <= n; i++) if (!walkable(mix(ax, bx, i / n), mix(az, bz, i / n))) return false;
  return true;
}
function findPath(ax, az, bx, bz) {
  const s = freeCell(ax, az), t = freeCell(bx, bz), tx = t % GX, tz = (t / GX) | 0;
  const g = new Float32Array(GX * GZ).fill(1e9), from = new Int32Array(GX * GZ).fill(-1), done = new Uint8Array(GX * GZ);
  const heap = [[0, s]]; g[s] = 0;
  const push = e => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top; };
  while (heap.length) {
    const c = pop()[1]; if (done[c]) continue; done[c] = 1; if (c === t) break;
    const x = c % GX, z = (c / GX) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= GX || nz >= GZ) continue;
      const n = nz * GX + nx; if (blocked[n] || done[n]) continue;
      if (dx && dz && (blocked[z * GX + nx] || blocked[nz * GX + x])) continue;
      const cost = g[c] + (dx && dz ? 1.414 : 1);
      if (cost < g[n]) { g[n] = cost; from[n] = c; push([cost + Math.hypot(nx - tx, nz - tz), n]); }
    }
  }
  const pts = [];
  for (let c = t; c >= 0; c = from[c]) pts.push([OX + (c % GX + .5) * CELL, OZ + (((c / GX) | 0) + .5) * CELL]);
  pts.reverse();
  if (walkable(bx, bz)) pts.push([bx, bz]);
  // Pull the string tight so people walk in natural lines rather than along the grid.
  const out = []; let cur = [ax, az], i = 0;
  while (i < pts.length) {
    let k = i; for (let j = pts.length - 1; j > i; j--) if (clearLine(cur[0], cur[1], pts[j][0], pts[j][1])) { k = j; break; }
    out.push(cur = pts[k]); i = k + 1;
  }
  return out;
}
