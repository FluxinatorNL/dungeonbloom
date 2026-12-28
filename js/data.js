'use strict';
/* Dungeonbloom: all game content lives here. Tweak numbers and text in this file. */

const RARITY = [
  { name: 'Common', color: '#b9c4b8', mult: 1, affixes: 0 },
  { name: 'Fine', color: '#6fd07c', mult: 1.22, affixes: 1 },
  { name: 'Rare', color: '#58b7f5', mult: 1.5, affixes: 2 },
  { name: 'Epic', color: '#c58bff', mult: 1.9, affixes: 3 },
  { name: 'Legendary', color: '#ffb330', mult: 2.4, affixes: 3 },
];

/* ---------- Heroes ---------- */
const HEROES = {
  witch: {
    name: 'Spruitje', title: 'Bloomwitch', icon: 'staff', color: '#b27bff',
    blurb: 'Crystal magic and a healing bloom. Good at everything.',
    atk: 1, hp: 1.08, spd: 0.95, crit: 0, abil: 0.1, ranged: true,
    unlock: { text: 'Your first hero', ok: () => true },
    abilities: [
      { name: 'Crystal Bolt', short: 'Crystal', icon: 'gem', cd: 5, desc: 'Hits one foe for 240%', use: b => b.hit(b.target(), 2.4, { abil: 1 }) },
      { name: 'Mending Bloom', short: 'Mend', icon: 'heart', cd: 15, desc: 'Heals 25% of max health', smart: b => b.h.hp < b.st.hp * 0.75, use: b => b.heal(b.st.hp * 0.25) },
      { name: 'Starfall', short: 'Starfall', icon: 'star', cd: 20, desc: 'Hits every foe for 340%', use: b => b.hitAll(3.4, { abil: 1 }) },
    ],
  },
  sky: {
    name: 'Sylvi', title: 'Skybow', icon: 'bow', color: '#5fd4d0',
    blurb: 'Quick and lucky. Lands more critical hits than anyone.',
    atk: 1, hp: 1.1, spd: 1.2, crit: 8, abil: 0, ranged: true,
    unlock: { text: 'Beat Old Mossjaw on stage 10', ok: s => s.best > 10 },
    abilities: [
      { name: 'Twin Shot', short: 'Twin', icon: 'bow', cd: 5, desc: 'Two arrows for 130% each', use: b => { b.hit(b.target(), 1.3, { abil: 1 }); b.hit(b.target(), 1.3, { abil: 1 }); } },
      { name: 'Arrow Rain', short: 'Rain', icon: 'storm', cd: 11, desc: 'Hits every foe three times for 80%', use: b => { for (let i = 0; i < 3; i++) b.hitAll(0.8, { abil: 1 }); } },
      { name: "Hawk's Mark", short: 'Mark', icon: 'target', cd: 17, desc: '220% hit. Target takes 40% more damage', use: b => { const f = b.target(); if (f) { f.mark = 7; b.hit(f, 2.2, { abil: 1 }); } } },
    ],
  },
  thorn: {
    name: 'Bram', title: 'Thornguard', icon: 'sword', color: '#7ed67f',
    blurb: 'Tough and steady. Cleaves groups and shrugs off big hits.',
    atk: 1.05, hp: 1.4, spd: 0.9, crit: 0, abil: 0, ranged: false,
    unlock: { text: 'Clear the Sunken Choir', ok: s => (s.dng.choir || 0) >= 1 },
    abilities: [
      { name: 'Cleave', short: 'Cleave', icon: 'sword', cd: 6, desc: 'Hits every foe for 180%', use: b => b.hitAll(1.8, { abil: 1 }) },
      { name: 'Bark Ward', short: 'Ward', icon: 'shield', cd: 13, desc: 'Shield for 25% of max health', use: b => b.shieldHero(0.25) },
      { name: 'Rootslam', short: 'Slam', icon: 'tree', cd: 20, desc: 'Hits one foe for 480% and stuns it', use: b => { const f = b.target(); if (f) { f.stun = Math.max(f.stun, 1.6); b.hit(f, 4.8, { abil: 1 }); } } },
    ],
  },
};

/* ---------- Monsters: `art` picks the drawing, `pal` its colours ---------- */
const MONSTERS = {
  cap: { name: 'Grumpcap', art: 'shroom', pal: ['#e2574c', '#f7e6c8', '#8d2f38'] },
  goblin: { name: 'Hedge Goblin', art: 'goblin', pal: ['#8fbf4d', '#7a4f2c', '#5b7c2c'] },
  boar: { name: 'Bristle Wolf', art: 'wolf', pal: ['#8a6a50', '#c9a883', '#5c4433'] },
  bones: { name: 'Rattlebones', art: 'skeleton', pal: ['#ece5cf', '#6a5b8c', '#aaa185'] },
  bat: { name: 'Duskwing', art: 'bat', pal: ['#6d4f91', '#d58ac0', '#45305f'] },
  wisp: { name: 'Lost Wisp', art: 'wisp', pal: ['#7fe8d8', '#eafff8', '#2f9c94'] },
  frostwolf: { name: 'Frostfang', art: 'wolf', pal: ['#a9cfe6', '#f1fbff', '#6592b5'] },
  icegolem: { name: 'Icicle Oaf', art: 'golem', pal: ['#8ec9e8', '#e4f8ff', '#4c84ad'] },
  snowcap: { name: 'Frostcap', art: 'shroom', pal: ['#6fb0e8', '#eef6ff', '#3d6aa5'] },
  slag: { name: 'Slag Golem', art: 'golem', pal: ['#5a4a4c', '#ff8a3c', '#362c30'] },
  tunneler: { name: 'Kobold Digger', art: 'goblin', pal: ['#d98a52', '#4d5560', '#9c5a30'] },
  cinderbat: { name: 'Cinderbat', art: 'bat', pal: ['#b7452f', '#ffb04a', '#742619'] },
  shade: { name: 'Hollow Shade', art: 'wraith', pal: ['#3c3566', '#b79bff', '#241f42'] },
  spider: { name: 'Loomweaver', art: 'spider', pal: ['#4b3a63', '#e07bd0', '#2d2140'] },
  darkbones: { name: 'Hollow Guard', art: 'skeleton', pal: ['#cfc8e6', '#393158', '#8c84ab'] },
  drake: { name: 'Mere Drake', art: 'drake', pal: ['#3fae8f', '#f3e2a4', '#23705e'] },
  tidewisp: { name: 'Tidelight', art: 'wisp', pal: ['#6fb6ff', '#f2f9ff', '#2f68b5'] },
  marshcap: { name: 'Gulpcap', art: 'shroom', pal: ['#b05ad0', '#f4e4ff', '#6e2f8a'] },
  crystalspider: { name: 'Prism Weaver', art: 'spider', pal: ['#3f7fae', '#a9f0ff', '#255070'] },
  // bosses
  mossjaw: { name: 'Old Mossjaw', art: 'treant', pal: ['#7a5638', '#7fbf4a', '#4b3322'], boss: true },
  bonepiper: { name: 'The Bonepiper', art: 'skeleton', pal: ['#f3ead0', '#8a3553', '#b3a884'], boss: true },
  rime: { name: 'Queen Rime', art: 'spider', pal: ['#7fb9dd', '#f4fdff', '#46789d'], boss: true },
  slagheart: { name: 'Slagheart', art: 'golem', pal: ['#47393d', '#ff6a2c', '#2a2125'], boss: true },
  hollowking: { name: 'The Hollow King', art: 'wraith', pal: ['#2c2650', '#ffcf5c', '#19152f'], boss: true },
  vyrm: { name: 'Vyrmothra', art: 'drake', pal: ['#c43f6e', '#ffd98c', '#7d2347'], boss: true },
  briar: { name: 'Briar Matron', art: 'treant', pal: ['#5d4660', '#ff7eb6', '#3a2b3f'], boss: true },
  cantor: { name: 'Cantor Mol', art: 'wraith', pal: ['#1f5560', '#7ff0dc', '#103038'], boss: true },
  glimmer: { name: 'Glimmerjaw', art: 'spider', pal: ['#6a4fc0', '#a5f4ff', '#3d2c7a'], boss: true },
  slagking: { name: 'The Cinder Regent', art: 'golem', pal: ['#6b2c28', '#ffc23c', '#3f1917'], boss: true },
  nightbloom: { name: 'Nightbloom Wyrm', art: 'drake', pal: ['#4a3a9c', '#ff9ad0', '#2a2060'], boss: true },
};

/* ---------- Realms: 10 stages each, then they repeat a tier higher ---------- */
const REALMS = [
  { name: 'Petalwood Edge', mobs: ['cap', 'goblin', 'boar'], boss: 'mossjaw', feature: 'castle',
    sky: ['#1c2a78', '#5a56c8', '#c39af0'], far: '#6a5fc4', mid: '#40357f', near: '#2a2152', ground: ['#6f8f5a', '#3b2b52'], accent: '#ff8fce', orb: '#eaf6ff' },
  { name: 'Barrowmoor', mobs: ['bones', 'bat', 'wisp'], boss: 'bonepiper', feature: 'graves',
    sky: ['#2a2452', '#6d5590', '#d79aa4'], far: '#55467c', mid: '#3a3159', near: '#262040', ground: ['#5f6a57', '#343a3a'], accent: '#9ff0dc', orb: '#f6ead0' },
  { name: 'Frostfang Pass', mobs: ['frostwolf', 'icegolem', 'snowcap'], boss: 'rime', feature: 'pines',
    sky: ['#24507f', '#7fb4d9', '#e9f4f7'], far: '#86aecb', mid: '#4d7da0', near: '#2f597b', ground: ['#e4f1f6', '#8eb4cc'], accent: '#ffffff', orb: '#ffffff' },
  { name: 'Emberdeep Mines', mobs: ['slag', 'tunneler', 'cinderbat'], boss: 'slagheart', feature: 'crystals',
    sky: ['#2a1420', '#6d2a2a', '#d8672f'], far: '#5c2a2e', mid: '#3e1d25', near: '#28131b', ground: ['#6d4034', '#38201f'], accent: '#ffb04a', orb: '#ff9b4a' },
  { name: 'Gloomspire', mobs: ['shade', 'spider', 'darkbones'], boss: 'hollowking', feature: 'spires',
    sky: ['#15132e', '#3b2f6e', '#8f5aa8'], far: '#37306a', mid: '#262150', near: '#181536', ground: ['#4a4470', '#262244'], accent: '#d5a4ff', orb: '#e7d9ff' },
  { name: 'Dragonmere', mobs: ['drake', 'tidewisp', 'marshcap'], boss: 'vyrm', feature: 'reeds',
    sky: ['#0f4a5c', '#37a08f', '#ffd68a'], far: '#2d7d7a', mid: '#1d5a5e', near: '#133f47', ground: ['#4c8f6c', '#1f5148'], accent: '#ffe08a', orb: '#ffe7b0' },
];

/* ---------- Dungeons ---------- */
const DUNGEONS = [
  { id: 'hollow', name: 'Thornhollow', need: 5, base: 6, mobs: ['cap', 'goblin', 'spider'], boss: 'briar', blurb: 'A cellar of roots that grew a temper.',
    theme: { feature: 'roots', sky: ['#1b1026', '#4a2350', '#a8487c'], far: '#42244c', mid: '#2e1a38', near: '#1e1127', ground: ['#5a4259', '#2c1f33'], accent: '#ff7eb6', orb: '#ff9cc8' } },
  { id: 'choir', name: 'The Sunken Choir', need: 13, base: 14, mobs: ['bones', 'wisp', 'shade'], boss: 'cantor', blurb: 'The monks drowned. The singing went on.',
    theme: { feature: 'pillars', sky: ['#06232c', '#14606a', '#58c2ac'], far: '#175159', mid: '#0f3b44', near: '#0a2830', ground: ['#3c6d6a', '#17393d'], accent: '#9ff5e2', orb: '#b8fff0' } },
  { id: 'maw', name: 'Crystal Maw', need: 24, base: 25, mobs: ['crystalspider', 'icegolem', 'bat'], boss: 'glimmer', blurb: 'Every wall glitters. Some of it is teeth.',
    theme: { feature: 'crystals', sky: ['#170f3a', '#45349c', '#8c7bf0'], far: '#3c3084', mid: '#2a2163', near: '#1b1545', ground: ['#584c94', '#2a2354'], accent: '#a5f4ff', orb: '#c9f8ff' } },
  { id: 'cinder', name: 'Cinder Vault', need: 36, base: 37, mobs: ['slag', 'cinderbat', 'tunneler'], boss: 'slagking', blurb: 'A treasury with excellent central heating.',
    theme: { feature: 'pillars', sky: ['#260c0c', '#7a2418', '#f0802c'], far: '#5e2119', mid: '#421713', near: '#2a0f0e', ground: ['#74402c', '#381b17'], accent: '#ffc23c', orb: '#ffb04a' } },
  { id: 'midnight', name: 'The Midnight Garden', need: 50, base: 51, mobs: ['shade', 'drake', 'marshcap'], boss: 'nightbloom', blurb: 'Where the first dungeonbloom opened.',
    theme: { feature: 'roots', sky: ['#080a26', '#28287a', '#b05ac8'], far: '#26266a', mid: '#1a1a4e', near: '#101034', ground: ['#3c3f7c', '#1b1c46'], accent: '#ff9ad0', orb: '#ffd6ee' } },
];
const RUN_ROOMS = 9;   // rooms per dungeon, the last one is the boss
const TIER_STEP = 5;   // monster levels added per dungeon tier

/* ---------- Boons. v = value at Common; Rare x1.5, Epic x2.2. Picking it again adds up. ---------- */
const FAMILIES = {
  ember: { name: 'Ember', icon: 'flame', color: '#ff8a4c', bloom: 'Wildfire', bloomDesc: 'Burning deals double damage', flag: 'wildfire' },
  frost: { name: 'Frost', icon: 'snow', color: '#7fd3ff', bloom: 'Deep Winter', bloomDesc: 'Every 8th attack freezes all foes', flag: 'winter' },
  thorn: { name: 'Thorn', icon: 'leaf', color: '#7ed67f', bloom: 'Evergreen', bloomDesc: 'Regrow 1.5% health every second', flag: 'evergreen' },
  sun: { name: 'Sun', icon: 'sun', color: '#ffd152', bloom: 'High Noon', bloomDesc: 'Critical hits scorch every foe for 60%', flag: 'noon' },
  storm: { name: 'Storm', icon: 'storm', color: '#9aa8ff', bloom: 'Tempest', bloomDesc: 'Abilities give 35% attack speed for 4s', flag: 'tempest' },
  moon: { name: 'Moon', icon: 'moon', color: '#d79bff', bloom: 'Eclipse', bloomDesc: 'Your first hit on each foe deals triple', flag: 'eclipse' },
};
const pct = v => Math.round(v * 100) + '%';
const BOONS = {
  kindle: { f: 'ember', name: 'Kindled Edge', v: 0.22, stat: 'burn', desc: v => `Attacks burn foes for ${pct(v)} attack each second` },
  cinder: { f: 'ember', name: 'Cinderburst', v: 0.7, stat: 'burst', desc: v => `Defeated foes explode for ${pct(v)} attack` },
  forge: { f: 'ember', name: 'Inner Forge', v: 0.2, stat: 'atk', desc: v => `+${pct(v)} attack` },
  chill: { f: 'frost', name: 'Biting Chill', v: 0.16, stat: 'chill', desc: v => `Your hits slow foes by ${pct(v)}` },
  shatter: { f: 'frost', name: 'Shatter', v: 0.22, stat: 'shatter', desc: v => `+${pct(v)} damage to slowed or frozen foes`, helps: 'chill' },
  rimeward: { f: 'frost', name: 'Rimeward', v: 0.12, stat: 'ward', desc: v => `Start each wave with a ${pct(v)} shield` },
  bark: { f: 'thorn', name: 'Barkskin', v: 0.22, stat: 'hp', desc: v => `+${pct(v)} max health` },
  bramble: { f: 'thorn', name: 'Bramble', v: 0.8, stat: 'bramble', desc: v => `Attackers take ${pct(v)} of your attack` },
  sap: { f: 'thorn', name: 'Sapdrinker', v: 0.04, stat: 'leech', desc: v => `Heal for ${pct(v)} of damage dealt` },
  radiance: { f: 'sun', name: 'Radiance', v: 9, stat: 'crit', desc: v => `+${Math.round(v)}% critical chance` },
  dawn: { f: 'sun', name: 'Dawnstrike', v: 0.4, stat: 'critDmg', desc: v => `+${pct(v)} critical damage`, helps: 'radiance' },
  warmth: { f: 'sun', name: 'Warm Hearth', v: 0.1, stat: 'rest', desc: v => `Heal ${pct(v)} after every room` },
  quick: { f: 'storm', name: 'Quicksilver', v: 0.14, stat: 'spd', desc: v => `+${pct(v)} attack speed` },
  chain: { f: 'storm', name: 'Chain Spark', v: 0.16, stat: 'chain', desc: v => `${pct(v)} chance to zap every foe for 80%` },
  over: { f: 'storm', name: 'Overcharge', v: 0.2, stat: 'abil', desc: v => `+${pct(v)} ability damage, abilities ready ${pct(v / 2)} faster` },
  reap: { f: 'moon', name: 'Reaper Moon', v: 0.4, stat: 'execute', desc: v => `+${pct(v)} damage to foes below 40% health` },
  pact: { f: 'moon', name: 'Blood Pact', v: 0.34, stat: 'pact', desc: v => `+${pct(v)} attack, but -12% max health` },
  greed: { f: 'moon', name: 'Moonlit Greed', v: 0.2, stat: 'greed', desc: v => `+${pct(v)} gold and petals from this run` },
};
const BOON_RAR = [
  { name: 'Common', mult: 1, color: '#b9c4b8' },
  { name: 'Rare', mult: 1.5, color: '#58b7f5' },
  { name: 'Epic', mult: 2.2, color: '#c58bff' },
];

/* ---------- Rooms ---------- */
const ROOMS = {
  fight: { name: 'Monsters', icon: 'sword', color: '#d9c9a4', desc: 'Win a boon' },
  elite: { name: 'Elite', icon: 'skull', color: '#ff7a6b', desc: 'Hard fight, better boon and gear' },
  chest: { name: 'Treasure', icon: 'chest', color: '#ffcb52', desc: 'Free loot, no fight' },
  spring: { name: 'Spring', icon: 'heart', color: '#7fe3c4', desc: 'Heal 40% health' },
  event: { name: 'Mystery', icon: 'question', color: '#c9a5ff', desc: 'Anything could happen' },
  shop: { name: 'Peddler', icon: 'coin', color: '#ffb330', desc: 'Spend gold on this run' },
  boss: { name: 'Boss', icon: 'crown', color: '#ff5d6c', desc: 'The heart of the dungeon' },
};

/* Events: `fx` receives the run API `r` from run.js and returns the outcome text. */
const EVENTS = [
  { title: 'A talking door', text: 'The door clears its throat. "Riddle or knock?" it asks, hopeful.',
    a: [{ t: 'Answer the riddle', h: '60%: rare boon. 40%: lose 15% health', fx: r => r.chance(0.6) ? (r.boon(1), 'You say "a mushroom". It is always a mushroom. The door gives you a boon.') : (r.hurt(0.15), 'Wrong. The door slams on your foot, politely.') },
      { t: 'Just knock', h: 'Small gold reward', fx: r => (r.gold(6), 'The door sighs and pays you to go away.')}] },
  { title: 'The goblin book club', text: 'Six goblins look up from the same book. They are clearly stuck on chapter two.',
    a: [{ t: 'Explain the plot', h: 'Heal 25%', fx: r => (r.heal(0.25), 'They weep, then feed you soup. Good soup, too.') },
      { t: 'Spoil the ending', h: 'Gain a boon, lose 12% health', fx: r => (r.boon(0), r.hurt(0.12), 'The book hits you square in the face. Inside the cover: a boon.') }] },
  { title: 'Seed in the dark', text: 'A dungeonbloom seed pulses in the soil. It is warm, and a little bit hungry.',
    a: [{ t: 'Feed it blood', h: 'Lose 20% health, gain an epic boon', fx: r => (r.hurt(0.2), r.boon(2), 'It drinks, blushes, and opens for you.') },
      { t: 'Pocket it', h: '+6 petals', fx: r => (r.petals(6), 'You tuck it away. It purrs in your pocket.') }] },
  { title: 'A very polite mimic', text: '"I am a chest," says the chest. "Please put your hand in me."',
    a: [{ t: 'Reach in', h: '50%: gear. 50%: lose 18% health', fx: r => r.chance(0.5) ? (r.gear(1), 'It was honest after all. You feel bad for doubting it.') : (r.hurt(0.18), 'Chomp. In fairness, it did ask nicely.') },
      { t: 'Compliment its hinges', h: 'Medium gold reward', fx: r => (r.gold(10), 'Flustered, it coughs up some coins.') }] },
  { title: 'The moon well', text: 'The water shows you, but taller. Your reflection holds out a hand.',
    a: [{ t: 'Shake it', h: 'Gain a Moon boon, lose 10% health', fx: r => (r.hurt(0.1), r.boon(1, 'moon'), 'Cold fingers, firm grip. Something comes back with you.') },
      { t: 'Drink', h: 'Heal 30%', fx: r => (r.heal(0.3), 'It tastes of silver and sleep.') }] },
  { title: 'Lost adventurer', text: 'A knight sits on a rock. "I have been lost since Tuesday," they say. "What year is it?"',
    a: [{ t: 'Share a potion', h: 'Costs 1 potion, gain gear', need: r => r.potions() > 0, fx: r => (r.usePotion(), r.gear(1), 'They press their spare gear on you and march off the wrong way.') },
      { t: 'Point at the exit', h: '+4 petals', fx: r => (r.petals(4), 'They salute you and leave a flower.') }] },
  { title: 'Bramble shrine', text: 'A shrine wrapped in thorns. An old sign reads: OUCH, BUT WORTH IT.',
    a: [{ t: 'Pray', h: 'Gain a Thorn boon, lose 14% health', fx: r => (r.hurt(0.14), r.boon(1, 'thorn'), 'Ouch. But worth it.') },
      { t: 'Leave an offering', h: 'Heal 20%', fx: r => (r.heal(0.2), 'The thorns part and let the light in.') }] },
  { title: 'The gambling frog', text: 'A frog in a tiny waistcoat taps three cups. It has never once blinked.',
    a: [{ t: 'Pick a cup', h: '1 in 3: big gold and petals', fx: r => r.chance(0.34) ? (r.gold(22), r.petals(5), 'The frog stares. You win. The frog respects you now.') : 'Empty. The frog remains unreadable.' },
      { t: 'Compliment the waistcoat', h: 'Gain a boon', need: r => r.chance(1), fx: r => (r.gold(4), r.heal(0.1), 'It tips a hat you had not noticed, and shares a snack.') }] },
];
EVENTS[7].a[1].h = 'Small gold reward, heal 10%';
delete EVENTS[7].a[1].need;

/* Daily Bloom modifiers */
const MODS = [
  { id: 'glass', name: 'Glass Petals', desc: 'You and your foes deal 40% more damage', st: { atk: 0.4 }, foeAtk: 1.4 },
  { id: 'gilded', name: 'Gilded', desc: 'Double gold, foes have 20% more health', st: { greed: 0.5 }, foeHp: 1.2 },
  { id: 'gale', name: 'Galewind', desc: '+30% attack speed for you, foes hit 15% harder', st: { spd: 0.3 }, foeAtk: 1.15 },
  { id: 'wild', name: 'Wild Growth', desc: 'Boons are always Rare or better', minBoon: 1, foeHp: 1.15 },
  { id: 'arcane', name: 'Arcane Bloom', desc: 'Abilities hit 60% harder', st: { abil: 0.6 }, foeHp: 1.15 },
];

/* ---------- Skills to train ---------- */
const SKILLS = {
  sword: { name: 'Swordplay', icon: 'sword', color: '#ff8f7a', group: 'Combat', per: '+2% attack per level', perks: { 10: '+5% attack', 25: '+10% attack', 50: '+20% attack', 75: '+30% attack' } },
  tough: { name: 'Toughness', icon: 'shield', color: '#7ed67f', group: 'Combat', per: '+2% health per level', perks: { 10: '+5% health', 25: '+10% health', 50: '+20% health', 75: '+30% health' } },
  swift: { name: 'Swiftness', icon: 'bolt', color: '#ffd152', group: 'Combat', per: '+0.4% attack speed per level', perks: { 10: '+2% speed', 25: '+3% speed', 50: '+5% speed', 75: '+8% speed' } },
  focus: { name: 'Focus', icon: 'target', color: '#d79bff', group: 'Combat', per: '+0.3% critical chance per level', perks: { 10: '+10% critical damage', 25: '+15% critical damage', 50: '+25% critical damage', 75: '+40% critical damage' } },
  mining: { name: 'Mining', icon: 'ore', color: '#a9bccb', group: 'Gathering', gives: 'ore', per: 'Digs up ore to forge your gear', perks: { 10: '+1 ore per haul', 25: '+2 ore per haul', 50: '+4 ore per haul', 75: '+8 ore per haul' } },
  herbs: { name: 'Herbalism', icon: 'herb', color: '#8fe08a', group: 'Gathering', gives: 'herb', per: 'Picks herbs to brew potions', perks: { 10: 'Potions heal 45%', 25: 'Potions heal 50%', 50: 'Potions heal 60%', 75: 'Potions heal 75%' } },
  fishing: { name: 'Fishing', icon: 'fish', color: '#6fc4ff', group: 'Gathering', gives: 'fish', per: 'Catches fish to feed companions', perks: { 10: '+1 fish per haul', 25: '+2 fish per haul', 50: '+4 fish per haul', 75: '+8 fish per haul' } },
};
const SKILL_MAX = 99;
const TRAIN_SECS = 3;  // one training action

/* ---------- The Grove: permanent upgrades bought with petals ---------- */
const GROVE = {
  might: { name: 'Heartwood', icon: 'sword', max: 15, cost: 6, grow: 1.42, req: 0, desc: l => `+${l * 8}% attack`, next: '+8% attack' },
  vigor: { name: 'Deep Roots', icon: 'heart', max: 15, cost: 6, grow: 1.42, req: 0, desc: l => `+${l * 8}% max health`, next: '+8% max health' },
  luck: { name: 'Lucky Clover', icon: 'star', max: 6, cost: 10, grow: 1.7, req: 2, desc: l => `+${l * 5}% chance for better boons`, next: '+5% chance for better boons' },
  reroll: { name: 'Second Look', icon: 'refresh', max: 3, cost: 12, grow: 2.4, req: 3, desc: l => `${1 + l} boon rerolls per dungeon`, next: '+1 boon reroll' },
  gather: { name: 'Busy Bees', icon: 'dumbbell', max: 8, cost: 12, grow: 1.6, req: 5, desc: l => `+${l * 10}% training speed`, next: '+10% training speed' },
  dream: { name: 'Dreaming Boughs', icon: 'moon', max: 5, cost: 14, grow: 1.8, req: 6, desc: l => `Offline: ${8 + l * 2} hours at ${60 + l * 6}%`, next: '+2 hours offline, +6% offline earnings' },
  start: { name: 'Early Blossom', icon: 'petal', max: 2, cost: 30, grow: 3.5, req: 9, desc: l => `Start dungeons with ${l} boon${l === 1 ? '' : 's'}`, next: '+1 starting boon' },
  twin: { name: 'Twin Trunks', icon: 'tree', max: 1, cost: 55, grow: 1, req: 12, desc: l => l ? 'Train two skills at once' : 'Train one skill at a time', next: 'Train two skills at once' },
  gold: { name: 'Golden Pollen', icon: 'coin', max: 10, cost: 18, grow: 1.5, req: 14, desc: l => `+${l * 10}% gold`, next: '+10% gold' },
  petal: { name: 'Full Canopy', icon: 'petal', max: 6, cost: 35, grow: 1.7, req: 18, desc: l => `+${l * 8}% petals`, next: '+8% petals' },
  revive: { name: 'Phoenix Bud', icon: 'flame', max: 1, cost: 120, grow: 1, req: 22, desc: l => l ? 'Revive once per dungeon' : 'No revive yet', next: 'Revive once per dungeon' },
};

/* ---------- Companions ---------- */
const PETS = {
  cat: { name: 'Mochi', art: 'cat', per: 'gold', step: 0.03, base: 0.1, desc: v => `+${pct(v)} gold`, need: { text: 'With you from the start', ok: () => true } },
  moth: { name: 'Embermoth', art: 'moth', per: 'atk', step: 0.015, base: 0.06, desc: v => `+${pct(v)} attack`, need: { text: 'Clear Thornhollow', ok: s => (s.dng.hollow || 0) >= 1 } },
  pup: { name: 'Pebble Pup', art: 'pup', per: 'hp', step: 0.02, base: 0.08, desc: v => `+${pct(v)} max health`, need: { text: 'Reach stage 25', ok: s => s.best >= 25 } },
  owl: { name: 'Star Owlet', art: 'owl', per: 'train', step: 0.025, base: 0.1, desc: v => `+${pct(v)} training speed`, need: { text: 'Clear the Crystal Maw', ok: s => (s.dng.maw || 0) >= 1 } },
};

/* ---------- Gear ---------- */
const SLOTS = {
  weapon: { name: 'Weapon', icon: 'sword', main: 'atk', base: 6, words: { thorn: ['Blade', 'Longsword', 'Greatsword'], sky: ['Shortbow', 'Longbow', 'Warbow'], witch: ['Wand', 'Staff', 'Crystal Staff'] } },
  armor: { name: 'Armor', icon: 'helm', main: 'hp', base: 34, words: ['Jerkin', 'Mail', 'Plate', 'Coat'] },
  boots: { name: 'Boots', icon: 'boot', main: 'hp', base: 16, words: ['Boots', 'Treads', 'Striders'] },
  charm: { name: 'Charm', icon: 'gem', main: 'atk', base: 2.6, words: ['Locket', 'Ring', 'Talisman', 'Seedstone'] },
};
const AFFIXES = {
  atkp: { name: 'attack', v: 0.05 }, hpp: { name: 'health', v: 0.06 }, spd: { name: 'attack speed', v: 0.03 }, crit: { name: 'critical chance', v: 0.025 },
  critDmg: { name: 'critical damage', v: 0.1 }, leech: { name: 'life steal', v: 0.01 }, gold: { name: 'gold', v: 0.07 }, abil: { name: 'ability damage', v: 0.07 }, armor: { name: 'damage blocked', v: 0.025 },
};
const GEAR_ADJ = [['Worn', 'Mossy', 'Plain', 'Borrowed'], ['Sturdy', 'Fernwood', 'Polished', 'Bright'], ['Moonlit', 'Thornbound', 'Runed', 'Frostkissed'], ['Dragonscale', 'Starwoven', 'Duskforged', 'Stormcalled'], ['Everbloom', 'Worldroot', 'Sunpetal', 'Nightflower']];
const LEGEND_POWERS = ['kindle', 'chill', 'bramble', 'chain', 'reap', 'cinder', 'rimeward', 'sap'];

/* ---------- Journey: one clear goal at a time ---------- */
const JOURNEY = [
  { t: 'Defeat 6 monsters', tab: 'adv', c: s => [s.cnt.kills, 6], r: { gold: 30 } },
  { t: 'Forge your weapon to +2', tab: 'hero', c: s => [s.slots.weapon.up, 2], r: { gold: 40 } },
  { t: 'Start training a skill', tab: 'train', c: s => [s.train.length, 1], r: { ore: 8 } },
  { t: 'Reach stage 3', tab: 'adv', c: s => [s.best, 3], r: { gear: 1 } },
  { t: 'Put on two pieces of gear', tab: 'hero', c: s => [Object.values(s.slots).filter(x => x.item).length, 2], r: { gold: 80 } },
  { t: 'Reach stage 5', tab: 'adv', c: s => [s.best, 5], r: { potion: 1 } },
  { t: 'Enter Thornhollow', tab: 'dng', c: s => [s.cnt.runs, 1], r: { petals: 5 } },
  { t: 'Clear 5 dungeon rooms', tab: 'dng', c: s => [s.cnt.rooms, 5], r: { petals: 6 } },
  { t: 'Grow something in the Grove', tab: 'grove', c: s => [groveTotal(s), 1], r: { herb: 15 } },
  { t: 'Parry a boss: tap when it glows red', tab: 'dng', c: s => [s.cnt.parry, 1], r: { petals: 5 } },
  { t: 'Beat Old Mossjaw on stage 10', tab: 'adv', c: s => [s.best - 1, 10], r: { petals: 10 } },
  { t: 'Clear Thornhollow', tab: 'dng', c: s => [s.dng.hollow || 0, 1], r: { gear: 2, fish: 10 } },
  { t: 'Feed Mochi the cat', tab: 'hero', c: s => [Math.max(...Object.values(s.pets)), 1], r: { fish: 25 } },
  { t: 'Get any skill to level 10', tab: 'train', c: s => [Math.max(...Object.values(s.skills).map(k => k.l)), 10], r: { petals: 12 } },
  { t: 'Awaken a Full Bloom: 3 boons of one family', tab: 'dng', c: s => [s.cnt.blooms, 1], r: { petals: 12 } },
  { t: 'Reach stage 15', tab: 'adv', c: s => [s.best, 15], r: { gear: 2 } },
  { t: 'Grow the Grove to level 8', tab: 'grove', c: s => [groveTotal(s), 8], r: { petals: 15 } },
  { t: 'Clear the Sunken Choir', tab: 'dng', c: s => [s.dng.choir || 0, 1], r: { petals: 20 } },
  { t: 'Finish a Daily Bloom', tab: 'dng', c: s => [s.cnt.dailyClears, 1], r: { petals: 20 } },
  { t: 'Beat Queen Rime on stage 30', tab: 'adv', c: s => [s.best - 1, 30], r: { gear: 3 } },
  { t: 'Clear the Crystal Maw', tab: 'dng', c: s => [s.dng.maw || 0, 1], r: { petals: 40 } },
  { t: 'Clear Thornhollow on tier 5', tab: 'dng', c: s => [s.dng.hollow || 0, 5], r: { petals: 50 } },
  { t: 'Beat the Hollow King on stage 50', tab: 'adv', c: s => [s.best - 1, 50], r: { gear: 4 } },
  { t: 'Clear the Midnight Garden', tab: 'dng', c: s => [s.dng.midnight || 0, 1], r: { petals: 100 } },
  { t: 'Beat Vyrmothra on stage 60', tab: 'adv', c: s => [s.best - 1, 60], r: { petals: 100 } },
];

/* Daily quests: three are drawn each day */
const DAILIES = [
  { id: 'kills', t: 'Defeat 80 monsters', n: 80 }, { id: 'rooms', t: 'Clear 12 dungeon rooms', n: 12 }, { id: 'runs', t: 'Enter 2 dungeons', n: 2 },
  { id: 'ups', t: 'Forge gear 5 times', n: 5 }, { id: 'burst', t: 'Unleash Bloom Burst 5 times', n: 5 }, { id: 'boss', t: 'Beat 2 bosses', n: 2 }, { id: 'trained', t: 'Gain 5 skill levels', n: 5 },
];
const GIFTS = [{ gold: 1 }, { petals: 8 }, { potion: 2 }, { gear: 2 }, { ore: 30 }, { petals: 15 }, { gear: 3, petals: 20 }];

/* ---------- Icons, 24x24, single colour ---------- */
const ICONS = {
  sword: 'M20.5 2.5 14 4 6.8 12.6 5 10.8 3.4 12.4l3 3-3.6 3.6a1.7 1.7 0 0 0 2.4 2.4l3.6-3.6 3 3 1.6-1.6-1.8-1.8L20 10Z',
  shield: 'M12 2 4 5v6c0 5.2 3.3 9 8 11 4.7-2 8-5.8 8-11V5Zm0 3.2 5 1.9V11c0 3.5-2 6.2-5 7.7Z',
  helm: 'M12 2C7 2 4 5.8 4 11v8l5 3v-8H7v-3h10v3h-2v8l5-3v-8c0-5.2-3-9-8-9Z',
  boot: 'M7 2h7v9.5l5.5 2.7c1 .5 1.5 1.3 1.5 2.3V19H7Zm0 18.5h14V22H7Z',
  gem: 'M7 3h10l4 6-9 12L3 9Zm1.2 2.2L6 8.5h12l-2.2-3.3Z',
  bow: 'M5 2c8 1 14 7 17 15l-2 .6C17.8 12 12.5 6.5 6.8 4.6l3.5 7.7 5.9 5.9L20 20l-1 2-4-1.5-3.5-3.5L4 21l-1-1 6-6.5-2.6-5.3Z',
  staff: 'M16 2a5 5 0 0 1 2.2 9.5L16.5 10A3 3 0 1 0 14 7.5l1.5 1.7L4.5 22 2 20l11-12.6A5 5 0 0 1 16 2Z',
  heart: 'M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.6A5 5 0 0 1 22 8c0 4-3 7.5-10 13Z',
  bolt: 'M14 1 4 14h6l-2 9L20 9h-7Z',
  target: 'M11 1h2v3.1A8 8 0 0 1 19.9 11H23v2h-3.1A8 8 0 0 1 13 19.9V23h-2v-3.1A8 8 0 0 1 4.1 13H1v-2h3.1A8 8 0 0 1 11 4.1ZM12 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Zm0 3a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z',
  coin: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 4.5 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Z',
  petal: 'M12 1.5c2.5 1.5 3.7 3.6 3.3 6 2.3-.8 4.6-.1 6.2 2.4-1.6 2.5-3.7 3.5-6 2.9 1.5 1.9 1.5 4.3-.4 6.5-2.9-.3-4.6-1.9-5-4.2-1.3 2-3.5 2.9-6.3 2-.7-2.8.2-5 2.2-6.2-2.3-.5-3.8-2.3-4-5.2 2.2-1.9 4.6-1.9 6.5-.4-.2-1.5 1-3 3.5-3.8ZM12 9a2.3 2.3 0 1 0 0 4.6A2.3 2.3 0 0 0 12 9Z',
  ore: 'm8 3 8-1 5 6 1 8-6 6H7l-5-6 1-8Zm1.5 3L6 10l3.5 2L15 9l-1-4Z',
  herb: 'M11 22v-8C5 14 2.5 10.5 2 5c5 .3 8 2.5 9.3 6.3C12.5 6 16 3 22 2.5c-.3 7-3.5 11-9 11.5v8Z',
  fish: 'M2 5.5 6.5 9C9 6.3 12 5 15 5c3.5 0 6 2.8 8 7-2 4.2-4.5 7-8 7-3 0-6-1.3-8.5-4L2 18.5 4 12ZM16.5 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  potion: 'M8 2h8v2.5h-1.5V9l5 8.5c1.3 2.2 0 4.5-2.5 4.5H7c-2.5 0-3.8-2.3-2.5-4.5l5-8.5V4.5H8Zm3.5 8L8.7 15h6.6l-2.8-5Z',
  map: 'M2 5.5 8.5 3l7 2.5L22 3v15.5L15.5 21l-7-2.5L2 21Zm7.5 0v11.3l5 1.8V7.3Z',
  gate: 'M3 22V11a9 9 0 0 1 18 0v11h-4V11a5 5 0 0 0-10 0v11Zm6-11a3 3 0 0 1 6 0v11h-2v-9h-2v9H9Z',
  dumbbell: 'M1 9h2V7h4v4h10V7h4v2h2v6h-2v2h-4v-4H7v4H3v-2H1Z',
  tree: 'M12 1c4 0 6.5 2.3 6.5 5 2 .8 3.5 2.5 3.5 4.8 0 3.2-2.8 5.2-6 5.2h-2l1 6H9l1-6H8c-3.2 0-6-2-6-5.2C2 8.5 3.5 6.8 5.5 6 5.5 3.3 8 1 12 1Z',
  menu: 'M3 5h18v3H3Zm0 5.5h18v3H3ZM3 16h18v3H3Z',
  gift: 'M7.5 2C9.5 2 11 3 12 5c1-2 2.5-3 4.5-3a3 3 0 0 1 2.4 5H22v5h-1v10H3V12H2V7h3.1a3 3 0 0 1 2.4-5ZM11 12H5v8h6Zm2 0v8h6v-8Z',
  scroll: 'M5 2h13a3 3 0 0 1 3 3v3h-4v11a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3v-2h4V5a3 3 0 0 0 0-3Zm3 5v2h6V7Zm0 4v2h6v-2Z',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10Zm2.5 0h5V7a2.5 2.5 0 0 0-5 0Z',
  check: 'm9.5 19.5-7-7L5 10l4.5 4.5L19 5l2.5 2.5Z',
  skull: 'M12 2c5.5 0 9 3.6 9 8.5 0 3-1.2 5-3 6.3V21h-3v-2h-2v2h-2v-2H9v2H6v-4.2C4.2 15.5 3 13.5 3 10.5 3 5.6 6.5 2 12 2ZM8.5 9a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4Zm7 0a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4Z',
  chest: 'M6 4h12c2.5 0 4 1.8 4 4.5V11h-7V9.5H9V11H2V8.5C2 5.8 3.5 4 6 4ZM2 13h7v2.5h6V13h7v7H2Z',
  question: 'M12 2c4 0 7 2.3 7 6 0 3-2 4.3-3.5 5.5-1 .8-1.5 1.2-1.5 2.5h-4c0-3 1.5-4.3 3-5.5 1-.8 1.8-1.4 1.8-2.5S13.8 5.8 12 5.8 9 7 9 9H5c0-4.3 3-7 7-7Zm-2 16h4v4h-4Z',
  crown: 'M2 6l5 4 5-7 5 7 5-4-2 11H4Zm2 13h16v2.5H4Z',
  flame: 'M13 1c1 5 6.5 7.5 6.5 13.5A7.5 7.5 0 0 1 12 22a7.5 7.5 0 0 1-7.5-7.5c0-3 1.5-5 3-6.5.3 2 1 3 2 3.5C9 7.5 10 3.5 13 1Zm-.5 11.5c-2 1.5-3 2.8-3 4.3a2.5 2.5 0 0 0 5 0c0-1.5-.8-2.8-2-4.3Z',
  snow: 'M11 1h2v4l2.5-2 1.2 1.5L13 7.5v2.8l2.4-1.4.8-4.6 1.9.3-.5 3.2 3.5-2 1 1.7-3.5 2 3 1.1-.7 1.8-4.4-1.6L14 12l2.5 1.4 4.4-1.6.7 1.8-3 1.1 3.5 2-1 1.7-3.5-2 .5 3.2-1.9.3-.8-4.6L13 13.7v2.8l3.7 3-1.2 1.5-2.5-2v4h-2v-4l-2.5 2-1.2-1.5 3.7-3v-2.8l-2.4 1.4-.8 4.6-1.9-.3.5-3.2-3.5 2-1-1.7 3.5-2-3-1.1.7-1.8 4.4 1.6L10 12 7.5 10.6l-4.4 1.6-.7-1.8 3-1.1-3.5-2 1-1.7 3.5 2-.5-3.2 1.9-.3.8 4.6L11 10.3V7.5l-3.7-3L8.5 3 11 5Z',
  leaf: 'M21 2c1 9-1 17-9 18-2.5.3-4.5-.4-6-1.7L3.5 22 2 20.5l3-4C3 10 8 4 21 2Zm-5 5.5c-4 2-6.5 4.5-8.5 7.8 4-1.8 6.8-4.3 8.5-7.8Z',
  sun: 'M11 1h2v4h-2Zm0 18h2v4h-2ZM1 11h4v2H1Zm18 0h4v2h-4ZM3.5 5 5 3.5l2.8 2.8-1.5 1.5Zm12.7 12.7 1.5-1.5 2.8 2.8-1.5 1.5ZM3.5 19l2.8-2.8 1.5 1.5L5 20.5ZM16.2 6.3 19 3.5 20.5 5l-2.8 2.8ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z',
  storm: 'M7 3.5A6 6 0 0 1 17.5 6 5 5 0 0 1 18 16h-2l2-4h-4l1.5-4L8 15h4l-1.5 3L6 16A5 5 0 0 1 5 6.2 5 5 0 0 1 7 3.5ZM13 17l-3 6 7-7Z',
  moon: 'M14 2a10 10 0 1 0 8 13.5A8.5 8.5 0 0 1 14 2Z',
  up: 'M12 3 3 13h5.5v8h7v-8H21Z',
  refresh: 'M12 3a9 9 0 0 1 7 3.3V3h2.5v8h-8V8.5h4A6 6 0 1 0 18 13h3a9 9 0 1 1-9-10Z',
  star: 'm12 1.5 3.2 6.8 7.3.9-5.4 5.1 1.4 7.3L12 18l-6.5 3.6 1.4-7.3L1.5 9.2l7.3-.9Z',
  paw: 'M12 11c3 0 6 3.5 6 6.5 0 2-1.3 3.5-3 3.5-1.2 0-2-.5-3-.5s-1.8.5-3 .5c-1.7 0-3-1.5-3-3.5 0-3 3-6.5 6-6.5ZM4 8c1.3 0 2.5 1.5 2.5 3.2S5.7 14 4.5 14 2 12.5 2 10.8 2.8 8 4 8Zm16 0c1.2 0 2 1.1 2 2.8S20.7 14 19.5 14 17.5 12.9 17.5 11.2 18.7 8 20 8ZM8.5 2.5c1.3 0 2.3 1.6 2.3 3.5s-.8 3.2-2 3.2S6.3 7.8 6.3 5.9s.9-3.4 2.2-3.4Zm7 0c1.3 0 2.2 1.5 2.2 3.4s-1.3 3.3-2.5 3.3-2-1.3-2-3.2 1-3.5 2.3-3.5Z',
  book: 'M3 3c4 0 7 .5 9 2.5C14 3.5 17 3 21 3v16c-4 0-7 .5-9 2.5C10 19.5 7 19 3 19Zm10.5 5v9.5c1.3-.8 3-1.2 5-1.4V6c-2 .2-3.7.8-5 2Z',
  x: 'm5 2.5 7 7 7-7L21.5 5l-7 7 7 7-2.5 2.5-7-7-7 7L2.5 19l7-7-7-7Z',
  gear: 'M10 1.5h4l.6 3 2.2 1.2 2.9-1 2 3.5-2.3 2v2.6l2.3 2-2 3.5-2.9-1-2.2 1.2-.6 3h-4l-.6-3-2.2-1.2-2.9 1-2-3.5 2.3-2v-2.6l-2.3-2 2-3.5 2.9 1 2.2-1.2ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
};
