// Button & Broom — Curling Club.
// A complete curling match against the Harbour rink's skip:
// 4 ends, 8 stones per team per end, hammer throws last and passes
// to the team that did not score (a blank end keeps it). Aim with
// the mouse, set the turn with A/D, hold to charge weight, release
// to deliver, then sweep to carry the stone farther and straighter.
// Original code, art and synthesized sound; no assets, no network.

import {
  SHEET, makeStone, stepStones, anyMoving, applyHogRule,
  scoreEnd, shotStone, drawSpeed, previewPath, distToButton, inHouse,
} from './physics.js';
import {
  W, H, TEAMS, drawSheet, drawStone, drawSweeper, drawTrail,
  drawHud, drawAim, drawBanner, drawTitle, drawGameOver,
} from './render.js';
import { initAudio, setRumble, clack, swish, chime, release, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = W;
canvas.height = H;

const DIFFICULTY = [
  { name: 'Rookie', aimErr: 0.030, weightErr: 0.075 },
  { name: 'Club', aimErr: 0.016, weightErr: 0.040 },
  { name: 'Champion', aimErr: 0.007, weightErr: 0.018 },
];
const STONES_PER_END = 8;

const g = {
  phase: 'title', // title | aim | charging | sliding | aiAim | endScore | gameover
  difficulty: 1,
  end: 1,
  endsTotal: 4,
  hammer: 1, // Harbour starts with hammer; you throw first
  scores: [], // per end [crimson, harbour]
  totals: [0, 0],
  stones: [],
  thrownCount: [0, 0],
  turnTeam: 0,
  aimAngle: -Math.PI / 2,
  curl: 0, // -1, -0.5, 0, 0.5, 1
  power: null,
  chargeDir: 1,
  thrown: null,
  sweeping: false,
  sweepHeld: false,
  message: '',
  subMessage: '',
  banner: null,
  bannerUntil: 0,
  aiTimer: 0,
  aiPlan: null,
  paused: false,
  time: 0,
  particles: [],
  shake: 0,
};

const mouse = { x: 640, y: 200, down: false, lastX: 640, wiggle: 0 };
const keys = new Set();
let seed = 20261229;
function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
function gauss() { return (rnd() + rnd() + rnd() - 1.5) / 1.5; }

function say(msg, sub = '') {
  g.message = msg;
  g.subMessage = sub;
  statusEl.textContent = msg + (sub ? ' ' + sub : '');
}

function stonesLeft() {
  return [STONES_PER_END - g.thrownCount[0], STONES_PER_END - g.thrownCount[1]];
}

function counting() { return scoreEnd(g.stones); }

function startMatch() {
  g.end = 1;
  g.scores = [];
  g.totals = [0, 0];
  g.hammer = 1;
  startEnd();
}

function startEnd() {
  g.stones = [];
  g.thrownCount = [0, 0];
  g.thrown = null;
  g.power = null;
  g.curl = 0;
  // Non-hammer throws first.
  g.turnTeam = 1 - g.hammer;
  g.banner = { title: `END ${g.end}`, sub: `${TEAMS[g.hammer].name} holds the hammer` };
  g.bannerUntil = g.time + 2.2;
  beginTurn();
}

function beginTurn() {
  g.thrown = null;
  g.power = null;
  g.sweeping = false;
  const left = stonesLeft();
  if (left[0] === 0 && left[1] === 0) { finishEnd(); return; }
  if (g.turnTeam === 0) {
    g.phase = 'aim';
    g.aimAngle = -Math.PI / 2;
    say('Your stone — aim for the button', 'hold mouse or space to charge weight');
  } else {
    g.phase = 'aiAim';
    g.aiTimer = 1.15;
    g.aiPlan = planAiShot();
    say('Harbour skip is reading the ice…', '');
  }
}

function hackStone(team) {
  return makeStone(team, SHEET.centreX, SHEET.hackY - 14);
}

// Power 0..1 maps to delivery speed. Draw weight to the button sits
// near 40% so the meter's named zones mean what they say.
function powerToSpeed(p) { return 175 + p * 415; }
function speedToPower(v) { return Math.max(0, Math.min(1, (v - 175) / 415)); }

function deliver(team, angle, power, curl) {
  const s = hackStone(team);
  const v = powerToSpeed(power);
  s.vx = Math.cos(angle) * v;
  s.vy = Math.sin(angle) * v;
  s.curl = curl;
  s.moving = true;
  s.trail = [{ x: s.x, y: s.y }];
  g.stones.push(s);
  g.thrown = s;
  g.thrownCount[team]++;
  g.phase = 'sliding';
  g.power = null;
  release();
  say(team === 0 ? 'Away she goes…' : 'Harbour delivers…',
    team === 0 ? 'hold mouse or space to sweep it home' : '');
}

// ---- Harbour skip AI -------------------------------------------------
// Reads the house like a skip: take out the shot stone when behind,
// guard when counting, draw to the button (or freeze) otherwise.
// Error shrinks with difficulty; sweeping helps its draws too.
function planAiShot() {
  const diff = DIFFICULTY[g.difficulty];
  const mine = g.stones.filter((s) => s.live && s.team === 1);
  const theirs = g.stones.filter((s) => s.live && s.team === 0);
  const shot = shotStone(g.stones);
  const count = counting();
  const left = stonesLeft()[1];
  const hx = SHEET.centreX, hy = SHEET.hackY - 14;
  let targetX = hx, targetY = SHEET.teeY, kind = 'draw';

  if (shot && shot.team === 0 && inHouse(shot) && (left <= 3 || count.points >= 2 || rnd() < 0.55)) {
    kind = 'takeout';
    targetX = shot.x; targetY = shot.y;
  } else if (count.team === 1 && count.points >= 1 && left > 1 && rnd() < 0.6) {
    kind = 'guard';
    targetX = hx + (rnd() - 0.5) * 70;
    targetY = SHEET.teeY - SHEET.houseR - 78 - rnd() * 40;
    // Guard in front of the house = below it on our sheet (larger y).
    targetY = SHEET.teeY + SHEET.houseR + 66 + rnd() * 46;
  } else {
    kind = 'draw';
    // Freeze onto their shot stone if it sits in the house, else button.
    if (shot && shot.team === 0 && rnd() < 0.45) {
      targetX = shot.x + (rnd() - 0.5) * 16;
      targetY = shot.y + SHEET.stoneR * 1.7;
    } else {
      targetX = hx + (rnd() - 0.5) * 56;
      targetY = SHEET.teeY + (rnd() - 0.5) * 44;
    }
    // Avoid drawing straight into our own guard.
    for (const s of mine) {
      if (Math.abs(s.x - targetX) < 40 && s.y > targetY && s.y < SHEET.hogY + 160) {
        targetX += targetX < hx ? -64 : 64;
      }
    }
  }

  const dist = Math.hypot(targetX - hx, targetY - hy);
  let speed;
  if (kind === 'takeout') speed = drawSpeed(dist) * 1.42 + 60;
  else if (kind === 'guard') speed = drawSpeed(dist) * 0.995;
  else speed = drawSpeed(dist) * 1.005;

  // Choose a turn that bends back toward the target line, and aim off
  // to allow for the curl (the skip knows this ice).
  const curl = targetX >= hx ? -0.55 : 0.55;
  const curlDrift = -curl * 34; // px the stone bends over a full draw
  const aimX = targetX - curlDrift;
  let angle = Math.atan2(targetY - hy, aimX - hx);
  angle += gauss() * diff.aimErr;
  speed *= 1 + gauss() * diff.weightErr;
  return { angle, power: speedToPower(speed), curl, kind };
}

// ---- end / match flow ------------------------------------------------
function finishEnd() {
  const result = scoreEnd(g.stones);
  const row = [0, 0];
  if (result.team >= 0) row[result.team] = result.points;
  g.scores[g.end - 1] = row;
  g.totals[0] += row[0];
  g.totals[1] += row[1];
  g.phase = 'endScore';
  g.aiTimer = 3.4;
  if (result.team === -1) {
    g.banner = { title: 'BLANK END', sub: `${TEAMS[g.hammer].name} keeps the hammer` };
    say('Blank end — nobody counts', '');
    chime(false);
  } else {
    g.banner = {
      title: `${TEAMS[result.team].name} SCORES ${result.points}`,
      sub: `Crimson ${g.totals[0]} — ${g.totals[1]} Harbour`,
    };
    say(`${TEAMS[result.team].name} takes ${result.points}`, '');
    chime(result.team === 0);
    // Hammer passes to the team that did not score.
    g.hammer = 1 - result.team;
  }
  g.bannerUntil = g.time + 3.2;
}

function nextEndOrFinish() {
  const tied = g.totals[0] === g.totals[1];
  if (g.end >= g.endsTotal && !tied) {
    g.phase = 'gameover';
    say(g.totals[0] > g.totals[1] ? 'Crimson wins the bonspiel!' : 'Harbour wins the bonspiel', 'press R for a rematch');
    return;
  }
  g.end++;
  if (g.end > g.endsTotal) { // extra end to break the tie
    g.endsTotal = g.end;
    g.banner = { title: 'EXTRA END', sub: 'tied match — winner takes it' };
    g.bannerUntil = g.time + 2.4;
  }
  startEnd();
}

// ---- input -----------------------------------------------------------
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (W / r.width),
    y: (e.clientY - r.top) * (H / r.height),
  };
}

canvas.addEventListener('pointermove', (e) => {
  const p = toGame(e);
  mouse.wiggle = Math.min(1, mouse.wiggle + Math.abs(p.x - mouse.lastX) / 90);
  mouse.lastX = p.x;
  mouse.x = p.x; mouse.y = p.y;
});

canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  const p = toGame(e);
  mouse.x = p.x; mouse.y = p.y; mouse.down = true;
  if (g.phase === 'title') {
    // Difficulty buttons.
    for (let i = 0; i < 3; i++) {
      const x = 470 + i * 170;
      if (Math.abs(p.x - x) < 72 && p.y > 420 && p.y < 464) { g.difficulty = i; return; }
    }
    startMatch();
    return;
  }
  if (g.phase === 'gameover') { startMatch(); return; }
  if (g.phase === 'aim' && g.turnTeam === 0) startCharge();
});

window.addEventListener('pointerup', () => {
  mouse.down = false;
  if (g.phase === 'charging' && g.turnTeam === 0) {
    deliver(0, g.aimAngle, g.power ?? 0.4, g.curl);
  }
});

window.addEventListener('keydown', (e) => {
  initAudio();
  const k = e.key.toLowerCase();
  if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
  if (keys.has(k)) return;
  keys.add(k);
  if (g.phase === 'title') {
    if (k === 'arrowleft') g.difficulty = Math.max(0, g.difficulty - 1);
    if (k === 'arrowright') g.difficulty = Math.min(2, g.difficulty + 1);
    if (k === 'enter' || k === ' ') startMatch();
    return;
  }
  if (k === 'r') { startMatch(); return; }
  if (k === 'm') { say(toggleMute() ? 'Sound off' : 'Sound on', ''); return; }
  if (k === 'p') { g.paused = !g.paused; say(g.paused ? 'Paused' : 'Back on the ice', ''); return; }
  if (g.turnTeam !== 0) return;
  if (k === 'a' || k === 'q') g.curl = Math.max(-1, g.curl - 0.5);
  if (k === 'd' || k === 'e') g.curl = Math.min(1, g.curl + 0.5);
  if (k === ' ' && g.phase === 'aim') startCharge();
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === ' ' && g.phase === 'charging' && g.turnTeam === 0) {
    deliver(0, g.aimAngle, g.power ?? 0.4, g.curl);
  }
});

function startCharge() {
  g.phase = 'charging';
  g.power = 0.08;
  g.chargeDir = 1;
  say('Charging weight… release to deliver', 'guard · draw · hit & roll · takeout');
}

// ---- update ----------------------------------------------------------
function update(dt) {
  g.time += dt;
  mouse.wiggle = Math.max(0, mouse.wiggle - dt * 2.4);
  if (g.paused) return;

  if (g.phase === 'aim' || g.phase === 'charging') {
    // Aim from the hack toward the mouse, clamped up-sheet.
    const hx = SHEET.centreX, hy = SHEET.hackY - 14;
    let a = Math.atan2(mouse.y - hy, mouse.x - hx);
    a = Math.max(-Math.PI / 2 - 0.34, Math.min(-Math.PI / 2 + 0.34, a));
    if (keys.has('arrowleft')) a -= 0.35 * dt;
    if (keys.has('arrowright')) a += 0.35 * dt;
    g.aimAngle = a;
    if (g.phase === 'charging') {
      g.power += g.chargeDir * dt * 0.85;
      if (g.power >= 1) { g.power = 1; g.chargeDir = -1; }
      if (g.power <= 0.05) { g.power = 0.05; g.chargeDir = 1; }
    }
  }

  if (g.phase === 'aiAim') {
    g.aiTimer -= dt;
    if (g.aiTimer <= 0 && g.aiPlan) {
      const plan = g.aiPlan;
      g.curl = plan.curl;
      deliver(1, plan.angle, plan.power, plan.curl);
      say(plan.kind === 'takeout' ? 'Harbour throws the takeout!' :
          plan.kind === 'guard' ? 'Harbour puts up a guard' : 'Harbour draws toward the button', '');
    }
  }

  if (g.phase === 'sliding') {
    const wantSweep = mouse.down || keys.has(' ') || mouse.wiggle > 0.55;
    const aiSweeps = g.turnTeam === 1 && g.thrown && g.thrown.moving &&
      Math.hypot(g.thrown.vx, g.thrown.vy) < 240 && rnd() < 0.85;
    g.sweeping = !!(g.thrown && g.thrown.moving && (g.turnTeam === 0 ? wantSweep : aiSweeps));
    if (g.sweeping && rnd() < dt * 7) swish();

    const events = stepStones(g.stones, dt, g.sweeping, g.thrown);
    for (const ev of events) {
      clack(ev.strength);
      g.shake = Math.min(5, ev.strength / 55);
      for (let i = 0; i < 10; i++) {
        g.particles.push({
          x: ev.x, y: ev.y,
          vx: (rnd() - 0.5) * 130, vy: (rnd() - 0.5) * 130,
          life: 0.45, max: 0.45,
        });
      }
    }
    if (g.thrown) {
      g.thrown.trail.push({ x: g.thrown.x, y: g.thrown.y });
      if (g.thrown.trail.length > 90) g.thrown.trail.shift();
      setRumble(Math.hypot(g.thrown.vx, g.thrown.vy));
    }
    if (!anyMoving(g.stones)) {
      setRumble(0);
      g.sweeping = false;
      const hogged = applyHogRule(g.thrown);
      if (hogged) say('Hogged! Short of the hog line — stone removed', '');
      g.turnTeam = 1 - g.turnTeam;
      beginTurn();
    }
  } else {
    setRumble(0);
  }

  if (g.phase === 'endScore') {
    g.aiTimer -= dt;
    if (g.aiTimer <= 0) nextEndOrFinish();
  }

  for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  g.particles = g.particles.filter((p) => p.life > 0);
  g.shake = Math.max(0, g.shake - dt * 14);
}

// ---- draw ------------------------------------------------------------
function sweeperPositions() {
  // Two sweepers ride ahead of the thrown stone; at rest they wait
  // by the hog line. The thrower crouches at the hack while aiming.
  const s = g.thrown;
  if (s && s.moving) {
    const sp = Math.hypot(s.vx, s.vy) || 1;
    const fx = s.vx / sp, fy = s.vy / sp;
    const px = -fy, py = fx;
    const lead = g.sweeping ? 46 : 58;
    return [
      { x: s.x + fx * lead + px * 30, y: s.y + fy * lead + py * 30, angle: Math.atan2(fy, fx) + Math.PI / 2 },
      { x: s.x + fx * (lead + 16) - px * 30, y: s.y + fy * (lead + 16) - py * 30, angle: Math.atan2(fy, fx) + Math.PI / 2 },
    ];
  }
  return [
    { x: SHEET.centreX - 120, y: SHEET.hogY + 34, angle: 0.25 },
    { x: SHEET.centreX + 120, y: SHEET.hogY + 34, angle: -0.25 },
  ];
}

function draw() {
  ctx.save();
  if (g.shake > 0.2) ctx.translate((rnd() - 0.5) * g.shake, (rnd() - 0.5) * g.shake);
  drawSheet(ctx);

  // Brush trail under the stones.
  if (g.thrown && g.thrown.trail.length > 1) drawTrail(ctx, g.thrown.trail, g.sweeping);

  // Aiming preview.
  if ((g.phase === 'aim' || g.phase === 'charging') && g.turnTeam === 0) {
    const hx = SHEET.centreX, hy = SHEET.hackY - 14;
    const power = g.phase === 'charging' ? g.power : 0.42;
    const v = powerToSpeed(power);
    const preview = previewPath(hx, hy, Math.cos(g.aimAngle) * v, Math.sin(g.aimAngle) * v, g.curl, g.stones);
    drawAim(ctx, preview, g.aimAngle, g.curl);
    drawStone(ctx, { team: 0, x: hx, y: hy, spin: g.curl * 0.7 }, { handleAngle: g.curl * 0.7 });
  }
  if (g.phase === 'aiAim') {
    drawStone(ctx, { team: 1, x: SHEET.centreX, y: SHEET.hackY - 14, spin: 0 }, {});
  }

  const shot = shotStone(g.stones);
  const sorted = [...g.stones].filter((s) => s.live).sort((a, b) => a.y - b.y);
  for (const s of sorted) drawStone(ctx, s, { shot: s === shot && g.phase !== 'sliding' });

  // Sweepers + thrower.
  if (g.phase !== 'title') {
    const team = g.phase === 'sliding' || g.phase === 'aiAim' ? g.turnTeam : 0;
    for (const pos of sweeperPositions()) {
      drawSweeper(ctx, pos.x, pos.y, pos.angle, team, g.time, g.sweeping);
    }
  }

  // Ice spray particles.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  const left = stonesLeft();
  drawHud(ctx, {
    end: g.end, endsTotal: g.endsTotal, hammer: g.hammer,
    scores: g.scores, totals: g.totals, stonesLeft: left,
    counting: counting(), message: g.message, subMessage: g.subMessage,
    turnTeam: g.turnTeam,
    stoneNumber: Math.min(8, g.thrownCount[g.turnTeam] + (g.phase === 'sliding' ? 0 : 1)),
    difficultyName: DIFFICULTY[g.difficulty].name,
    power: g.phase === 'charging' ? g.power : (g.phase === 'aim' && g.turnTeam === 0 ? 0.42 : null),
    curl: g.curl, sweeping: g.sweeping, phase: g.phase,
  });

  if (g.banner && g.time < g.bannerUntil && g.phase !== 'title') {
    drawBanner(ctx, g.banner.title, g.banner.sub);
  }
  if (g.phase === 'title') drawTitle(ctx, g, g.time);
  if (g.phase === 'gameover') drawGameOver(ctx, g);
  if (g.paused) drawBanner(ctx, 'PAUSED', 'press P to resume');
}

// ---- screenshot staging (?shot=cover|aim|sweep|house) ---------------
// Deterministic tableaus of the real game for the entry screenshots:
// same renderer, same HUD, stones placed mid-end.
function stageShot(name) {
  g.phase = 'aim';
  g.end = 3;
  g.hammer = 0;
  g.scores = [[2, 0], [0, 1]];
  g.totals = [2, 1];
  g.difficulty = 1;
  const put = (team, x, y, spin = 0) => {
    const s = makeStone(team, x, y);
    s.spin = spin;
    s.touched = true; s.crossedHog = true;
    g.stones.push(s);
    return s;
  };
  if (name === 'cover') {
    g.phase = 'title';
    put(0, 622, 182, 0.4); put(1, 676, 214, -0.5); put(0, 596, 238, 0.9);
    put(1, 640, 356, 0.2); put(0, 704, 150, -0.8); put(1, 566, 168, 0.6);
    g.thrownCount = [3, 3];
    say('Your stone — aim for the button', '');
  } else if (name === 'aim') {
    put(1, 634, 190, -0.4); put(0, 688, 226, 0.7); put(1, 592, 150, 0.3);
    put(1, 640, 372, 0.1); put(0, 556, 262, -0.9);
    g.thrownCount = [4, 5];
    g.turnTeam = 0;
    g.curl = 0.5;
    g.aimAngle = -Math.PI / 2 + 0.045;
    mouse.x = 668; mouse.y = 210;
    say('Your stone — aim for the button', 'hold mouse or space to charge weight');
  } else if (name === 'sweep') {
    put(0, 618, 176, 0.5); put(1, 682, 206, -0.6); put(1, 600, 238, 0.8);
    put(0, 716, 158, -0.3); put(1, 640, 352, 0.2);
    g.thrownCount = [5, 5];
    g.turnTeam = 0;
    g.phase = 'sliding';
    g.sweeping = true;
    const s = put(0, 652, 428, 0.35);
    s.vx = 14; s.vy = -238; s.moving = true; s.curl = 0.5;
    s.trail = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      s.trail.push({ x: 640 + Math.sin(t * 2.1) * 9 + t * 12, y: 634 - t * 206 });
    }
    g.thrown = s;
    say('Away she goes…', 'hold mouse or space to sweep it home');
  } else if (name === 'house') {
    put(0, 638, 192, 0.4); put(0, 664, 216, -0.7); put(0, 612, 224, 0.9);
    put(1, 694, 178, -0.4); put(1, 584, 196, 0.6); put(1, 648, 262, 0.1);
    put(0, 640, 368, -0.2); put(1, 726, 246, 0.8);
    g.thrownCount = [8, 8];
    g.phase = 'endScore';
    g.banner = { title: 'CRIMSON SCORES 3', sub: 'Crimson 5 — 1 Harbour' };
    g.bannerUntil = 1e9;
    g.totals = [5, 1];
    g.scores = [[2, 0], [0, 1], [3, 0]];
    say('Crimson takes 3', '');
  }
  g.time = 10;
  draw();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  stageShot(shot);
} else {
  say('Welcome to the club', '');
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
