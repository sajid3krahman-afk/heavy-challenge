// Pool: rack, physics, referee and shot choice. Players are Person objects.
const PR = .04, PL = TABLE.L - PR, PW = TABLE.W - PR;
const PKT = [[-TABLE.L + .01, -TABLE.W + .01], [TABLE.L - .01, -TABLE.W + .01], [-TABLE.L + .01, TABLE.W - .01], [TABLE.L - .01, TABLE.W - .01], [0, -TABLE.W - .02], [0, TABLE.W + .02]];
const BALL_HEX = ['#fbfbf6', '#f7c600', '#1f4fb8', '#d62d20', '#5b2a86', '#f26b1d', '#11823b', '#7a1f22', '#141414'];
const ballMats = {};
function ballMaterial(n) {
  if (!ballMats[n]) ballMats[n] = new THREE.MeshStandardMaterial({
    roughness: .2, map: canvasTex(128, 128, (c, w, h) => {
      c.fillStyle = '#fbfbf6'; c.fillRect(0, 0, w, h);
      if (n > 8) { c.fillStyle = BALL_HEX[n - 8]; c.fillRect(0, 34, w, 60); }
      else if (n > 0) { c.fillStyle = BALL_HEX[n]; c.fillRect(0, 0, w, h); }
      if (n > 0) {
        c.fillStyle = '#fbfbf6'; c.beginPath(); c.arc(w / 2, h / 2, 24, 0, TAU); c.fill();
        c.fillStyle = '#111'; c.font = 'bold 30px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), w / 2, h / 2 + 1);
      }
    })
  });
  return ballMats[n];
}

function distToLine(o, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, t = clamp(((o.x - ax) * dx + (o.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(o.x - ax - dx * t, o.z - az - dz * t);
}

const Pool = {
  balls: [], players: [], turn: 0, phase: 'off', t: 0, el: 0, score: [0, 0], group: [null, null], sunk: [], winner: -1, plan: null, onEnd: null, onMsg: null,

  init() {
    if (this.balls.length) return;
    for (let n = 0; n < 16; n++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(PR, 28, 20), ballMaterial(n)); m.castShadow = true; scene.add(m);
      this.balls.push({ n, x: 0, z: 0, vx: 0, vz: 0, sunk: false, fall: 0, mesh: m });
    }
  },

  rack() {
    const B = this.balls, order = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15];
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    order.splice(4, 0, 8);
    let k = 0; const gap = PR * 2.02;
    for (let r = 0; r < 5; r++) for (let c = 0; c <= r; c++) { const b = B[order[k++]]; b.x = TABLE.L * .45 + r * gap * .866; b.z = (c - r / 2) * gap; }
    for (const b of B) { b.sunk = false; b.vx = b.vz = 0; b.fall = 0; b.mesh.visible = true; }
    B[0].x = -TABLE.L * .5; B[0].z = 0;
    for (const b of B) b.mesh.position.set(TABLE.x + b.x, TABLE.y + PR, TABLE.z + b.z);
  },

  start(players, onEnd, onMsg) {
    this.init(); this.players = players; this.onEnd = onEnd; this.onMsg = onMsg;
    this.rack(); this.score = [0, 0]; this.group = [null, null]; this.turn = Math.random() < .5 ? 0 : 1;
    this.phase = 'wait'; this.t = 0; this.el = 0; this.sunk = []; this.winner = -1;
    for (const p of players) { p.pose = 'cue'; p.h = null; p.moving = false; }
    this.say(`${players[0].name} vs ${players[1].name}. Racking up`);
  },

  update(dt) {
    if (this.phase === 'off') return;
    const B = this.balls, cue = B[0], me = this.players[this.turn];
    this.el += dt;
    const aim = V(TABLE.x + cue.x, TABLE.y + PR, TABLE.z + cue.z);
    for (const p of this.players) p.aimAt = aim;
    if (this.phase === 'wait') {
      this.t += dt;
      if (this.t > .35) { this.plan = this.planShot(); me.face(aim.x, aim.z); me.shoot(); this.phase = 'stroke'; this.t = 0; }
    } else if (this.phase === 'stroke') {
      this.t += dt;
      if (this.t > .85) { cue.vx = this.plan.vx; cue.vz = this.plan.vz; this.sunk = []; this.phase = 'moving'; this.t = 0; }
    } else if (this.phase === 'moving') {
      this.t += dt;
      for (let i = 0; i < 4; i++) this.step(dt / 4);
      if (this.t > .25 && B.every(b => b.sunk || (!b.vx && !b.vz))) this.resolve();
    } else if (this.phase === 'over') {
      this.t += dt;
      if (this.t > 5) { this.phase = 'off'; const f = this.onEnd; this.onEnd = null; if (f) f(this.winner); }
    }
    if (this.el > 150 && (this.phase === 'wait' || this.phase === 'stroke' || this.phase === 'moving')) this.finish(this.score[0] >= this.score[1] ? 0 : 1);
    for (const b of B) {
      if (b.sunk) { b.fall += dt; b.mesh.position.y = TABLE.y + PR - Math.min(b.fall, .5) * .8; if (b.fall > .6) b.mesh.visible = false; }
      else b.mesh.position.set(TABLE.x + b.x, TABLE.y + PR, TABLE.z + b.z);
    }
  },

  step(h) {
    const B = this.balls;
    for (const b of B) {
      if (b.sunk) continue;
      b.x += b.vx * h; b.z += b.vz * h;
      const f = Math.exp(-1.1 * h); b.vx *= f; b.vz *= f;
      if (Math.abs(b.vx) + Math.abs(b.vz) < .05) { b.vx = 0; b.vz = 0; }
      if (b.x < -PL) { b.x = -PL; b.vx = Math.abs(b.vx) * .8; } else if (b.x > PL) { b.x = PL; b.vx = -Math.abs(b.vx) * .8; }
      if (b.z < -PW) { b.z = -PW; b.vz = Math.abs(b.vz) * .8; } else if (b.z > PW) { b.z = PW; b.vz = -Math.abs(b.vz) * .8; }
      for (const [px, pz] of PKT) if ((b.x - px) ** 2 + (b.z - pz) ** 2 < .105 * .105) { b.sunk = true; b.vx = 0; b.vz = 0; this.sunk.push(b); break; }
    }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], c = B[j];
      if (a.sunk || c.sunk) continue;
      const dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz);
      if (d >= 2 * PR || d < 1e-6) continue;
      const nx = dx / d, nz = dz / d, sep = (2 * PR - d) / 2;
      a.x -= nx * sep; a.z -= nz * sep; c.x += nx * sep; c.z += nz * sep;
      const vn = (a.vx - c.vx) * nx + (a.vz - c.vz) * nz;
      if (vn > 0) { a.vx -= vn * nx; a.vz -= vn * nz; c.vx += vn * nx; c.vz += vn * nz; }
    }
  },

  isOwn(n, p) { const g = this.group[p]; return !!g && (g === 'solid' ? n < 8 : n > 8); },
  remaining(p) { return this.balls.filter(b => !b.sunk && b.n > 0 && b.n !== 8 && this.isOwn(b.n, p)).length; },

  // Pick the pocket and ball with the cleanest line, then hit the cue ball toward the ghost point.
  planShot() {
    const B = this.balls, cue = B[0], cur = this.turn;
    const eight = !!this.group[cur] && this.remaining(cur) === 0;
    let best = null, bs = 1e9;
    for (const b of B) {
      if (b.sunk || b.n === 0) continue;
      if (b.n === 8 ? !eight : (this.group[cur] && !this.isOwn(b.n, cur))) continue;
      for (const [px, pz] of PKT) {
        const dx = px - b.x, dz = pz - b.z, d = Math.hypot(dx, dz) || 1e-3;
        const gx = b.x - dx / d * 2 * PR, gz = b.z - dz / d * 2 * PR;
        const L = Math.hypot(gx - cue.x, gz - cue.z);
        // thin cuts rarely drop, so favour shots where cue, ball and pocket line up
        const cut = ((gx - cue.x) * dx + (gz - cue.z) * dz) / ((L || 1e-3) * d);
        // and skip lines that another ball is sitting on
        const blocked = B.some(o => o !== b && o !== cue && !o.sunk && (distToLine(o, cue.x, cue.z, gx, gz) < 2 * PR || distToLine(o, b.x, b.z, px, pz) < 2 * PR));
        const s = L + d * .5 + (1 - cut) * 3 + (blocked ? 2.5 : 0) + Math.random() * .25;
        if (s < bs) { bs = s; best = { gx, gz, L }; }
      }
    }
    if (!best) best = { gx: 0, gz: 0, L: 1 };
    const L = Math.max(best.L, .05), ux = (best.gx - cue.x) / L, uz = (best.gz - cue.z) / L;
    const nz = (Math.random() - .5) * .024, c = Math.cos(nz), s = Math.sin(nz);
    const sp = clamp(1.5 + L * .7, 1.5, 3.4) * (.9 + Math.random() * .2);
    return { vx: (ux * c - uz * s) * sp, vz: (ux * s + uz * c) * sp };
  },

  resolve() {
    const B = this.balls, cur = this.turn, cueB = B[0], me = this.players[cur];
    const foul = cueB.sunk;
    if (foul) { cueB.sunk = false; cueB.fall = 0; cueB.mesh.visible = true; cueB.x = -TABLE.L * .5; cueB.z = 0; cueB.vx = 0; cueB.vz = 0; }
    const pocketed = this.sunk.filter(b => b.n > 0);
    let own = false, win = -1;
    for (const b of pocketed) {
      if (b.n === 8) { win = this.group[cur] && this.remaining(cur) === 0 ? cur : 1 - cur; continue; }
      if (!this.group[cur]) { this.group[cur] = b.n < 8 ? 'solid' : 'stripe'; this.group[1 - cur] = b.n < 8 ? 'stripe' : 'solid'; }
      if (this.isOwn(b.n, cur)) own = true;
      this.score[cur] += 10;
    }
    if (win >= 0) { this.finish(win); return; }
    if (foul) this.say(`${me.name} scratched. Cue ball back on the spot`);
    else if (pocketed.length) this.say(`${me.name} pocketed ${pocketed.length} ball${pocketed.length > 1 ? 's' : ''}`);
    else this.say(`${me.name} missed`);
    if (!(own && !foul)) this.turn = 1 - cur;
    this.phase = 'wait'; this.t = 0;
  },

  finish(w) { this.winner = w; this.phase = 'over'; this.t = 0; this.say(`${this.players[w].name} wins the game!`); },
  say(text) { if (this.onMsg) this.onMsg(text); if (typeof feed === 'function') feed(text, '#d6336c'); },
};
