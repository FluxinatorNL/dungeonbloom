'use strict';
/* Every sound is made on the fly with Web Audio, so there are no sound files to load. */
const Sound = (() => {
  let ac, sfx, mus, timer, next = 0, step = 0;
  const last = {};
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      ac = new AC(); sfx = ac.createGain(); mus = ac.createGain(); sfx.connect(ac.destination);
      const d = ac.createDelay(1), fb = ac.createGain(); d.delayTime.value = 0.33; fb.gain.value = 0.35;
      mus.connect(ac.destination); mus.connect(d); d.connect(fb); fb.connect(d); fb.connect(ac.destination);
      volumes(); next = ac.currentTime + 0.1; timer = setInterval(music, 120);
    } catch (e) { ac = null; }
  }
  function volumes() { if (!ac) return; sfx.gain.value = S.set.sound ? 0.5 : 0; mus.gain.value = S.set.music ? 0.16 : 0; }
  function tone(f, dur, o = {}) {
    const t = ac.currentTime + (o.at || 0), os = ac.createOscillator(), g = ac.createGain();
    os.type = o.type || 'triangle'; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.v || 0.2, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    os.connect(g); g.connect(o.out || sfx); os.start(t); os.stop(t + dur + 0.02);
  }
  function noise(dur, v, freq) {
    const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = v; s.buffer = b; s.connect(f); f.connect(g); g.connect(sfx); s.start();
  }
  const arp = (a, o = {}) => a.forEach((f, i) => tone(f, o.d || 0.25, { at: i * (o.gap || 0.07), v: o.v || 0.16, type: o.type }));
  const FX = {
    hit: () => { noise(0.06, 0.12, 1800); tone(220 + Math.random() * 60, 0.07, { v: 0.05 }); },
    crit: () => { noise(0.1, 0.22, 3200); tone(660, 0.12, { to: 990, v: 0.09 }); },
    tap: () => tone(740 + Math.random() * 120, 0.05, { v: 0.05 }),
    hurt: () => tone(150, 0.12, { to: 90, type: 'sawtooth', v: 0.05 }),
    heavy: () => { noise(0.3, 0.5, 500); tone(90, 0.3, { to: 45, v: 0.3 }); },
    kill: () => { noise(0.14, 0.12, 900); tone(520, 0.1, { to: 260, v: 0.06 }); },
    coin: () => arp([988, 1319], { d: 0.09, gap: 0.05, v: 0.05 }),
    cast: () => { tone(330, 0.25, { to: 880, v: 0.13 }); tone(660, 0.3, { to: 1320, at: 0.05, v: 0.07 }); },
    heal: () => arp([523, 659, 784], { v: 0.1 }), shield: () => arp([392, 523], { v: 0.12 }),
    parry: () => { noise(0.12, 0.35, 6000); arp([1175, 1568], { v: 0.16, gap: 0.04 }); },
    wind: () => tone(110, 0.8, { to: 330, type: 'sawtooth', v: 0.05 }),
    burst: () => { noise(0.4, 0.25, 2500); arp([523, 659, 784, 1047, 1319], { v: 0.15, gap: 0.05, d: 0.4 }); },
    ready: () => arp([784, 1175], { v: 0.1 }), click: () => tone(520, 0.05, { v: 0.07 }), no: () => tone(180, 0.1, { v: 0.09 }),
    up: () => arp([440, 587, 880], { v: 0.11, gap: 0.045, d: 0.14 }), level: () => arp([523, 659, 784, 1047], { v: 0.15, d: 0.35 }),
    boon: () => arp([587, 740, 880, 1175], { v: 0.13, d: 0.4 }), loot: () => arp([659, 988, 1319], { v: 0.13, d: 0.3 }),
    win: () => arp([523, 523, 659, 784, 1047], { v: 0.17, gap: 0.12, d: 0.5 }), lose: () => arp([392, 330, 262, 196], { v: 0.13, gap: 0.16, d: 0.5 }),
  };
  function play(n) {
    if (!ac || !S.set.sound || document.hidden) return;
    const t = ac.currentTime; if (last[n] && t - last[n] < 0.045) return; last[n] = t;
    try { FX[n](); } catch (e) { /* audio is optional */ }
  }
  // a slow harp over four chords; dungeons use a darker set
  const DAY = [[262, 330, 392, 523], [220, 262, 330, 440], [175, 262, 349, 440], [196, 294, 392, 494]], DEEP = [[220, 262, 330, 440], [175, 220, 262, 349], [147, 220, 294, 349], [165, 208, 247, 330]];
  function music() {
    if (!ac || document.hidden || !S.set.music) { if (ac) next = ac.currentTime + 0.1; return; }
    while (next < ac.currentTime + 0.3) {
      const set = S.run ? DEEP : DAY, ch = set[Math.floor(step / 16) % 4], i = step % 16, at = next - ac.currentTime;
      if (i === 0) tone(ch[0] / 2, 3, { at, v: 0.35, type: 'sine', out: mus });
      const pat = [0, 1, 2, 3, 2, 1, 2, -1, 0, 2, 3, 2, 1, 2, -1, -1][i];
      if (pat >= 0) tone(ch[pat] * (i % 8 === 3 ? 2 : 1), 0.9, { at, v: 0.25, out: mus });
      if (i === 6 || i === 11) if (Math.random() < 0.6) tone(pick(ch) * 2, 1.2, { at, v: 0.14, type: 'sine', out: mus });
      step++; next += S.run ? 0.24 : 0.27;
    }
  }
  return { start, play, volumes };
})();
