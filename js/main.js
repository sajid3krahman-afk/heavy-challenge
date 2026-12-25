// Main loop: renderer, camera, daily routines, pool matchmaking and the HUD.
const TIMERS = [];
const sleep = s => new Promise(r => TIMERS.push({ t: s, r }));
const $ = id => document.getElementById(id);
const stats = { shipped: 0, coffees: 0, games: 0, wins: {} };
const GREEN = '#1f7d78', BLUE = '#2d6fb3', AMBER = '#b8731a', PURPLE = '#8a4fb0', PINK = '#d6336c', GREY = '#6b7785';
let poolMsg = '';

function feed(text, color = GREEN) {
  const box = $('feed'), d = document.createElement('div');
  d.className = 'toast'; d.style.borderLeftColor = color; d.textContent = text;
  box.prepend(d); while (box.children.length > 5) box.lastChild.remove();
  setTimeout(() => d.classList.add('out'), 5000); setTimeout(() => d.remove(), 6000);
}

// ---------- renderer and camera ----------
const stage = $('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .82;
stage.appendChild(renderer.domElement);
scene.background = new THREE.Color('#cfe9ef');
scene.environment = makeEnv(renderer);

const cam = new THREE.PerspectiveCamera(36, 1, .1, 200);
const view = { th: .3, ph: .9, d: 33, tgt: V(-1.8, 0, .8) };
const goal = { on: false, k: 0, f: null, t: null };
let follow = null;
const PRESET = {
  overview: [V(-1.8, 0, .8), 33, .3, .9],
  office: [V(-6.4, 0, -.6), 16, .3, .9],
  fun: [V(8.6, 0, -4.4), 13, .32, .85],
  kitchen: [V(9.4, 0, 4.8), 12, .3, .9],
};
function place() {
  // back the camera off on narrow screens so the same area stays in view
  const s = Math.sin(view.ph), d = view.d * (cam.aspect < .9 ? clamp(.95 / cam.aspect, 1.25, 2.1) : clamp(1.6 / cam.aspect, 1, 1.5));
  cam.position.set(view.tgt.x + d * s * Math.sin(view.th), view.tgt.y + d * Math.cos(view.ph), view.tgt.z + d * s * Math.cos(view.th));
  cam.lookAt(view.tgt);
}
function flyTo(t, d, th, ph) {
  follow = null; goal.on = true; goal.k = 0;
  goal.f = { tgt: view.tgt.clone(), d: view.d, th: view.th, ph: view.ph };
  goal.t = { tgt: t, d, th, ph };
}
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < .9 ? 58 : 36; cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- people, desks and routines ----------
function walkTo(p, x, z) {
  return new Promise(res => {
    p.h = null; p.pose = 'stand'; p.path = findPath(p.x, p.z, x, z);
    if (!p.path.length) return res();
    p.onArrive = res;
  });
}
const backOf = d => [d.x - Math.sin(d.ry) * .42, d.z - Math.cos(d.ry) * .42];

async function work(p) {
  const d = p.desk, [bx, bz] = backOf(d);
  p.setStatus('Heading to desk', GREY);
  await walkTo(p, bx, bz);
  p.sitAt(d.x, d.z, d.ry, .54, 'type');
  p.working = true;
  const tasks = 2 + Math.floor(rnd(2));
  for (let k = 0; k < tasks; k++) { p.setStatus('Working on: ' + p.nextTask(), GREEN); await sleep(rnd(10, 18)); }
  p.working = false; stats.shipped++;
  if (Math.random() < .35) feed(`${p.name} finished: ${p.lastTask}`, GREEN);
  p.stand(); p.setStatus('Stretch break', GREY); await sleep(rnd(2, 4));
}
async function coffee(p) {
  const [x, z, ry] = pick(spots.coffee);
  p.setStatus('Off to get coffee', AMBER);
  await walkTo(p, x, z); p.ry = ry; p.pose = 'sip';
  p.setStatus('Coffee run', AMBER); stats.coffees++;
  await sleep(rnd(6, 9)); p.stand();
}
async function lounge(p) {
  const s = pick(seats.filter(q => q.soft));
  p.setStatus('Heading to the sofa', PURPLE);
  await walkTo(p, s.ax, s.az); p.sitAt(s.x, s.z, s.ry, s.h, 'sofa');
  p.setStatus(s.room === 'fun' ? 'Taking a breather by the pool table' : 'Reading the news', PURPLE);
  await sleep(rnd(10, 18)); p.stand();
}
async function arcade(p) {
  const [x, z, ry] = pick(spots.arcade);
  p.setStatus('Heading to the arcade', PINK);
  await walkTo(p, x, z); p.ry = ry; p.pose = 'play';
  p.setStatus('Chasing the arcade high score', PINK);
  await sleep(rnd(8, 12)); p.stand();
}
async function huddle(p) {
  const [x, z, ry] = pick(spots.board.concat(spots.standup));
  p.setStatus('Heading to the whiteboard', BLUE);
  await walkTo(p, x, z); p.ry = ry; p.pose = 'talk';
  p.setStatus(pick(['Sprint planning at the board', 'Quick stand-up with the team', 'Sketching ideas on the whiteboard']), BLUE);
  await sleep(rnd(10, 16)); p.stand();
}

// Pool: two players take the table, the rest watch from the lounge.
const POOL_SPOTS = [[TABLE.x - .3, TABLE.z - 1.15, 0], [TABLE.x + .3, TABLE.z + 1.15, Math.PI]];
const poolQ = []; let poolBusy = false;
async function spectate(p) {
  const [x, z] = pick([[TABLE.x - 2.2, TABLE.z + .2], [TABLE.x + 2.3, TABLE.z - .5], [TABLE.x, TABLE.z - 2.1]]);
  p.setStatus('Going to watch the pool match', PURPLE);
  await walkTo(p, x, z); p.face(TABLE.x, TABLE.z);
  p.setStatus('Watching the pool match', PURPLE);
  await sleep(rnd(12, 20)); p.stand();
}
async function pool(p) {
  if (poolBusy) return spectate(p);
  p.finish = new Promise(r => p.finishRes = r);
  if (poolQ.length === 0) {
    poolQ.push(p); p.setStatus('Waiting for a pool partner', GREY);
    await Promise.race([new Promise(r => p.pairRes = r), sleep(28)]);
    if (poolQ.includes(p)) { poolQ.splice(poolQ.indexOf(p), 1); p.setStatus('Back to work', GREEN); return; }
    return p.finish;
  }
  const mate = poolQ.shift(); poolBusy = true; mate.pairRes && mate.pairRes();
  const pair = [mate, p];
  mate.setStatus('Pool with ' + p.name, BLUE); p.setStatus('Pool with ' + mate.name, BLUE);
  await Promise.all([walkTo(mate, POOL_SPOTS[0][0], POOL_SPOTS[0][1]), walkTo(p, POOL_SPOTS[1][0], POOL_SPOTS[1][1])]);
  mate.ry = POOL_SPOTS[0][2]; p.ry = POOL_SPOTS[1][2];
  Pool.start(pair, w => {
    stats.games++; const win = pair[w];
    stats.wins[win.name] = (stats.wins[win.name] || 0) + 1; win.xp += 120;
    feed(`${win.name} won a pool game (+120 XP)`, PINK);
    for (const q of pair) { q.pose = 'stand'; q.aimAt = null; q.setStatus('Back to work', GREEN); }
    poolBusy = false; poolMsg = ''; mate.finishRes(); p.finishRes();
  }, msg => { poolMsg = msg; });
  await p.finish;
}

async function life(p) {
  await sleep(rnd(0, 5));
  for (;;) {
    const r = Math.random();
    if (r < .42) await work(p);
    else if (r < .52) await coffee(p);
    else if (r < .62) await lounge(p);
    else if (r < .7) await arcade(p);
    else if (r < .8) await huddle(p);
    else await pool(p);
  }
}

// ---------- build ----------
Pool.init(); Pool.rack();
const people = CONF.map((c, i) => new Person(c, i));
const ALL_DESKS = desks.concat([myDesk]);
ALL_DESKS.forEach((d, i) => d.screens.forEach(s => { s.material = screenMats[i % screenMats.length]; }));
extras.aquarium.visible = true; extras.disco.visible = true; extras.trophy.visible = true;
people.forEach((p, i) => { const d = ALL_DESKS[i]; p.desk = d; p.sitAt(d.x, d.z, d.ry, .54, 'type'); p.rot = d.ry; p.setStatus('Checking messages', GREY); });

// team panel
const rows = people.map(p => {
  const el = document.createElement('button'); el.className = 'row';
  el.innerHTML = `<i class="av" style="background:${p.c.shirt}"></i><span class="who"><b>${p.name}</b><small>${p.role}</small><em></em></span><span class="lv"><b></b><span class="bar"><span></span></span></span>`;
  el.onclick = () => focus(p); $('list').appendChild(el);
  return { p, em: el.querySelector('em'), lv: el.querySelector('.lv b'), bar: el.querySelector('.bar span') };
});

// interactions
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
function pickAt(e) {
  const r = renderer.domElement.getBoundingClientRect();
  mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mouse, cam);
  const hit = ray.intersectObjects(people.map(p => p.root), true)[0];
  let o = hit && hit.object; while (o && !o.userData.person) o = o.parent;
  if (o) focus(o.userData.person);
}
function focus(p) {
  flyTo(V(p.x, .9, p.z), 8, view.th, .95); follow = p;
  const lvl = Math.floor(p.xp / 150) + 1, c = $('card');
  c.hidden = false;
  c.innerHTML = `<div class="ct"><i style="background:${p.c.shirt}"></i><div><b>${p.name}</b><small>${p.role}</small></div><button id="cx" aria-label="Close">×</button></div><p class="cs">${p.status || 'Idle'}</p><div class="cl">Level ${lvl} · ${Math.floor(p.xp)} XP · ${p.working ? 'At desk' : 'Away from desk'}</div>`;
  $('cx').onclick = () => { c.hidden = true; follow = null; };
}
const cv = renderer.domElement; let drag = null;
cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, m: 0, pan: e.button === 2 || e.shiftKey }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.m += Math.abs(dx) + Math.abs(dy);
  if (drag.m < 6) return;
  goal.on = false; if (drag.pan) follow = null;
  if (drag.pan) {
    const s = view.d * .0013, cs = Math.cos(view.th), sn = Math.sin(view.th);
    view.tgt.x += (-dx * cs + dy * -sn) * s; view.tgt.z += (-dx * -sn + dy * -cs) * s;
  } else { view.th -= dx * .006; view.ph = clamp(view.ph - dy * .004, .35, 1.3); }
});
addEventListener('pointerup', e => { if (drag && drag.m < 6 && e.target === cv) pickAt(e); drag = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); view.d = clamp(view.d * (1 + e.deltaY * .0012), 7, 48); goal.on = false; }, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());

let speed = 1;
document.querySelectorAll('#dock [data-v]').forEach(b => b.onclick = () => {
  const [t, d, th, ph] = PRESET[b.dataset.v];
  flyTo(t.clone(), d, th, ph);
  document.querySelectorAll('#dock [data-v]').forEach(x => x.classList.toggle('on', x === b));
  $('card').hidden = true;
});
$('spd').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; $('spd').textContent = speed + 'x'; };

function hud(now) {
  if (hud.last && now - hud.last < 250) return; hud.last = now;
  for (const r of rows) {
    const lvl = Math.floor(r.p.xp / 150) + 1;
    r.em.textContent = r.p.status; r.em.style.color = r.p.statusColor;
    r.lv.textContent = 'Lv ' + lvl; r.bar.style.width = ((r.p.xp % 150) / 150 * 100).toFixed(1) + '%';
  }
  $('sShip').textContent = stats.shipped; $('sCoffee').textContent = stats.coffees; $('sGames').textContent = stats.games;
  $('sWork').textContent = people.filter(p => p.working).length;
  $('clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const sb = $('score');
  if (Pool.phase !== 'off' && Pool.players.length) {
    const [a, b] = Pool.players;
    sb.hidden = false;
    sb.textContent = `${a.name} ${Pool.score[0]} : ${Pool.score[1]} ${b.name}   ·   ${Pool.balls.filter(x => !x.sunk && x.n > 0).length} balls left   ·   ${poolMsg}`;
  } else sb.hidden = true;
}

// ---------- loop ----------
let last = performance.now(), T = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000) * speed; last = now; T += dt;
  for (let i = TIMERS.length - 1; i >= 0; i--) { const q = TIMERS[i]; q.t -= dt; if (q.t <= 0) { TIMERS.splice(i, 1); q.r(); } }
  for (const p of people) { p.update(dt, T); if (p.working) p.xp += dt * 5; }
  Pool.update(dt);
  for (const f of anim) f(T);
  if (goal.on) {
    goal.k = Math.min(1, goal.k + dt * 1.1);
    const e = smooth(goal.k), f = goal.f, g = goal.t;
    view.tgt.lerpVectors(f.tgt, g.tgt, e); view.d = mix(f.d, g.d, e); view.th = mix(f.th, g.th, e); view.ph = mix(f.ph, g.ph, e);
    if (goal.k >= 1) goal.on = false;
  }
  if (follow) {
    const to = V(follow.x, .9, follow.z);
    if (goal.on) goal.t.tgt.copy(to); else view.tgt.lerp(to, 1 - Math.exp(-5 * dt));
  }
  place();
  for (const w of walls) {
    const n = w.userData.n;
    w.visible = (cam.position.x - w.position.x) * n[0] + (cam.position.z - w.position.z) * n[1] < .3;
  }
  // keep status bubbles a readable, steady size at any zoom
  for (const p of people) {
    const k = clamp(cam.position.distanceTo(p.root.position) / 17, .5, 1.35);
    p.sprite.scale.set(2.1 * k, .72 * k, 1); p.sprite.position.y = 1.88 + .36 * k;
  }
  renderer.render(scene, cam);
  hud(now);
  requestAnimationFrame(frame);
}

people.forEach(p => life(p));
feed('Office is open. The coffee machine is warming up.', GREEN);
const loadEl = $('load'); if (loadEl) loadEl.remove();
place(); requestAnimationFrame(frame);
