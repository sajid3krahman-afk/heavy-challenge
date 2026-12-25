// People: procedural figures with a skeleton, poses, walking and status bubbles.
const SKIN = ['#f1c7a5', '#d9a27c', '#9b6444', '#f6dcc4', '#c48a62', '#7a4a30'];
const HAIR = ['#2a1b14', '#6b3d22', '#e2b35e', '#1c1c22', '#a4432c', '#5b5b63'];
const CONF = [
  { name: 'Aisha', role: 'Product lead', skin: 0, hair: 0, look: 'long', shirt: '#f2603f', pants: '#2f3a4a', tasks: ['Roadmap for Q1', 'Writing user stories', 'Prioritising the backlog'] },
  { name: 'Ben', role: 'Engineer', skin: 2, hair: 3, look: 'short', shirt: '#1f7d78', pants: '#222831', tasks: ['Fixing the checkout bug', 'Reviewing a pull request', 'Refactoring the API'] },
  { name: 'Chloe', role: 'Designer', skin: 3, hair: 4, look: 'bun', shirt: '#43285c', pants: '#5a4a3a', tasks: ['Polishing onboarding', 'Icon set v2', 'Design review prep'] },
  { name: 'Dev', role: 'QA', skin: 1, hair: 1, look: 'curly', shirt: '#eeb13c', pants: '#3d3550', tasks: ['Regression testing', 'Writing test cases', 'Logging a bug'] },
  { name: 'Mia', role: 'Marketing', skin: 4, hair: 4, look: 'long', shirt: '#e2468b', pants: '#2d3340', tasks: ['Launch copy draft', 'Social calendar', 'Newsletter layout'] },
  { name: 'Omar', role: 'Sales', skin: 5, hair: 3, look: 'short', shirt: '#2d6fb3', pants: '#3a3a44', tasks: ['Client call prep', 'Updating the pipeline', 'Demo script'] },
  { name: 'Priya', role: 'Data', skin: 0, hair: 1, look: 'bun', shirt: '#3f8f52', pants: '#222831', tasks: ['Retention dashboard', 'Cleaning event data', 'Metrics review'] },
];
// Pose targets: hip height, lean, leg and knee angles, arm and elbow angles (x-axis rotations).
const pz = (hip, hipX, leg, kn, shL, shR, elL, elR) => ({ hip, hipX, legL: leg, legR: leg, knL: kn, knR: kn, shL, shR, elL, elR });
const POSES = {
  stand: pz(.92, 0, 0, .03, .05, -.05, .12, .12),
  type: pz(.54, 0, -Math.PI / 2, Math.PI / 2, -1.05, -1.05, -.45, -.45),
  sofa: pz(.58, -.05, -Math.PI / 2, Math.PI / 2, .25, .25, -.5, -.5),
  cue: pz(.82, .55, -1.05, 1.0, -1.85, -1.55, -.25, 0),
  sip: pz(.92, 0, 0, .05, .05, -2.5, .1, -2.2),
  play: pz(.9, .12, -.12, .3, -1.1, -1.2, -.8, -.9),
  talk: pz(.92, 0, 0, .03, .05, -1.0, .1, -.3),
};

class Person {
  constructor(c, i) {
    this.c = c; this.name = c.name; this.role = c.role; this.deskIdx = i;
    this.x = 0; this.z = 0; this.ry = 0; this.rot = 0; this.path = []; this.speed = 1.4; this.phase = 0; this.moving = false;
    this.pose = 'stand'; this.h = null; this.pull = 0; this.shotT = null; this.aimAt = null; this.onArrive = null;
    this.xp = 0; this.working = false; this.status = ''; this.statusColor = '#1f7d78'; this.lastTask = '';
    this.cur = null; this._v = new THREE.Vector3();
    this.root = new THREE.Group(); this.root.userData.person = this; scene.add(this.root);
    this.hips = group(this.root, 0, POSES.stand.hip, 0);
    const skin = M(SKIN[c.skin], .55), hair = M(HAIR[c.hair], .6), shirt = M(c.shirt, .7), pants = M(c.pants, .8), shoe = M('#1d1f24', .5), eye = M('#17130f', .4);
    // torso, hips, neck and head
    caps(this.hips, .17, .26, shirt, 0, .31, 0);
    ball(this.hips, .17, pants, 0, -.02, 0, 1, .6, .8);
    cyl(this.hips, .055, .065, .1, skin, 0, .65, 0, 16);
    this.head = group(this.hips, 0, .78, 0); this.head.scale.setScalar(1.16);
    add(this.hips, new THREE.TorusGeometry(.072, .022, 8, 20), M('#fbf7ef', .7), 0, .6, 0).rotation.x = Math.PI / 2;
    cyl(this.hips, .168, .168, .05, M('#2a2420', .5), 0, .08, 0, 24);
    ball(this.head, .13, skin, 0, 0, 0, .95, 1.08, .98);
    const white = M('#ffffff', .35), lip = M('#a8504a', .6);
    for (const s of [-1, 1]) {
      ball(this.head, .027, white, s * .047, .015, .114, 1, 1.15, .55);
      ball(this.head, .016, eye, s * .046, .013, .128, 1, 1.15, .55);
      ball(this.head, .0055, white, s * .046 + .006, .022, .137);
      box(this.head, .044, .009, .012, hair, s * .048, .06, .122).rotation.z = -s * .1;
      ball(this.head, .028, skin, s * .124, -.005, -.005, .5, 1, .75);
    }
    ball(this.head, .018, skin, 0, -.022, .128, .85, 1, .8);
    const smile = add(this.head, new THREE.TorusGeometry(.027, .006, 8, 14, Math.PI), lip, 0, -.05, .116); smile.rotation.z = Math.PI;
    if (c.look === 'long') { ball(this.head, .14, hair, 0, .03, -.035, 1, .95, 1.05); caps(this.head, .115, .2, hair, 0, -.15, -.07); }
    if (c.look === 'short') ball(this.head, .137, hair, 0, .035, -.03, 1, .8, 1.02);
    if (c.look === 'bun') { ball(this.head, .137, hair, 0, .035, -.03, 1, .8, 1.02); ball(this.head, .055, hair, 0, .16, -.085, 1, 1, 1); }
    if (c.look === 'curly') {
      ball(this.head, .12, hair, 0, .07, -.03, 1, .8, 1.02);
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; ball(this.head, .056, hair, Math.cos(a) * .1, .1 + (k % 3) * .02, Math.sin(a) * .1 - .03); }
    }
    // arms and legs, each on a pivot so poses and walking can rotate them
    this.sh = []; this.el = []; this.leg = []; this.kn = [];
    for (const s of [-1, 1]) {
      const sh = group(this.hips, s * .25, .52, 0); caps(sh, .062, .2, shirt, 0, -.18, 0);
      ball(sh, .082, shirt, -s * .015, -.015, 0);
      const el = group(sh, 0, -.36, 0); ball(el, .058, shirt, 0, 0, 0); caps(el, .052, .2, skin, 0, -.18, 0);
      const hand = group(el, 0, -.4, 0); ball(hand, .062, skin, 0, -.02, 0, .9, 1.1, .9);
      const lg = group(this.hips, s * .11, 0, 0); caps(lg, .084, .26, pants, 0, -.22, 0);
      const kn = group(lg, 0, -.46, 0); caps(kn, .074, .26, pants, 0, -.22, 0); box(kn, .13, .09, .27, shoe, 0, -.44, .04, .03);
      this.sh.push(sh); this.el.push(el); this.leg.push(lg); this.kn.push(kn);
      if (s > 0) this.hand = hand;
    }
    // cue stick, shown during pool
    const cg = new THREE.CylinderGeometry(.011, .02, 1.5, 10); cg.rotateX(Math.PI / 2);
    this.cueG = new THREE.Group(); this.cueG.visible = false; scene.add(this.cueG);
    const cm = new THREE.Mesh(cg, M('#c79a5a', .45)); cm.position.z = -.7; cm.castShadow = true; this.cueG.add(cm);
    // status bubble above the head
    this.cv = document.createElement('canvas'); this.cv.width = 512; this.cv.height = 176; this.g2 = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthTest: false, toneMapped: false }));
    this.sprite.scale.set(2.1, .72, 1); this.sprite.position.set(0, 2.1, 0); this.sprite.renderOrder = 9; this.root.add(this.sprite);
    this.drawBubble();
  }

  drawBubble() {
    const g = this.g2, W = 512, H = 176;
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.97)'; g.beginPath(); g.roundRect(4, 4, W - 8, 134, 30); g.fill();
    g.beginPath(); g.moveTo(W / 2 - 20, 134); g.lineTo(W / 2, 170); g.lineTo(W / 2 + 20, 134); g.closePath(); g.fill();
    g.fillStyle = this.c.shirt; g.beginPath(); g.arc(46, 44, 17, 0, TAU); g.fill();
    g.textBaseline = 'middle'; g.fillStyle = '#1d2530'; g.font = '600 36px Fredoka, sans-serif';
    g.fillText(this.name, 76, 44);
    const nw = g.measureText(this.name).width;
    g.fillStyle = '#7a8794'; g.font = '500 24px Inter, sans-serif'; g.fillText('  ' + this.role, 76 + nw, 46);
    let t = this.status || 'Idle'; g.font = '600 28px Inter, sans-serif';
    while (g.measureText(t).width > 448 && t.length > 4) t = t.slice(0, -2) + '…';
    g.fillStyle = this.statusColor; g.fillText(t, 32, 96);
    this.tex.needsUpdate = true;
  }

  setStatus(text, color) {
    if (text === this.status && (!color || color === this.statusColor)) return;
    this.status = text; if (color) this.statusColor = color; this.drawBubble();
  }
  nextTask() { this.lastTask = pick(this.c.tasks); return this.lastTask; }
  sitAt(x, z, ry, h, pose) { this.path = []; this.onArrive = null; this.x = x; this.z = z; this.ry = ry; this.h = h; this.pose = pose; }
  stand() { this.h = null; this.pose = 'stand'; }
  face(x, z) { this.ry = Math.atan2(x - this.x, z - this.z); }
  shoot() { this.shotT = 0; }
  arrive() { const f = this.onArrive; this.onArrive = null; if (f) f(); }

  update(dt, t) {
    // follow the path
    if (this.path.length) {
      this.moving = true;
      const [tx, tz] = this.path[0], dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz), st = this.speed * dt;
      if (d <= st) { this.x = tx; this.z = tz; this.path.shift(); if (!this.path.length) this.arrive(); }
      else { this.x += dx / d * st; this.z += dz / d * st; this.ry = Math.atan2(dx, dz); this.phase += st * 6.5; }
    } else this.moving = false;
    this.rot += angDiff(this.rot, this.ry) * (1 - Math.exp(-9 * dt));
    this.root.position.set(this.x, 0, this.z); this.root.rotation.y = this.rot;

    // shot animation: pull back, then strike
    if (this.shotT != null) {
      this.shotT += dt; const u = this.shotT / .9;
      this.pull = u < .6 ? u / .6 : Math.max(0, 1 - (u - .6) / .4);
      if (this.shotT >= .9) { this.shotT = null; this.pull = 0; }
    }

    let P;
    if (this.moving) {
      const s = Math.sin(this.phase);
      P = { hip: .92 + Math.abs(s) * .03, hipX: .04, legL: s * .6, legR: -s * .6, knL: Math.max(0, -s) * .9, knR: Math.max(0, s) * .9, shL: -s * .5, shR: s * .5, elL: .25, elR: .25 };
    } else {
      P = { ...(POSES[this.pose] || POSES.stand) };
      if (this.h != null) P.hip = this.h;
      if (this.pose === 'stand') P.hip += Math.sin(t * 2) * .006;
      if (this.pose === 'type') { P.shR += Math.sin(t * 15) * .05; P.shL += Math.cos(t * 13) * .05; }
      if (this.pose === 'cue') P.shR -= this.pull * .7;
    }
    if (!this.cur) this.cur = { ...P };
    const k = 1 - Math.exp(-12 * dt), c = this.cur;
    for (const key in P) c[key] += (P[key] - c[key]) * k;
    this.hips.position.y = c.hip; this.hips.rotation.x = c.hipX;
    this.leg[0].rotation.x = c.legL; this.leg[1].rotation.x = c.legR;
    this.kn[0].rotation.x = c.knL; this.kn[1].rotation.x = c.knR;
    this.sh[0].rotation.x = c.shL; this.sh[1].rotation.x = c.shR;
    this.el[0].rotation.x = c.elL; this.el[1].rotation.x = c.elR;
    this.head.rotation.x = this.pose === 'type' && !this.moving ? .22 : 0;

    // cue stick follows the hand and points at the cue ball
    const showCue = this.pose === 'cue' && !this.moving && !!this.aimAt;
    this.cueG.visible = showCue;
    if (showCue) {
      this.root.updateMatrixWorld(true);
      this.hand.getWorldPosition(this._v);
      this.cueG.position.copy(this._v); this.cueG.lookAt(this.aimAt);
    }
  }
}
