'use strict';
/* All drawing: characters, monsters and backgrounds are vector shapes, so they stay sharp on every screen.
   Figures stand with their feet at 0,0 and look to the right. */

const INK = '#22112f';
const _p = {};
const P2 = d => _p[d] || (_p[d] = new Path2D(d));
function sh(c, d, fill, w = 2.4, stroke = INK) {
  const p = P2(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (w) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(p); }
}
function ell(c, x, y, rx, ry, fill, w = 2.4, stroke = INK, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (w) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(); }
}
function at(c, x, y, rot, f) { c.save(); c.translate(x, y); c.rotate(rot); f(); c.restore(); }
function eye(c, x, y, rx, ry, iris = '#5b2f52') { ell(c, x, y, rx, ry, iris, 0); ell(c, x, y + ry * 0.35, rx * 0.7, ry * 0.5, '#a8617e', 0); ell(c, x + rx * 0.25, y - ry * 0.4, rx * 0.42, ry * 0.32, '#fff', 0); }
function flower(c, x, y, r, col = '#ff9ccb', mid = '#ffd75e', w = 1.5) {
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; ell(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.52, r * 0.44, col, w, INK, a); }
  ell(c, x, y, r * 0.3, r * 0.3, mid, w * 0.7);
}
function glow(c, x, y, r, col, a = 0.6) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col + '00');
  c.save(); c.globalAlpha *= a; c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
function gemShape(c, x, y, r, a, b) {
  at(c, x, y, 0, () => { c.scale(r / 10, r / 10); sh(c, 'M0-11 8-3 4 9-4 9-8-3Z', a, 2); sh(c, 'M0-11 3-2 0 9-8-3Z', b, 0); });
}

/* pose: { a: attack swing 0..1 (0 = none), walk: bool, t: seconds, wind: 0..1 */
const swing = a => a <= 0 ? 0 : a < 0.35 ? -a / 0.35 * 0.5 : Math.sin((a - 0.35) / 0.65 * Math.PI);

const FIG = {
  /* ----- heroes ----- */
  witch(c, p) {
    const s = swing(p.a), st = p.walk ? Math.sin(p.t * 11) * 4 : 0, sway = Math.sin(p.t * 2.2) * 1.2;
    c.lineJoin = c.lineCap = 'round';
    // cloak behind
    sh(c, 'M-6-37C-20-30-27-14-25-3-18-7-12-5-6-8 2-6 10-7 15-10 15-24 11-34 5-38Z', '#55279a');
    // bedroll and backpack
    at(c, -17, -27, sway * 0.03, () => { sh(c, 'M-7-8H6V9H-7Z', '#8a5236'); ell(c, -2, -10, 8, 6, '#b87443'); ell(c, -2, -10, 4, 3, null, 1.6); });
    // legs and boots
    for (const [x, o] of [[-6, st], [5, -st]]) at(c, x + o, 0, 0, () => { sh(c, 'M-3-18H3V-7H-3Z', '#ffd9bd', 1.8); sh(c, 'M-5-9H5V-5L8-3V0H-5Z', '#7b4630'); sh(c, 'M-6-10H6V-7H-6Z', '#9c6040', 1.6); });
    sh(c, 'M-10-24H10L14-13C5-9-5-9-14-13Z', '#432a4c');
    // body, front cloak
    sh(c, 'M-8-37H8L10-22H-10Z', '#6d3fb4');
    sh(c, 'M-9-25H10V-21H-10Z', '#93583a', 1.6); sh(c, 'M-2-26H3V-20H-2Z', '#ffd36b', 1.4);
    sh(c, 'M-7-38C-17-32-21-20-21-9-15-13-9-14-6-15L-1-36Z', '#7c43cf');
    sh(c, 'M-20-11C-15-15-10-16-6.5-17', null, 1.6, '#f5c766');
    // staff arm
    at(c, 13 + s * 9, -29 - s * 2, 0.3 + s * 0.4, () => {
      sh(c, 'M9 32 11-27', null, 6.5); sh(c, 'M9 32 11-27', null, 3.2, '#a4623f');
      sh(c, 'M4-29C2-41 7-47 11-48M18-29C21-39 18-45 12-48', null, 6); sh(c, 'M4-29C2-41 7-47 11-48M18-29C21-39 18-45 12-48', null, 2.8, '#b87443');
      sh(c, 'M4-29H18L15-24H7Z', '#d99a55', 1.8);
      glow(c, 11, -37, 20 + s * 16, '#7fe0ff', 0.55 + s * 0.4); gemShape(c, 11, -37, 7, '#7fdcff', '#d3f7ff');
      sh(c, 'M-9-7 9-4 10 3-8 3Z', '#6d3fb4', 2); ell(c, 10, -1, 3.6, 3.6, '#ffd9bd', 1.8);
    });
    // scarf, head
    ell(c, 0, -37, 12, 5, '#9a62e6');
    at(c, 1, -52 + sway * 0.4, s * 0.06, () => {
      sh(c, 'M-17-6C-23 6-21 14-15 17-9 17-5 14-2 14L14 13C20 8 20-2 16-8Z', '#6b3b30');
      ell(c, 2, 1, 14.5, 13.5, '#ffe0c6', 2.2);
      if (Math.sin(p.t * 0.9) > 0.992) { sh(c, 'M3 3H8M12 3H16', null, 2); } else { eye(c, 5.5, 2.5, 2.7, 4.2); eye(c, 13, 2.5, 2.2, 4); }
      ell(c, 2, 8, 2.8, 1.6, '#ffab9d', 0); ell(c, 14, 8, 1.8, 1.4, '#ffab9d', 0); sh(c, 'M8 9.5 10.5 9.5', null, 1.4);
      sh(c, 'M-13 8C-17-2-12-12 2-13 12-13 17-7 17-1 12-3 10-6 9-7 7-3 4-2 1-2 1-5 0-6 0-7-3 0-7 1-9 1-8 5-10 8-13 8Z', '#7e4a39', 2);
      // hat
      at(c, 0, -8, -0.13 + sway * 0.012, () => {
        ell(c, 0, 0, 29, 8.5, '#5a2ba4'); ell(c, 1, 1.5, 23, 4.8, '#3d1b78', 0);
        sh(c, 'M-15-2C-12-18-15-28-23-33-6-37 11-26 16-2 8 2-8 2-15-2Z', '#7c43cf');
        sh(c, 'M4-29C11-22 14-12 16-2 11 0 7 0 5 1 8-10 8-20 4-29Z', '#6433b3', 0);
        sh(c, 'M-15-6C-6-2 8-2 15-7L16-2C8 2-8 2-15-2Z', '#93583a', 1.8);
        sh(c, 'M-28-1C-20 6 18 8 28 1', null, 1.5, '#f5c766');
        sh(c, 'M-13-6C-20-14-25-12-27-8-22-3-17-3-13-6ZM-8-8C-9-17-4-20 1-19 1-12-3-8-8-8Z', '#6ba04c', 1.6);
        flower(c, -11, -6, 9);
      });
    });
  },
  sky(c, p) {
    const s = swing(p.a), pull = p.a > 0 && p.a < 0.4 ? p.a / 0.4 : 0, st = p.walk ? Math.sin(p.t * 11) * 4 : 0, sway = Math.sin(p.t * 2.2);
    c.lineJoin = c.lineCap = 'round';
    sh(c, 'M-5-37C-18-28-24-16-21-4-14-8-7-6-1-10L5-36Z', '#1b6a72');
    at(c, -14, -34, -0.4, () => { sh(c, 'M-4-9H4V14H-4Z', '#8a5236'); sh(c, 'M-3-9-4-17M1-9 1-18M4-9 6-16', null, 2.4, '#ffd36b'); });
    for (const [x, o] of [[-5, st], [5, -st]]) at(c, x + o, 0, 0, () => { sh(c, 'M-4-18H4V-7H-4Z', '#3c5a4e', 2); sh(c, 'M-5-10H5V-5L8-3V0H-5Z', '#7b4630'); });
    sh(c, 'M-9-37H9L11-15H-11Z', '#2ea39b'); sh(c, 'M-10-24H10V-20H-10Z', '#93583a', 1.6); sh(c, 'M0-37V-24', null, 1.6, '#c9fff0');
    at(c, 1, -51 + sway * 0.4, 0, () => {
      sh(c, 'M-12-4C-22 2-24 16-19 26-13 20-9 12-7 8Z', '#f0b45c');
      sh(c, 'M-18-2-10-6-9 4Z', '#ffe0c6', 1.8);
      ell(c, 2, 1, 14, 13.5, '#ffe0c6', 2.2);
      eye(c, 6, 2.5, 2.6, 4.2, '#1d6a5f'); eye(c, 13, 2.5, 2.2, 4, '#1d6a5f'); ell(c, 2, 8, 2.8, 1.6, '#ffab9d', 0); sh(c, 'M8 9C9.5 10.5 11 10.5 12 9.5', null, 1.4);
      sh(c, 'M-13 5C-15-8-6-14 4-13 13-12 17-6 17-1 10-2 7-5 6-8 3-3-4-1-8 0Z', '#ffc870', 2);
      sh(c, 'M-15 3C-18-12-8-20 4-19 14-18 19-10 18-5 8-12-4-11-9 0Z', '#1f8a86'); sh(c, 'M-9-16C-15-24-22-24-26-21-22-14-17-11-13-10Z', '#1f8a86'); flower(c, -8, -10, 5.5, '#fff1b8', '#ff9ccb', 1.2);
    });
    at(c, 15 + s * 2, -29, s * 0.08, () => {
      sh(c, 'M0-23C13-13 13 13 0 23', null, 6.5); sh(c, 'M0-23C13-13 13 13 0 23', null, 3.2, '#c98a4b');
      c.strokeStyle = '#fff3d6'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -23); c.lineTo(-pull * 13, 0); c.lineTo(0, 23); c.stroke();
      if (pull) { sh(c, 'M-13 0H14', null, 2.6, '#9ff5e2'); }
      ell(c, 9, 0, 3.6, 3.6, '#ffe0c6', 1.8); ell(c, -pull * 13, 0, 3.4, 3.4, '#ffe0c6', 1.8);
      sh(c, 'M-12-4 6-3', null, 0);
    });
    sh(c, pull ? 'M4-34 3-27' : 'M6-34 14-29', null, 7); sh(c, pull ? 'M4-34 3-27' : 'M6-34 14-29', null, 3.8, '#2ea39b');
  },
  thorn(c, p) {
    const s = swing(p.a), st = p.walk ? Math.sin(p.t * 11) * 4 : 0, sway = Math.sin(p.t * 2);
    c.lineJoin = c.lineCap = 'round';
    sh(c, 'M-8-40C-24-30-29-14-26-2-18-6-10-4-2-8L4-38Z', '#8c2f4b');
    for (const [x, o] of [[-7, st], [7, -st]]) at(c, x + o, 0, 0, () => { sh(c, 'M-5-18H5V-6H-5Z', '#54606e', 2); sh(c, 'M-6-9H6V-5L9-3V0H-6Z', '#7d8b99'); });
    sh(c, 'M-13-39H13L14-15H-14Z', '#6f9a52'); sh(c, 'M-8-39 0-26 8-39Z', '#96c26b', 1.8); sh(c, 'M-14-22H14V-17H-14Z', '#93583a', 1.8); ell(c, 0, -19.5, 3.4, 3.4, '#ffd36b', 1.4);
    ell(c, -12, -36, 8, 6.5, '#a6b6c2');
    at(c, 1, -53 + sway * 0.4, 0, () => {
      ell(c, 2, 2, 14, 13, '#f2c8a0', 2.2); eye(c, 6, 1, 2.4, 3.6, '#3a4a1d'); eye(c, 13, 1, 2, 3.4, '#3a4a1d'); sh(c, 'M3-4 9-3M12-3 16-4', null, 2);
      sh(c, 'M-12 2C-12 14-4 20 6 20 14 19 18 12 17 5 12 8 7 7 4 8-2 8-7 6-8 0Z', '#c4622f'); sh(c, 'M6 9C9 7 13 7 15 9', null, 1.6);
      sh(c, 'M-15 1C-17-14-6-20 3-20 13-20 19-12 18-3L10-5V-1L6-5-6-4-9 2Z', '#a6b6c2'); sh(c, 'M3-20C9-18 11-12 10-5', null, 1.6);
      sh(c, 'M-8-17C-16-20-20-28-18-34M-15-24-22-25M10-17C18-20 21-28 19-34M17-24 23-26', null, 6); sh(c, 'M-8-17C-16-20-20-28-18-34M-15-24-22-25M10-17C18-20 21-28 19-34M17-24 23-26', null, 3, '#e8d3a4');
      flower(c, -10, -13, 6);
    });
    at(c, 19 + s * 8, -27, 0.38 + s * 1.3, () => {
      sh(c, 'M-5-6-7-34 0-50 7-34 5-6Z', '#d7ecf5'); sh(c, 'M0-50 7-34 5-6H0Z', '#9cc3d9', 0); sh(c, 'M0-42V-10', null, 1.6, '#6ba04c');
      sh(c, 'M-10-7H10V-2H-10Z', '#ffd36b', 2); sh(c, 'M-2.5-2H2.5V9H-2.5Z', '#93583a', 1.8); ell(c, 0, 1, 4.5, 4.5, '#a6b6c2', 2);
    });
  },

  /* ----- monsters ----- */
  shroom(c, p, [a, b, d]) {
    const h = Math.sin(p.t * 4), s = swing(p.a);
    at(c, s * 8, 0, s * 0.18, () => {
      ell(c, -7, -2, 6, 3.5, d); ell(c, 8, -2, 6, 3.5, d);
      sh(c, 'M-12-3C-15-18-10-26 0-26S15-18 12-3C6 0-6 0-12-3Z', b);
      eye(c, 2, -14, 2.6, 4); eye(c, 10, -14, 2.2, 3.8); sh(c, 'M-2-20 5-18M13-18 8-17.5', null, 2.2); sh(c, 'M4-7C6-9 9-9 11-7', null, 1.8);
      c.save(); c.translate(0, -22 + h); c.scale(1 + h * 0.015, 1 - h * 0.02);
      sh(c, 'M-26 1C-27-17-14-27 1-27S28-16 26 1C16 7-16 7-26 1Z', a); sh(c, 'M-26 1C-16 7 16 7 26 1 20-2-18-3-26 1Z', d, 0);
      ell(c, -12, -11, 5.5, 5, b, 0); ell(c, 4, -18, 6, 4.5, b, 0); ell(c, 16, -8, 4, 4, b, 0); c.restore();
    });
  },
  goblin(c, p, [a, b, d]) {
    const s = swing(p.a), h = Math.sin(p.t * 3.5);
    sh(c, 'M-9-10H-3V0H-10ZM3-10H9L11 0H4Z', d);
    sh(c, 'M-11-27H11L13-8H-13Z', b); sh(c, 'M-12-15H12V-11H-12Z', '#3a2433', 1.5);
    at(c, 1, -36 + h * 0.8, s * 0.1, () => {
      sh(c, 'M-11-3-30-13-14 6ZM13-3 31-14 16 6Z', a); ell(c, 1, 0, 16, 13.5, a);
      ell(c, 4, -1, 4.4, 4.8, '#ffe989', 1.5); ell(c, 12, -1, 3.6, 4.4, '#ffe989', 1.5); ell(c, 5, 0, 1.7, 2.4, INK, 0); ell(c, 12.5, 0, 1.5, 2.2, INK, 0);
      sh(c, 'M-1-7 7-5M16-7 10-5', null, 2.4); sh(c, 'M1 7C6 10 11 9 14 6', null, 2); sh(c, 'M4 8 5.5 4 7 8.5Z', '#fff', 1); ell(c, 10, 4, 2.5, 2, d, 1.2);
    });
    at(c, 15 + s * 8, -19, 0.5 + s * 1.1, () => { sh(c, 'M-2 4H2V-10H-2Z', '#93583a', 1.8); sh(c, 'M-6-9-7-24 0-30 7-24 6-9Z', '#93583a'); sh(c, 'M-7-20-12-22M7-20 12-23M7-13 12-13', null, 2.4, '#e8e0f0'); ell(c, 0, 1, 4, 4, a, 1.8); });
  },
  wolf(c, p, [a, b, d]) {
    const s = swing(p.a), r = Math.sin(p.t * 5) * 1.5;
    at(c, s * 14, -s * 8, -s * 0.12, () => {
      sh(c, 'M-22-22C-36-26-40-38-34-44-30-38-24-36-17-30Z', b);
      sh(c, 'M-20-14-22 0H-14L-12-14ZM10-14 9 0H17L18-14Z', d);
      sh(c, 'M-24-20C-24-34-8-36 6-34 18-32 22-22 18-13 6-8-18-8-24-20Z', a); sh(c, 'M-14-34-9-42-5-35 1-43 4-35 11-41 11-32Z', d, 2);
      sh(c, 'M-12-12-13 0H-5L-4-13ZM4-12 3 0H11L12-12Z', a);
      at(c, 17, -32 + r * 0.5, 0, () => {
        sh(c, 'M-10-8-9-24 1-13ZM5-12 13-23 14-8Z', a); sh(c, 'M-12 2C-14-12-2-16 6-14 15-12 17-5 24-1 26 4 20 9 12 9 2 12-10 12-12 2Z', a); sh(c, 'M8 0C14-2 20-1 24-1 26 4 20 9 12 9 7 9 6 3 8 0Z', b, 0);
        ell(c, 23, -1, 3, 2.4, INK, 0); ell(c, 8, -4, 2.6, 3.4, '#ffe26b', 1.4); ell(c, 9, -3.5, 1.2, 2, INK, 0); sh(c, 'M3-10 11-7', null, 2.4); sh(c, 'M10 7 12 3 14 7 17 7 18.5 3 20 6', '#fff', 1.2);
      });
    });
  },
  skeleton(c, p, [a, b, d]) {
    const s = swing(p.a), h = Math.sin(p.t * 3);
    sh(c, 'M-10-34C-20-24-20-10-17-3-10-7 6-7 14-4 16-16 13-28 9-34Z', b);
    sh(c, 'M-6-14V0M6-14V0', null, 7); sh(c, 'M-6-14V-1M6-14V-1', null, 3.4, a); ell(c, -4, -1, 5, 2.6, a, 1.8); ell(c, 8, -1, 5, 2.6, a, 1.8);
    sh(c, 'M-8-32H8L6-14H-6Z', d, 2); sh(c, 'M-7-28H7M-6-23H6M-5-18H5', null, 2.6, a);
    at(c, 1, -44 + h, s * 0.12, () => {
      sh(c, 'M-14-1C-15-14-6-18 2-18 12-18 17-10 16 0 16 5 12 6 12 10H-4C-4 6-13 6-14-1Z', a); ell(c, 4, -2, 4.2, 5, INK, 0); ell(c, 13, -2, 2.8, 4.6, INK, 0);
      ell(c, 4.5, -1.5, 1.6, 1.8, '#ffb04a', 0); ell(c, 13, -1.5, 1.3, 1.7, '#ffb04a', 0); sh(c, 'M9 4 10 6', null, 1.8); sh(c, 'M0 10V6M4 10V6.5M8 10V6.5', null, 1.5);
      if (p.boss) { sh(c, 'M-20-12C-10-17 12-18 22-12L18-15C14-30 4-34-6-32L-12-14Z', b); sh(c, 'M-10-30C-20-38-28-34-30-28', null, 5); sh(c, 'M-10-30C-20-38-28-34-30-28', null, 2.6, '#ff8fce'); }
    });
    at(c, 15 + s * 9, -23, 0.42 + s * 1.1, () => {
      if (p.boss) { sh(c, 'M-2 8 4-34', null, 7); sh(c, 'M-2 8 4-34', null, 3.8, '#f0d9a0'); for (const y of [-6, -14, -22]) ell(c, 1 - y * 0.12, y, 1.3, 1.3, INK, 0); }
      else { sh(c, 'M-3-3-4-30 0-36 4-30 3-3Z', '#b9c4d6'); sh(c, 'M-8-4H8V0H-8Z', '#a87a4a', 1.8); }
      ell(c, 0, 2, 3.8, 3.8, a, 1.8);
    });
  },
  bat(c, p, [a, b, d]) {
    const f = Math.sin(p.t * 12), s = swing(p.a);
    at(c, s * 14, -34 + Math.sin(p.t * 3) * 5 + s * 10, 0, () => {
      for (const m of [-1, 1]) { c.save(); c.scale(m, 1); at(c, 9, -2, -f * 0.45, () => { sh(c, 'M0 0C8-16 20-20 32-16 28-8 30-2 27 6 22 2 18 2 15 9 11 4 6 5 2 9Z', d); sh(c, 'M2 0C12-8 20-12 30-15', null, 1.8, b); }); c.restore(); }
      sh(c, 'M-10-10-12-24-2-14ZM10-10 13-24 3-14Z', a); ell(c, 0, 0, 14, 13.5, a); ell(c, 2, 6, 7, 5.5, b, 0);
      ell(c, 1, -3, 3.2, 4, '#fff6c9', 1.4); ell(c, 9, -3, 2.8, 3.8, '#fff6c9', 1.4); ell(c, 2, -2, 1.5, 2.2, INK, 0); ell(c, 9.5, -2, 1.4, 2, INK, 0); sh(c, 'M2 4H10L8 8 6.5 4.5 4 8Z', '#fff', 1.2);
    });
  },
  wisp(c, p, [a, b, d]) {
    const h = Math.sin(p.t * 2.6) * 5, s = swing(p.a), f = Math.sin(p.t * 9) * 2;
    at(c, s * 14, -30 + h, 0, () => {
      glow(c, 0, 0, 44, a, 0.55);
      c.save(); c.scale(1, 1 + f * 0.02); sh(c, 'M-15 4C-17-10-8-16-4-32 0-24 4-26 8-36 10-22 18-12 16 3 14 16-13 17-15 4Z', a, 2.4, d); sh(c, 'M-9 5C-9-4-4-8-1-17 5-10 10-4 10 5 8 12-8 12-9 5Z', b, 0); c.restore();
      ell(c, 1, 1, 2.4, 4, d, 0); ell(c, 8, 1, 2, 3.8, d, 0); ell(c, 5, 8, 2.2, 1.8 + s, d, 0);
      for (let i = 0; i < 3; i++) { const k = p.t * 1.7 + i * 2.1; ell(c, Math.cos(k) * 24, Math.sin(k) * 9 + 4, 2.6, 2.6, b, 1.4, d); }
    });
  },
  golem(c, p, [a, b, d]) {
    const s = swing(p.a), h = Math.sin(p.t * 2) * 1.2;
    sh(c, 'M-17-14H-4L-5 0H-19ZM5-14H17L20 0H6Z', d);
    sh(c, 'M-24-34-14-50 12-51 25-36 20-12-19-12Z', a); sh(c, 'M12-51 25-36 20-12 6-12 12-30Z', d, 0); sh(c, 'M-8-30-2-24-6-17M4-40 8-33', null, 2.6, b);
    at(c, -23, -34 + h, 0.15 - s * 0.5, () => { sh(c, 'M-7-8 6-9 7 14-3 26-14 20-12 4Z', a); });
    at(c, 3, -50 + h, s * 0.08, () => { sh(c, 'M-14 2-12-14 0-20 13-15 17-2 12 8-9 8Z', a); sh(c, 'M4-4 9-8 13-4 9 0ZM-5-4-1-8 3-4-1 0Z', b, 1.4); glow(c, 6, -4, 16, b, 0.5); sh(c, 'M0 4H11', null, 2.4);
      if (p.boss) { sh(c, 'M-12-14-16-30-6-20 0-34 6-20 16-30 13-15Z', '#ffd36b'); gemShape(c, 0, -20, 4, b, '#fff'); } });
    at(c, 23 + s * 6, -36 + h, -0.2 - s * 1.3 + (s < 0 ? -0.3 : 0), () => { sh(c, 'M-7-9 8-8 11 8 14 22 2 29-9 20-6 5Z', a); sh(c, 'M8-8 11 8 14 22 6 26 5 5Z', d, 0); });
    if (p.boss) glow(c, 0, -30, 60, b, 0.35);
  },
  spider(c, p, [a, b, d]) {
    const s = swing(p.a);
    at(c, s * 12, -s * 5, 0, () => {
      for (let i = 0; i < 4; i++) for (const m of [-1, 1]) { const w = Math.sin(p.t * 6 + i * 1.5 + m) * 2, x = m * (20 + i * 7) + 1, ky = -42 + i * 6; c.beginPath(); c.moveTo(m * 8, -18); c.lineTo(m * (15 + i * 6), ky + w); c.lineTo(x + w, 0); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); c.strokeStyle = d; c.lineWidth = 3; c.stroke(); }
      ell(c, -11, -27, 19, 16.5, a); sh(c, 'M-18-34-11-40-5-33-11-26Z', b, 1.5); sh(c, 'M-17-22-11-26-6-21-11-16Z', b, 1.5);
      ell(c, 11, -21, 13, 11.5, a); for (const [x, y, r] of [[8, -23, 3.4], [16, -23, 3], [6, -29, 1.8], [18, -28, 1.7]]) { ell(c, x, y, r, r * 1.15, b, 1.3); ell(c, x + 0.6, y + 0.5, r * 0.45, r * 0.6, INK, 0); }
      sh(c, 'M8-13 9-5 12-12M15-13 17-5 19-13', '#fff', 1.5);
      if (p.boss) { sh(c, 'M1-30-1-46 7-37 12-50 17-37 25-45 22-29Z', '#ffe9a8'); gemShape(c, 12, -36, 4, '#ff8fce', '#fff'); }
    });
  },
  wraith(c, p, [a, b, d]) {
    const s = swing(p.a), h = Math.sin(p.t * 2.2) * 4, w = Math.sin(p.t * 5) * 3;
    at(c, s * 10, -8 + h, 0, () => {
      glow(c, 0, -26, 46, b, 0.3);
      c.beginPath(); c.moveTo(-6, -58); c.bezierCurveTo(-26, -52, -26, -20, -26 - w, 4); c.lineTo(-15, -4); c.lineTo(-9 + w, 7); c.lineTo(0, -3); c.lineTo(9 - w, 7); c.lineTo(14, -4); c.lineTo(23 + w, 3); c.bezierCurveTo(21, -20, 24, -50, 6, -59); c.closePath(); c.fillStyle = a; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke();
      sh(c, 'M-5-52C-15-46-14-32-4-29 8-27 17-32 16-43 14-52 4-56-5-52Z', d, 2, b);
      ell(c, 2, -41, 2.8, 4.2, b, 0); ell(c, 10, -41, 2.4, 4, b, 0); glow(c, 6, -41, 16, b, 0.6);
      sh(c, 'M-16-24C-6-20 8-20 16-25', null, 2, b);
      at(c, 17 + s * 8, -26, s * 0.5, () => { sh(c, 'M-10-3 6-3 14-7 9-1 15 1 8 3 10 8 3 4-9 6Z', d, 1.8, b); });
      if (p.boss) { sh(c, 'M-15-54-18-72-7-62 2-77 9-62 20-71 16-54Z', '#ffd36b'); gemShape(c, 1, -63, 4, b, '#fff'); }
    });
  },
  treant(c, p, [a, b, d]) {
    const s = swing(p.a), h = Math.sin(p.t * 1.8) * 1.5;
    sh(c, 'M-16-14C-18-4-28-2-31 0H-8L-4-12ZM5-13C7-4 16-2 29 0H8L0-10Z', d);
    at(c, -18, -34, 0.3 - s * 0.3, () => { sh(c, 'M4-6C-10-6-18-14-22-24M-14-13-26-14', null, 9); sh(c, 'M4-6C-10-6-18-14-22-24M-14-13-26-14', null, 5, a); ell(c, -23, -26, 7, 6, b, 2); });
    sh(c, 'M-19-10C-16-24-22-36-18-50-8-58 10-58 18-50 22-36 15-24 19-10 8-6-9-6-19-10Z', a); sh(c, 'M18-50C22-36 15-24 19-10L8-8C12-24 14-38 8-55Z', d, 0); sh(c, 'M-12-20C-9-26-12-34-11-42', null, 1.8, d);
    ell(c, 2, -37, 4, 5.5, '#ffe26b', 1.8); ell(c, 13, -37, 3.2, 5, '#ffe26b', 1.8); ell(c, 3, -36, 1.6, 3, INK, 0); ell(c, 13.5, -36, 1.4, 2.8, INK, 0); sh(c, 'M-4-46 6-42M18-46 11-42', null, 3);
    sh(c, 'M-4-24C4-29 12-28 17-24 12-15 0-14-4-24Z', INK, 2); sh(c, 'M0-25 3-20 5-26M10-26 12-20 14-25', '#f4e6c8', 1);
    c.save(); c.translate(0, -56 + h); for (const [x, y, r] of [[-19, 2, 12], [18, 2, 12], [-10, -10, 14], [11, -11, 14], [0, -2, 14]]) ell(c, x, y, r, r * 0.85, b); for (const [x, y, r] of [[-12, -12, 9], [9, -13, 9], [0, -4, 11]]) ell(c, x, y, r, r * 0.7, b, 0); c.restore();
    flower(c, -14, -64 + h, 8); flower(c, 13, -68 + h, 6.5, '#fff1b8', '#ff9ccb'); flower(c, 1, -58 + h, 5);
    at(c, 19 + s * 6, -34, -0.3 + s * 0.9 + (s < 0 ? s * 0.8 : 0), () => { sh(c, 'M-4-6C8-6 16-12 21-24M14-13 27-14', null, 10); sh(c, 'M-4-6C8-6 16-12 21-24M14-13 27-14', null, 5.6, a); ell(c, 22, -26, 8, 7, b, 2); });
  },
  drake(c, p, [a, b, d]) {
    const s = swing(p.a), f = Math.sin(p.t * 3.5), h = Math.sin(p.t * 2.2);
    at(c, s * 9, 0, 0, () => {
      at(c, -8, -34, -0.2 - f * 0.18, () => { sh(c, 'M0 0C-6-22-22-34-40-34-34-26-36-20-33-14-26-18-22-12-21-5-14-9-8-4-4 6Z', d); sh(c, 'M-2-2C-10-18-24-28-38-33M-4 0C-12-10-20-14-32-15', null, 1.8, b); });
      sh(c, 'M-14-14C-30-12-38-4-46-14-46-2-30 4-12-4Z', a); sh(c, 'M-46-14-54-18-48-6Z', b, 1.8);
      sh(c, 'M-12-10-14 0H-3L-2-10ZM6-10 6 0H17L15-12Z', d);
      sh(c, 'M-20-18C-20-34-6-38 4-36 10-46 10-50 14-54L26-46C20-38 22-26 17-14 6-6-16-6-20-18Z', a); sh(c, 'M8-34C14-34 17-28 14-15 8-10 0-10-4-12 6-18 6-28 8-34Z', b, 1.5);
      at(c, 20, -54 + h, s * 0.18, () => {
        sh(c, 'M-10-6-24-16-9-14ZM-3-11-12-25 5-13Z', b); sh(c, 'M-13 0C-14-12-2-16 6-13 12-11 14-6 25-4 29 0 27 6 20 7 10 10-10 12-13 0Z', a); sh(c, 'M8 5C14 5 20 4 27 2', null, 2); ell(c, 23, -2, 1.3, 1, INK, 0);
        ell(c, 6, -4, 3.4, 4, '#fff2a8', 1.5); ell(c, 7, -3.5, 1.2, 3, INK, 0); sh(c, 'M1-10 11-7', null, 2.4); sh(c, 'M12 5 13.5 9 15 5M18 5 19.5 8.5 21 4.5', '#fff', 1);
        if (s > 0.2) { glow(c, 34, 0, 26, '#ffb04a', s); }
      });
      at(c, -2, -36, 0.05 + f * 0.22, () => { sh(c, 'M0 0C-4-24-16-40-34-46-30-36-34-30-33-22-25-26-20-19-20-11-13-14-8-8-6 4Z', a); sh(c, 'M-2-2C-8-20-20-36-32-44M-4 0C-12-12-20-20-32-23', null, 1.8, b); });
      if (p.boss) { flower(c, 10, -72 + h, 9); glow(c, 0, -30, 60, b, 0.25); }
    });
  },

  /* ----- companions ----- */
  cat(c, p) {
    const h = Math.sin(p.t * 2.4), tail = Math.sin(p.t * 2) * 0.2, s = swing(p.a);
    c.lineJoin = c.lineCap = 'round';
    at(c, s * 6, p.walk ? -Math.abs(Math.sin(p.t * 10)) * 4 : 0, 0, () => {
      at(c, -9, -4, tail, () => { sh(c, 'M0 0C-12 2-15-8-9-13', null, 7); sh(c, 'M0 0C-12 2-15-8-9-13', null, 3.8, '#a9764f'); });
      sh(c, 'M-11-1C-13-14-6-20 1-20 9-20 12-12 11-1Z', '#fff0db'); sh(c, 'M-11-1C-12-11-8-16-5-18-2-11-3-5-5-1Z', '#c98f63', 0);
      ell(c, 1, -1.5, 3.5, 2.2, '#fff0db', 1.6); ell(c, 8, -1.5, 3.5, 2.2, '#fff0db', 1.6);
      sh(c, 'M-7-20C-2-16 8-16 12-20L6-11Z', '#8a4fe0', 1.8); ell(c, 4, -13, 2.7, 2.7, '#ffd04a', 1.3);
      at(c, 3, -27 + h * 0.5, 0, () => {
        sh(c, 'M-11-4-10-17-1-10ZM4-10 12-17 13-4Z', '#fff0db'); sh(c, 'M-11-4-10-17-1-10Z', '#c98f63'); ell(c, 1, 0, 13.5, 11, '#fff0db'); sh(c, 'M-11-5C-6-12 0-11 1-10 1-4-5-1-11-2Z', '#c98f63', 0);
        sh(c, 'M-4 1C-2-2 1-2 3 1M7 1C8.5-1.5 11-1.5 12.5 1', null, 1.8); sh(c, 'M3 5C4 6.5 5.5 6 5.5 4.5 6 6 7.5 6.5 8.5 5', null, 1.4); ell(c, -3, 5, 2.4, 1.4, '#ffab9d', 0); ell(c, 12, 5, 1.6, 1.3, '#ffab9d', 0);
      });
    });
  },
  moth(c, p) {
    const f = Math.abs(Math.sin(p.t * 7)), s = swing(p.a);
    at(c, s * 10, -44 + Math.sin(p.t * 2) * 5, 0, () => {
      glow(c, 0, 0, 30, '#ffb04a', 0.5);
      for (const m of [-1, 1]) { c.save(); c.scale(m * (0.55 + f * 0.45), 1); sh(c, 'M2-2C8-18 22-18 23-8 22 0 12 2 2 2ZM2 2C10 2 17 8 14 14 8 17 3 10 2 4Z', '#ff9a4a'); ell(c, 14, -8, 3.5, 3.5, '#ffe08a', 1.2); c.restore(); }
      ell(c, 0, 1, 5, 10, '#fff0db'); ell(c, 1, -8, 6, 5.5, '#fff0db'); ell(c, 0, -8, 1.3, 2, INK, 0); ell(c, 4.5, -8, 1.2, 1.9, INK, 0); sh(c, 'M-1-13C-4-19-8-18-9-16M3-13C6-19 10-18 11-16', null, 1.8);
    });
  },
  pup(c, p) {
    const h = Math.sin(p.t * 3), s = swing(p.a);
    at(c, s * 7, 0, 0, () => {
      sh(c, 'M-15-16-22-23-13-21Z', '#93a3b5'); sh(c, 'M-13-9V0H-6V-8ZM5-8V0H12V-9Z', '#6f7f92'); sh(c, 'M-17-17-9-24 9-24 15-15 10-6-13-6Z', '#93a3b5'); sh(c, 'M-10-24-2-24-5-19Z', '#6ba04c', 1.4);
      at(c, 12, -25 + h * 0.6, 0, () => { sh(c, 'M-11-4-15 5-7 4ZM8-7 14-13 13-3Z', '#6f7f92'); sh(c, 'M-10-9 4-12 13-4 15 4 4 8-9 6Z', '#a9b9ca'); ell(c, 1, -2, 2, 3, INK, 0); ell(c, 8, -2, 1.8, 2.8, INK, 0); ell(c, 14, 1, 2.4, 1.8, INK, 0); flower(c, -5, -9, 5); });
    });
  },
  owl(c, p) {
    const f = Math.sin(p.t * 6), s = swing(p.a);
    at(c, s * 10, -42 + Math.sin(p.t * 2.2) * 4, 0, () => {
      for (const m of [-1, 1]) { c.save(); c.scale(m, 1); at(c, 9, -1, f * 0.4, () => sh(c, 'M0-5C10-10 18-4 19 4 13 5 6 8 0 6Z', '#3d4ba8')); c.restore(); }
      sh(c, 'M-9-9-11-19-2-13ZM9-9 12-19 3-13Z', '#5667d6'); ell(c, 0, 0, 12.5, 13, '#5667d6'); ell(c, 1, 5, 7.5, 6.5, '#d5dcff', 0); ell(c, -3, -4, 5, 5.5, '#fff', 1.5); ell(c, 6, -4, 4.6, 5.4, '#fff', 1.5); ell(c, -2, -4, 2.3, 3, INK, 0); ell(c, 6.5, -4, 2.2, 3, INK, 0); sh(c, 'M1-1 4-1 2.5 3Z', '#ffd04a', 1.2);
      ell(c, -5, 7, 1.2, 1.2, '#ffe08a', 0); ell(c, 3, 9, 1.2, 1.2, '#ffe08a', 0);
    });
  },
};

/* ---------- Portraits for cards ---------- */
function portrait(cv, art, pal, o = {}) {
  const r = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth || 64, h = cv.clientHeight || 64;
  if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
  const s = (o.scale || 1) * h / 100; c.translate(w / 2 + (o.dx || 0) * s, h - (o.dy === undefined ? 10 : o.dy) * s); c.scale(o.flip ? -s : s, s); c.lineJoin = c.lineCap = 'round';
  if (o.dark) c.filter = 'brightness(0)';
  c.globalAlpha = o.dark ? 0.55 : 1;
  FIG[art](c, { a: 0, t: o.t === undefined ? 1.3 : o.t, walk: false, boss: o.boss }, pal);
}

/* ---------- Backgrounds: three layers that wrap around, for parallax ---------- */
function seeded(n) { return () => (n = (n * 16807) % 2147483647) / 2147483647; }
function mix(a, b, t) { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const x = h(a), y = h(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }

function castle(c, x, y, s, wall, roof) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const lit = '#ffd98a', dark = mix(wall, '#1a1030', 0.35);
  const tower = (tx, w, h, rh) => { c.fillStyle = wall; c.fillRect(tx - w / 2, -h, w, h); c.fillStyle = dark; c.fillRect(tx, -h, w / 2, h); c.fillStyle = roof; c.beginPath(); c.moveTo(tx - w * 0.7, -h); c.lineTo(tx, -h - rh); c.lineTo(tx + w * 0.7, -h); c.fill(); c.fillStyle = lit; c.fillRect(tx - 1.5, -h + 6, 3, 6); };
  tower(-34, 11, 40, 20); tower(34, 11, 44, 20); tower(-20, 12, 58, 24); tower(21, 12, 62, 24); tower(0, 16, 82, 32);
  c.fillStyle = wall; c.fillRect(-30, -32, 60, 32); c.fillStyle = dark; for (let i = -28; i < 28; i += 8) c.fillRect(i, -36, 4, 5);
  c.fillStyle = lit; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-6, -14); c.quadraticCurveTo(0, -24, 6, -14); c.lineTo(6, 0); c.fill(); for (const i of [-22, -14, 14, 22]) c.fillRect(i - 1.5, -20, 3, 7);
  c.restore();
}
function island(c, x, y, w, col, grass) {
  c.fillStyle = col; c.beginPath(); c.moveTo(x - w, y); c.lineTo(x - w * 0.6, y + w * 0.45); c.lineTo(x - w * 0.3, y + w * 0.5); c.lineTo(x, y + w * 0.95); c.lineTo(x + w * 0.35, y + w * 0.5); c.lineTo(x + w * 0.7, y + w * 0.4); c.lineTo(x + w, y); c.fill();
  c.fillStyle = grass; c.beginPath(); c.ellipse(x, y, w * 1.04, w * 0.15, 0, 0, 7); c.fill();
}
function cloud(c, x, y, s, col, a) { c.save(); c.globalAlpha = a; c.fillStyle = col; c.beginPath(); for (const [dx, dy, r] of [[-30, 4, 14], [-14, -5, 18], [6, -9, 21], [25, 0, 16], [40, 6, 10]]) { c.moveTo(x + dx * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); } c.fill(); c.restore(); }

function paintScene(T, W, H, dpr, seed = 7) {
  const layer = w => { const cv = document.createElement('canvas'); cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(H * dpr); const c = cv.getContext('2d'); c.scale(dpr, dpr); c.lineJoin = 'round'; return [cv, c]; };
  const gy = H * 0.78, u = H / 300, L = Math.max(W, 500 * u), rand = seeded(seed);
  const [sky, a] = layer(W), [far, b] = layer(L), [mid, m] = layer(L), [ground, g] = layer(L);
  // draw something at x and once more on the other side of the seam
  const wrap = (x, r, f) => { f(x); if (x - r < 0) f(x + L); if (x + r > L) f(x - L); };
  const hills = (c, base, amp, k, col, ph) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= L + 4; x += 4) { const q = x / L * 6.28318; c.lineTo(x, base - amp * (Math.sin(q * k + ph) * 0.6 + Math.sin(q * (k + 2) + ph * 2) * 0.4)); } c.lineTo(L, H); c.fill(); };
  const under = ['roots', 'pillars', 'crystals'].includes(T.feature);

  let gr = a.createLinearGradient(0, 0, 0, gy); gr.addColorStop(0, T.sky[0]); gr.addColorStop(0.55, T.sky[1]); gr.addColorStop(1, T.sky[2]); a.fillStyle = gr; a.fillRect(0, 0, W, H);
  if (!under) {
    for (let i = 0; i < 60; i++) { a.globalAlpha = 0.3 + rand() * 0.6; a.fillStyle = '#fff'; const r = rand() * 1.3 + 0.3; a.beginPath(); a.arc(rand() * W, rand() * gy * 0.55, r, 0, 7); a.fill(); } a.globalAlpha = 1;
    const ox = W * 0.2, oy = H * 0.2, or = 20 * u; glow(a, ox, oy, or * 4.5, T.orb, 0.5); a.fillStyle = T.orb; a.beginPath(); a.arc(ox, oy, or, 0, 7); a.fill();
  } else glow(a, W * 0.62, gy * 0.72, H * 0.7, T.orb, 0.5);
  const cl = mix(T.sky[2], '#ffffff', 0.25);
  if (!under) for (let i = 0; i < 7; i++) wrap(rand() * L, 80 * u, (s => x => cloud(b, x, s.y, s.k, cl, 0.3))({ y: gy * (0.5 + rand() * 0.35), k: u * (0.7 + rand() * 0.9) }));

  if (T.feature === 'castle') {
    const cx = L * 0.5, cy = gy * 0.6, w = 86 * u;
    glow(b, cx, cy - 60 * u, 120 * u, '#9fd8ff', 0.5); b.fillStyle = 'rgba(190,235,255,.55)'; b.fillRect(cx - 1.2 * u, 0, 2.4 * u, cy - 100 * u);
    island(b, cx, cy, w, T.far, '#4f6a86'); castle(b, cx, cy - 2 * u, 1.05 * u, '#8f7be0', '#3f3596');
    b.fillStyle = 'rgba(214,240,255,.75)'; for (const dx of [-0.62, 0.48]) b.fillRect(cx + w * dx, cy, 5 * u, gy - cy);
    for (const [x, y, k] of [[0.14, 0.5, 26], [0.27, 0.3, 14], [0.86, 0.36, 22]]) wrap(L * x, 40 * u, X => { island(b, X, gy * y, k * u, T.far, '#4f6a86'); });
    for (let i = 0; i < 6; i++) wrap(L * (0.45 + i * 0.08), 90 * u, x => cloud(b, x, gy * 0.94, 1.3 * u, cl, 0.4));
  } else if (under) {
    hills(b, gy * 0.5, 40 * u, 2, T.far, 1);
    for (let i = 0; i < 16; i++) { const x = rand() * L, l = (30 + rand() * 80) * u, w = (8 + rand() * 14) * u; wrap(x, w, X => { b.fillStyle = T.far; b.beginPath(); b.moveTo(X - w, 0); b.lineTo(X + w, 0); b.lineTo(X, l); b.fill(); }); }
  } else {
    hills(b, gy * 0.66, 46 * u, 3, T.far, 0.7);
    if (T.feature === 'pines' || T.feature === 'reeds' || T.feature === 'spires') for (let i = 0; i < 6; i++) { const x = (i + rand() * 0.6) * L / 6, h = (90 + rand() * 70) * u, w = h * 0.6; wrap(x, w, X => { b.fillStyle = T.far; b.beginPath(); b.moveTo(X - w, gy); b.lineTo(X, gy - h); b.lineTo(X + w, gy); b.fill(); if (T.feature === 'pines') { b.fillStyle = 'rgba(255,255,255,.55)'; b.beginPath(); b.moveTo(X - w * 0.25, gy - h * 0.75); b.lineTo(X, gy - h); b.lineTo(X + w * 0.25, gy - h * 0.75); b.lineTo(X + w * 0.08, gy - h * 0.82); b.lineTo(X - w * 0.05, gy - h * 0.72); b.fill(); } }); }
  }

  hills(m, gy * 0.9, 16 * u, 3, T.mid, 2);
  const n = { castle: 5, trees: 8, graves: 9, pines: 12, crystals: 11, spires: 7, reeds: 9, roots: 8, pillars: 6 }[T.feature];
  for (let i = 0; i < n; i++) {
    const x = (i + 0.2 + rand() * 0.6) * L / n, k = (T.feature === 'castle' ? 0.5 + rand() * 0.25 : 0.75 + rand() * 0.6) * u, by = gy + 2;
    wrap(x, 80 * k, X => {
      m.save(); m.translate(X, by); m.scale(k, k); m.lineCap = 'round';
      if (T.feature === 'castle' || T.feature === 'trees') {
        m.strokeStyle = T.near; m.lineWidth = 11; m.beginPath(); m.moveTo(0, 0); m.quadraticCurveTo(-6, -40, 4, -74); m.moveTo(-1, -46); m.lineTo(-18, -68); m.stroke();
        for (const [dx, dy, r, col] of [[-20, -76, 20, T.mid], [22, -78, 22, T.mid], [2, -94, 26, T.mid], [-10, -92, 14, mix(T.mid, T.accent, 0.3)], [16, -96, 13, mix(T.mid, T.accent, 0.3)]]) { m.fillStyle = col; m.beginPath(); m.arc(dx, dy, r, 0, 7); m.fill(); }
        for (const [dx, dy] of [[-22, -84], [6, -108], [24, -72], [-2, -80]]) { m.fillStyle = T.accent; m.beginPath(); m.arc(dx, dy, 2.6, 0, 7); m.fill(); }
      } else if (T.feature === 'graves') {
        m.fillStyle = T.near; if (i % 3 === 0) { m.strokeStyle = T.near; m.lineWidth = 8; m.beginPath(); m.moveTo(0, 0); m.lineTo(2, -60); m.lineTo(-18, -88); m.moveTo(2, -58); m.lineTo(24, -84); m.moveTo(13, -72); m.lineTo(12, -92); m.stroke(); }
        else { m.beginPath(); m.moveTo(-15, 0); m.lineTo(-15, -30); m.quadraticCurveTo(0, -50, 15, -30); m.lineTo(15, 0); m.fill(); m.strokeStyle = T.far; m.lineWidth = 3; m.beginPath(); m.moveTo(0, -34); m.lineTo(0, -16); m.moveTo(-6, -28); m.lineTo(6, -28); m.stroke(); }
      } else if (T.feature === 'pines') { m.fillStyle = T.near; for (let j = 0; j < 3; j++) { m.beginPath(); m.moveTo(-26 + j * 6, -12 - j * 24); m.lineTo(0, -52 - j * 24); m.lineTo(26 - j * 6, -12 - j * 24); m.fill(); } m.fillRect(-4, -14, 8, 14); m.fillStyle = 'rgba(255,255,255,.5)'; m.beginPath(); m.moveTo(-8, -86); m.lineTo(0, -100); m.lineTo(8, -86); m.fill(); }
      else if (T.feature === 'crystals') { for (const [dx, h2, w2, r] of [[-12, 40, 8, -0.3], [0, 66, 11, 0], [14, 46, 8, 0.32]]) { m.save(); m.translate(dx, 0); m.rotate(r); m.fillStyle = mix(T.near, T.accent, 0.42); m.beginPath(); m.moveTo(-w2, 0); m.lineTo(-w2, -h2 + 12); m.lineTo(0, -h2); m.lineTo(w2, -h2 + 12); m.lineTo(w2, 0); m.fill(); m.fillStyle = mix(T.near, T.accent, 0.72); m.beginPath(); m.moveTo(-w2, 0); m.lineTo(-w2, -h2 + 12); m.lineTo(0, -h2); m.lineTo(-1, 0); m.fill(); m.restore(); } glow(m, 0, -30, 46, T.accent, 0.35); }
      else if (T.feature === 'spires') { m.fillStyle = T.near; m.beginPath(); m.moveTo(-17, 0); m.lineTo(-12, -80); m.lineTo(0, -132); m.lineTo(12, -80); m.lineTo(17, 0); m.fill(); m.fillStyle = T.accent; for (const y2 of [-74, -48]) m.fillRect(-2.5, y2, 5, 11); glow(m, 0, -62, 28, T.accent, 0.35); }
      else if (T.feature === 'reeds') { m.strokeStyle = T.near; m.lineWidth = 4; for (let j = -2; j < 3; j++) { m.beginPath(); m.moveTo(j * 7, 0); m.quadraticCurveTo(j * 9, -30, j * 13, -58 + Math.abs(j) * 8); m.stroke(); m.fillStyle = T.accent; m.beginPath(); m.ellipse(j * 13, -62 + Math.abs(j) * 8, 3.5, 8, 0, 0, 7); m.fill(); } }
      else if (T.feature === 'pillars') { m.fillStyle = T.near; m.fillRect(-13, -170, 26, 170); m.fillRect(-20, -10, 40, 10); m.fillRect(-20, -176, 40, 12); m.fillStyle = T.mid; m.fillRect(-8, -164, 5, 154); m.fillStyle = T.accent; m.beginPath(); m.moveTo(0, -78); m.lineTo(6, -66); m.lineTo(0, -54); m.lineTo(-6, -66); m.fill(); glow(m, 0, -66, 40, T.accent, 0.5); }
      else { m.strokeStyle = T.near; m.lineWidth = 12; m.beginPath(); m.moveTo(-10, 0); m.bezierCurveTo(-30, -60, 30, -90, 2, -190); m.moveTo(4, -80); m.quadraticCurveTo(34, -86, 40, -116); m.stroke(); flower(m, 40, -120, 13, T.accent, '#ffd75e', 0); glow(m, 40, -120, 34, T.accent, 0.45); }
      m.restore();
    });
  }

  gr = g.createLinearGradient(0, gy, 0, H); gr.addColorStop(0, T.ground[0]); gr.addColorStop(1, T.ground[1]);
  g.fillStyle = gr; g.fillRect(0, gy, L, H - gy); g.fillStyle = mix(T.ground[0], '#ffffff', 0.25); g.fillRect(0, gy, L, 2.5 * u);
  for (let i = 0; i < 26; i++) { const x = rand() * L, y = gy + (0.15 + rand() * 0.8) * (H - gy), w = (10 + rand() * 20) * u; wrap(x, w, X => { g.fillStyle = 'rgba(20,8,32,.16)'; g.beginPath(); g.ellipse(X, y, w, w * 0.26, 0, 0, 7); g.fill(); }); }
  for (let i = 0; i < 34; i++) { const x = rand() * L, y = gy + rand() * (H - gy) * 0.9 + 2, k = (0.7 + rand() * 0.7) * u; wrap(x, 12, X => { g.strokeStyle = mix(T.ground[0], '#ffffff', 0.18); g.lineWidth = 1.8 * k; g.beginPath(); for (const q of [-4, 0, 4]) { g.moveTo(X + q * 0.5 * k, y); g.lineTo(X + q * k, y - 7 * k); } g.stroke(); }); }
  for (let i = 0; i < 9; i++) { const x = rand() * L, y = gy + (0.25 + rand() * 0.7) * (H - gy); wrap(x, 12, X => flower(g, X, y, (3.5 + rand() * 2.5) * u, T.accent, '#ffd75e', 0.8)); }
  return { sky, far, mid, ground, L, gy, u };
}
