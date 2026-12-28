'use strict';
/* Battle: a self-contained fight. No DOM in here, so it can be simulated. */

const foeHp = n => 46 * Math.pow(1.168, n - 1) * (1 + 0.09 * Math.min(n - 1, 20));
const foeAtk = n => 7 * Math.pow(1.138, n - 1) * (1 + 0.045 * Math.min(n - 1, 20));
const PACK = [0, 1, 0.6, 0.45];          // per-foe strength in groups of 1, 2, 3
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function makeFoe(id, n, o = {}) {
  const m = MONSTERS[id], pack = PACK[o.pack || 1];
  const hp = foeHp(n) * pack * (o.boss ? 4.4 : o.elite ? 2.6 : 1) * (o.hpMul || 1);
  return {
    id, m, n, boss: !!o.boss, elite: !!o.elite, hp, max: hp,
    atk: foeAtk(n) * pack * (o.boss ? 1.4 : o.elite ? 1.35 : 1) * (o.atkMul || 1),
    every: o.boss ? 1.7 : 1.5, t: rnd(0.7, 1.5), stun: 0, chill: 0, mark: 0, burn: 0, burnT: 0,
    wind: 0, special: o.boss ? 6 : o.elite ? 9 : 0, fresh: true, share: pack,
  };
}

class Battle {
  /* o: { st, cls, hp (0..1), waves: [[foe]], cds, bloom, auto, potions(), usePotion(), on(type, data) } */
  constructor(o) {
    Object.assign(this, { st: o.st, cls: o.cls, waves: o.waves, wave: -1, on: o.on || (() => {}), auto: o.auto !== false, o });
    this.h = { hp: o.st.hp * (o.hp === undefined ? 1 : o.hp), shield: 0, at: 0.4, cds: o.cds || [2, 5, 9], ready: [0, 0, 0], haste: 0, n: 0, tap: 0, potCd: 0 };
    this.bloom = o.bloom || 0;           // 0..100, the Bloom Burst gauge
    this.burst = 0;                      // seconds left of an active burst
    this.foes = []; this.phase = 'walk'; this.pt = 0.7; this.time = 0; this.foeT = 0; this.revived = false; this.win = null;
  }
  live() { return this.foes.filter(f => f.hp > 0); }
  target() { return this.foes.find(f => f.hp > 0); }

  step(dt) {
    if (this.phase === 'over') return;
    this.time += dt;
    const h = this.h, st = this.st;
    for (let i = 0; i < 3; i++) h.cds[i] = Math.max(0, h.cds[i] - dt * (1 + st.cdr));
    h.potCd = Math.max(0, h.potCd - dt); h.tap = Math.max(0, h.tap - dt);
    h.haste = Math.max(0, h.haste - dt); this.burst = Math.max(0, this.burst - dt);
    if (this.phase === 'walk') {
      this.pt -= dt;
      if (this.pt <= 0) this.spawn();
      return;
    }
    if (this.phase === 'won') {
      this.pt -= dt;
      if (this.pt <= 0) { if (this.wave + 1 < this.waves.length) { this.phase = 'walk'; this.pt = 0.75; } else this.end(true); }
      return;
    }
    this.foeT += dt;
    if (st.flags.evergreen) this.heal(st.hp * 0.015 * dt, true);
    // hero basic attack
    h.at -= dt * st.spd * (h.haste > 0 ? 1.35 : 1) * (this.burst > 0 ? 1.4 : 1);
    if (h.at <= 0) { h.at += 1; this.attack(); }
    // auto abilities wait a moment, so tapping yourself is a bit quicker and hits harder
    for (let i = 0; i < 3; i++) {
      if (h.cds[i] > 0) { h.ready[i] = 0; continue; }
      h.ready[i] += dt;
      if (this.auto && h.ready[i] > 1.2) { const a = HEROES[this.cls].abilities[i]; if (!a.smart || a.smart(this)) this.cast(i, false); }
    }
    if (this.o.autoPotion && this.o.autoPotion() && h.hp < st.hp * 0.3) this.potion();
    // foes
    for (const f of this.foes) {
      if (f.hp <= 0) continue;
      if (f.burnT > 0) {
        f.burnT -= dt; f.tick = (f.tick || 0) + dt;
        if (f.tick >= 0.5) { f.tick -= 0.5; this.hurtFoe(f, f.burn * st.atk * 0.5 * (st.flags.wildfire ? 2 : 1), { dot: true }); if (f.hp <= 0) continue; }
      }
      f.mark = Math.max(0, f.mark - dt); f.chill = Math.max(0, f.chill - dt);
      if (f.stun > 0) { f.stun -= dt; continue; }
      const rate = (f.chill > 0 ? 1 - Math.min(0.6, st.chill) : 1) * (this.foeT > 45 ? 1.6 : 1);
      if (f.wind > 0) {
        f.wind -= dt;
        if (f.wind <= 0) { f.wind = 0; f.t = f.every; this.hurtHero(f, f.atk * 2.6 * (this.foeT > 45 ? 1.8 : 1), { heavy: true }); if (this.phase === 'over') return; }
        continue;
      }
      if (f.special) { f.special -= dt; if (f.special <= 0) { f.special = f.boss ? 7 : 9; f.wind = 1.4; this.on('wind', { f }); continue; } }
      f.t -= dt * rate;
      if (f.t <= 0) { f.t = f.every; this.hurtHero(f, f.atk * rnd(0.9, 1.1) * (this.foeT > 45 ? 1.8 : 1), {}); if (this.phase === 'over') return; }
    }
    this.checkWave();
  }

  spawn() {
    this.wave++; this.foes = this.waves[this.wave]; this.phase = 'fight'; this.foeT = 0;
    if (this.st.ward > 0) this.h.shield = Math.max(this.h.shield, this.st.hp * this.st.ward);
    this.on('spawn', { foes: this.foes, wave: this.wave });
  }
  checkWave() {
    if (this.phase === 'fight' && !this.target()) { this.phase = 'won'; this.pt = 0.55; }
  }
  end(win) { this.phase = 'over'; this.win = win; this.on(win ? 'win' : 'lose', {}); }

  attack() {
    const f = this.target(); if (!f) return;
    this.h.n++;
    this.on('attack', { f });
    this.hit(f, 1, { basic: 1 });
    const st = this.st;
    if (st.burn > 0 && f.hp > 0) this.burn(f, st.burn);
    if (st.chill > 0) f.chill = 2.5;
    if (st.chain > 0 && Math.random() < st.chain) { this.on('chain', {}); this.hitAll(0.8, { proc: 1 }); }
    if (st.flags.winter && this.h.n % 8 === 0) { this.on('freeze', {}); for (const x of this.live()) x.stun = Math.max(x.stun, 1.2); }
    this.addBloom(3);
  }
  burn(f, frac) { f.burn = f.burnT > 0 ? Math.max(f.burn, frac) : frac; f.burnT = 3; }

  hitAll(mult, o) { for (const f of this.live()) this.hit(f, mult, o); }
  hit(f, mult, o = {}) {
    if (!f || f.hp <= 0) return;
    const st = this.st;
    let d = st.atk * mult * rnd(0.92, 1.08);
    if (o.abil) d *= 1 + st.abil;
    if (o.focus) d *= 1.3;
    if (this.focus) d *= 1.3;
    if (this.burst > 0) d *= 1.4;
    if (f.mark > 0) d *= 1.4;
    if (st.shatter && (f.chill > 0 || f.stun > 0)) d *= 1 + st.shatter;
    if (st.execute && f.hp < f.max * 0.4) d *= 1 + st.execute;
    if (st.flags.eclipse && f.fresh) d *= 3;
    f.fresh = false;
    const crit = !o.proc && Math.random() * 100 < st.crit;
    if (crit) d *= 1.6 + st.critDmg;
    this.hurtFoe(f, d, { crit, abil: o.abil, tap: o.tap });
    if (st.leech > 0) this.heal(d * st.leech, true);
    if (crit && st.flags.noon) this.hitAll(0.6, { proc: 1 });
  }
  hurtFoe(f, d, o) {
    if (f.hp <= 0) return;
    f.hp -= d;
    this.on('hit', { f, d, ...o });
    if (f.hp <= 0) {
      f.hp = 0;
      this.on('kill', { f });
      this.addBloom(f.boss ? 30 : 6);
      if (this.st.burst > 0 && !o.boom) { this.on('boom', { f }); for (const x of this.live()) this.hurtFoe(x, this.st.atk * this.st.burst, { boom: true }); }
    }
  }
  hurtHero(f, d, o) {
    const h = this.h, st = this.st;
    d *= 1 - Math.min(0.6, st.armor);
    if (o.parried) d *= 0.2;
    this.on('foeAttack', { f, heavy: o.heavy });
    if (h.shield > 0) { const s = Math.min(h.shield, d); h.shield -= s; d -= s; }
    h.hp -= d;
    this.on('hurt', { d, heavy: o.heavy, f });
    if (st.bramble > 0 && f.hp > 0) this.hurtFoe(f, st.atk * st.bramble, { thorn: true });
    if (h.hp <= 0) {
      if (this.o.revive && this.o.revive()) { h.hp = st.hp * 0.5; this.on('revive', {}); }
      else { h.hp = 0; this.end(false); }
    }
  }
  heal(v, quiet) {
    const h = this.h, was = h.hp;
    h.hp = Math.min(this.st.hp, h.hp + v);
    if (!quiet && h.hp > was) this.on('heal', { v: h.hp - was });
  }
  shieldHero(frac) { this.h.shield = Math.max(this.h.shield, this.st.hp * frac); this.on('shield', {}); }
  addBloom(v) { if (this.burst <= 0) { const was = this.bloom; this.bloom = Math.min(100, this.bloom + v); if (was < 100 && this.bloom >= 100) this.on('bloomReady', {}); } }

  /* ----- player actions ----- */
  cast(i, manual) {
    if (this.phase !== 'fight' || this.h.cds[i] > 0 || !this.target()) return false;
    const a = HEROES[this.cls].abilities[i];
    this.h.cds[i] = a.cd; this.h.ready[i] = 0;
    this.on('cast', { i, a, manual });
    this.focus = manual;                 // hand-cast abilities hit 30% harder
    a.use(this);
    this.focus = false;
    if (this.st.flags.tempest) this.h.haste = 4;
    this.addBloom(6);
    this.checkWave();
    return true;
  }
  tap() {
    if (this.phase !== 'fight') return null;
    const w = this.foes.find(f => f.hp > 0 && f.wind > 0);
    if (w) {
      w.wind = 0; w.stun = 2; w.t = w.every;
      this.on('parry', { f: w }); this.addBloom(20);
      this.hit(w, 1.5, { abil: 1 }); this.checkWave();
      return 'parry';
    }
    if (this.h.tap > 0) return null;
    this.h.tap = 0.16;
    this.hit(this.target(), 0.25, { tap: 1, proc: 1 }); this.addBloom(1.2); this.checkWave();
    return 'tap';
  }
  bloomBurst() {
    if (this.bloom < 100 || this.phase !== 'fight') return false;
    this.bloom = 0; this.burst = 7; this.heal(this.st.hp * 0.12);
    this.on('burst', {}); this.hitAll(2.5, { abil: 1 }); this.checkWave();
    return true;
  }
  potion() {
    if (this.h.potCd > 0 || this.phase === 'over' || this.h.hp >= this.st.hp || !this.o.potions || this.o.potions() < 1) return false;
    this.o.usePotion(); this.h.potCd = 6; this.heal(this.st.hp * this.st.potion);
    this.on('potion', {});
    return true;
  }
}
