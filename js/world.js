// The building: main office, fun room, kitchen, furniture and lighting.
const WOOD = M('#b97a4a', .6), WALNUT = M('#5d3825', .45), WHITE = M('#f7f3ec', .7), INK = M('#22282e', .5), STEEL = M('#aeb6ba', .3, .8),
  CORAL = M('#f2603f', .7), TEAL = M('#1f7d78', .7), PLUM = M('#43285c', .85), MUSTARD = M('#eeb13c', .7), LEAF = M('#3f8f52', .7), LEAF2 = M('#2f7446', .7), CLAY = M('#c9684a', .8), DARKPLUM = M('#2c1940', .9);

const solids = group(scene), walls = [], spots = {}, seats = [], anim = [];

// --- textures ---
const oak = canvasTex(1024, 1024, (c, w, h) => {
  const tones = ['#dcb68a', '#d3a977', '#e2c097', '#cfa271', '#d9b084'];
  for (let y = 0, r = 0; y < h; y += 64, r++) for (let x = -(r * 197 % 380); x < w; x += 380) {
    c.fillStyle = tones[(r * 7 + ((x + 999) >> 5)) % 5]; c.fillRect(x, y, 380, 64);
    c.strokeStyle = 'rgba(110,65,25,.13)'; c.lineWidth = 1.5;
    for (let k = 0; k < 7; k++) { const yy = y + 5 + k * 8.5; c.beginPath(); c.moveTo(x + 4, yy); c.bezierCurveTo(x + 120, yy + rnd(-6, 6), x + 250, yy + rnd(-6, 6), x + 376, yy); c.stroke(); }
    c.strokeStyle = 'rgba(80,45,20,.38)'; c.lineWidth = 2; c.strokeRect(x, y, 380, 64);
  }
}, [3, 3]);
const fabric = (base, dot) => canvasTex(128, 128, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = dot + (Math.random() * .22) + ')'; c.fillRect(rnd(w), rnd(h), 2, 2); } }, [8, 8]);

// --- floors ---
box(solids, 26.5, .5, 16.5, M('#efe6d8', .8), 0, -.27, 0, .12);
{
  const f = add(scene, new THREE.PlaneGeometry(26, 16), new THREE.MeshStandardMaterial({ map: oak, roughness: .55 }), 0, 0, 0, false); f.rotation.x = -Math.PI / 2;
  const g = add(scene, new THREE.PlaneGeometry(9, 10), new THREE.MeshStandardMaterial({ map: fabric('#6a4390', 'rgba(255,190,240,'), roughness: .95 }), 8.5, .008, -3, false); g.rotation.x = -Math.PI / 2;
  const tile = canvasTex(256, 256, (c, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#f3eee4' : '#9fd0c9'; c.fillRect(i * 64, j * 64, 64, 64); } c.strokeStyle = 'rgba(60,90,90,.25)'; for (let i = 0; i <= 4; i++) { c.strokeRect(i * 64, 0, 0, w); c.strokeRect(0, i * 64, w, 0); } }, [4.5, 1]);
  const k = add(scene, new THREE.PlaneGeometry(9, 2), new THREE.MeshStandardMaterial({ map: tile, roughness: .35 }), 8.5, .008, 3, false); k.rotation.x = -Math.PI / 2;
  const gr = add(scene, new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: .22 }), 0, -.52, 0, false); gr.rotation.x = -Math.PI / 2;
}
function rug(x, z, w, d, base, dot) { box(solids, w, .03, d, new THREE.MeshStandardMaterial({ map: fabric(base, dot), roughness: 1 }), x, .012, z, .015).castShadow = false; }
rug(-8.6, -2.6, 5.6, 4.6, '#e9ddca', 'rgba(130,95,60,'); rug(-2.2, -2.6, 5.6, 4.6, '#e9ddca', 'rgba(130,95,60,');
rug(-3.6, 5, 3.8, 3.4, '#f2805f', 'rgba(255,235,220,'); rug(10.6, 6, 4, 3, '#eeb13c', 'rgba(255,250,220,'); rug(-10.6, 4.6, 3, 3.6, '#2c8a84', 'rgba(210,255,245,');

// --- outer and cutaway walls. n is the outward normal; walls between you and the room drop to a kerb. ---
const H = 3.1;
function wall(x, z, len, ry, n, mat, build) {
  const g = group(scene, x, 0, z, ry); g.userData.n = n; g.userData.h = 1;
  box(g, len, H, .2, mat, 0, H / 2, 0, .03); box(g, len, .14, .24, WHITE, 0, .07, 0, .02); box(g, len + .04, .08, .26, WHITE, 0, H, 0, .03);
  build && build(g); merge(g); walls.push(g); return g;
}
const skyline = canvasTex(1024, 512, (c, w, h) => {
  const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#6fbfe6'); s.addColorStop(.65, '#cdeaf0'); s.addColorStop(1, '#ffe3c2'); c.fillStyle = s; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,255,255,.85)'; for (const [x, y, r] of [[150, 110, 34], [195, 100, 46], [245, 116, 32], [660, 80, 30], [700, 70, 42], [748, 84, 30]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  for (const [col, base, n] of [['#a9cbd6', 190, 17], ['#7da9ba', 130, 14]]) for (let i = 0; i < n; i++) {
    const bw = w / n, bh = base + (i * 73 % 110) - 30; c.fillStyle = col; c.fillRect(i * bw, h - bh, bw - 6, bh);
    c.fillStyle = 'rgba(255,248,214,.7)'; for (let y = h - bh + 14; y < h - 10; y += 20) for (let x = i * bw + 8; x < (i + 1) * bw - 16; x += 14) if ((x * 7 + y * 3 | 0) % 3) c.fillRect(x, y, 6, 9);
  }
});
const winMat = new THREE.MeshStandardMaterial({ map: skyline, emissiveMap: skyline, emissive: '#ffffff', emissiveIntensity: .62, roughness: .2 });
function win(g, x, w = 3.2, side = 1) {
  add(g, new THREE.PlaneGeometry(w, 1.75), winMat, x, 1.75, .105 * side, false);
  for (const dx of [-w / 2, 0, w / 2]) box(g, .07, 1.85, .1, WHITE, x + dx, 1.75, .12, .02);
  for (const y of [.86, 2.64]) box(g, w + .12, .08, .16, WHITE, x, y, .13, .02);
}
function signTex(text, font, color, w = 1024, h = 256, bg) {
  return canvasTex(w, h, c => { if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); } c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; if (!bg) { c.shadowColor = color; c.shadowBlur = 26; } c.fillText(text, w / 2, h / 2); if (!bg) { c.shadowBlur = 0; c.fillStyle = '#fff'; c.globalAlpha = .75; c.fillText(text, w / 2, h / 2); } });
}
function sign(g, tex, w, h, x, y, z) { const m = add(g, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }), x, y, z, false); m.receiveShadow = false; return m; }
function shelf(g, x, y, w) {
  box(g, w, .05, .26, WOOD, x, y, .22, .015);
  const cols = [CORAL, TEAL, MUSTARD, WHITE, INK, PLUM]; let px = x - w / 2 + .1, i = Math.abs(x * 3 + y * 5 | 0);
  while (px < x + w / 2 - .3) { const t = .05 + (i * 13 % 4) * .012, hh = .22 + (i * 7 % 5) * .025; box(g, t, hh, .17, cols[i % 6], px, y + .03 + hh / 2, .22, .008); px += t + .008; i++; }
  cyl(g, .07, .055, .11, CLAY, x + w / 2 - .13, y + .08, .22); for (let k = 0; k < 7; k++) ball(g, .055, k % 2 ? LEAF : LEAF2, x + w / 2 - .13 + Math.sin(k * 2.4) * .06, y + .18 + (k % 3) * .04, .22 + Math.cos(k * 2.4) * .06);
}
const cream = M('#f4ebdd', .85), tealWall = M('#21827c', .85);
wall(-4.5, -8.1, 17, 0, [0, -1], cream, g => { win(g, -6.2); win(g, -2.3); win(g, 1.6); win(g, 5.6); });
wall(8.5, -8.1, 9, 0, [0, -1], PLUM, g => {
  sign(g, signTex('fun room', '600 170px Fredoka, sans-serif', '#ff6fb1'), 4.2, 1.05, -.1, 2.45, .16);
  // cue rack
  box(g, 1.1, .1, .1, WALNUT, -2.6, .75, .15, .02); box(g, 1.1, .1, .1, WALNUT, -2.6, 1.55, .15, .02);
  for (let i = 0; i < 5; i++) { cyl(g, .009, .018, 1.4, WOOD, -3 + i * .2, 1.3, .2, 10); cyl(g, .02, .02, .35, INK, -3 + i * .2, .75, .2, 10); }
  // dartboard
  for (const [r, m, z] of [[.36, INK, .12], [.29, WHITE, .14], [.22, CORAL, .15], [.14, WHITE, .16], [.05, CORAL, .17]]) cyl(g, r, r, .04, m, .6, 1.5, z, 40).rotation.x = Math.PI / 2;
  for (const [x, y] of [[.63, 1.56], [.5, 1.44], [.71, 1.45]]) { cyl(g, .008, .008, .16, STEEL, x, y, .26, 8).rotation.x = Math.PI / 2; ball(g, .025, MUSTARD, x, y, .35); }
});
wall(-13.1, 0, 16.4, Math.PI / 2, [-1, 0], tealWall, g => {
  sign(g, signTex('Corner Pocket', '600 150px Fredoka, sans-serif', '#fff3dc', 1200, 256, '#21827c'), 4.6, .98, 4.6, 2.35, .105);
  shelf(g, 1.4, 1.35, 2.4); shelf(g, 1.4, 1.95, 2.4);
  // whiteboard
  box(g, 2.7, 1.5, .06, STEEL, -3.6, 1.6, .13, .03); box(g, 2.58, 1.38, .06, M('#fdfdfb', .25), -3.6, 1.6, .145, .02); box(g, 1, .04, .1, STEEL, -3.6, .86, .2, .015);
  const wb = canvasTex(512, 272, (c, w, h) => { c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = '#22282e'; c.font = '600 34px Fredoka, sans-serif'; c.fillStyle = '#22282e'; c.fillText('Sprint plan', 24, 46); c.strokeStyle = '#1f7d78'; c.strokeRect(30, 80, 110, 60); c.strokeRect(200, 80, 110, 60); c.strokeRect(370, 80, 110, 60); c.beginPath(); c.moveTo(146, 110); c.lineTo(192, 110); c.moveTo(316, 110); c.lineTo(362, 110); c.stroke(); c.strokeStyle = '#f2603f'; c.beginPath(); c.moveTo(40, 240); c.bezierCurveTo(140, 240, 160, 190, 240, 205); c.bezierCurveTo(330, 220, 350, 170, 470, 165); c.stroke(); });
  sign(g, wb, 2.4, 1.27, -3.6, 1.6, .18);
});
wall(13.1, -3, 10, -Math.PI / 2, [1, 0], PLUM);
wall(13.1, 5.05, 6.1, -Math.PI / 2, [1, 0], cream, g => win(g, 0, 3.4));
wall(-4.5, 8.1, 17, Math.PI, [0, 1], cream, g => { win(g, -5); win(g, 0); win(g, 5); });
wall(8.5, 8.1, 9, Math.PI, [0, 1], cream, g => win(g, 0));
// partition between fun room and kitchen: plum inside, tile outside
wall(8.55, 2, 9, 0, [0, 1], PLUM);
block(8.5, 2, 9, .3);

// --- glass front of the fun room, with a doorway ---
const GLASS = new THREE.MeshStandardMaterial({ color: '#cfeaf2', transparent: true, opacity: .16, roughness: .05, metalness: .2, depthWrite: false });
{
  const g = group(solids, 4, 0, 0), D0 = -1.25, D1 = .55;
  const frame = (z0, z1) => { const L = z1 - z0, z = (z0 + z1) / 2; add(g, new THREE.BoxGeometry(.04, 2.5, L), GLASS, 0, 1.25, z, false); box(g, .1, .1, L, INK, 0, .05, z, .02); block(4, z, .15, L); for (let k = 0; k <= Math.max(1, Math.round(L / 1.6)); k++) box(g, .08, 2.55, .06, INK, 0, 1.27, z0 + L * k / Math.max(1, Math.round(L / 1.6)), .02); };
  frame(-8, D0); frame(D1, 2); box(g, .1, .1, 10, INK, 0, 2.55, -3, .02);
  const s = sign(scene, signTex('Pool table this way', '500 92px Fredoka, sans-serif', '#ffd46b'), 2.2, .55, 3.9, 2.88, -.35); s.rotation.y = -Math.PI / 2;
  const s2 = s.clone(); s2.position.x = 4.1; s2.rotation.y = Math.PI / 2; s2.material = s.material.clone(); s2.material.map = signTex('Back to work', '500 92px Fredoka, sans-serif', '#8ff0e2'); scene.add(s2);
}

// --- plants ---
function plant(x, z, s = 1, kind = 0) {
  const g = group(solids, x, 0, z, x * 3); g.scale.setScalar(s);
  cyl(g, .24, .18, .42, kind ? WHITE : CLAY, 0, .21, 0); cyl(g, .21, .21, .03, M('#4a3324', 1), 0, .42, 0);
  const leaf = new THREE.SphereGeometry(1, 14, 10);
  for (let i = 0; i < (kind ? 13 : 17); i++) {
    const a = i * 2.4, up = i / 16, m = add(g, leaf, i % 2 ? LEAF : LEAF2);
    if (kind) { m.scale.set(.07, .5 - up * .1, .025); m.position.set(Math.cos(a) * .11, .8 + up * .12, Math.sin(a) * .11); m.rotation.set(Math.sin(a) * .28, -a, -Math.cos(a) * .3); }
    else { const r = .3 - up * .12; m.scale.set(.19, .035, .11); m.position.set(Math.cos(a) * r, .66 + up * .75, Math.sin(a) * r); m.rotation.set(0, -a, .55 - up * .3); }
  }
  if (!kind) cyl(g, .025, .035, .9, WOOD, 0, .85, 0);
  block(x, z, .4 * s, .4 * s);
}
plant(-12.3, -7.3, 1.3); plant(3.2, -7.3, 1.25, 1); plant(-5.4, -7.4, 1, 1); plant(-12.3, 7.3, 1.2, 1); plant(3.2, 1.3, 1); plant(12.4, 7.4, 1.3); plant(-6.6, 6.6, 1, 1); plant(4.7, 7.3, 1.1, 1); plant(-.8, 6.6, .95);

// --- desks ---
const screenTex = [
  canvasTex(256, 320, (c, w, h) => { c.fillStyle = '#15202b'; c.fillRect(0, 0, w, h); const k = ['#ff8a6b', '#7fe0d3', '#ffd46b', '#c7d3dd', '#d59bff']; for (let y = 10, i = 0; y < h - 4; y += 12, i++) { let x = 12 + [0, 14, 28, 28, 14][i % 5]; for (let j = 0; j < 1 + (i * 7 % 4); j++) { const l = 16 + (i * 31 + j * 17) % 44; c.fillStyle = k[(i * 3 + j) % 5]; c.fillRect(x, y, l, 6); x += l + 8; } } }, [1, .5]),
  canvasTex(256, 160, (c, w, h) => { c.fillStyle = '#f7f3ff'; c.fillRect(0, 0, w, h); c.fillStyle = '#322048'; c.fillRect(0, 0, 40, h); c.fillStyle = '#ff6f4d'; c.beginPath(); c.roundRect(56, 18, 110, 70, 10); c.fill(); c.fillStyle = '#23a095'; c.beginPath(); c.arc(208, 52, 30, 0, TAU); c.fill(); c.fillStyle = '#ffd46b'; c.beginPath(); c.roundRect(56, 102, 60, 40, 8); c.fill(); c.fillStyle = '#c9b8ea'; c.beginPath(); c.roundRect(128, 102, 108, 40, 8); c.fill(); }),
  canvasTex(256, 160, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f7d78'; [40, 62, 50, 84, 72, 100, 118].forEach((b, i) => c.fillRect(18 + i * 32, h - 14 - b, 20, b)); c.strokeStyle = '#f2603f'; c.lineWidth = 5; c.beginPath(); [90, 74, 80, 50, 58, 34, 20].forEach((y, i) => c.lineTo(28 + i * 32, y)); c.stroke(); }),
  canvasTex(256, 160, (c, w, h) => { c.fillStyle = '#eef6f4'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { const r = i % 2; c.fillStyle = r ? '#1f7d78' : '#fff'; c.beginPath(); c.roundRect(r ? 110 : 14, 10 + i * 30, 130, 22, 10); c.fill(); c.fillStyle = r ? '#bff0e8' : '#9fb0ae'; c.fillRect((r ? 110 : 14) + 12, 18 + i * 30, 60 + i * 9 % 40, 5); } })
];
const screenMats = screenTex.map(t => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .75, roughness: .25 }));
const screenOff = M('#1b2430', .2, .2);
anim.push((t) => { screenTex[0].offset.y = -(t * .02 % 1); });

function chair(g, mat) {
  const c = group(g); c.userData.keep = true;
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, l = box(c, .28, .035, .05, INK, Math.cos(a) * .14, .08, Math.sin(a) * .14, .015); l.rotation.y = -a; ball(c, .035, INK, Math.cos(a) * .27, .035, Math.sin(a) * .27); }
  cyl(c, .025, .025, .3, STEEL, 0, .24, 0); box(c, .48, .09, .46, mat, 0, .41, .02, .045); box(c, .44, .5, .08, mat, 0, .82, -.25, .04); box(c, .06, .4, .04, INK, 0, .6, -.29, .015);
  for (const s of [-1, 1]) { box(c, .05, .03, .26, INK, s * .27, .62, 0, .014); box(c, .03, .2, .04, INK, s * .27, .52, 0, .014); }
  return merge(c);
}
// Desk group: the sitter is at the origin facing +z.
function desk(x, z, ry, i, mine) {
  const g = group(solids, x, 0, z, ry), wide = mine ? 2.1 : 1.66;
  box(g, wide, .055, .82, mine ? WALNUT : M('#e8cfa9', .5), 0, .735, .78, .025);
  for (const sx of [-1, 1]) { box(g, .06, .7, .06, mine ? INK : WHITE, sx * (wide / 2 - .1), .36, .46, .015); box(g, .06, .7, .06, mine ? INK : WHITE, sx * (wide / 2 - .1), .36, 1.1, .015); }
  box(g, .38, .5, .5, [CORAL, TEAL, MUSTARD, WHITE][i % 4], -wide / 2 + .3, .4, .82, .03);
  const screens = [];
  const mon = (mx, r, w) => {
    const m = group(g, mx, 0, 1, r); box(m, .26, .02, .18, STEEL, 0, .775, 0, .01); box(m, .04, .24, .03, STEEL, 0, .88, .03, .01); box(m, w, .4, .035, INK, 0, 1.12, 0, .015);
    const s = add(m, new THREE.PlaneGeometry(w - .04, .36), screenOff, 0, 1.12, -.0185, false); s.rotation.y = Math.PI; s.userData.keep = true; screens.push(s);
  };
  if (mine) { mon(-.36, -.16, .68); mon(.36, .16, .68); } else mon(.02, 0, .72);
  box(g, .44, .022, .15, WHITE, 0, .775, .55, .01); for (let r = 0; r < 3; r++) box(g, .4, .012, .03, M('#cdd6d8', .6), 0, .787, .51 + r * .04, .005);
  ball(g, .04, WHITE, -.32, .775, .55, .8, .5, 1.2);
  cyl(g, .042, .036, .09, [MUSTARD, CORAL, TEAL][i % 3], .5, .81, .6);
  if (i % 3 === 0) { cyl(g, .06, .045, .09, CLAY, wide / 2 - .16, .81, 1); for (let k = 0; k < 8; k++) ball(g, .05, k % 2 ? LEAF : LEAF2, wide / 2 - .16 + Math.sin(k * 2.4) * .06, .9 + k * .012, 1 + Math.cos(k * 2.4) * .06); }
  if (i % 3 === 1) { for (let k = 0; k < 3; k++) box(g, .24, .035, .18, [CORAL, WHITE, TEAL][k], wide / 2 - .2, .78 + k * .036, .9, .008); }
  if (i % 3 === 2) { cyl(g, .07, .07, .02, INK, wide / 2 - .16, .77, 1); cyl(g, .01, .01, .3, INK, wide / 2 - .16, .92, 1, 8); const l = cyl(g, .04, .085, .1, MUSTARD, wide / 2 - .2, 1.08, .98); l.rotation.z = -.3; }
  chair(g, mine ? CORAL : [TEAL, MUSTARD, CORAL, INK][i % 4]);
  const c = Math.cos(ry), s = Math.sin(ry), L = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const [dx, dz] = L(0, .78); block(dx, dz, wide, .82); block(x, z, .46, .46);
  const [ax, az] = L(.72, -.35), side = L(-.95, -.3);
  return { x, z, ry, ax, az, h: .53, screens, kind: i % 4, side };
}
const desks = [];
[[-8.6], [-2.2]].forEach(([cx]) => { for (const dx of [-.86, .86]) { desks.push(desk(cx + dx, -2.6 - 1.24, 0, desks.length)); desks.push(desk(cx + dx, -2.6 + 1.24, Math.PI, desks.length)); } box(solids, 3.3, .32, .04, M('#bfe0da', .9), cx, .92, -2.6, .015); });
const myDesk = desk(-3.6, 4.4, 0, 0, true);

// --- kitchen and lounge ---
{
  const g = group(solids, 8.2, 0, 2.55);
  box(g, 5, .84, .6, M('#e85f43', .55), 0, .44, 0, .03); box(g, 5.1, .06, .68, M('#fbf7ef', .25), 0, .89, 0, .025); for (let i = 0; i < 6; i++) { box(g, .012, .7, .01, INK, -2.05 + i * .82, .45, .302, .004); box(g, .16, .02, .03, STEEL, -1.75 + i * .82 - .1, .74, .31, .01); }
  // coffee machine
  box(g, .5, .44, .38, M('#d9dfe0', .22, .7), -1.6, 1.15, -.04, .04); box(g, .42, .07, .3, INK, -1.6, 1.4, -.02, .02); box(g, .4, .03, .2, INK, -1.6, .95, .2, .01); for (const s of [-.1, .1]) cyl(g, .03, .02, .06, INK, -1.6 + s, 1.09, .2, 12); ball(g, .02, glow('#7dff9a'), -1.43, 1.27, .155);
  for (let i = 0; i < 6; i++) cyl(g, .042, .036, .09, [CORAL, MUSTARD, TEAL][i % 3], -1.15 + (i % 3) * .11, .965, -.1 + (i > 2) * .12);
  // fruit bowl, toaster, sink
  cyl(g, .2, .1, .1, WHITE, .4, .97, 0); for (let i = 0; i < 6; i++) ball(g, .065, [CORAL, MUSTARD, LEAF][i % 3], .4 + Math.sin(i * 1.1) * .1, 1.04, Math.cos(i * 1.1) * .1);
  box(g, .6, .02, .36, STEEL, 1.4, .92, 0, .01); const f = add(g, new THREE.TorusGeometry(.09, .015, 8, 20, Math.PI), STEEL, 1.4, 1.14, -.12); f.rotation.y = Math.PI / 2; cyl(g, .015, .015, .22, STEEL, 1.4, 1.03, -.21, 10);
  block(8.2, 2.55, 5, .6);
  // fridge
  const fr = group(solids, 11.6, 0, 2.6); box(fr, .85, 1.85, .7, M('#7fcac0', .35), 0, .95, 0, .1); box(fr, .86, .015, .71, INK, 0, 1.3, 0, .004); for (const y of [1.45, 1.05]) box(fr, .03, .24, .04, STEEL, -.3, y, .37, .012); box(fr, .12, .15, .01, MUSTARD, .1, 1.5, .355, .003); box(fr, .14, .1, .01, CORAL, .2, 1.05, .355, .003); block(11.6, 2.6, .85, .7);
}
spots.coffee = [[6.6, 3.35, Math.PI], [7.4, 3.35, Math.PI]]; spots.counter = [[8.6, 3.35, Math.PI], [9.8, 3.35, Math.PI]];
function sofa(x, z, ry, mat, n = 3) {
  const g = group(solids, x, 0, z, ry), w = n * .68 + .3;
  box(g, w, .26, .85, mat, 0, .25, .02, .08); box(g, w, .55, .24, mat, 0, .58, -.36, .1); for (const s of [-1, 1]) box(g, .2, .5, .88, mat, s * (w / 2 - .02), .38, .02, .09);
  for (let i = 0; i < n; i++) { box(g, .66, .14, .62, mat, (i - (n - 1) / 2) * .68, .42, .1, .06); const c = box(g, .36, .34, .12, i % 2 ? MUSTARD : WHITE, (i - (n - 1) / 2) * .68 + .1, .66, -.17, .06); c.rotation.x = -.25; }
  const c = Math.cos(ry), s = Math.sin(ry), L = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const swap = Math.abs(Math.sin(ry)) > .7; block(x, z, swap ? .9 : w, swap ? w : .9);
  for (let i = 0; i < n; i++) { const p = L((i - (n - 1) / 2) * .68, .16), a = L((i - (n - 1) / 2) * .68, .82); seats.push({ x: p[0], z: p[1], ry, ax: a[0], az: a[1], h: .57, soft: 1, room: x > 4 && z < 2 ? 'fun' : 'lounge' }); }
}
sofa(12.2, 6, -Math.PI / 2, TEAL); sofa(10, 7.4, Math.PI, CORAL, 2);
{ const g = group(solids, 10.1, 0, 5.6); cyl(g, .5, .5, .05, WALNUT, 0, .4, 0, 40); for (let i = 0; i < 3; i++) cyl(g, .025, .02, .4, INK, Math.cos(i * 2.1) * .3, .2, Math.sin(i * 2.1) * .3, 10); box(g, .28, .03, .2, CORAL, .1, .44, .1, .008); box(g, .26, .03, .19, WHITE, .12, .47, .09, .008); cyl(g, .042, .036, .09, MUSTARD, -.2, .47, -.1); block(10.1, 5.6, .75, .75); }
// tall lounge table
{ const g = group(solids, 6.2, 0, 5.8); cyl(g, .48, .48, .05, M('#fbf7ef', .3), 0, 1.02, 0, 40); cyl(g, .04, .04, 1, INK, 0, .5, 0); cyl(g, .28, .3, .03, INK, 0, .02, 0); block(6.2, 5.8, .7, .7); for (const [x, z] of [[-.75, .1], [.65, .5]]) { cyl(g, .19, .19, .06, CORAL, x, .68, z); cyl(g, .025, .025, .65, INK, x, .33, z); cyl(g, .18, .2, .025, INK, x, .02, z); } block(5.45, 5.9, .2, .2); block(6.85, 6.3, .2, .2); }
spots.board = [[-12.05, 3.2, -Math.PI / 2], [-12.05, 4.4, -Math.PI / 2]]; spots.standup = [[-10.9, 3.6, -Math.PI / 2], [-10.6, 4.8, -Math.PI / 2]];
spots.window = [[-4.4, -7.2, Math.PI], [-8.7, -7.2, Math.PI]];
// printer and water cooler
{ const g = group(solids, .8, 0, -7.45); box(g, .9, .7, .5, WHITE, 0, .35, 0, .03); box(g, .6, .28, .42, M('#dfe4e6', .5), -.05, .85, 0, .04); box(g, .4, .02, .2, INK, -.05, 1, .05, .008); block(.8, -7.45, .9, .5);
  const w = group(solids, 2.1, 0, -7.45); box(w, .36, .95, .36, WHITE, 0, .48, 0, .05); cyl(w, .15, .15, .34, new THREE.MeshStandardMaterial({ color: '#6fc3ea', transparent: true, opacity: .65, roughness: .1 }), 0, 1.16, 0); ball(w, .15, M('#8ed2f0', .15), 0, 1.33, 0, 1, .5, 1); block(2.1, -7.45, .36, .36); }

// --- fun room: pool table shell (balls live in pool.js), arcade, bean bags ---
const TABLE = { x: 8.6, z: -2.9, L: 1.4, W: .7, y: .8 };
{
  const g = group(solids, TABLE.x, 0, TABLE.z), { L, W, y } = TABLE, cloth = M('#0f93a6', .95), rail = WALNUT, hole = M('#0b0b0e', 1);
  const c = add(g, new THREE.BoxGeometry(L * 2 + .1, .05, W * 2 + .1), cloth, 0, y - .025, 0); c.castShadow = false;
  box(g, L * 2 + .3, .24, W * 2 + .3, rail, 0, y - .16, 0, .05);
  const nose = (w, d, x, z) => box(g, w, .055, d, cloth, x, y + .03, z, .015), gap = .1;
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) nose(L - gap * 1.95, .06, k * (L / 2 + .002), s * (W + .03)), box(g, L - .19, .08, .13, rail, k * (L / 2 + .002), y + .028, s * (W + .12), .025);
    nose(.06, W * 2 - gap * 2, s * (L + .03), 0); box(g, .13, .08, W * 2 - .16, rail, s * (L + .12), y + .028, 0, .025);
    for (const q of [-.75, -.5, -.25, .25, .5, .75]) { const d = ball(g, .011, WHITE, q * L, y + .068, s * (W + .12), 1, .4, 1); d.castShadow = false; }
  }
  for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]]) {
    const x = px * (L + .035), z = pz * (W + (px ? .035 : .06)); cyl(g, .092, .092, .03, hole, x, y - .008, z).castShadow = false;
    const a = add(g, new THREE.TorusGeometry(.105, .02, 10, 24, px ? Math.PI * 1.5 : Math.PI), STEEL, x, y + .045, z); a.rotation.x = -Math.PI / 2;
    a.rotation.z = px ? (px > 0 ? (pz > 0 ? -Math.PI : -Math.PI / 2) : (pz > 0 ? Math.PI / 2 : 0)) : (pz > 0 ? Math.PI : 0);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(g, .085, .055, .56, rail, sx * (L - .12), .3, sz * (W - .1)); cyl(g, .07, .07, .04, STEEL, sx * (L - .12), .02, sz * (W - .1)); }
  block(TABLE.x, TABLE.z, L * 2 + .3, W * 2 + .3);
  // rug under it, lamp over it
  rug(TABLE.x, TABLE.z, 5.4, 4, '#331c4a', 'rgba(255,150,210,');
  for (const s of [-1, 1]) { ball(g, .05, glow('#ffe9b8', 2.4), s * .7, 2.3, 0); const sh = cyl(g, .05, .24, .2, CORAL, s * .7, 2.42, 0); sh.castShadow = false; cyl(g, .008, .008, .7, INK, s * .7, 2.85, 0, 6).castShadow = false; }
}
spots.wait = [[6, -1.2, 0], [11.3, -4.7, 0]];
{ // arcade cabinets
  const mk = (x, mat, title, col) => { const g = group(solids, x, 0, -7.45); box(g, .78, 1, .7, mat, 0, .5, 0, .04); box(g, .78, .95, .4, mat, 0, 1.4, -.15, .04); const p = box(g, .76, .08, .36, INK, 0, 1.02, .22, .02); p.rotation.x = .2; cyl(g, .012, .012, .12, STEEL, -.18, 1.12, .24, 8); ball(g, .032, CORAL, -.18, 1.19, .24); for (let i = 0; i < 3; i++) cyl(g, .024, .024, .03, [MUSTARD, TEAL, CORAL][i], .05 + i * .08, 1.08, .24, 14);
    const t = canvasTex(128, 96, (c, w, h) => { c.fillStyle = '#0c0a26'; c.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { c.fillStyle = ['#ff6fb1', '#7fe0d3', '#ffd46b'][r]; c.fillRect(12 + i * 15, 12 + r * 13, 9, 7); } c.fillStyle = '#fff'; c.fillRect(56, 80, 16, 6); c.fillRect(63, 52, 3, 9); });
    const s = add(g, new THREE.PlaneGeometry(.6, .46), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: 1.1 }), 0, 1.42, .06, false); s.rotation.x = -.12;
    const h = add(g, new THREE.PlaneGeometry(.7, .2), new THREE.MeshBasicMaterial({ map: signTex(title, '600 130px Fredoka, sans-serif', '#fff', 700, 200, col), toneMapped: false }), 0, 1.77, .056, false); h.receiveShadow = false; block(x, -7.45, .78, .7); };
  mk(11, M('#ffb62e', .4), 'Blaster', '#c22f6b'); mk(12.1, M('#e2468b', .4), 'Racer', '#2b2f9e');
  spots.arcade = [[11, -6.72, Math.PI], [12.1, -6.72, Math.PI]];
}
function bean(x, z, ry, mat) { const g = group(solids, x, 0, z, ry); ball(g, .48, mat, 0, .22, 0, 1, .52, 1); ball(g, .36, mat, 0, .5, -.25, 1.05, .85, .6); block(x, z, .6, .6); const c = Math.cos(ry), s = Math.sin(ry); seats.push({ x: x + .08 * s, z: z + .08 * c, ry, ax: x + .72 * s, az: z + .72 * c, h: .5, soft: 1, room: 'fun' }); }
bean(5, -6.9, .7, CORAL); bean(6.5, -7.1, 0, M('#1fa39a', .8)); sofa(8.4, 1.3, Math.PI, M('#e2468b', .85), 3);
plant(12.4, 1.2, 1.1, 1); plant(4.7, -4.6, .9);

merge(solids);

// --- things you can buy ---
const extras = {};
{ // aquarium
  const g = extras.aquarium = group(scene, -12.45, 0, -1.4); box(g, .6, .75, 1.7, WALNUT, 0, .375, 0, .03); const wat = add(g, new THREE.BoxGeometry(.5, .7, 1.6), new THREE.MeshStandardMaterial({ color: '#4cc4e6', transparent: true, opacity: .38, roughness: .05, emissive: '#1d8fb8', emissiveIntensity: .45, depthWrite: false }), 0, 1.12, 0, false); wat.userData.keep = true;
  box(g, .54, .05, 1.64, INK, 0, 1.49, 0, .015); box(g, .48, .06, 1.56, M('#f3dba6', 1), 0, .8, 0, .02); for (let i = 0; i < 7; i++) caps(g, .02, .22 + i % 3 * .08, i % 2 ? LEAF : LEAF2, -.1 + i % 2 * .15, .95, -.65 + i * .2);
  const fish = []; for (let i = 0; i < 6; i++) { const f = group(g); f.userData.keep = true; const m = [CORAL, MUSTARD, WHITE][i % 3]; ball(f, .05, m, 0, 0, 0, .5, .8, 1.3); const t = ball(f, .035, m, 0, 0, -.075, .3, 1.1, .7); fish.push(f); }
  merge(g); anim.push(t => { if (!g.visible) return; fish.forEach((f, i) => { const a = t * (.4 + i * .07) + i * 2; f.position.set(Math.sin(a * 1.7) * .12, 1 + i * .06 + Math.sin(a) * .04, Math.sin(a) * .6); f.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI; }); });
}
{ const g = extras.disco = group(scene, 8.6, 2.55, -5.3); const b = add(g, new THREE.IcosahedronGeometry(.32, 3), new THREE.MeshStandardMaterial({ color: '#fff', metalness: 1, roughness: .12, flatShading: true })); cyl(g, .008, .008, .5, INK, 0, .5, 0, 6); anim.push(t => b.rotation.y = t * .7); }
{ const g = extras.trophy = group(scene, .3, 0, 5.4), gold = M('#f2bd3a', .22, .85); box(g, .5, .9, .5, WALNUT, 0, .45, 0, .03); cyl(g, .13, .16, .08, INK, 0, .94, 0); cyl(g, .025, .06, .14, gold, 0, 1.05, 0); cyl(g, .17, .06, .26, gold, 0, 1.24, 0); for (const s of [-1, 1]) add(g, new THREE.TorusGeometry(.075, .014, 8, 20), gold, s * .18, 1.26, 0); merge(g); }
for (const k in extras) extras[k].visible = false;
block(-12.45, -1.4, .6, 1.7); block(.3, 5.4, .5, .5);

// --- light ---
const sun = new THREE.DirectionalLight('#ffedd0', 2.1); sun.position.set(-7, 17, 11); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 14, bottom: -14, near: 2, far: 45 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 4; scene.add(sun);
scene.add(new THREE.HemisphereLight('#e8f6ff', '#b98a62', .45));
const lamp = new THREE.PointLight('#ffdca0', 14, 6, 1.8); lamp.position.set(8.6, 2.2, -2.9); scene.add(lamp);
const neon = new THREE.PointLight('#ff4fa3', 22, 8, 1.7); neon.position.set(8.4, 2.4, -6.9); scene.add(neon);
const neon2 = new THREE.PointLight('#35e0d0', 9, 6, 1.7); neon2.position.set(12, 1.6, -.3); scene.add(neon2);
anim.push(t => { if (extras.disco.visible) { neon.color.setHSL(t * .12 % 1, .9, .6); neon2.color.setHSL((t * .12 + .5) % 1, .9, .6); } });

function makeEnv(renderer) {
  const s = new THREE.Scene(), put = (c, i, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color('#8d9a9c'); put('#fff4e0', 5, 6, 4, -6, 7, 5); put('#dff2ff', 2.6, 9, 3, 0, 4, -9); put('#ffd9c0', 3, 4, 5, 9, 3, 2); put('#b98d66', .9, 20, 20, 0, -5, 0);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}
