'use strict';
/* The live battle view. It only reads the Battle object and never changes it. */
const Arena = {
  cv: null, c: null, W: 0, H: 0, dpr: 1, scene: null, key: '', scroll: 0, t: 0, parts: [], nums: [], shots: [], petals: [],
  hero: { a: 0, hurt: 0, cast: 0 }, pet: { a: 0, next: 2 }, shake: 0, flash: 0, banner: null, tmp: null, fade: 0,

  init(cv) {
    this.cv = cv; this.c = cv.getContext('2d'); this.tmp = document.createElement('canvas');
    new ResizeObserver(() => this.resize()).observe(cv.parentElement); this.resize();
    for (let i = 0; i < 16; i++) this.petals.push({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random(), p: Math.random() * 6 });
  },
  resize() {
    const r = this.cv.parentElement.getBoundingClientRect(); if (r.width < 10 || r.height < 10) return;
    this.W = r.width; this.H = r.height; this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cv.width = Math.round(r.width * this.dpr); this.cv.height = Math.round(r.height * this.dpr); this.key = '';
    this.fs = Math.min(this.H / 285, this.W / 385) * 1.02;
  },
  theme() { return S.run ? ['d' + S.run.id, dngDef(S.run.id).theme] : ['r' + realmOf(S.stage).i, realmOf(S.stage).R]; },
  slots(n) { return n === 1 ? [0.74] : n === 2 ? [0.63, 0.86] : [0.55, 0.73, 0.9]; },
  heroX() { return this.W * 0.23; },
  foeX(f) { const b = G.b, i = b.foes.indexOf(f); return this.W * (this.slots(b.foes.length)[i] || 0.7) + (f.v ? f.v.in : 0) * this.W * 0.5; },
  foeY(f) { const i = G.b.foes.indexOf(f); return this.scene.gy + (this.H - this.scene.gy) * [0.42, 0.68, 0.36][i % 3]; },
  heroY() { return this.scene.gy + (this.H - this.scene.gy) * 0.5; },

  fx(type, d) {
    const h = this.hero;
    switch (type) {
      case 'spawn': d.foes.forEach((f, i) => { f.v = { in: 1 + i * 0.15, a: 0, hurt: 0, dead: 0 }; }); if (d.foes[0].boss) this.say(d.foes[0].m.name, 'Tap when it glows red to parry', '#ff8a8f'); break;
      case 'attack': h.a = 0.001; if (HEROES[S.hero].ranged) this.shoot(d.f); break;
      case 'cast': h.a = 0.001; h.cast = 1; if (d.a.icon === 'star') this.starfall(); Sound.play('cast'); break;
      case 'hit': this.onHit(d); break;
      case 'kill': this.onKill(d.f); break;
      case 'boom': this.puff(this.foeX(d.f), this.foeY(d.f) - 30 * this.fs, '#ff8a4c', 16, 170); break;
      case 'chain': for (const f of G.b.live()) this.zap(f); break;
      case 'freeze': for (const f of G.b.live()) this.puff(this.foeX(f), this.foeY(f) - 25 * this.fs, '#bfeaff', 8, 90); break;
      case 'foeAttack': if (d.f.v) d.f.v.a = 0.001; break;
      case 'hurt': h.hurt = 1; if (d.d >= 1) this.num('-' + fmt(d.d), this.heroX() + rnd(-12, 12), this.heroY() - 95 * this.fs, '#ff9a9a', d.heavy ? 1.5 : 1); if (d.heavy) { this.kick(9); Sound.play('heavy'); } else Sound.play('hurt'); break;
      case 'heal': this.num('+' + fmt(d.v), this.heroX(), this.heroY() - 100 * this.fs, '#9df0a4', 1.15); this.puff(this.heroX(), this.heroY() - 30 * this.fs, '#9df0a4', 8, 60); Sound.play('heal'); break;
      case 'shield': Sound.play('shield'); break;
      case 'wind': Sound.play('wind'); break;
      case 'parry': this.say('Parry!', '', '#ffe27a'); this.flash = 0.5; this.kick(7); Sound.play('parry'); break;
      case 'burst': this.flash = 0.7; this.kick(8); this.say('Bloom Burst!', '', '#ff9ce0'); for (let i = 0; i < 40; i++) this.petal(this.heroX(), this.heroY() - 40 * this.fs, 260); Sound.play('burst'); break;
      case 'bloomReady': Sound.play('ready'); break;
      case 'revive': this.say('The Phoenix Bud opens', 'You are back on your feet', '#ffb04a'); this.flash = 0.6; break;
      case 'lose': this.kick(6); break;
    }
  },
  onHit({ f, d, crit, abil, tap, dot }) {
    if (!f.v) return; const x = this.foeX(f), y = this.foeY(f) - (f.boss ? 90 : 58) * this.fs;
    if (d >= 1) this.num(fmt(d) + (crit ? '!' : ''), x + rnd(-16, 16), y + rnd(-6, 8), dot ? '#ffa45c' : crit ? '#ffe27a' : abil ? '#e7b6ff' : '#fff', crit ? 1.5 : dot || tap ? 0.8 : abil ? 1.2 : 1);
    if (!dot) { f.v.hurt = 1; this.puff(x, y + 26 * this.fs, crit ? '#ffe27a' : HEROES[S.hero].color, crit ? 7 : 3, 110); }
    if (crit) this.kick(2.5);
    Sound.play(tap ? 'tap' : crit ? 'crit' : 'hit');
  },
  onKill(f) {
    if (f.v) f.v.dead = 0.001; const x = this.foeX(f), y = this.foeY(f) - 25 * this.fs;
    for (let i = 0; i < (f.boss ? 30 : 7); i++) this.petal(x, y, f.boss ? 230 : 130);
    for (let i = 0; i < (f.boss ? 14 : 3); i++) this.parts.push({ x, y, vx: rnd(-70, 70), vy: rnd(-190, -90), g: 520, l: 0.8, m: 0.8, r: 4, col: '#ffd04a', coin: 1 });
    Sound.play('kill'); if (f.boss) this.kick(12);
  },
  say(t, s, col = '#fff') { this.banner = { t, s, col, l: 2.2 }; },
  num(t, x, y, col, k) { if (this.nums.length > 26) this.nums.shift(); this.nums.push({ t, x: clamp(x, 24, this.W - 24), y, col, k, l: 0.85 }); },
  puff(x, y, col, n, v) { if (this.parts.length > 160) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, q = v * rnd(0.3, 1); this.parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, g: 60, l: 0.45, m: 0.45, r: rnd(1.5, 4), col }); } },
  petal(x, y, v) { if (this.parts.length > 200) return; const a = Math.random() * 6.3, q = v * rnd(0.3, 1); this.parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 40, g: 90, l: 1.1, m: 1.1, r: rnd(3, 6), col: pick(['#ff9ce0', '#ffc2e6', '#d58bff']), pet: Math.random() * 6 }); },
  shoot(f) { this.shots.push({ x: this.heroX() + 34 * this.fs, y: this.heroY() - 52 * this.fs, tx: this.foeX(f), ty: this.foeY(f) - (f.boss ? 50 : 30) * this.fs, k: 0, col: HEROES[S.hero].color, arrow: S.hero === 'sky' }); },
  zap(f) { this.shots.push({ zap: 1, x: this.foeX(f), y: this.foeY(f) - 20 * this.fs, k: 0, col: '#b9c4ff' }); },
  starfall() { for (let i = 0; i < 9; i++) { const x = this.W * rnd(0.45, 0.98); this.shots.push({ star: 1, x: x - 90, y: -20 - i * 18, tx: x, ty: this.scene.gy + 12, k: -i * 0.08, col: '#ffe9a0' }); } },
  kick(v) { if (S.set.shake) this.shake = Math.max(this.shake, v); },

  update(dt) {
    this.t += dt; const b = G.b, h = this.hero, dec = (o, k, r) => { o[k] = Math.max(0, o[k] - dt * r); };
    const adv = (o, k, r) => { if (o[k] > 0) { o[k] += dt * r; if (o[k] >= 1) o[k] = 0; } };
    adv(h, 'a', 2.9); dec(h, 'hurt', 5); dec(h, 'cast', 1.6); dec(this, 'shake', 30); dec(this, 'flash', 2); dec(this, 'fade', 2);
    this.walk = !!b && b.phase === 'walk'; if (this.walk) this.scroll += dt * 150 * this.fs * Math.min(2, S.set.speed);
    if (b) for (const f of b.foes) if (f.v) { f.v.in = Math.max(0, f.v.in - dt * 3.2); adv(f.v, 'a', 2.6); dec(f.v, 'hurt', 7); if (f.v.dead > 0) f.v.dead = Math.min(1, f.v.dead + dt * 3); }
    this.pet.next -= dt; adv(this.pet, 'a', 3); if (this.pet.next < 0) { this.pet.next = rnd(1.8, 3.5); if (b && b.phase === 'fight') this.pet.a = 0.001; }
    for (const p of this.parts) { p.l -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.pet) { p.vx *= 0.97; p.vy *= 0.97; p.pet += dt * 5; } }
    this.parts = this.parts.filter(p => p.l > 0);
    for (const n of this.nums) { n.l -= dt; n.y -= dt * 46; } this.nums = this.nums.filter(n => n.l > 0);
    for (const s of this.shots) s.k += dt * (s.star ? 2.6 : s.zap ? 5 : 6); this.shots = this.shots.filter(s => s.k < 1);
    if (this.banner && (this.banner.l -= dt) <= 0) this.banner = null;
    if (b && b.burst > 0 && Math.random() < dt * 24) this.petal(rnd(0, this.W), rnd(0, this.H * 0.6), 60);
  },

  draw() {
    if (!this.W) return;
    const [key, T] = this.theme();
    if (key !== this.key) { this.scene = paintScene(T, this.W, this.H, this.dpr, key.length * 31 + key.charCodeAt(1) * 7 + key.charCodeAt(key.length - 1)); if (this.key) this.fade = 1; this.key = key; }
    const c = this.c, { W, H } = this, sc = this.scene, b = G.b;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.shake > 0) c.translate(rnd(-1, 1) * this.shake * 0.6, rnd(-1, 1) * this.shake * 0.6);
    c.drawImage(sc.sky, 0, 0, W, H);
    const lay = (cv, k) => { const o = -((this.scroll * k) % sc.L); for (let x = o; x < W; x += sc.L) c.drawImage(cv, x, 0, sc.L + 0.5, H); };
    lay(sc.far, 0.12); lay(sc.mid, 0.4); lay(sc.ground, 1);
    // drifting petals
    for (const p of this.petals) { const x = ((p.x * W - this.t * 14 * p.s - this.scroll * 0.6) % (W + 20) + W + 20) % (W + 20) - 10, y = (p.y * H + this.t * 12 * p.s) % H; at(c, x, y, this.t * p.s + p.p, () => ell(c, 0, 0, 3.4 * p.s, 1.8 * p.s, T.accent, 0)); }

    if (b) for (const f of [...b.foes].sort((p, q) => this.foeY(p) - this.foeY(q))) this.drawFoe(c, f);
    this.drawHero(c, b);
    for (const s of this.shots) this.drawShot(c, s);
    for (const p of this.parts) {
      c.globalAlpha = Math.min(1, p.l / p.m * 1.6);
      if (p.pet) at(c, p.x, p.y, p.pet, () => ell(c, 0, 0, p.r, p.r * 0.55, p.col, 0)); else if (p.coin) ell(c, p.x, p.y, p.r, p.r, p.col, 1.4, '#8a5a1c'); else ell(c, p.x, p.y, p.r, p.r, p.col, 0);
    }
    c.globalAlpha = 1; c.textAlign = 'center'; c.lineJoin = 'round';
    for (const n of this.nums) { const pop = n.l > 0.72 ? 1 + (n.l - 0.72) * 3 : 1; c.globalAlpha = Math.min(1, n.l * 3); this.text(n.t, n.x, n.y, 17 * n.k * pop * Math.min(1.35, Math.max(0.95, this.fs)), n.col); }
    c.globalAlpha = 1;
    if (b && b.phase !== 'over') { const boss = b.foes.find(f => f.boss && f.hp > 0); if (boss) this.bossBar(c, boss); }
    if (b && b.burst > 0) { const g = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.75); g.addColorStop(0, 'rgba(255,110,210,0)'); g.addColorStop(1, 'rgba(255,110,210,.45)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (b && b.h.hp < b.st.hp * 0.3 && b.phase !== 'over') { const g = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.75); g.addColorStop(0, 'rgba(255,40,60,0)'); g.addColorStop(1, `rgba(255,40,60,${0.28 + Math.sin(this.t * 6) * 0.1})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (this.flash > 0) { c.fillStyle = `rgba(255,235,250,${this.flash * 0.6})`; c.fillRect(0, 0, W, H); }
    if (this.fade > 0) { c.fillStyle = `rgba(20,8,34,${this.fade})`; c.fillRect(0, 0, W, H); }
    if (this.banner) { const q = this.banner, y = H * 0.36; c.globalAlpha = Math.min(1, q.l * 2.5, (2.2 - q.l) * 8 + 0.2); const size = Math.min(34, W / (q.t.length * 0.62 + 2)) * Math.min(1.5, Math.max(1, this.fs)); this.text(q.t, W / 2, y, size, q.col, 'Almendra'); if (q.s) this.text(q.s, W / 2, y + size * 0.85, 15 * Math.min(1.3, Math.max(1, this.fs)), '#fff'); c.globalAlpha = 1; }
  },
  text(t, x, y, size, col, font = 'Alegreya Sans') { const c = this.c; c.textAlign = 'center'; c.font = `800 ${size}px "${font}", Georgia, serif`; c.lineWidth = size * 0.24; c.strokeStyle = '#22112f'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); },
  bar(c, x, y, w, h, k, col, sh2 = 0) {
    c.fillStyle = '#22112f'; c.beginPath(); c.roundRect(x - w / 2 - 2, y - 2, w + 4, h + 4, h / 2 + 2); c.fill(); c.fillStyle = '#4a2f5c'; c.beginPath(); c.roundRect(x - w / 2, y, w, h, h / 2); c.fill();
    if (k > 0) { c.fillStyle = col; c.beginPath(); c.roundRect(x - w / 2, y, Math.max(h, w * clamp(k, 0, 1)), h, h / 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.roundRect(x - w / 2 + 2, y + 1, Math.max(h - 4, w * clamp(k, 0, 1) - 4), h * 0.35, h / 4); c.fill(); }
    if (sh2 > 0) { c.fillStyle = 'rgba(190,235,255,.85)'; c.beginPath(); c.roundRect(x - w / 2, y + h * 0.55, w * clamp(sh2, 0, 1), h * 0.45, 2); c.fill(); }
  },
  bossBar(c, f) { const w = Math.min(this.W * 0.72, 420), y = 62; this.bar(c, this.W / 2, y, w, 11, f.hp / f.max, '#ff5d6c'); this.text(f.m.name, this.W / 2, y - 5, 17, '#ffe9d0', 'Almendra'); },

  figure(c, art, pal, x, y, s, flip, pose, flash) {
    // figures that were just hit are drawn on a spare canvas first and washed white
    c.save(); c.translate(x, y); c.scale(flip ? -s : s, s); c.lineJoin = c.lineCap = 'round';
    if (flash > 0.35) {
      const t = this.tmp, d = this.dpr, R = 150, px = Math.ceil(R * s * d); if (t.width !== px) t.width = t.height = px;
      const k = t.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, px, px); k.setTransform(s * d, 0, 0, s * d, px / 2, px * 0.82); k.lineJoin = k.lineCap = 'round'; FIG[art](k, pose, pal);
      k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-atop'; k.fillStyle = 'rgba(255,255,255,.72)'; k.fillRect(0, 0, px, px);
      c.drawImage(t, -R / 2, -R * 0.82, R, R);
    } else FIG[art](c, pose, pal);
    c.restore();
  },
  drawFoe(c, f) {
    const v = f.v; if (!v || v.dead >= 1) return;
    const x = this.foeX(f), y = this.foeY(f), s = this.fs * (f.boss ? 1.5 : f.elite ? 1.22 : 0.86) * (1 - v.dead * 0.3), w = f.wind > 0 ? 1 - f.wind / 1.4 : 0;
    c.fillStyle = 'rgba(20,6,34,.35)'; c.beginPath(); c.ellipse(x, y + 2, 24 * s, 6 * s, 0, 0, 7); c.fill();
    c.globalAlpha = 1 - v.dead;
    if (f.elite) glow(c, x, y - 30 * s, 62 * s, '#ffd04a', 0.4 + Math.sin(this.t * 4) * 0.1);
    if (w) { glow(c, x, y - 30 * s, 80 * s, '#ff3048', 0.5 + w * 0.5); c.strokeStyle = '#ff5d6c'; c.lineWidth = 4; c.beginPath(); c.arc(x, y - 30 * s, (72 - w * 40) * s, 0, 7); c.stroke(); }
    const stun = f.stun > 0, jx = w ? Math.sin(this.t * 50) * 1.5 : 0;
    this.figure(c, f.m.art, f.m.pal, x + jx + v.hurt * 5 * this.fs - Math.max(0, swing(v.a)) * 14 * this.fs, y - v.dead * 14, s, true, { a: v.a, t: stun ? 1 : this.t + f.max % 7, walk: v.in > 0, boss: f.boss }, v.hurt);
    if (f.chill > 0) glow(c, x, y - 20 * s, 34 * s, '#7fd3ff', 0.45);
    if (f.burnT > 0) for (let i = 0; i < 3; i++) { const q = (this.t * 1.6 + i * 0.33) % 1; c.globalAlpha = (1 - q) * (1 - v.dead); ell(c, x + Math.sin(i * 2.4 + this.t * 3) * 14 * s, y - (8 + q * 44) * s, 5 * s * (1 - q), 7 * s * (1 - q), i % 2 ? '#ffc23c' : '#ff7a3c', 0); }
    c.globalAlpha = 1;
    if (stun && !v.dead) for (let i = 0; i < 3; i++) { const a = this.t * 4 + i * 2.1; this.text('★', x + Math.cos(a) * 20 * s, y - 68 * s + Math.sin(a) * 5 * s, 12, '#ffe27a'); }
    if (w) this.text('TAP!', x, y - (f.boss ? 88 : 78) * s, 24 * Math.max(1, this.fs) * (1 + Math.sin(this.t * 14) * 0.08), '#ffe27a', 'Almendra');
    if (!f.boss && f.hp > 0 && v.in < 0.1) this.bar(c, x, y + 8 * this.fs, 46 * this.fs, 6, f.hp / f.max, f.elite ? '#ffb330' : '#ff7a80');
  },
  drawHero(c, b) {
    const h = this.hero, x = this.heroX(), y = this.heroY(), s = this.fs, dead = b && b.phase === 'over' && b.win === false;
    c.fillStyle = 'rgba(20,6,34,.35)'; c.beginPath(); c.ellipse(x, y + 2, 25 * s, 6 * s, 0, 0, 7); c.fill();
    if (S.pet) { const px = x - 50 * s, py = y + 9 * s; c.beginPath(); c.ellipse(px, py + 1, 14 * s, 4 * s, 0, 0, 7); c.fill(); this.figure(c, PETS[S.pet].art, null, px, py, s * 0.92, false, { a: this.pet.a, t: this.t, walk: this.walk }, 0); }
    if (h.cast > 0 || (b && b.burst > 0)) glow(c, x, y - 40 * s, 80 * s, b && b.burst > 0 ? '#ff7ae0' : HEROES[S.hero].color, 0.6);
    const lunge = HEROES[S.hero].ranged ? 6 : 26;
    c.save(); if (dead) { c.translate(x, y); c.rotate(-1.35); c.translate(-x, -y); }
    this.figure(c, S.hero, null, x + Math.max(0, swing(h.a)) * lunge * s - h.hurt * 4 * s, y, s, false, { a: h.a, t: this.t, walk: this.walk }, h.hurt * 0.9);
    c.restore();
    if (!b) return;
    if (b.h.shield > 0) { c.strokeStyle = 'rgba(180,235,255,.8)'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y - 42 * s, 40 * s, 56 * s, 0, 0, 7); c.stroke(); c.fillStyle = 'rgba(150,220,255,.14)'; c.fill(); }
    const k = b.h.hp / b.st.hp; this.bar(c, x, y + 12 * s, 74 * s, 9, k, k < 0.3 ? '#ff5d6c' : '#6fdc7c', b.h.shield / b.st.hp);
  },
  drawShot(c, s) {
    if (s.k < 0) return;
    if (s.zap) { c.strokeStyle = s.col; c.lineWidth = 4 * (1 - s.k); c.beginPath(); c.moveTo(s.x, 0); for (let i = 1; i < 6; i++) c.lineTo(s.x + rnd(-12, 12), s.y * i / 6); c.lineTo(s.x, s.y); c.stroke(); return; }
    const x = s.x + (s.tx - s.x) * s.k, y = s.y + (s.ty - s.y) * s.k, a = Math.atan2(s.ty - s.y, s.tx - s.x);
    if (s.arrow) at(c, x, y, a, () => { c.scale(this.fs, this.fs); sh(c, 'M-16 0H8', null, 4.5); sh(c, 'M-16 0H8', null, 2.2, '#fff3d6'); sh(c, 'M6-5 16 0 6 5Z', '#9ff5e2', 1.6); });
    else { glow(c, x, y, 26 * this.fs, s.col, 0.9); at(c, x, y, a, () => { const g = c.createLinearGradient(-34, 0, 0, 0); g.addColorStop(0, s.col + '00'); g.addColorStop(1, s.col); c.fillStyle = g; c.beginPath(); c.moveTo(-36, 0); c.lineTo(0, -5); c.lineTo(0, 5); c.fill(); }); gemShape(c, x, y, 7 * this.fs, s.col, '#fff'); }
  },
};
