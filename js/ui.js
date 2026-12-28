'use strict';
/* Screens, buttons and the game loop. */
const $ = id => document.getElementById(id);
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICONS[n]}"/></svg>`;
const icc = (n, col) => `<svg class="ic" style="color:${col}" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICONS[n]}"/></svg>`;
const MAT = { gold: ['coin', '#ffd04a'], petals: ['petal', '#ff9ce0'], ore: ['ore', '#a9bccb'], herb: ['herb', '#8fe08a'], fish: ['fish', '#6fc4ff'], potion: ['potion', '#ff7a90'] };
const mat = k => icc(...MAT[k]);
const cost = (k, v, have) => `<span class="cost ${have < v ? 'lack' : ''}">${mat(k)}${fmt(v)}</span>`;
const art = (a, o = {}) => `<canvas class="art ${o.cls || ''}" data-art="${a}" data-o='${JSON.stringify(o)}'></canvas>`;
const monsterArt = (id, o = {}) => { const m = MONSTERS[id]; return art(m.art, { m: id, flip: true, boss: m.boss, scale: m.boss ? 0.92 : 1.1, ...o }); };
const bar = (k, col = '') => `<span class="bar"><i style="width:${clamp(k, 0, 1) * 100}%;${col ? 'background:' + col : ''}"></i></span>`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const dur = s => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}h ${m}m` : m ? `${m}m ${s % 60}s` : `${s}s`; };

const TABS = { adv: ['Adventure', 'map'], dng: ['Dungeons', 'gate'], train: ['Train', 'dumbbell'], hero: ['Hero', 'helm'], grove: ['Grove', 'tree'] };
const ui = { tab: 'adv', sub: 'gear', dirty: true, playing: false, hold: false, last: {}, tier: {}, modal: null, queue: [], confirm: null };

/* ---------- Messages from the game ---------- */
HOOK.dirty = () => { ui.dirty = true; };
HOOK.battle = b => { if (b) Arena.hero.a = 0; ui.dirty = true; };
HOOK.note = (type, d) => {
  if (type.startsWith('fx:')) return ui.playing && Arena.fx(type.slice(3), d);
  if (!ui.playing) return;
  switch (type) {
    case 'level': Arena.say(`Level ${d.l}!`, '', '#d5b0ff'); Sound.play('level'); refreshStats(); break;
    case 'skill': toast(SKILLS[d.k].icon, `${SKILLS[d.k].name} is now level ${d.l}${SKILLS[d.k].perks[d.l] ? ': ' + SKILLS[d.k].perks[d.l] : ''}`, SKILLS[d.k].color); if (SKILLS[d.k].perks[d.l]) Sound.play('level'); break;
    case 'loot': Arena.num('+' + fmt(d.g), Arena.foeX(d.f), Arena.foeY(d.f) - 20, '#ffd04a', 0.85); break;
    case 'item': if (d.rar >= 1 || itemDelta(d) > 0) { toast(SLOTS[d.slot].icon, d.name, RARITY[d.rar].color); if (d.rar >= 2) Sound.play('loot'); } break;
    case 'pet': toast('paw', `${PETS[d.id].name} wants to join you!`, '#ffd04a'); Sound.play('loot'); break;
    case 'hero': queueModal(() => heroUnlocked(d.id)); break;
    case 'realm': queueModal(() => realmOpened(d.n)); break;
    case 'fell': Arena.say('You were knocked out', S.stage > 1 ? 'Back one stage to grow stronger' : 'Try again', '#ffb0b0'); Sound.play('lose'); break;
    case 'awake': Arena.say(`${FAMILIES[d.f].bloom} awakens!`, FAMILIES[d.f].bloomDesc, FAMILIES[d.f].color); Arena.flash = 0.6; Sound.play('burst'); break;
    case 'runEnd': G.summary = null; Sound.play(d.win ? 'win' : 'lose'); queueModal(() => runSummary(d), true); ui.tab = 'dng'; break;
  }
};
function toast(icon, text, col = '#ffe0a8') {
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = icc(icon, col) + `<span>${text}</span>`;
  const box = $('toasts'); box.append(t); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => t.remove(), 2600);
}
const gained = r => { if (!r) return; for (const x of r) toast(x.icon, '+ ' + x.t, x.rar !== undefined ? RARITY[x.rar].color : (Object.values(MAT).find(m => m[0] === x.icon) || [])[1]); Sound.play('loot'); };

/* ---------- Panels ---------- */
const PANEL = {
  adv() {
    const n = S.stage, r = realmOf(n), base = n - r.s, R = r.R, held = S.hold > 0;
    const nodes = Array.from({ length: 10 }, (_, i) => { const s = base + i + 1, open = s <= S.best; return `<button class="node ${s === n ? 'now' : s < S.best ? 'done' : open ? 'open' : 'shut'} ${i === 9 ? 'bossnode' : ''}" ${open ? `data-a="go:${s}"` : 'disabled'} aria-label="Stage ${s}${open ? '' : ', locked'}">${i === 9 ? ic('crown') : s}</button>`; }).join('');
    const top = Math.floor((S.best - 1) / 10);
    const realms = Array.from({ length: Math.max(REALMS.length, top + 2) }, (_, i) => i).filter(i => i >= top - 5).slice(0, 8).map(i => {
      const open = i <= top, st = i * 10 + 1, q = REALMS[i % REALMS.length];
      return `<button class="realm ${i === Math.floor((n - 1) / 10) ? 'here' : ''}" ${open ? `data-a="go:${Math.min(S.best, st + 9)}"` : 'disabled'} style="--a:${q.sky[1]};--b:${q.near}">${monsterArt(q.boss, { dark: S.best <= st + 9, cls: 'mini' })}<span><b>${realmName(st)}</b><small>${open ? (S.best > st + 9 ? 'Boss beaten' : `Stage ${S.best - st + 1} of 10`) : `Beat stage ${st - 1}`}</small></span>${open ? '' : ic('lock')}</button>`;
    }).join('');
    const d = danger(n, r.s === 10);
    return `<div class="card hero-card">
      <div class="row between"><h2>${realmName(n)}</h2><span class="tag ${d.c}">${d.t}</span></div>
      <div class="path">${nodes}</div>
      ${held ? `<p class="note">This stage was too tough, so you are training one stage back. You move on by yourself once you are 5% stronger.</p>` : ''}
      <div class="row between"><label class="switch"><input type="checkbox" data-a="auto" ${S.auto ? 'checked' : ''}><i></i>Move on after a win</label><span class="muted">${S.rate.g ? `${fmt(S.rate.g * 60)} gold a minute` : ''}</span></div></div>
      <h3>Realms</h3><div class="grid">${realms}</div>`;
  },
  dng() {
    if (S.run) return runPanel();
    const day = dailyInfo(), M = MODS[day.mod], open = dngOpen('hollow');
    const daily = open ? `<div class="card daily" style="--a:${day.d.theme.sky[1]};--b:${day.d.theme.near}">${monsterArt(day.d.boss, { cls: 'big' })}<div class="grow"><small class="up">Daily Bloom</small><h2>${day.d.name}</h2>
      <p><b>${M.name}:</b> ${M.desc}.</p><p class="muted">${S.day.bloom ? 'Cleared today. A new one opens tomorrow.' : 'First clear today pays double petals.'}</p><button class="btn" data-a="daily">${S.day.bloom ? 'Play again' : 'Enter'}</button></div></div>` : '';
    return `<p class="lead">Pick a path, collect boons and beat the boss. Boons last for one dungeon. Petals and gear are yours to keep, win or lose.</p>${daily}<div class="grid">` + DUNGEONS.map(D => {
      const ok = dngOpen(D.id), max = dngTiers(D.id), t = clamp(ui.tier[D.id] || max, 1, max), d = danger(dngLevel(D.id, t) + 2, true, 1.55);
      return `<div class="card dng ${ok ? '' : 'shut'}" style="--a:${D.theme.sky[1]};--b:${D.theme.near}">${monsterArt(D.boss, { cls: 'big', dark: !ok || !S.dng[D.id] })}<div class="grow"><h2>${D.name}</h2>
        <p class="muted">${D.blurb}</p>${ok ? `<div class="row between"><span class="stepper"><button data-a="tier:${D.id}:${t - 1}" ${t <= 1 ? 'disabled' : ''} aria-label="Lower tier">−</button><b>Tier ${t}</b><button data-a="tier:${D.id}:${t + 1}" ${t >= max ? 'disabled' : ''} aria-label="Higher tier">+</button></span><span class="tag ${d.c}">${d.t}</span></div>
        <button class="btn" data-a="enter:${D.id}:${t}">Enter</button>` : `<p class="need">${ic('lock')} Reach stage ${D.need}</p>`}</div></div>`;
    }).join('') + '</div>';
  },
  train() {
    const spd = trainSpeed(), group = g => Object.entries(SKILLS).filter(([, d]) => d.group === g).map(([k, D]) => {
      const s = S.skills[k], on = S.train.includes(k), need = skillNeed(s.l), next = Object.keys(D.perks).map(Number).find(l => l > s.l), max = s.l >= SKILL_MAX;
      return `<button class="card skill ${on ? 'on' : ''}" data-a="train:${k}" style="--c:${D.color}" aria-pressed="${on}"><span class="orb">${ic(D.icon)}<b>${s.l}</b></span><span class="grow"><span class="row between"><b class="nm">${D.name}</b><span class="state">${on ? 'Training' : 'Train'}</span></span>
        <small>${D.gives ? `${D.per} (${haul(k)} every ${(TRAIN_SECS / spd).toFixed(1)}s)` : D.per}</small><span class="bar"><i id="sk-${k}" style="width:${max ? 100 : s.x / need * 100}%;background:${D.color}"></i></span>
        <small class="row between"><span>${next ? `Level ${next}: ${D.perks[next]}` : 'All perks earned'}</span><span>${max ? 'Max' : dur((need - s.x) / 10 * TRAIN_SECS / spd)}</span></small></span></button>`;
    }).join('');
    return `<p class="lead">Training runs next to your battles, and while you are away. ${trainSlots() > 1 ? 'You can train two skills at once.' : 'One skill at a time.'}</p>
      <h3>Combat</h3><div class="grid">${group('Combat')}</div><h3>Gathering</h3><div class="grid">${group('Gathering')}</div>
      <h3>Potions</h3><div class="card row"><span class="orb" style="--c:#ff7a90">${ic('potion')}<b>${S.potions}</b></span><span class="grow"><b class="nm">Healing potion</b><small>Heals ${pct(calcStats().potion)} in dungeons. You can carry ${POTION_MAX}.</small></span><button class="btn small" data-a="brew" ${S.herb < POTION_HERBS || S.potions >= POTION_MAX ? 'disabled' : ''}>Brew ${cost('herb', POTION_HERBS, S.herb)}</button></div>`;
  },
  hero() {
    const subs = { gear: 'Gear', heroes: 'Heroes', pets: 'Companions' };
    return `<div class="seg" role="tablist">${Object.entries(subs).map(([k, v]) => `<button role="tab" aria-selected="${ui.sub === k}" data-a="sub:${k}">${v}</button>`).join('')}</div>` + HERO[ui.sub]();
  },
  grove() {
    const tot = groveTotal(S);
    return `<div class="card grove-top"><canvas id="grove-cv"></canvas><div class="grove-txt"><h2>Your Grove</h2><p>${tot ? `Level ${tot}. Every upgrade here is permanent.` : 'Plant your first petals. Every upgrade here is permanent.'}</p><span class="pill">${mat('petals')}<b>${fmt(S.petals)}</b></span></div></div>
      <div class="grid">${Object.entries(GROVE).map(([k, D]) => {
        const l = grove(k), open = tot >= D.req, max = l >= D.max;
        return `<div class="card row ${open ? '' : 'shut'}"><span class="orb" style="--c:#ff9ce0">${ic(open ? D.icon : 'lock')}<b>${l}/${D.max}</b></span><span class="grow"><b class="nm">${D.name}</b><small>${open ? D.desc(l) : D.next}</small><small class="muted">${!open ? `Opens at Grove level ${D.req}` : max ? 'Fully grown' : D.max > 1 ? `Next: ${D.next}` : ''}</small></span>
          ${open && !max ? `<button class="btn small" data-a="grow:${k}" ${S.petals < groveCost(k) ? 'disabled' : ''} aria-label="Grow ${D.name}">Grow ${cost('petals', groveCost(k), S.petals)}</button>` : ''}</div>`;
      }).join('')}</div>`;
  },
};
const itemLine = a => `+${a.v >= 0.1 || Math.abs(a.v * 100 - Math.round(a.v * 100)) < 0.05 ? Math.round(a.v * 100) : (a.v * 100).toFixed(1)}% ${AFFIXES[a.k].name}`;
const HERO = {
  gear() {
    const st = calcStats(), slots = Object.entries(SLOTS).map(([k, D]) => {
      const s = S.slots[k], it = s.item, c = upCost(s.up), R = it ? RARITY[it.rar].color : '#6b5680';
      return `<div class="card slot" style="--c:${R}"><button class="tile" data-a="${it ? `item:${it.id}` : 'none'}" ${it ? '' : 'disabled'} aria-label="${it ? it.name : 'Empty ' + D.name}">${ic(D.icon)}</button><span class="grow"><b class="nm" style="color:${it ? R : ''}">${it ? it.name : 'No ' + D.name.toLowerCase()}</b>
        <small>${it ? `+${fmt(it.main * slotMul(s.up))} ${D.main === 'atk' ? 'attack' : 'health'}` : 'Found on stages and in dungeons'}</small><small class="muted">Forged +${s.up}</small></span><button class="btn small" data-a="forge:${k}" ${canUp(k) ? '' : 'disabled'} aria-label="Forge ${D.name}">Forge ${cost('gold', c.gold, S.gold)}${c.ore ? cost('ore', c.ore, S.ore) : ''}</button></div>`;
    }).join('');
    const bag = S.bag.slice().sort((a, b) => b.rar - a.rar || b.ilvl - a.ilvl), better = Object.keys(SLOTS).some(k => bag.some(i => i.slot === k && itemDelta(i) > 0));
    const stat = (n, v) => `<span><small>${n}</small><b>${v}</b></span>`;
    return `<div class="stats">${stat('Power', fmt(powerOf(st)))}${stat('Attack', fmt(st.atk))}${stat('Health', fmt(st.hp))}${stat('Speed', st.spd.toFixed(2) + '/s')}${stat('Critical', Math.round(st.crit) + '%')}${stat('Blocked', Math.round(Math.min(0.6, st.armor) * 100) + '%')}</div>
      <div class="grid">${slots}</div><div class="row between"><h3>Backpack ${bag.length}/${BAG_MAX}</h3><span class="row wrap"><button class="btn small" data-a="best" ${better ? '' : 'disabled'}>Equip best</button><button class="btn small quiet" data-a="scrapAll" ${bag.some(i => itemDelta(i) <= 0) ? '' : 'disabled'}>Break down worse</button></span></div>
      ${bag.length ? `<div class="bag">${bag.map(i => { const d = itemDelta(i); return `<button class="tile" style="--c:${RARITY[i.rar].color}" data-a="item:${i.id}" aria-label="${i.name}">${ic(SLOTS[i.slot].icon)}${d > 0 ? `<i class="better">${ic('up')}</i>` : ''}</button>`; }).join('')}</div>` : '<p class="muted">Empty for now. Every third new stage, and every dungeon, has gear for you.</p>'}
      <p class="have">${['ore', 'herb', 'fish'].map(k => `<span>${mat(k)} ${fmt(S[k])}</span>`).join('')}</p>`;
  },
  heroes() {
    return `<p class="lead">All heroes share your level, gear and skills, so you can switch whenever you like.</p><div class="grid">` + Object.entries(HEROES).map(([id, H]) => {
      const ok = H.unlock.ok(S), on = S.hero === id;
      return `<div class="card herocard ${on ? 'on' : ''}" style="--c:${H.color}">${art(id, { cls: 'big', scale: 0.86, dark: !ok })}<div class="grow"><h2>${H.name}</h2><small class="up">${H.title}</small><p>${H.blurb}</p>${H.abilities.map(a => `<small class="ab">${icc(a.icon, H.color)}<span><b>${a.name}.</b> ${a.desc}</span></small>`).join('')}
        ${ok ? `<button class="btn small" data-a="pickhero:${id}" ${on || S.run ? 'disabled' : ''}>${on ? 'Playing' : S.run ? 'Finish the dungeon first' : 'Play as ' + H.name}</button>` : `<p class="need">${ic('lock')} ${H.unlock.text}</p>`}</div></div>`;
    }).join('') + '</div>';
  },
  pets() {
    return `<p class="lead">One companion travels with you. Feed them fish to make their gift stronger.</p><div class="grid">` + Object.entries(PETS).map(([id, P]) => {
      const own = id in S.pets, on = S.pet === id, l = S.pets[id] || 0, max = l >= PET_MAX;
      return `<div class="card herocard ${on ? 'on' : ''}" style="--c:#ffd04a">${art(P.art, { cls: 'big', scale: 1.3, dark: !own })}<div class="grow"><h2>${P.name}</h2><p>${own ? `Level ${l}: ${P.desc(petVal(id))}` : P.desc(P.base)}</p>${own ? `<span class="row wrap"><button class="btn small" data-a="feed:${id}" ${max || S.fish < petCost(id) ? 'disabled' : ''}>${max ? 'Full grown' : `Feed ${cost('fish', petCost(id), S.fish)}`}</button><button class="btn small quiet" data-a="pickpet:${id}" ${on ? 'disabled' : ''}>${on ? 'With you' : 'Bring along'}</button></span>` : `<p class="need">${ic('lock')} ${P.need.text}</p>`}</div></div>`;
    }).join('') + '</div>';
  },
};

/* ---------- Dungeon run screens ---------- */
const boonChip = o => { const B = BOONS[o.id], F = FAMILIES[B.f]; return `<div class="boonrow" style="--c:${F.color}">${ic(F.icon)}<span><b>${B.name}</b><small>${B.desc(o.v)}</small></span></div>`; };
function families(run) {
  const { fam } = boonStats(run);
  return `<div class="fams">${Object.entries(FAMILIES).map(([k, F]) => { const n = fam[k] || 0; return `<span class="fam ${n >= 3 ? 'awake' : n ? 'some' : ''}" style="--c:${F.color}" title="${F.bloom}: ${F.bloomDesc}">${ic(F.icon)}<small>${n >= 3 ? F.bloom : `${n}/3`}</small></span>`; }).join('')}</div>`;
}
function runPanel() {
  const run = S.run, M = run.mod !== null ? MODS[run.mod] : null;
  const track = Array.from({ length: RUN_ROOMS }, (_, i) => `<i class="${i < run.room ? 'done' : i === run.room ? 'now' : ''} ${i === RUN_ROOMS - 1 ? 'bossnode' : ''}">${i === RUN_ROOMS - 1 ? ic('crown') : ''}</i>`).join('');
  return `<div class="card hero-card"><div class="row between"><h2>${dngDef(run.id).name}</h2><span class="tag">${run.daily ? 'Daily' : 'Tier ' + run.tier}</span></div><div class="track">${track}</div>${M ? `<p><b>${M.name}:</b> ${M.desc}.</p>` : ''}
    <div class="row between"><span class="have"><span>${mat('gold')} ${fmt(run.gold)}</span><span>${mat('petals')} ${run.petals}</span></span><label class="switch"><input type="checkbox" data-a="explore" ${S.set.explore ? 'checked' : ''}><i></i>Auto-explore</label></div></div>
    <h3>Boons</h3>${families(run)}<div class="grid tight">${run.boons.map(boonChip).join('') || '<p class="muted">Win this fight to choose your first boon.</p>'}</div><button class="btn quiet small" data-a="leaveRun">Leave the dungeon</button>`;
}
function sheetHtml() {
  const run = S.run; if (!run || run.phase === 'fight') return '';
  const hp = `<div class="sheet-hp"><small>Health</small>${bar(run.hp, run.hp < 0.3 ? '#ff5d6c' : '#6fdc7c')}<b>${Math.round(run.hp * 100)}%</b></div>`;
  const auto = S.set.explore ? `<button class="btn quiet small" data-a="explore">Stop auto-explore</button>` : '';
  if (run.phase === 'boon') {
    const { fam } = boonStats(run);
    return `<h2>Choose a boon</h2>${hp}<div class="picks">` + run.offer.map((o, i) => { const B = BOONS[o.id], F = FAMILIES[B.f], R = BOON_RAR[o.rar], n = (fam[B.f] || 0) + 1; return `<button class="pick" data-a="boon:${i}" style="--c:${F.color};--r:${R.color}"><span class="orb">${ic(F.icon)}</span><span class="grow"><span class="row between"><b class="nm">${B.name}</b><small class="rar">${R.name}</small></span><span class="ds">${B.desc(o.v)}</span><small class="fa">${n === 3 ? `Awakens ${F.bloom}: ${F.bloomDesc}` : n > 3 ? `${F.bloom} is awake` : `${F.name} ${n} of 3`}</small></span></button>`; }).join('') + `</div><div class="row center wrap"><button class="btn quiet small" data-a="reroll" ${run.rerolls < 1 ? 'disabled' : ''}>${ic('refresh')} Other boons (${run.rerolls})</button>${auto}</div>`;
  }
  if (run.phase === 'doors') return `<h2>${run.doors[0] === 'boss' ? 'The boss is waiting' : 'Choose your path'}</h2><p class="muted center-t">Room ${run.room + 1} of ${RUN_ROOMS}</p>${hp}<div class="doors">` + run.doors.map((d, i) => { const D = ROOMS[d]; return `<button class="door" data-a="door:${i}" style="--c:${D.color}"><span class="arch">${d === 'boss' ? monsterArt(dngDef(run.id).boss, { scale: 0.85 }) : ic(D.icon)}</span><b class="nm">${d === 'boss' ? MONSTERS[dngDef(run.id).boss].name : D.name}</b><small>${D.desc}</small></button>`; }).join('') + `</div>${families(run)}<div class="row center">${auto}</div>`;
  if (run.phase === 'event') { const E = EVENTS[run.ev]; return `<h2>${E.title}</h2><p class="story">${E.text}</p>${hp}<div class="picks">` + E.a.map((a, i) => `<button class="pick" data-a="event:${i}" ${a.need && !a.need(eventApi) ? 'disabled' : ''} style="--c:#c9a5ff;--r:#c9a5ff"><span class="grow"><b class="nm">${a.t}</b><span class="ds">${a.h}</span></span></button>`).join('') + '</div>'; }
  if (run.phase === 'result') { const q = run.result; return `<h2>${q.title}</h2><p class="story">${q.text}</p>${q.boon ? boonChip(q.boon) : ''}${hp}<div class="row center"><button class="btn" data-a="leaveRoom">Continue</button></div>`; }
  if (run.phase === 'shop') {
    const s = run.shop, B = BOONS[s.boon.id], it = (k, icon, col, t, d) => `<button class="pick" data-a="buy:${k}" ${s.sold[k] || S.gold < shopPrice(k) ? 'disabled' : ''} style="--c:${col};--r:${col}"><span class="orb">${ic(icon)}</span><span class="grow"><b class="nm">${t}</b><span class="ds">${d}</span></span>${s.sold[k] ? '<small>Sold</small>' : cost('gold', shopPrice(k), S.gold)}</button>`;
    return `<h2>The peddler</h2><p class="story">"No refunds. No questions. Mind the snail."</p>${hp}<div class="picks">${it('heal', 'heart', '#7fe3c4', 'Hot stew', 'Heal 50% health')}${it('boon', FAMILIES[B.f].icon, FAMILIES[B.f].color, `${B.name} (${BOON_RAR[s.boon.rar].name})`, B.desc(s.boon.v))}${it('potion', 'potion', '#ff7a90', 'Healing potion', `You have ${S.potions}`)}</div><div class="row center"><button class="btn" data-a="leaveRoom">Move on</button></div>`;
  }
  return '';
}

/* ---------- Modals ---------- */
function queueModal(f, first) { first ? ui.queue.unshift(f) : ui.queue.push(f); }
function openModal(f) { ui.modal = f; ui.confirm = null; drawModal(); const m = $('modal'); m.hidden = false; $('app').inert = true; m.querySelector('.frame').scrollTop = 0; m.querySelector('.frame').focus({ preventScroll: true }); }
function drawModal() { if (!ui.modal) return; const old = $('modal').querySelector('.frame'), y = old ? old.scrollTop : 0; $('modal').innerHTML = `<div class="frame" role="dialog" aria-modal="true" tabindex="-1"><button class="close" data-a="close" aria-label="Close">${ic('x')}</button>${ui.modal()}</div>`; paintArt($('modal')); $('modal').querySelector('.frame').scrollTop = y; }
function closeModal() { ui.modal = null; $('modal').hidden = true; $('modal').innerHTML = ''; $('app').inert = !ui.playing; ui.dirty = true; }
const okBtn = (t = 'Continue') => `<div class="row center"><button class="btn" data-a="close">${t}</button></div>`;

const intro = () => `<h2>The dungeons are blooming</h2><div class="row center">${art('witch', { cls: 'huge', scale: 0.88 })}${art('cat', { cls: 'huge', scale: 1.3 })}</div>
  <p class="story">Overnight, flowers of crystal cracked open across the realm. Under every one lies a dungeon. You are Spruitje, a young bloomwitch, and this is Mochi, who is a cat.</p>
  <ul class="tips"><li>${icc('sword', '#ffd04a')}<span>You fight by yourself. Tap the battle to strike extra.</span></li><li>${icc('bolt', '#ff9ce0')}<span>Tap an ability yourself and it hits 30% harder.</span></li><li>${icc('skull', '#ff7a80')}<span>A boss glows red before a big hit. Tap right then to parry it.</span></li></ul>${okBtn('Begin')}`;
const heroUnlocked = id => `<h2>${HEROES[id].name} joins you!</h2><div class="row center">${art(id, { cls: 'huge', scale: 0.88 })}</div><p class="story">${HEROES[id].blurb}</p><p class="muted center-t">Switch heroes in the Hero tab. They share your gear and skills.</p>${okBtn('Welcome!')}`;
const realmOpened = n => `<h2>${realmName(n)}</h2><div class="row center">${realmOf(n).R.mobs.map(m => monsterArt(m, { cls: 'big' })).join('')}</div><p class="story">${MONSTERS[realmOf(n - 1).R.boss].name} has fallen, and the road goes on. New monsters are waiting here.</p>${okBtn('Onward')}`;
function runSummary(d) {
  return `<h2>${d.win ? 'Dungeon cleared!' : d.room ? 'The bloom closes' : 'Back at the gate'}</h2><p class="muted center-t">${d.name}, ${d.daily ? 'Daily Bloom' : 'tier ' + d.tier}. ${d.win ? (d.first && !d.daily ? `Tier ${d.tier + 1} is now open.` : '') : `You reached room ${d.room + 1} of ${RUN_ROOMS}.`}</p>
    <div class="row center">${art(S.hero, { cls: 'huge', scale: 0.88 })}${d.win ? monsterArt(dngDef(d.id).boss, { cls: 'huge', scale: 0.8 }) : ''}</div>
    <div class="loot"><span>${mat('petals')}<b>+${d.petals}</b></span><span>${mat('gold')}<b>+${fmt(d.gold)}</b></span></div>${d.items.map(i => `<p class="center-t" style="color:${RARITY[i.rar].color}">${i.name}</p>`).join('')}
    <p class="muted center-t">${d.win ? 'Spend petals in the Grove to grow stronger for good.' : 'Petals make you stronger for good. Plant them in the Grove and try again.'}</p>
    <div class="row center wrap"><button class="btn" data-a="toGrove">To the Grove</button><button class="btn quiet" data-a="close">Close</button></div>`;
}
function awayModal(a) {
  const names = Object.entries(a.got).map(([k, v]) => SKILLS[k] ? `<span>${icc(SKILLS[k].icon, SKILLS[k].color)}<b>+${v}</b><small>${SKILLS[k].name} level${v > 1 ? 's' : ''}</small></span>` : `<span>${mat(k)}<b>+${fmt(v)}</b></span>`).join('');
  return `<h2>Welcome back!</h2><div class="row center">${art('cat', { cls: 'huge', scale: 1.4 })}</div><p class="story">You were away for ${dur(a.secs)}. Mochi kept the campfire going.</p><div class="loot"><span>${mat('gold')}<b>+${fmt(a.g)}</b></span>${a.levels ? `<span>${icc('star', '#d5b0ff')}<b>+${a.levels}</b><small>level${a.levels > 1 ? 's' : ''}</small></span>` : ''}${names}</div>
    ${a.capped ? `<p class="muted center-t">You collect for up to ${a.capH} hours. Dreaming Boughs in the Grove adds more.</p>` : ''}${okBtn('Collect')}`;
}
function questModal() {
  return `<h2>Today</h2>${giftCard()}<h3>Daily quests</h3>${S.day.quests.map((q, i) => { const D = DAILIES.find(d => d.id === q.id), ok = q.n >= D.n; return `<div class="card row"><span class="grow"><b class="nm">${D.t}</b>${bar(q.n / D.n)}<small>${q.n} of ${D.n}. Reward: gold and 5 petals</small></span><button class="btn small" data-a="claimq:${i}" ${ok && !q.done ? '' : 'disabled'}>${q.done ? 'Done' : 'Claim'}</button></div>`; }).join('')}
    <div class="card row"><span class="grow"><b class="nm">Finish all three</b><small>Reward: rare gear and 10 petals</small></span><button class="btn small" data-a="claimbonus" ${!S.day.bonus && S.day.quests.every(q => q.done) ? '' : 'disabled'}>${S.day.bonus ? 'Done' : 'Claim'}</button></div>`;
}
const giftText = g => Object.entries(g).map(([k, v]) => k === 'gold' ? 'Gold' : k === 'gear' ? `${RARITY[v].name} gear` : k === 'potion' ? plural(v, 'potion') : `${v} ${k}`).join(' + ');
function giftCard() {
  const n = S.gift.n % 7, r = giftReady(), today = r ? n : (S.gift.n - 1) % 7;
  return `<h3>Daily gift</h3><div class="gifts">${GIFTS.map((g, i) => `<span class="${i < today || (i === today && !r) ? 'got' : i === today ? 'now' : ''}"><small>Day ${i + 1}</small>${i < today || (i === today && !r) ? ic('check') : ic('gift')}<small>${giftText(g)}</small></span>`).join('')}</div><div class="row center"><button class="btn" data-a="gift" ${r ? '' : 'disabled'}>${r ? 'Open gift' : 'Back tomorrow'}</button></div><p class="muted center-t">Missed a day? You simply carry on where you were.</p>`;
}
function menuModal() {
  const sw = (k, t, d) => `<label class="switch line"><span class="grow"><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span><input type="checkbox" data-a="set:${k}" ${S.set[k] ? 'checked' : ''}><i></i></label>`;
  return `<h2>Menu</h2><div class="row center wrap"><button class="btn small" data-a="codex">${ic('book')} Monster book</button><button class="btn small quiet" data-a="help">${ic('question')} How to play</button></div>
    <h3>Settings</h3>${sw('sound', 'Sound effects')}${sw('music', 'Music')}${sw('cast', 'Auto-cast abilities', 'Tapping them yourself hits 30% harder')}${sw('autoPotion', 'Drink potions by itself', 'In dungeons, below 30% health')}${sw('explore', 'Auto-explore dungeons', 'Picks doors and boons for you')}${sw('shake', 'Screen shake')}
    <label class="switch line"><span class="grow"><b>Break down new gear</b><small>Only pieces weaker than what you wear</small></span><select data-a="scrapset">${['Off', 'Common', 'Up to Fine', 'Up to Rare'].map((t, i) => `<option value="${i}" ${S.set.scrap === i ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <h3>Your save</h3><p class="muted">Saved in this browser. Copy the code to move your game to another device.</p><div class="row wrap"><button class="btn small quiet" data-a="export">Copy save code</button><button class="btn small quiet" data-a="import">Load save code</button><button class="btn small danger" data-a="reset">${ui.confirm === 'reset' ? 'Tap again to erase everything' : 'Start over'}</button></div>${ui.confirm === 'import' ? '<textarea id="code" rows="3" placeholder="Paste your save code here" aria-label="Save code"></textarea><button class="btn small" data-a="doimport">Load this save</button>' : ''}`;
}
function codexModal() {
  return `<button class="btn small quiet" data-a="menu">Back</button><h2>Monster book</h2><p class="muted center-t">Beat monsters to fill the pages. Each star adds 1% gold: +${Math.round(codexBonus() * 100)}% so far.</p><div class="codex">${Object.keys(MONSTERS).map(id => { const n = S.codex[id] || 0, r = codexRank(id); return `<div>${monsterArt(id, { dark: !n, cls: 'mid' })}<b>${n ? MONSTERS[id].name : '???'}</b><small class="stars">${'★'.repeat(r)}<span>${'★'.repeat(5 - r)}</span></small><small>${fmt(n)}${r < 5 ? ' / ' + fmt(RANKS[r]) : ''}</small></div>`; }).join('')}</div>`;
}
function itemModal(id) {
  const eq = Object.values(S.slots).find(s => s.item && s.item.id === id), it = eq ? eq.item : S.bag.find(i => i.id === id); if (!it) return '<h2>Gone</h2>' + okBtn('Close');
  const R = RARITY[it.rar], D = SLOTS[it.slot], cur = S.slots[it.slot].item, d = eq ? 0 : itemDelta(it), p = powerOf(calcStats()), B = it.power && BOONS[it.power];
  const card = (x, t) => `<div class="cmp" style="--c:${RARITY[x.rar].color}"><small>${t}</small><b>${x.name}</b><span>+${fmt(x.main * slotMul(S.slots[x.slot].up))} ${D.main === 'atk' ? 'attack' : 'health'}</span>${x.affixes.map(a => `<span>${itemLine(a)}</span>`).join('')}</div>`;
  return `<div class="row center"><span class="tile huge" style="--c:${R.color}">${ic(D.icon)}</span></div><h2 style="color:${R.color}">${it.name}</h2><p class="muted center-t">${R.name} ${D.name.toLowerCase()}, item level ${it.ilvl}</p>
    <div class="cmps">${card(it, eq ? 'Wearing' : 'This piece')}${!eq && cur ? card(cur, 'Wearing') : ''}</div>${B ? boonChip({ id: it.power, v: B.v }) + '<p class="muted center-t">This boon is always active while you wear it.</p>' : ''}
    ${eq ? okBtn('Close') : `<p class="center-t ${d > 0 ? 'good' : 'bad'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d / p * 100).toFixed(1)}% power</p><div class="row center wrap"><button class="btn" data-a="equip:${it.id}">Equip</button><button class="btn quiet" data-a="scrap:${it.id}">Break down ${mat('ore')} +${scrapValue(it)}</button></div>`}`;
}

/* ---------- Actions ---------- */
const good = (ok, snd = 'up') => { Sound.play(ok ? snd : 'no'); ui.dirty = true; };
const ACT = {
  play() {
    Sound.start(); $('title').classList.add('gone'); setTimeout(() => $('title').remove(), 700);
    ui.playing = true; $('app').inert = false; last = performance.now();
    if (!S.seenIntro) { S.seenIntro = true; queueModal(intro); }
    if (S.run) { ui.tab = 'dng'; if (S.run.phase === 'fight') startRoom(S.run.kind); } else startStage();
    ui.dirty = true; save();
  },
  tab(t) { ui.tab = t; $('panel').scrollTop = 0; Sound.play('click'); }, sub(t) { ui.sub = t; Sound.play('click'); },
  go(n) { if (S.run) return toast('gate', 'Finish your dungeon first'); goStage(+n); Sound.play('click'); },
  auto() { S.auto = !S.auto; }, retry() { S.hold = 0; if (S.stage < S.best) S.stage++; startStage(); Sound.play('click'); },
  speed() { S.set.speed = S.set.speed === 1 ? 2 : 1; Sound.play('click'); },
  tier(id, t) { ui.tier[id] = +t; Sound.play('click'); }, enter(id, t) { delete ui.tier[id]; startRun(id, +t); Sound.play('cast'); }, daily() { startRun(dailyInfo().d.id, 1, true); Sound.play('cast'); },
  leaveRun() { if (ui.confirm === 'leave') { ui.confirm = null; leaveRun(); } else { ui.confirm = 'leave'; toast('gate', 'Tap again to leave. You keep what you found.'); setTimeout(() => { if (ui.confirm === 'leave') ui.confirm = null; }, 3000); } },
  boon(i) { takeBoon(+i); Sound.play('boon'); }, reroll() { reroll(); Sound.play('click'); }, door(i) { openDoor(+i); Sound.play('click'); }, event(i) { eventPick(+i); Sound.play('boon'); }, leaveRoom() { leaveRoom(); Sound.play('click'); }, buy(k) { good(shopBuy(k), 'loot'); },
  explore() { S.set.explore = !S.set.explore; G.choice = 0; },
  train(k) { toggleTrain(k); Sound.play('click'); }, brew() { good(brew()); }, forge(k) { good(upgrade(k)); }, best() { good(equipBest() > 0, 'loot'); },
  scrapAll() { const r = scrapWorse(); if (r.n) toast('ore', `+${r.v} ore from ${plural(r.n, 'piece')}`, '#a9bccb'); good(r.n > 0); },
  item(id) { openModal(() => itemModal(+id)); }, equip(id) { equip(+id); closeModal(); good(true, 'loot'); }, scrap(id) { const v = scrap(+id); closeModal(); toast('ore', `+${v} ore`, '#a9bccb'); good(true); },
  pickhero(id) { if (S.run || !HEROES[id].unlock.ok(S)) return; S.hero = id; G.cds = null; startStage(); good(true, 'boon'); }, pickpet(id) { S.pet = id; refreshStats(); good(true); }, feed(id) { good(feedPet(id), 'loot'); }, grow(k) { good(growGrove(k), 'boon'); },
  journey() { const j = journeyNow(); if (!j) return; if (j.done) gained(claimJourney()); else { ui.tab = j.j.tab; if (/Mochi/.test(j.j.t)) ui.sub = 'pets'; else if (j.j.tab === 'hero') ui.sub = 'gear'; $('panel').scrollTop = 0; Sound.play('click'); } },
  quests() { rollDay(); openModal(questModal); Sound.play('click'); }, menu() { openModal(menuModal); Sound.play('click'); }, codex() { openModal(codexModal); }, help() { openModal(intro); },
  claimq(i) { gained(claimQuest(+i)); drawModal(); }, claimbonus() { gained(claimBonus()); drawModal(); }, gift() { gained(claimGift()); drawModal(); },
  close() { closeModal(); Sound.play('click'); }, toGrove() { ui.tab = 'grove'; closeModal(); $('panel').scrollTop = 0; Sound.play('click'); },
  set(k) { S.set[k] = !S.set[k]; if (k === 'cast' && G.b) G.b.auto = S.set.cast; Sound.volumes(); save(); }, scrapset(v, el) { S.set.scrap = +el.value; save(); },
  async export() { const c = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); try { await navigator.clipboard.writeText(c); toast('check', 'Save code copied'); } catch (e) { ui.confirm = 'import'; drawModal(); $('code').value = c; $('code').select(); } },
  import() { ui.confirm = 'import'; drawModal(); $('code').focus(); },
  doimport() { try { const d = JSON.parse(decodeURIComponent(escape(atob($('code').value.trim())))); if (!d.slots || !d.skills) throw 0; S = mergeSave(d); save(); ui.leaving = true; location.reload(); } catch (e) { toast('x', 'That code does not work. Copy the whole code and try again.', '#ff7a80'); Sound.play('no'); } },
  reset() { if (ui.confirm === 'reset') { ui.leaving = true; localStorage.removeItem(SAVE_KEY); location.reload(); } else { ui.confirm = 'reset'; drawModal(); } },
  cast(i) { if (G.b && !G.b.cast(+i, true)) Sound.play('no'); }, potion() { if (!G.b || !G.b.potion()) Sound.play('no'); }, burst() { if (G.b) G.b.bloomBurst(); }, none() {},
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled || el.tagName === 'SELECT') { if (e.target.id === 'modal') closeModal(); return; }
  if (el.tagName === 'INPUT' || !el.closest('label')) { const [f, ...a] = el.dataset.a.split(':'); ACT[f](...a, el); ui.dirty = true; ui.hold = false; frameUi(true); }
});
document.addEventListener('change', e => { if (e.target.tagName === 'SELECT') { const [f] = e.target.dataset.a.split(':'); ACT[f](null, e.target); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && ui.modal) return closeModal();
  if (!ui.playing || ui.modal || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (['1', '2', '3'].includes(e.key)) ACT.cast(+e.key - 1); else if (e.key === '4') ACT.potion(); else if (e.key === '5') ACT.burst(); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (G.b) G.b.tap(); }
});
// Panels are not redrawn while a finger is down, so a tap never lands on a button that just got replaced.
document.addEventListener('pointerdown', () => { ui.hold = true; }, true);
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => setTimeout(() => { ui.hold = false; }, 60), true);

/* ---------- Drawing the interface ---------- */
function put(id, html) { if (ui.last[id] === html) return false; ui.last[id] = html; $(id).innerHTML = html; return true; }
function paintArt(root) { root.querySelectorAll('canvas.art').forEach(cv => { const o = JSON.parse(cv.dataset.o); portrait(cv, cv.dataset.art, o.m ? MONSTERS[o.m].pal : null, o); }); }
function drawGrove() {
  const cv = $('grove-cv'); if (!cv) return; const w = cv.clientWidth, h = cv.clientHeight, r = Math.min(2, devicePixelRatio || 1); cv.width = w * r; cv.height = h * r;
  const c = cv.getContext('2d'); c.scale(r, r); c.lineCap = 'round'; const R = seeded(77), tot = groveTotal(S), big = Math.min(1, 0.42 + tot / 45), tips = [];
  let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1c2a78'); g.addColorStop(0.7, '#6a56c8'); g.addColorStop(1, '#c39af0'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { c.globalAlpha = 0.3 + R() * 0.6; c.fillStyle = '#fff'; c.fillRect(R() * w, R() * h * 0.6, 1.5, 1.5); } c.globalAlpha = 1;
  cloud(c, w * 0.15, h * 0.8, 1.1, '#dcc4ff', 0.35); cloud(c, w * 0.8, h * 0.72, 1.3, '#dcc4ff', 0.35); const x0 = w * (w > 520 ? 0.3 : 0.28); glow(c, x0, h * 0.45, h * 0.6, '#ff9ce0', 0.3);
  c.fillStyle = '#3b2b62'; c.beginPath(); c.ellipse(w / 2, h + 18, w * 0.75, 42, 0, 0, 7); c.fill();
  const limb = (x, y, a, l, n) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; c.strokeStyle = INK; c.lineWidth = n * 3.4 * big + 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); c.strokeStyle = '#8a5a52'; c.lineWidth = n * 3.4 * big; c.stroke(); if (n > 1) { limb(x2, y2, a - 0.3 - R() * 0.35, l * 0.76, n - 1); limb(x2, y2, a + 0.3 + R() * 0.35, l * 0.76, n - 1); } else tips.push([x2, y2]); };
  limb(x0, h - 14, -1.57, h * 0.27 * big, 5);
  for (const [x, y] of tips) { c.fillStyle = 'rgba(88,58,150,.85)'; c.beginPath(); c.arc(x, y, 13 * big, 0, 7); c.fill(); }
  for (const [x, y] of tips) { c.fillStyle = 'rgba(126,84,196,.8)'; c.beginPath(); c.arc(x - 3, y - 4, 9 * big, 0, 7); c.fill(); }
  const n = Math.min(60, tot * 2); for (let i = 0; i < n; i++) { const t = tips[(i * 7) % tips.length]; flower(c, t[0] + (R() - 0.5) * 20, t[1] + (R() - 0.5) * 20, 4 + R() * 3.5, pick2(i), '#ffd75e', 0.8); }
}
const pick2 = i => ['#ff9ccb', '#ffc2e6', '#d5a4ff'][i % 3];

function buildSkills() {
  const H = HEROES[S.hero], key = S.hero; if (ui.last.skillsFor === key) return; ui.last.skillsFor = key;
  $('skills').innerHTML = H.abilities.map((a, i) => `<button class="abil" id="ab${i}" data-a="cast:${i}" style="--c:${H.color}" title="${a.desc}"><span class="cd"></span>${ic(a.icon)}<small>${a.short}</small></button>`).join('') + `<button class="abil" id="abp" data-a="potion" style="--c:#ff7a90" title="Drink a potion"><span class="cd"></span>${ic('potion')}<small>Potion</small><b class="cnt"></b></button><button class="abil bloom" id="abb" data-a="burst" style="--c:#ff9ce0" title="Bloom Burst: 40% more damage and speed for 7 seconds"><span class="fill"></span>${ic('petal')}<small>Bloom</small></button>`;
}
function live() {
  const b = G.b, st = b ? b.st : calcStats();
  put('hud-name', HEROES[S.hero].name); put('hud-lvl', 'Lv. ' + S.lvl); put('hud-gold', fmt(S.gold)); put('hud-petals', fmt(S.petals)); put('hud-pow', 'Power ' + fmt(powerOf(st)));
  $('hud-xp').style.width = clamp(S.xp / xpNeed(S.lvl), 0, 1) * 100 + '%';
  $('dot-quests').hidden = !(questsReady() || giftReady()); $('dot-menu').hidden = true;
  const run = S.run, r = realmOf(S.stage);
  put('place-name', run ? dngDef(run.id).name : realmName(S.stage)); put('place-sub', run ? `Room ${run.room + 1} of ${RUN_ROOMS}` : `Stage ${S.stage}${r.s === 10 ? ', boss' : ''}`);
  put('pips', b && b.waves.length > 1 ? b.waves.map((_, i) => `<i class="${i < b.wave || (i === b.wave && b.phase !== 'fight') ? 'done' : i === b.wave ? 'now' : ''}"></i>`).join('') : '');
  put('speed', S.set.speed + 'x'); const rt = !run && S.hold > 0; $('retry').hidden = !rt; if (rt) put('retry', `Retry stage ${Math.min(S.best, S.stage + 1)}`);
  buildSkills(); const fight = b && b.phase === 'fight';
  HEROES[S.hero].abilities.forEach((a, i) => { const k = b ? b.h.cds[i] / a.cd : 0, el = $('ab' + i); el.style.setProperty('--k', k); el.classList.toggle('ready', !!fight && k <= 0); });
  const p = $('abp'); p.style.setProperty('--k', b ? b.h.potCd / 6 : 0); p.classList.toggle('ready', !!b && b.h.hp < b.st.hp * 0.5 && S.potions > 0 && b.h.potCd <= 0); p.querySelector('.cnt').textContent = S.potions;
  const bl = b ? b.bloom : G.bloom, el = $('abb'), full = bl >= 100; el.style.setProperty('--f', b && b.burst > 0 ? b.burst / 7 * 100 : bl); el.classList.toggle('full', full || !!(b && b.burst > 0));
  if (ui.tab === 'train') for (const k of S.train) { const e = $('sk-' + k); if (e && S.skills[k].l < SKILL_MAX) e.style.width = S.skills[k].x / skillNeed(S.skills[k].l) * 100 + '%'; }
}
const badge = {
  adv: () => S.hold === 0 && !S.run && S.stage < S.best && !S.auto, dng: () => !S.run && dngOpen('hollow') && (!S.day.bloom || !S.cnt.runs), train: () => S.train.length < trainSlots() || (S.herb >= POTION_HERBS && S.potions < 3),
  hero: () => Object.keys(SLOTS).some(canUp) || S.bag.some(i => itemDelta(i) > 0) || (S.pet && S.pets[S.pet] < PET_MAX && S.fish >= petCost(S.pet)), grove: () => Object.keys(GROVE).some(k => grove(k) < GROVE[k].max && groveTotal(S) >= GROVE[k].req && S.petals >= groveCost(k)),
};
let slow = 0;
function frameUi(force) {
  if (!ui.playing) return; live(); if (ui.hold && !force) return;
  if (!force && !ui.dirty && performance.now() - slow < 500) return; slow = performance.now(); ui.dirty = false;
  const j = journeyNow(); $('journey').hidden = !j; if (j) { put('journey', `${icc(j.done ? 'gift' : 'scroll', j.done ? '#ffd04a' : '#e9c98f')}<span class="grow"><b>${j.j.t}</b>${j.done ? '' : bar(j.a / j.b)}</span><span class="jr">${j.done ? 'Claim' : `${fmt(Math.max(0, j.a))}/${fmt(j.b)}`}</span>`); $('journey').classList.toggle('done', j.done); }
  put('nav', Object.entries(TABS).map(([k, [t, i]]) => `<button data-a="tab:${k}" class="${ui.tab === k ? 'on' : ''}" ${ui.tab === k ? 'aria-current="page"' : ''}>${ic(i)}<small>${t}</small>${badge[k]() ? '<i class="dot"></i>' : ''}</button>`).join(''));
  if (put('panel', PANEL[ui.tab]())) { paintArt($('panel')); drawGrove(); }
  const sh = sheetHtml(); $('sheet').hidden = !sh; if (put('sheet', sh ? `<div class="frame">${sh}</div>` : '')) paintArt($('sheet'));
  if (ui.last.face !== S.hero) { ui.last.face = S.hero; const w = S.hero === 'witch'; $('face').parentElement.classList.toggle('photo', w); if (!w) portrait($('face'), S.hero, null, { scale: 1.75, dy: -23, dx: -3 }); }
  if (!ui.modal && ui.queue.length) openModal(ui.queue.shift());
}

/* ---------- Loop ---------- */
let last = performance.now(), saveT = 0;
function loop(now) {
  requestAnimationFrame(loop); let dt = (now - last) / 1000; last = now; if (!ui.playing) return;
  if (dt > 1) { trainFor(dt - 1); dt = 1; }
  const reading = ui.modal && !S.run && ui.modal === intro;      // the first screen waits for the player
  if (!reading) for (let left = dt; left > 0; left -= 0.05) tick(Math.min(0.05, left));
  Arena.update(Math.min(dt, 0.1)); Arena.draw(); frameUi();
  if ((saveT += dt) > 10) { saveT = 0; rollDay(); save(); }
}
function comeBack() { const s = clamp((Date.now() - S.t) / 1000, 0, 30 * 86400), a = awayGains(s); S.t = Date.now(); rollDay(); if (a && (a.g > 0 || Object.keys(a.got).length)) queueModal(() => awayModal(a)); ui.dirty = true; }
document.addEventListener('visibilitychange', () => { if (!ui.playing || ui.leaving) return; if (document.hidden) save(); else { last = performance.now(); comeBack(); } });
window.addEventListener('pagehide', () => { if (ui.playing && !ui.leaving) save(); });

function boot() {
  load(); if (matchMedia('(prefers-reduced-motion: reduce)').matches && !localStorage.getItem(SAVE_KEY)) S.set.shake = false;
  $('pic-gold').innerHTML = mat('gold'); $('pic-petals').innerHTML = mat('petals'); $('pic-quests').innerHTML = ic('gift'); $('pic-menu').innerHTML = ic('gear');
  $('play').innerHTML = `${ic('sword')}<span>${S.seenIntro ? 'Continue' : 'Play'}</span>`; $('title-sub').textContent = S.seenIntro ? `Level ${S.lvl}, stage ${S.stage}` : 'Fight, train and bloom';
  Arena.init($('cv')); $('cv').addEventListener('pointerdown', e => { e.preventDefault(); if (G.b) G.b.tap(); });
  if (S.seenIntro) comeBack(); else rollDay(); checkUnlocks();
  requestAnimationFrame(loop);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
