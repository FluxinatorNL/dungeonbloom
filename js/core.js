'use strict';
/* Save data, stats, economy, training, adventure and dungeon runs. No DOM in here either. */

const SAVE_KEY = 'dungeonbloom_v1';
const HOOK = { note() {}, battle() {}, dirty() {} };     // the UI replaces these
const note = (type, data) => HOOK.note(type, data);
const dirty = () => HOOK.dirty();

const newSave = () => ({
  v: 1, t: Date.now(), hero: 'witch', seenHeroes: ['witch'], lvl: 1, xp: 0,
  gold: 0, petals: 0, ore: 0, herb: 0, fish: 0, potions: 1,
  stage: 1, best: 1, auto: true, hold: 0, rate: { g: 0, x: 0 },
  slots: { weapon: { up: 0, item: null }, armor: { up: 0, item: null }, boots: { up: 0, item: null }, charm: { up: 0, item: null } },
  bag: [], nextId: 1,
  skills: Object.fromEntries(Object.keys(SKILLS).map(k => [k, { l: 1, x: 0 }])), train: [], trainT: 0,
  grove: {}, pet: 'cat', pets: { cat: 0 }, dng: {},
  journey: 0, cnt: { kills: 0, runs: 0, rooms: 0, parry: 0, blooms: 0, dailyClears: 0, bosses: 0 }, codex: {},
  day: { key: '', quests: [], bonus: false, bloom: false }, gift: { key: '', n: 0 },
  set: { sound: true, music: true, speed: 1, cast: true, autoPotion: true, explore: false, shake: true, scrap: 0 },
  run: null, seenIntro: false,
});
let S = newSave();

function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) S = mergeSave(JSON.parse(raw));
  } catch (e) { console.warn('Save could not be read', e); }
}
function mergeSave(d) {
  const n = newSave();
  for (const k in n) {
    if (!(k in d) || d[k] === undefined) continue;
    n[k] = n[k] && typeof n[k] === 'object' && !Array.isArray(n[k]) ? { ...n[k], ...d[k] } : d[k];
  }
  return n;
}
function save() { S.t = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }

const fmt = n => {
  n = Math.floor(n);
  if (n < 1e4) return n.toLocaleString('en-US');
  const u = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'];
  let i = -1; while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
  return (n >= 100 ? Math.floor(n) : Math.floor(n * 10) / 10) + u[i];
};
const dayKey = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
const groveTotal = s => Object.values(s.grove).reduce((a, b) => a + b, 0);
const grove = k => S.grove[k] || 0;

/* ---------- Stats ---------- */
const perk = (skill, a) => { const l = S.skills[skill].l; return (l >= 10 ? a[0] : 0) + (l >= 25 ? a[1] : 0) + (l >= 50 ? a[2] : 0) + (l >= 75 ? a[3] : 0); };
const petVal = id => PETS[id].base + PETS[id].step * (S.pets[id] || 0);
const petBonus = kind => (S.pet && PETS[S.pet].per === kind ? petVal(S.pet) : 0);
const slotMul = up => 1 + 0.09 * up;

function boonStats(run) {
  const b = {}, fam = {}, flags = {};
  const add = (id, v) => { b[BOONS[id].stat] = (b[BOONS[id].stat] || 0) + v; };
  if (run) {
    for (const x of run.boons) { add(x.id, x.v); fam[BOONS[x.id].f] = (fam[BOONS[x.id].f] || 0) + 1; }
    for (const f in fam) if (fam[f] >= 3) flags[FAMILIES[f].flag] = true;
    if (run.mod !== null && MODS[run.mod].st) for (const k in MODS[run.mod].st) b[k] = (b[k] || 0) + MODS[run.mod].st[k];
  }
  return { b, fam, flags, add };
}
function calcStats(run = null, slots = S.slots, hero = S.hero) {
  const H = HEROES[hero], sk = S.skills, af = {};
  const { b, flags, add } = boonStats(run);
  const main = { atk: 0, hp: 0 };
  for (const k in SLOTS) {
    const it = slots[k].item; if (!it) continue;
    main[SLOTS[k].main] += it.main * slotMul(slots[k].up);
    for (const a of it.affixes) af[a.k] = (af[a.k] || 0) + a.v;
    if (it.power) add(it.power, BOONS[it.power].v);
  }
  const A = k => af[k] || 0, B = k => b[k] || 0;
  // forging still helps a little while a slot is empty
  const bare = 1 + 0.03 * slots.weapon.up;
  return {
    atk: ((8 + 1.6 * S.lvl) * bare + main.atk) * (1 + 0.02 * (sk.sword.l - 1) + perk('sword', [0.05, 0.1, 0.2, 0.3])) * (1 + 0.08 * grove('might')) * (1 + petBonus('atk')) * (1 + A('atkp')) * (1 + B('atk') + B('pact')) * H.atk,
    hp: (90 + 13 * S.lvl + main.hp) * (1 + 0.02 * (sk.tough.l - 1) + perk('tough', [0.05, 0.1, 0.2, 0.3])) * (1 + 0.08 * grove('vigor')) * (1 + petBonus('hp')) * (1 + A('hpp')) * (1 + B('hp')) * Math.max(0.4, 1 - B('pact') * 0.353) * H.hp,
    spd: 0.95 * H.spd * (1 + 0.004 * (sk.swift.l - 1) + perk('swift', [0.02, 0.03, 0.05, 0.08]) + A('spd')) * (1 + B('spd')),
    crit: Math.min(85, 5 + H.crit + 0.3 * (sk.focus.l - 1) + A('crit') * 100 + B('crit')),
    critDmg: perk('focus', [0.1, 0.15, 0.25, 0.4]) + A('critDmg') + B('critDmg'),
    armor: A('armor'), leech: A('leech') + B('leech'), abil: H.abil + A('abil') + B('abil'), cdr: B('abil') / 2,
    burn: B('burn'), burst: B('burst'), chill: B('chill'), shatter: B('shatter'), ward: B('ward'), bramble: B('bramble'),
    rest: B('rest'), chain: B('chain'), execute: B('execute'), greed: B('greed'),
    gold: 0.1 * grove('gold') + petBonus('gold') + A('gold'),
    potion: 0.4 + perk('herbs', [0.05, 0.05, 0.1, 0.15]), flags,
  };
}
/* Power is the square root of damage per second times staying power: the same formula rates foes. */
const powerOf = st => Math.sqrt(st.atk * st.spd * (1 + (st.crit / 100) * (0.6 + st.critDmg)) * (1.3 + st.abil * 0.5) * st.hp / (1 - Math.min(0.6, st.armor)) * (1 + st.leech * 4)) * 1;
const foePower = (n, boss) => Math.sqrt(foeHp(n) * (boss ? 4.4 : 3) * foeAtk(n) / 1.5 * (boss ? 1.9 : 1)) * 0.95;
function danger(n, boss, bonus = 1) {
  const r = powerOf(calcStats()) * bonus / foePower(n, boss);
  return r > 1.6 ? { t: 'Easy', c: 'easy' } : r > 1 ? { t: 'Good match', c: 'good' } : r > 0.72 ? { t: 'Tough', c: 'tough' } : { t: 'Deadly', c: 'deadly' };
}

/* ---------- Rewards ---------- */
const goldAt = n => 2.4 * Math.pow(1.13, n - 1);
const xpAt = n => 3 * Math.pow(1.1, n - 1);
const xpNeed = l => Math.round(16 * Math.pow(1.24, l - 1) + 14 * l);
function addGold(v) { S.gold += v; }
function addXp(v) {
  S.xp += v;
  while (S.xp >= xpNeed(S.lvl)) { S.xp -= xpNeed(S.lvl); S.lvl++; note('level', { l: S.lvl }); }
}
function giveReward(r) {
  const out = [];
  if (r.gold) { const g = r.gold === 1 ? Math.round(goldAt(S.best) * 60) : Math.round(r.gold * Math.max(1, goldAt(S.best) / 4)); addGold(g); out.push({ icon: 'coin', t: fmt(g) + ' gold' }); }
  for (const k of ['petals', 'ore', 'herb', 'fish']) if (r[k]) { S[k] += r[k]; out.push({ icon: k === 'petals' ? 'petal' : k, t: `${r[k]} ${k === 'herb' ? 'herbs' : k}` }); }
  if (r.potion) { S.potions += r.potion; out.push({ icon: 'potion', t: r.potion + (r.potion > 1 ? ' potions' : ' potion') }); }
  if (r.gear !== undefined) { const it = makeItem(S.best, r.gear); addItem(it); out.push({ icon: SLOTS[it.slot].icon, t: it.name, rar: it.rar }); }
  dirty();
  return out;
}

/* ---------- Gear ---------- */
const BAG_MAX = 30;
function rollRarity(min = 0, luck = 0) {
  const r = Math.random() / (1 + luck);
  return Math.max(min, r < 0.006 ? 4 : r < 0.035 ? 3 : r < 0.14 ? 2 : r < 0.42 ? 1 : 0);
}
function makeItem(ilvl, minRar = 0, luck = 0, slot) {
  // empty slots are filled first, so early loot is always useful
  const empty = Object.keys(SLOTS).filter(k => !S.slots[k].item && !S.bag.some(i => i.slot === k));
  slot = slot || (empty.length ? pick(empty) : pick(Object.keys(SLOTS)));
  const rar = rollRarity(minRar, luck), R = RARITY[rar], D = SLOTS[slot];
  const words = Array.isArray(D.words) ? D.words : D.words[S.hero];
  const it = { id: S.nextId++, slot, rar, ilvl, main: D.base * Math.pow(1.08, ilvl - 1) * R.mult * rnd(0.92, 1.1), affixes: [], isNew: true };
  const keys = Object.keys(AFFIXES).sort(() => Math.random() - 0.5).slice(0, R.affixes);
  it.affixes = keys.map(k => ({ k, v: +(AFFIXES[k].v * (0.8 + rar * 0.2) * rnd(0.85, 1.2)).toFixed(3) }));
  it.name = pick(GEAR_ADJ[rar]) + ' ' + pick(words);
  if (rar === 4) it.power = pick(LEGEND_POWERS);
  return it;
}
function withItem(it) { return { ...S.slots, [it.slot]: { up: S.slots[it.slot].up, item: it } }; }
const itemDelta = it => powerOf(calcStats(null, withItem(it))) - powerOf(calcStats());
const scrapValue = it => Math.max(1, Math.round((1 + it.ilvl / 6) * (1 + it.rar * 0.8)));
function addItem(it) {
  if (it.rar < S.set.scrap && S.slots[it.slot].item && itemDelta(it) <= 0) { S.ore += scrapValue(it); return; }
  S.bag.push(it);
  if (S.bag.length > BAG_MAX) {
    const worst = S.bag.slice().sort((a, b) => itemDelta(a) - itemDelta(b))[0];
    scrap(worst.id);
  }
  note('item', it); dirty();
}
function equip(id) {
  const i = S.bag.findIndex(x => x.id === id); if (i < 0) return;
  const it = S.bag.splice(i, 1)[0], sl = S.slots[it.slot];
  if (sl.item) S.bag.push(sl.item);
  it.isNew = false; sl.item = it; refreshStats(); dirty();
}
function equipBest() {
  let n = 0;
  for (const slot in SLOTS) {
    const b = S.bag.filter(i => i.slot === slot).map(i => [itemDelta(i), i]).sort((a, b) => b[0] - a[0])[0];
    if (b && b[0] > 0) { equip(b[1].id); n++; }
  }
  return n;
}
function scrap(id) { const i = S.bag.findIndex(x => x.id === id); if (i < 0) return 0; const v = scrapValue(S.bag[i]); S.bag.splice(i, 1); S.ore += v; dirty(); return v; }
function scrapWorse() { let v = 0, n = 0; for (const it of S.bag.slice()) if (itemDelta(it) <= 0) { v += scrap(it.id); n++; } return { v, n }; }

const upCost = up => ({ gold: Math.round(10 * Math.pow(1.17, up)), ore: up < 4 ? 0 : Math.round(1 + (up - 4) * 0.35 * Math.pow(1.045, up)) });
function canUp(slot) { const c = upCost(S.slots[slot].up); return S.gold >= c.gold && S.ore >= c.ore; }
function upgrade(slot) {
  if (!canUp(slot)) return false;
  const c = upCost(S.slots[slot].up);
  S.gold -= c.gold; S.ore -= c.ore; S.slots[slot].up++; quest('ups', 1); refreshStats(); dirty();
  return true;
}

/* ---------- Skills ---------- */
const skillNeed = l => Math.round(30 * Math.pow(l, 1.45) * Math.pow(1.025, l));
const trainSpeed = () => 1 + 0.1 * grove('gather') + petBonus('train');
const trainSlots = () => 1 + grove('twin');
const haul = k => 1 + Math.floor(S.skills[k].l / 8) + perk(k, k === 'herbs' ? [0, 0, 0, 0] : [1, 2, 4, 8]);
function toggleTrain(k) {
  if (S.train.includes(k)) S.train = S.train.filter(x => x !== k);
  else { S.train.push(k); while (S.train.length > trainSlots()) S.train.shift(); }
  dirty();
}
function trainFor(secs) {
  if (!S.train.length) return {};
  S.trainT += secs * trainSpeed();
  const n = Math.floor(S.trainT / TRAIN_SECS); if (!n) return {};
  S.trainT -= n * TRAIN_SECS;
  const got = {};
  for (const k of S.train) {
    const sk = S.skills[k], D = SKILLS[k], from = sk.l;
    // batches keep offline catch-up exact without looping over every swing
    let left = n;
    while (left > 0) {
      const need = skillNeed(sk.l) - sk.x, max = sk.l >= SKILL_MAX;
      const m = max ? left : Math.min(left, Math.max(1, Math.ceil(need / 10)));
      if (D.gives) { const g = m * haul(k); S[D.gives] += g; got[D.gives] = (got[D.gives] || 0) + g; }
      left -= m;
      if (!max) { sk.x += m * 10; while (sk.l < SKILL_MAX && sk.x >= skillNeed(sk.l)) { sk.x -= skillNeed(sk.l); sk.l++; } }
    }
    if (sk.l > from) { got[k] = sk.l - from; quest('trained', sk.l - from); note('skill', { k, l: sk.l }); refreshStats(); dirty(); }
  }
  return got;
}
const POTION_HERBS = 6, POTION_MAX = 9;
function brew() { if (S.herb < POTION_HERBS || S.potions >= POTION_MAX) return false; S.herb -= POTION_HERBS; S.potions++; dirty(); return true; }

/* ---------- Grove and companions ---------- */
const groveCost = k => Math.round(GROVE[k].cost * Math.pow(GROVE[k].grow, grove(k)));
function growGrove(k) {
  const G = GROVE[k];
  if (grove(k) >= G.max || groveTotal(S) < G.req || S.petals < groveCost(k)) return false;
  S.petals -= groveCost(k); S.grove[k] = grove(k) + 1; refreshStats(); dirty(); return true;
}
const petCost = id => Math.round(10 * Math.pow(1.35, S.pets[id] || 0));
const PET_MAX = 20;
function feedPet(id) { if (!(id in S.pets) || S.pets[id] >= PET_MAX || S.fish < petCost(id)) return false; S.fish -= petCost(id); S.pets[id]++; refreshStats(); dirty(); return true; }
function checkUnlocks() {
  for (const id in PETS) if (!(id in S.pets) && PETS[id].need.ok(S)) { S.pets[id] = 0; note('pet', { id }); dirty(); }
  for (const id in HEROES) if (!S.seenHeroes.includes(id) && HEROES[id].unlock.ok(S)) { S.seenHeroes.push(id); note('hero', { id }); dirty(); }
}

/* ---------- Quests and gifts ---------- */
function rollDay() {
  const k = dayKey(); if (S.day.key === k) return;
  const pool = DAILIES.filter(d => S.best >= 5 || !['rooms', 'runs'].includes(d.id)).sort(() => Math.random() - 0.5).slice(0, 3);
  S.day = { key: k, quests: pool.map(d => ({ id: d.id, n: 0, done: false })), bonus: false, bloom: false }; dirty();
}
function quest(id, n) { for (const q of S.day.quests) if (q.id === id && !q.done) { const D = DAILIES.find(d => d.id === id); if (q.n < D.n) { q.n = Math.min(D.n, q.n + n); if (q.n >= D.n) dirty(); } } }
function claimQuest(i) { const q = S.day.quests[i], D = DAILIES.find(d => d.id === q.id); if (q.done || q.n < D.n) return null; q.done = true; return giveReward({ gold: 1, petals: 5 }); }
function claimBonus() { if (S.day.bonus || S.day.quests.some(q => !q.done)) return null; S.day.bonus = true; return giveReward({ gear: 2, petals: 10 }); }
const giftReady = () => S.gift.key !== dayKey();
function claimGift() { if (!giftReady()) return null; const r = GIFTS[S.gift.n % 7]; S.gift = { key: dayKey(), n: S.gift.n + 1 }; return giveReward(r); }
const questsReady = () => S.day.quests.some(q => !q.done && q.n >= DAILIES.find(d => d.id === q.id).n) || (S.day.quests.length > 0 && S.day.quests.every(q => q.done) && !S.day.bonus);
function journeyNow() { const j = JOURNEY[S.journey]; if (!j) return null; const [a, b] = j.c(S); return { j, a: Math.min(a, b), b, done: a >= b }; }
function claimJourney() { const j = journeyNow(); if (!j || !j.done) return null; S.journey++; return giveReward(j.j.r); }

/* ---------- Codex: every rank of kills adds 1% gold ---------- */
const RANKS = [10, 50, 200, 1000, 5000];
const codexRank = id => RANKS.filter(r => (S.codex[id] || 0) >= r).length;
const codexBonus = () => Object.keys(MONSTERS).reduce((a, id) => a + codexRank(id), 0) * 0.01;

/* ---------- Battles ---------- */
const G = { b: null, cds: null, bloom: 0, choice: null, wait: 0 };
const inRun = () => !!S.run;
const realmOf = n => { const i = Math.floor((n - 1) / 10); return { i: i % REALMS.length, tier: Math.floor(i / REALMS.length), R: REALMS[i % REALMS.length], s: ((n - 1) % 10) + 1 }; };
const realmName = n => { const r = realmOf(n); return r.R.name + (r.tier ? ' ' + ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][Math.min(8, r.tier - 1)] : ''); };

function group(mobs, n, size, o = {}) { return Array.from({ length: size }, () => makeFoe(pick(mobs), n, { ...o, pack: size })); }
function battleOpts(run) {
  return {
    st: calcStats(run), cls: S.hero, cds: G.cds, bloom: G.bloom, auto: S.set.cast, on: onBattle,
    potions: () => S.potions, usePotion: () => { S.potions--; dirty(); }, autoPotion: () => S.set.autoPotion && inRun(),
    revive: () => { if (S.run && !S.run.revived && grove('revive')) { S.run.revived = true; return true; } return false; },
  };
}
function setBattle(b) { G.b = b; HOOK.battle(b); }
function startStage() {
  const n = S.stage, r = realmOf(n);
  const waves = r.s === 10 ? [group(r.R.mobs, n, 2), [makeFoe(r.R.boss, n, { boss: true })]] : [1, 2, 3].map(w => group(r.R.mobs, n, w === 1 ? 1 : 1 + Math.floor(Math.random() * Math.min(3, 1 + n / 2))));
  setBattle(new Battle({ ...battleOpts(null), waves }));
}
function goStage(n) { if (inRun() || n < 1 || n > S.best) return; S.stage = n; S.hold = 0; startStage(); dirty(); }

/* Live stat changes (level, forge, gear) apply mid-fight and keep the same health share. */
function refreshStats() {
  if (!G.b || G.b.phase === 'over') return;
  const share = G.b.h.hp / G.b.st.hp; G.b.st = calcStats(S.run); G.b.h.hp = G.b.st.hp * share;
}

function onBattle(type, d) {
  const b = G.b;
  if (type === 'kill') onKill(d.f);
  if (type === 'parry') { S.cnt.parry++; dirty(); }
  if (type === 'burst') quest('burst', 1);
  if (type === 'win' || type === 'lose') { G.cds = b.h.cds; G.bloom = b.bloom; }
  HOOK.note('fx:' + type, d);
  if (type === 'win') inRun() ? runWon() : stageWon();
  if (type === 'lose') inRun() ? endRun(false) : stageLost();
}
function onKill(f) {
  S.cnt.kills++; S.codex[f.id] = (S.codex[f.id] || 0) + 1; quest('kills', 1);
  if (f.boss) { S.cnt.bosses++; quest('boss', 1); }
  const k = f.share * (f.boss ? 7 : f.elite ? 3 : 1), st = G.b.st;
  const g = goldAt(f.n) * k * (1 + st.gold + codexBonus()) * (1 + st.greed) * rnd(0.9, 1.1), x = xpAt(f.n) * k;
  addGold(g); addXp(x); note('loot', { f, g });
  if (S.run) { S.run.gold += g; }
  else {
    G.b.got = G.b.got || { g: 0, x: 0 }; G.b.got.g += g; G.b.got.x += x;
    if (Math.random() < 0.03 * f.share) addItem(makeItem(f.n));
  }
}
function stageWon() {
  const n = S.stage, b = G.b, r = realmOf(n);
  S.rate = { g: b.got.g / b.time, x: b.got.x / b.time };
  if (n === S.best) {
    S.best++;
    if (r.s === 10) { S.petals += 8 + r.i * 2; addItem(makeItem(n, 2)); note('realm', { n: S.best }); }
    else if (n === 2) addItem(makeItem(2, 0, 0, 'weapon'));
    else if (n % 3 === 0) addItem(makeItem(n, 0));
    checkUnlocks();
  }
  if (S.hold && powerOf(calcStats()) > S.hold * 1.05) S.hold = 0;
  if (S.auto && !S.hold && S.stage < S.best) S.stage++;
  G.wait = 0.4; dirty();
}
function stageLost() {
  S.hold = powerOf(calcStats());
  if (S.stage > 1) S.stage--;
  note('fell', {}); G.wait = 1.6; dirty();
}

/* ---------- Dungeon runs ---------- */
const dngDef = id => DUNGEONS.find(d => d.id === id);
const dngLevel = (id, tier) => dngDef(id).base + (tier - 1) * TIER_STEP;
const dngTiers = id => (S.dng[id] || 0) + 1;            // highest tier you may enter
const dngOpen = id => S.best >= dngDef(id).need;
function dailyInfo() {
  let h = 7; for (const c of dayKey()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const open = DUNGEONS.filter(d => dngOpen(d.id));
  return { d: open.length ? open[h % open.length] : DUNGEONS[0], mod: (h >> 4) % MODS.length, lvl: Math.max(6, S.best) };
}
function startRun(id, tier, daily = false) {
  if (inRun() || !dngOpen(id)) return;
  const D = daily ? dailyInfo() : null;
  S.run = {
    id, tier, daily, mod: daily ? D.mod : null, lvl: daily ? D.lvl : dngLevel(id, tier), room: 0, hp: 1, boons: [], phase: 'fight', kind: 'fight',
    offer: null, doors: null, ev: null, shop: null, gold: 0, petals: 0, items: [], rerolls: 1 + grove('reroll'), revived: false, awake: [], result: null, queue: 0,
  };
  S.cnt.runs++; quest('runs', 1);
  G.cds = [1, 3, 6]; G.wait = 0;
  for (let i = 0; i < grove('start'); i++) addBoon(rollOffer(0)[0]);
  startRoom('fight');
}
function startRoom(kind) {
  const run = S.run, D = dngDef(run.id);
  run.kind = kind; run.offer = run.doors = run.ev = run.shop = null;
  const M = run.mod !== null ? MODS[run.mod] : {}, n = run.lvl + Math.floor(run.room / 3), o = { hpMul: 1.4 * (M.foeHp || 1), atkMul: 1.55 * (M.foeAtk || 1) };
  if (kind === 'fight') return runFight([group(D.mobs, n, run.room ? 2 : 1, o), group(D.mobs, n, run.room > 2 ? 3 : 2, o)]);
  if (kind === 'elite') return runFight([[makeFoe(pick(D.mobs), n, { ...o, elite: true }), makeFoe(pick(D.mobs), n, { ...o, pack: 3 })]]);
  if (kind === 'boss') return runFight([[makeFoe(D.boss, n, { ...o, boss: true })]]);
  if (kind === 'spring') { healRun(0.4); run.phase = 'result'; run.result = { title: 'A quiet spring', text: 'Cool water, soft moss. You recover 40% of your health.' }; }
  if (kind === 'chest') {
    const g = goldAt(run.lvl) * 14; addGold(g); run.gold += g; const it = makeItem(run.lvl, 1, 0.4); addItem(it); run.items.push(it); run.petals += 2;
    run.phase = 'result'; run.result = { title: 'Treasure!', text: `You find ${it.name}, ${fmt(g)} gold and 2 petals.`, item: it };
  }
  if (kind === 'event') { run.phase = 'event'; run.ev = Math.floor(Math.random() * EVENTS.length); }
  if (kind === 'shop') { run.phase = 'shop'; run.shop = { boon: rollOffer(1)[0], sold: {} }; }
  HOOK.battle(null); save(); dirty();
}
function runFight(waves) {
  S.run.phase = 'fight'; G.b = null;
  setBattle(new Battle({ ...battleOpts(S.run), waves, hp: S.run.hp })); save(); dirty();
}
function healRun(f) { S.run.hp = clamp(S.run.hp + f, 0.05, 1); }
function rollOffer(min, fam) {
  const run = S.run, lucky = 0.05 * grove('luck'), m = run.mod !== null && MODS[run.mod].minBoon ? 1 : 0;
  const has = id => run.boons.some(b => b.id === id);
  // boons that only work with another boon wait until you own that one
  const pool = Object.keys(BOONS).filter(id => (!fam || BOONS[id].f === fam) && (!BOONS[id].helps || has(BOONS[id].helps))).sort(() => Math.random() - 0.5);
  return pool.slice(0, 3).map(id => {
    const r = Math.random(), rar = Math.max(min, m, r < 0.07 + lucky ? 2 : r < 0.3 + lucky * 2 ? 1 : 0);
    return { id, rar, v: BOONS[id].v * BOON_RAR[rar].mult };
  });
}
function addBoon(o) {
  const run = S.run; run.boons.push(o);
  const f = BOONS[o.id].f;
  if (boonStats(run).fam[f] >= 3 && !run.awake.includes(f)) { run.awake.push(f); S.cnt.blooms++; note('awake', { f }); }
}
function runWon() {
  const run = S.run; run.hp = clamp(G.b.h.hp / G.b.st.hp + G.b.st.rest, 0.01, 1);
  if (run.kind === 'boss') return endRun(true);
  run.petals += run.kind === 'elite' ? 2 : 1;
  if (run.kind === 'elite') { const it = makeItem(run.lvl, 1, 0.6); addItem(it); run.items.push(it); }
  run.offer = rollOffer(run.kind === 'elite' ? 1 : 0); run.phase = 'boon';
  save(); dirty();
}
function takeBoon(i) { const run = S.run; if (!run || run.phase !== 'boon' || !run.offer[i]) return; addBoon(run.offer[i]); run.offer = null; nextRoom(); }
function reroll() { const run = S.run; if (!run || run.phase !== 'boon' || run.rerolls < 1) return; run.rerolls--; run.offer = rollOffer(run.kind === 'elite' ? 1 : 0); dirty(); }
function nextRoom() {
  const run = S.run; run.room++; S.cnt.rooms++; quest('rooms', 1);
  run.phase = 'doors'; run.result = null;
  if (run.room === RUN_ROOMS - 1) run.doors = ['boss'];
  else if (run.room === RUN_ROOMS - 2) run.doors = ['spring', 'shop'];
  else {
    const soft = ['chest', 'spring', 'event', 'shop', 'event', 'chest'].sort(() => Math.random() - 0.5);
    run.doors = [Math.random() < 0.45 ? 'elite' : 'fight', soft[0]];
    // two calm rooms in a row would starve the run of boons
    if (!['fight', 'elite'].includes(run.kind)) run.doors = ['fight', 'elite'];
    else if (Math.random() < 0.4) run.doors.push(run.doors[0] === 'elite' ? 'fight' : 'elite');
  }
  save(); dirty();
}
function openDoor(i) { const run = S.run; if (run && run.phase === 'doors' && run.doors[i]) startRoom(run.doors[i]); }
function leaveRoom() { const run = S.run; if (run && (run.phase === 'result' || run.phase === 'shop')) nextRoom(); }
const eventApi = {
  chance: p => Math.random() < p, hurt: v => { S.run.hp = Math.max(0.05, S.run.hp - v); }, heal: healRun,
  boon: (r, f) => { const o = rollOffer(r, f)[0]; addBoon(o); S.run.gained = o; },
  gold: k => { const g = goldAt(S.run.lvl) * k; addGold(g); S.run.gold += g; }, petals: n => { S.run.petals += n; },
  gear: r => { const it = makeItem(S.run.lvl, r); addItem(it); S.run.items.push(it); }, potions: () => S.potions, usePotion: () => { S.potions--; },
};
function eventPick(i) {
  const run = S.run; if (!run || run.phase !== 'event') return;
  const E = EVENTS[run.ev], a = E.a[i]; if (!a || (a.need && !a.need(eventApi))) return;
  run.gained = null; const text = a.fx(eventApi);
  run.phase = 'result'; run.result = { title: E.title, text, boon: run.gained }; save(); dirty();
}
const shopPrice = k => Math.round(goldAt(S.run.lvl) * { heal: 10, boon: 26, potion: 14 }[k]);
function shopBuy(k) {
  const run = S.run; if (!run || run.phase !== 'shop' || run.shop.sold[k] || S.gold < shopPrice(k)) return false;
  S.gold -= shopPrice(k); run.shop.sold[k] = true;
  if (k === 'heal') healRun(0.5); if (k === 'potion') S.potions++; if (k === 'boon') addBoon(run.shop.boon);
  save(); dirty(); return true;
}
function endRun(win) {
  const run = S.run, D = dngDef(run.id), first = win && !run.daily && run.tier > (S.dng[run.id] || 0);
  let p = run.petals;
  if (win) { p += 8 + Math.round(run.lvl * 0.45); if (first) p = Math.round(p * 1.6); }
  if (win && run.daily && !S.day.bloom) { p *= 2; S.day.bloom = true; }
  p = Math.round(p * (1 + 0.08 * grove('petal')) * (1 + (boonStats(run).b.greed || 0)));
  S.petals += p;
  if (win) {
    const it = makeItem(run.lvl + 1, first ? 2 : 1, 0.8); addItem(it); run.items.push(it);
    if (run.daily) S.cnt.dailyClears++; else S.dng[run.id] = Math.max(S.dng[run.id] || 0, run.tier);
    if (S.run) S.cnt.rooms++;
  }
  G.summary = { win, name: D.name, tier: run.tier, daily: run.daily, first, room: run.room, petals: p, gold: run.gold, items: run.items, boons: run.boons, id: run.id };
  S.run = null; G.cds = null; G.b = null; G.wait = 0;
  checkUnlocks(); note('runEnd', G.summary); save(); dirty();
}
function leaveRun() { if (S.run) endRun(false); }

/* Auto-explore picks sensible doors and boons, for hands-free runs. */
function autoChoice() {
  const run = S.run; if (!run) return;
  if (run.phase === 'boon') {
    const fam = boonStats(run).fam, score = o => o.rar * 1.2 + (fam[BOONS[o.id].f] || 0) + ({ atk: 0.8, pact: 0.4, hp: 0.7, spd: 0.6, leech: 0.6, greed: -0.6 }[BOONS[o.id].stat] || 0);
    takeBoon(run.offer.map((o, i) => [score(o), i]).sort((a, b) => b[0] - a[0])[0][1]);
  } else if (run.phase === 'doors') {
    const want = { spring: run.hp < 0.55 ? 9 : 0, elite: run.hp > 0.75 ? 4 : -1, chest: 3, fight: 2.5, event: run.hp > 0.4 ? 2 : 0, shop: 1, boss: 1 };
    openDoor(run.doors.map((d, i) => [want[d], i]).sort((a, b) => b[0] - a[0])[0][1]);
  } else if (run.phase === 'event') { const a = EVENTS[run.ev].a; eventPick(run.hp > 0.5 && (!a[0].need || a[0].need(eventApi)) ? 0 : 1); }
  else if (run.phase === 'shop') { if (run.hp < 0.6) shopBuy('heal'); shopBuy('boon'); leaveRoom(); }
  else if (run.phase === 'result') leaveRoom();
}

/* ---------- Main tick, shared by the game and the balance simulator ---------- */
function tick(dt) {
  trainFor(dt);
  if (G.wait > 0) { G.wait -= dt; if (G.wait <= 0 && !inRun()) startStage(); return; }
  if (inRun()) {
    if (S.run.phase === 'fight') { if (G.b) G.b.step(dt * S.set.speed); else startRoom(S.run.kind); }
    else if (S.set.explore) { G.choice = (G.choice || 0) + dt; if (G.choice > 1.6) { G.choice = 0; autoChoice(); } }
    if (!S.run || S.run.phase === 'fight') G.choice = 0;
    return;
  }
  if (!G.b) { if (!G.summary) startStage(); return; }
  G.b.step(dt * S.set.speed);
}

/* ---------- Time away ---------- */
function awayGains(secs) {
  if (secs < 60) { trainFor(Math.max(0, secs)); return null; }
  const capH = 8 + 2 * grove('dream'), t = Math.min(secs, capH * 3600), eff = 0.6 + 0.06 * grove('dream');
  const g = S.rate.g * t * eff, x = S.rate.x * t * eff, l0 = S.lvl;
  addGold(g); addXp(x);
  const got = trainFor(t);
  return { secs, capped: secs > capH * 3600, capH, g, levels: S.lvl - l0, got };
}
