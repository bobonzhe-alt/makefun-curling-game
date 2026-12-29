// Button & Broom — all drawing. A top-down sheet under clubhouse
// lights: pebbled ice, painted house rings, granite stones with
// coloured handles, two sweepers with brooms and the glossy brush
// trail they leave, plus the scoreboard panels either side.

import { SHEET, distToButton, inHouse } from './physics.js';

export const W = 1280, H = 720;
export const TEAMS = [
  { name: 'CRIMSON', short: 'YOU', handle: '#d7263d', dark: '#8f1626', light: '#ff6b7d', panel: '#3a0f18' },
  { name: 'HARBOUR', short: 'CPU', handle: '#0e7c86', dark: '#084c52', light: '#3ec6d3', panel: '#07272b' },
];

let iceCanvas = null;

function buildIce() {
  iceCanvas = document.createElement('canvas');
  iceCanvas.width = W; iceCanvas.height = H;
  const c = iceCanvas.getContext('2d');
  // Arena darkness around the sheet.
  const bg = c.createRadialGradient(640, 340, 120, 640, 360, 900);
  bg.addColorStop(0, '#16324f');
  bg.addColorStop(0.55, '#0d2138');
  bg.addColorStop(1, '#060f1d');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  // Boards / advertising hoardings glow.
  c.fillStyle = 'rgba(94,168,255,0.10)';
  c.fillRect(0, 0, W, 10);
  c.fillRect(0, H - 10, W, 10);

  const { left, right, top, bottom, centreX, teeY, houseR } = SHEET;
  // Ice slab with a soft shadow.
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.55)';
  c.shadowBlur = 34;
  c.shadowOffsetY = 10;
  const ice = c.createLinearGradient(left, top, right, bottom);
  ice.addColorStop(0, '#eef6fb');
  ice.addColorStop(0.45, '#dcecf5');
  ice.addColorStop(1, '#c9dfee');
  c.fillStyle = ice;
  roundRect(c, left, top, right - left, bottom - top, 18);
  c.fill();
  c.restore();

  c.save();
  roundRect(c, left, top, right - left, bottom - top, 18);
  c.clip();
  // Pebble texture: thousands of tiny frozen droplets catching light.
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 5200; i++) {
    const x = left + rnd() * (right - left);
    const y = top + rnd() * (bottom - top);
    c.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(140,175,205,0.28)';
    c.beginPath();
    c.arc(x, y, 0.7 + rnd() * 1.1, 0, Math.PI * 2);
    c.fill();
  }
  // Faint skate scratches along the sheet.
  c.strokeStyle = 'rgba(160,195,225,0.20)';
  c.lineWidth = 1;
  for (let i = 0; i < 46; i++) {
    const x = left + 30 + rnd() * (right - left - 60);
    const y = top + rnd() * (bottom - top);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + (rnd() - 0.5) * 40, y + 60 + rnd() * 90, x + (rnd() - 0.5) * 70, y + 150 + rnd() * 130);
    c.stroke();
  }
  // House rings: 12ft blue, 8ft white, 4ft red, button white.
  const rings = [
    [houseR, '#2e6fb7'], [houseR * 0.66, '#f4f9fc'], [houseR * 0.33, '#c62f3b'], [13, '#f4f9fc'],
  ];
  for (const [r, col] of rings) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(centreX, teeY, r, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = 'rgba(20,50,80,0.35)';
  c.lineWidth = 1.5;
  for (const [r] of rings) {
    c.beginPath(); c.arc(centreX, teeY, r, 0, Math.PI * 2); c.stroke();
  }
  // Painted lines.
  c.strokeStyle = 'rgba(30,70,110,0.55)';
  c.lineWidth = 2.5;
  line(c, centreX, top + 6, centreX, bottom - 6);                       // centre line
  line(c, SHEET.playLeft, SHEET.teeY, SHEET.playRight, SHEET.teeY);     // tee line
  c.strokeStyle = '#c62f3b';
  c.lineWidth = 7;
  line(c, SHEET.playLeft, SHEET.hogY, SHEET.playRight, SHEET.hogY);     // hog line
  c.strokeStyle = 'rgba(30,70,110,0.8)';
  c.lineWidth = 3;
  line(c, SHEET.playLeft, SHEET.backY, SHEET.playRight, SHEET.backY);   // back line
  line(c, SHEET.playLeft, top + 8, SHEET.playLeft, bottom - 8);         // side lines
  line(c, SHEET.playRight, top + 8, SHEET.playRight, bottom - 8);
  // Hack: two rubber footholds.
  c.fillStyle = '#233447';
  roundRect(c, centreX - 26, SHEET.hackY + 8, 20, 30, 5); c.fill();
  roundRect(c, centreX + 6, SHEET.hackY + 8, 20, 30, 5); c.fill();
  // Light sheen down the middle.
  const sheen = c.createLinearGradient(left, 0, right, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.16)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = sheen;
  c.fillRect(left, top, right - left, bottom - top);
  c.restore();

  c.strokeStyle = 'rgba(160,205,240,0.5)';
  c.lineWidth = 2;
  roundRect(c, left, top, right - left, bottom - top, 18);
  c.stroke();
}

function line(c, x1, y1, x2, y2) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}

export function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export function drawStone(c, s, opts = {}) {
  const r = SHEET.stoneR;
  const team = TEAMS[s.team];
  c.save();
  c.translate(s.x, s.y);
  if (opts.scale) c.scale(opts.scale, opts.scale);
  // Shadow.
  c.fillStyle = 'rgba(18,42,66,0.30)';
  c.beginPath(); c.ellipse(3, 5, r, r * 0.92, 0, 0, Math.PI * 2); c.fill();
  // Granite body.
  const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.2, 0, 0, r);
  g.addColorStop(0, '#9fb2c0');
  g.addColorStop(0.55, '#64798a');
  g.addColorStop(1, '#3c4c5a');
  c.fillStyle = g;
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
  // Speckle.
  c.fillStyle = 'rgba(230,240,248,0.5)';
  const speck = [[-8, -4], [5, -9], [9, 4], [-4, 8], [0, -2], [-11, 5], [11, -3]];
  for (const [sx, sy] of speck) { c.beginPath(); c.arc(sx, sy, 1.3, 0, Math.PI * 2); c.fill(); }
  // Running band highlight.
  c.strokeStyle = 'rgba(240,248,255,0.75)';
  c.lineWidth = 2;
  c.beginPath(); c.arc(0, 0, r - 1.5, Math.PI * 1.05, Math.PI * 1.65); c.stroke();
  // Handle: coloured grip on a steel neck, rotated by spin/aim.
  c.rotate(opts.handleAngle ?? s.spin);
  c.fillStyle = '#c7d3dd';
  roundRect(c, -3, -r + 4, 6, r - 2, 3); c.fill();
  const hg = c.createLinearGradient(-11, 0, 11, 0);
  hg.addColorStop(0, team.dark);
  hg.addColorStop(0.5, team.light);
  hg.addColorStop(1, team.handle);
  c.fillStyle = hg;
  roundRect(c, -11, -7, 22, 11, 5.5); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.25)';
  c.lineWidth = 1;
  roundRect(c, -11, -7, 22, 11, 5.5); c.stroke();
  c.restore();
  if (opts.shot) {
    c.save();
    c.strokeStyle = 'rgba(255,196,64,0.95)';
    c.lineWidth = 2.5;
    c.setLineDash([5, 5]);
    c.beginPath(); c.arc(s.x, s.y, r + 6, 0, Math.PI * 2); c.stroke();
    c.restore();
  }
}

// A sweeper seen from above: shoulders, head, broom angled to the ice.
export function drawSweeper(c, x, y, angle, team, phase, active) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const sway = active ? Math.sin(phase * 22) * 7 : Math.sin(phase * 2) * 1.5;
  // Broom shaft + brush head, scrubbing ahead of the stone.
  c.strokeStyle = '#7a5230';
  c.lineWidth = 4;
  c.lineCap = 'round';
  line(c, 6, 6, 30 + sway * 0.4, -34);
  c.save();
  c.translate(32 + sway, -38);
  c.rotate(0.5);
  c.fillStyle = active ? '#ffd166' : '#d9a441';
  roundRect(c, -17, -5, 34, 10, 4); c.fill();
  c.fillStyle = 'rgba(120,80,20,0.65)';
  for (let i = -14; i <= 14; i += 4) c.fillRect(i, 3, 2, 6);
  c.restore();
  // Body: team jacket, head, cap.
  c.fillStyle = 'rgba(18,42,66,0.28)';
  c.beginPath(); c.ellipse(3, 6, 15, 12, 0, 0, Math.PI * 2); c.fill();
  const bg = c.createRadialGradient(-4, -5, 3, 0, 0, 16);
  bg.addColorStop(0, TEAMS[team].light);
  bg.addColorStop(1, TEAMS[team].dark);
  c.fillStyle = bg;
  c.beginPath(); c.ellipse(0, 2, 14, 11, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f2c9a0';
  c.beginPath(); c.arc(0, -4, 7.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = TEAMS[team].handle;
  c.beginPath(); c.arc(0, -5.5, 7.5, Math.PI, Math.PI * 2); c.fill();
  c.restore();
}

export function drawTrail(c, trail, sweeping) {
  if (trail.length < 2) return;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i];
    const fade = i / trail.length;
    // Glossy polished track where the brooms have been.
    c.strokeStyle = `rgba(255,255,255,${0.10 + fade * (sweeping ? 0.42 : 0.22)})`;
    c.lineWidth = 26 * fade + 4;
    line(c, a.x, a.y, b.x, b.y);
    c.strokeStyle = `rgba(150,205,245,${fade * 0.30})`;
    c.lineWidth = 3;
    line(c, a.x - 11, a.y, b.x - 11, b.y);
    line(c, a.x + 11, a.y, b.x + 11, b.y);
  }
  c.restore();
}

function panel(c, x, y, w, h) {
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.45)';
  c.shadowBlur = 16;
  c.shadowOffsetY = 5;
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(16,38,62,0.94)');
  g.addColorStop(1, 'rgba(8,22,40,0.94)');
  c.fillStyle = g;
  roundRect(c, x, y, w, h, 14);
  c.fill();
  c.restore();
  c.strokeStyle = 'rgba(212,175,55,0.55)';
  c.lineWidth = 1.5;
  roundRect(c, x, y, w, h, 14);
  c.stroke();
}

function text(c, str, x, y, size, color, align = 'left', weight = 700, font = 'Georgia, serif') {
  c.fillStyle = color;
  c.font = `${weight} ${size}px ${font}`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(str, x, y);
}

export function drawHammer(c, x, y, scale = 1) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.rotate(-0.6);
  c.fillStyle = '#b07a3f';
  roundRect(c, -2.5, -2, 5, 20, 2); c.fill();
  const g = c.createLinearGradient(-11, 0, 11, 0);
  g.addColorStop(0, '#8a97a5'); g.addColorStop(0.5, '#e6eef5'); g.addColorStop(1, '#7c8b99');
  c.fillStyle = g;
  roundRect(c, -11, -11, 22, 10, 3); c.fill();
  c.restore();
}

// Left panel: match scoreboard. Right panel: this throw.
export function drawHud(c, g) {
  // ---- left: title + scoreboard ----
  panel(c, 22, 22, 306, 676);
  text(c, 'BUTTON & BROOM', 175, 56, 27, '#f3d27a', 'center', 800);
  text(c, 'C U R L I N G   C L U B', 175, 84, 13, '#9fc3e0', 'center', 700, 'Verdana, sans-serif');
  line2(c, 52, 104, 298, 104);

  text(c, `END ${Math.min(g.end, g.endsTotal)} of ${g.endsTotal}`, 175, 130, 21, '#ffffff', 'center', 800, 'Verdana, sans-serif');
  const hammerTeam = TEAMS[g.hammer];
  drawHammer(c, 92, 160, 1.05);
  text(c, `HAMMER: ${hammerTeam.name}`, 112, 161, 15, hammerTeam.light, 'left', 800, 'Verdana, sans-serif');

  // Score table: one column per end.
  const tx = 44, ty = 192, colW = 30, rowH = 30;
  text(c, '', tx, ty, 12, '#fff');
  for (let e = 0; e < g.endsTotal; e++) {
    text(c, String(e + 1), tx + 110 + e * colW, ty, 13, e + 1 === g.end ? '#f3d27a' : '#8fb4d4', 'center', 800, 'Verdana, sans-serif');
  }
  text(c, 'TOT', tx + 110 + g.endsTotal * colW + 6, ty, 13, '#f3d27a', 'center', 800, 'Verdana, sans-serif');
  for (let t = 0; t < 2; t++) {
    const y = ty + 26 + t * rowH;
    c.fillStyle = TEAMS[t].handle;
    c.beginPath(); c.arc(tx + 12, y, 9, 0, Math.PI * 2); c.fill();
    text(c, TEAMS[t].name, tx + 28, y, 13, '#eaf3fb', 'left', 800, 'Verdana, sans-serif');
    for (let e = 0; e < g.endsTotal; e++) {
      const v = g.scores[e] ? g.scores[e][t] : null;
      text(c, v === null ? '·' : String(v), tx + 110 + e * colW, y, 16,
        v ? '#ffffff' : '#5f7f9c', 'center', 800, 'Verdana, sans-serif');
    }
    text(c, String(g.totals[t]), tx + 110 + g.endsTotal * colW + 6, y, 19, '#f3d27a', 'center', 800, 'Verdana, sans-serif');
  }

  // Stones remaining this end, as little handles.
  text(c, 'STONES LEFT', 52, 318, 12, '#8fb4d4', 'left', 800, 'Verdana, sans-serif');
  for (let t = 0; t < 2; t++) {
    const y = 346 + t * 34;
    text(c, TEAMS[t].short, 52, y, 13, TEAMS[t].light, 'left', 800, 'Verdana, sans-serif');
    for (let i = 0; i < 8; i++) {
      const x = 108 + i * 25;
      const left = i < g.stonesLeft[t];
      c.globalAlpha = left ? 1 : 0.16;
      drawStone(c, { team: t, x, y, spin: 0 }, { scale: 0.62 });
      c.globalAlpha = 1;
    }
  }

  // Who is counting right now.
  const counting = g.counting;
  panel2(c, 44, 428, 262, 74);
  if (counting.team >= 0) {
    text(c, `${TEAMS[counting.team].name} COUNTING ${counting.points}`, 175, 454, 17,
      TEAMS[counting.team].light, 'center', 800, 'Verdana, sans-serif');
    text(c, 'closest stone takes the end', 175, 480, 12, '#9fc3e0', 'center', 400, 'Verdana, sans-serif');
  } else {
    text(c, 'HOUSE IS EMPTY', 175, 454, 17, '#eaf3fb', 'center', 800, 'Verdana, sans-serif');
    text(c, 'draw one to the button', 175, 480, 12, '#9fc3e0', 'center', 400, 'Verdana, sans-serif');
  }

  text(c, g.message, 175, 540, 15.5, '#ffffff', 'center', 700, 'Verdana, sans-serif');
  if (g.subMessage) text(c, g.subMessage, 175, 566, 12.5, '#9fc3e0', 'center', 400, 'Verdana, sans-serif');

  line2(c, 52, 596, 298, 596);
  const controls = [
    'Mouse aim · hold & release: throw',
    'A / D or Q / E: curl · hold: sweep',
    'R restart · M sound · P pause',
  ];
  controls.forEach((s, i) => text(c, s, 175, 620 + i * 24, 12.5, '#7fa6c6', 'center', 400, 'Verdana, sans-serif'));

  // ---- right: throw panel ----
  panel(c, 952, 22, 306, 676);
  text(c, g.turnTeam === 0 ? 'YOUR THROW' : 'HARBOUR THROWS', 1105, 56, 20,
    TEAMS[g.turnTeam].light, 'center', 800, 'Verdana, sans-serif');
  text(c, `stone ${g.stoneNumber} of 8 · ${g.difficultyName}`, 1105, 84, 12.5, '#9fc3e0', 'center', 400, 'Verdana, sans-serif');
  line2(c, 982, 104, 1228, 104);

  // Power meter with named weight zones.
  text(c, 'WEIGHT', 1105, 130, 13, '#8fb4d4', 'center', 800, 'Verdana, sans-serif');
  const mx = 1032, my = 150, mw = 46, mh = 330;
  const zones = [
    [0.00, 0.30, '#274b6b', 'guard'], [0.30, 0.55, '#2e7d5b', 'draw'],
    [0.55, 0.75, '#b8862e', 'hit & roll'], [0.75, 1.00, '#a33327', 'takeout'],
  ];
  for (const [a, b, col, label] of zones) {
    c.fillStyle = col;
    const y1 = my + mh * (1 - b), y2 = my + mh * (1 - a);
    roundRect(c, mx, y1 + 1, mw, y2 - y1 - 2, 5); c.fill();
    text(c, label, mx + mw + 14, (y1 + y2) / 2, 13, '#cfe4f4', 'left', 700, 'Verdana, sans-serif');
  }
  if (g.power !== null) {
    const y = my + mh * (1 - g.power);
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(mx - 16, y); c.lineTo(mx - 4, y - 8); c.lineTo(mx - 4, y + 8);
    c.closePath(); c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 3;
    line(c, mx, y, mx + mw, y);
    text(c, `${Math.round(g.power * 100)}%`, mx + mw / 2, my + mh + 24, 17, '#f3d27a', 'center', 800, 'Verdana, sans-serif');
  } else {
    text(c, 'hold to charge', mx + mw / 2, my + mh + 24, 12.5, '#7fa6c6', 'center', 400, 'Verdana, sans-serif');
  }

  // Curl dial.
  const cy = 566;
  text(c, 'CURL', 1105, cy - 44, 13, '#8fb4d4', 'center', 800, 'Verdana, sans-serif');
  c.strokeStyle = 'rgba(159,195,224,0.5)';
  c.lineWidth = 2;
  c.beginPath(); c.arc(1105, cy, 34, Math.PI * 0.15, Math.PI * 0.85, true); c.stroke();
  for (let i = -2; i <= 2; i++) {
    const a = -Math.PI / 2 + i * 0.42;
    line(c, 1105 + Math.cos(a) * 28, cy + Math.sin(a) * 28, 1105 + Math.cos(a) * 38, cy + Math.sin(a) * 38);
  }
  const na = -Math.PI / 2 + g.curl * 0.84;
  c.strokeStyle = '#f3d27a';
  c.lineWidth = 4;
  c.lineCap = 'round';
  line(c, 1105, cy, 1105 + Math.cos(na) * 30, cy + Math.sin(na) * 30);
  c.fillStyle = '#f3d27a';
  c.beginPath(); c.arc(1105, cy, 5, 0, Math.PI * 2); c.fill();
  text(c, g.curl === 0 ? 'straight' : (g.curl < 0 ? '◀ in-turn' : 'out-turn ▶'),
    1105, cy + 30, 12.5, '#cfe4f4', 'center', 700, 'Verdana, sans-serif');

  if (g.sweeping) {
    text(c, 'SWEEP! SWEEP!', 1105, 656, 19, '#ffd166', 'center', 800, 'Verdana, sans-serif');
  } else if (g.phase === 'sliding' && g.turnTeam === 0) {
    text(c, 'hold mouse / space to sweep', 1105, 656, 12.5, '#7fa6c6', 'center', 400, 'Verdana, sans-serif');
  }
}

function line2(c, x1, y1, x2, y2) {
  c.strokeStyle = 'rgba(212,175,55,0.4)';
  c.lineWidth = 1.5;
  line(c, x1, y1, x2, y2);
}

function panel2(c, x, y, w, h) {
  c.fillStyle = 'rgba(255,255,255,0.05)';
  roundRect(c, x, y, w, h, 10);
  c.fill();
  c.strokeStyle = 'rgba(159,195,224,0.25)';
  c.lineWidth = 1;
  roundRect(c, x, y, w, h, 10);
  c.stroke();
}

export function drawSheet(c) {
  if (!iceCanvas) buildIce();
  c.drawImage(iceCanvas, 0, 0);
}

export function drawAim(c, preview, aimAngle, curl) {
  // Dotted predicted path.
  c.save();
  preview.pts.forEach((p, i) => {
    c.fillStyle = `rgba(20,60,100,${0.55 - i * 0.03})`;
    c.beginPath(); c.arc(p.x, p.y, 4.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.beginPath(); c.arc(p.x, p.y, 2.2, 0, Math.PI * 2); c.fill();
  });
  // Resting-spot ring, or impact marker on the stone it would hit.
  const target = preview.hit ? preview.hit : preview.rest;
  c.strokeStyle = preview.hit ? '#c62f3b' : 'rgba(20,80,50,0.85)';
  c.lineWidth = 3;
  c.beginPath(); c.arc(target.x, target.y, SHEET.stoneR + 4, 0, Math.PI * 2); c.stroke();
  if (preview.hit) {
    c.strokeStyle = 'rgba(198,47,59,0.8)';
    line(c, target.x - 8, target.y - 8, target.x + 8, target.y + 8);
    line(c, target.x + 8, target.y - 8, target.x - 8, target.y + 8);
  }
  c.restore();
}

export function drawBanner(c, title, sub, color = '#f3d27a') {
  c.save();
  c.fillStyle = 'rgba(6,18,34,0.72)';
  roundRect(c, 412, 268, 456, sub ? 128 : 92, 18);
  c.fill();
  c.strokeStyle = 'rgba(212,175,55,0.7)';
  c.lineWidth = 2;
  roundRect(c, 412, 268, 456, sub ? 128 : 92, 18);
  c.stroke();
  text(c, title, 640, sub ? 312 : 314, 34, color, 'center', 800);
  if (sub) text(c, sub, 640, 356, 16, '#eaf3fb', 'center', 400, 'Verdana, sans-serif');
  c.restore();
}

export function drawTitle(c, g, t) {
  c.save();
  c.fillStyle = 'rgba(5,15,29,0.66)';
  c.fillRect(0, 0, W, H);
  panel(c, 340, 96, 600, 500);
  text(c, 'BUTTON & BROOM', 640, 168, 52, '#f3d27a', 'center', 800);
  text(c, 'C U R L I N G   C L U B', 640, 212, 17, '#9fc3e0', 'center', 700, 'Verdana, sans-serif');
  drawStone(c, { team: 0, x: 520, y: 262, spin: 0.4 }, {});
  drawStone(c, { team: 1, x: 640, y: 262, spin: -0.4 }, {});
  drawStone(c, { team: 0, x: 760, y: 262, spin: 0.2 }, {});
  const lines = [
    'Four ends against the Harbour rink. Eight stones each end,',
    'hammer throws last. Closest stone to the button scores —',
    'every stone nearer than theirs counts.',
  ];
  lines.forEach((s, i) => text(c, s, 640, 322 + i * 26, 16, '#eaf3fb', 'center', 400, 'Verdana, sans-serif'));
  // Difficulty picker.
  const names = ['ROOKIE', 'CLUB', 'CHAMPION'];
  names.forEach((n, i) => {
    const x = 470 + i * 170;
    const sel = g.difficulty === i;
    c.fillStyle = sel ? 'rgba(212,175,55,0.9)' : 'rgba(255,255,255,0.08)';
    roundRect(c, x - 72, 420, 144, 44, 10); c.fill();
    text(c, n, x, 443, 16, sel ? '#14263c' : '#cfe4f4', 'center', 800, 'Verdana, sans-serif');
  });
  const pulse = 0.72 + Math.sin(t * 3.2) * 0.28;
  c.globalAlpha = pulse;
  text(c, 'CLICK OR PRESS ENTER TO PLAY', 640, 516, 19, '#ffffff', 'center', 800, 'Verdana, sans-serif');
  c.globalAlpha = 1;
  text(c, 'mouse aim · hold & release to throw · A/D curl · hold to sweep', 640, 552, 13, '#7fa6c6', 'center', 400, 'Verdana, sans-serif');
  c.restore();
}

export function drawGameOver(c, g) {
  const won = g.totals[0] > g.totals[1];
  c.save();
  c.fillStyle = 'rgba(5,15,29,0.62)';
  c.fillRect(0, 0, W, H);
  panel(c, 370, 170, 540, 360);
  text(c, won ? 'CRIMSON TAKES THE BONSPIEL' : 'HARBOUR TAKES THE BONSPIEL',
    640, 248, 30, won ? '#ff8b99' : '#3ec6d3', 'center', 800);
  text(c, `${g.totals[0]} — ${g.totals[1]}`, 640, 322, 64, '#ffffff', 'center', 800, 'Verdana, sans-serif');
  text(c, won ? 'The button was yours all afternoon.' : 'Their skip read the ice a touch better.',
    640, 386, 16, '#eaf3fb', 'center', 400, 'Verdana, sans-serif');
  drawHammer(c, 640, 428, 1.3);
  text(c, 'CLICK OR PRESS R FOR A REMATCH', 640, 482, 17, '#f3d27a', 'center', 800, 'Verdana, sans-serif');
  c.restore();
}

export { distToButton, inHouse };
