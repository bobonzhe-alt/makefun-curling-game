// Button & Broom — sheet geometry and stone physics.
// The sheet is drawn top-down: hack at the bottom, house at the top.
// All units are canvas pixels and seconds. Friction is a constant
// deceleration (pebbled ice); curl is a sideways acceleration that
// grows as the stone slows, the way a real stone bites late.
// Sweeping warms the ice: less friction, straighter line.

export const SHEET = {
  left: 352, right: 928, top: 34, bottom: 692, // ice slab
  playLeft: 376, playRight: 904,              // side lines (stone centre)
  centreX: 640,
  hackY: 648,
  hogY: 452,                                  // hog line
  teeY: 196,                                  // house centre line
  backY: 76,                                  // back line
  houseR: 122,                                // 12-foot ring
  stoneR: 17,
};

export const FRICTION = 92;        // px/s^2 on unswept ice
export const SWEPT_FACTOR = 0.52;  // friction multiplier while sweeping
export const CURL_ACCEL = 17;      // max sideways px/s^2 at full turn
export const RESTITUTION = 0.94;   // granite is lively, not bouncy

export function makeStone(team, x, y) {
  return {
    team, x, y, vx: 0, vy: 0,
    curl: 0,          // -1..1 chosen turn, sign = direction of bend
    spin: 0,          // visual handle rotation
    moving: false,
    live: true,       // still in play
    touched: false,   // has hit another stone (hog-line rule)
    crossedHog: false,
    trail: [],        // recent positions for the glossy track
  };
}

export function speedOf(s) { return Math.hypot(s.vx, s.vy); }

// Advance every moving stone by dt. `sweeping` applies to the thrown
// stone only. Returns collision events [{x, y, strength}] for sound/fx.
export function stepStones(stones, dt, sweeping, thrown) {
  const events = [];
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const s of stones) {
      if (!s.live || !s.moving) continue;
      const sp = speedOf(s);
      if (sp < 2.5) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
      const swept = sweeping && s === thrown;
      const fric = FRICTION * (swept ? SWEPT_FACTOR : 1);
      // Curl: perpendicular acceleration, stronger as speed drops.
      const curlK = CURL_ACCEL * s.curl * Math.min(1, 190 / (sp + 60)) * (swept ? 0.45 : 1);
      const px = -s.vy / sp, py = s.vx / sp; // left-hand perpendicular
      s.vx += px * curlK * h;
      s.vy += py * curlK * h;
      const dec = Math.min(sp, fric * h);
      s.vx -= (s.vx / sp) * dec;
      s.vy -= (s.vy / sp) * dec;
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.spin += s.curl * h * 0.9;
      if (s.y < SHEET.hogY) s.crossedHog = true;
    }
    // Equal-mass elastic collisions with a whisper of energy loss.
    for (let i = 0; i < stones.length; i++) {
      const a = stones[i];
      if (!a.live) continue;
      for (let j = i + 1; j < stones.length; j++) {
        const b = stones[j];
        if (!b.live) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        const min = SHEET.stoneR * 2;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const nx = dx / d, ny = dy / d;
        const overlap = (min - d) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
        const rel = rvx * nx + rvy * ny;
        if (rel >= 0) continue;
        const impulse = -(1 + RESTITUTION) * rel / 2;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        a.moving = speedOf(a) > 2.5;
        b.moving = speedOf(b) > 2.5;
        a.touched = b.touched = true;
        // A struck stone keeps a little of the striker's turn.
        b.curl = a.curl * 0.35;
        a.curl *= 0.55;
        events.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength: Math.abs(rel) });
      }
    }
  }
  // Out of play: sides, through the back, or short of the hog line
  // without touching anything (the hog-line rule).
  for (const s of stones) {
    if (!s.live) continue;
    if (s.x < SHEET.playLeft - 6 || s.x > SHEET.playRight + 6 || s.y < SHEET.backY - SHEET.stoneR) {
      s.live = false; s.moving = false;
    }
  }
  return events;
}

export function applyHogRule(thrown) {
  if (thrown && thrown.live && !thrown.crossedHog && !thrown.touched && thrown.y > SHEET.hogY) {
    thrown.live = false;
    return true;
  }
  return false;
}

export function anyMoving(stones) {
  return stones.some((s) => s.live && s.moving);
}

export function distToButton(s) {
  return Math.hypot(s.x - SHEET.centreX, s.y - SHEET.teeY);
}

export function inHouse(s) {
  return s.live && distToButton(s) <= SHEET.houseR + SHEET.stoneR;
}

// Score an end: the team with the closest stone counts every stone
// closer than the opponent's best. Returns {team, points} or a blank.
export function scoreEnd(stones) {
  const house = stones.filter(inHouse)
    .map((s) => ({ team: s.team, d: distToButton(s) }))
    .sort((a, b) => a.d - b.d);
  if (!house.length) return { team: -1, points: 0 };
  const winner = house[0].team;
  let points = 0;
  for (const h of house) {
    if (h.team !== winner) break;
    points++;
  }
  return { team: winner, points };
}

export function shotStone(stones) {
  let best = null;
  for (const s of stones) {
    if (!inHouse(s)) continue;
    if (!best || distToButton(s) < distToButton(best)) best = s;
  }
  return best;
}

// Speed needed to stop after travelling `dist` on unswept ice.
export function drawSpeed(dist) {
  return Math.sqrt(2 * FRICTION * Math.max(0, dist));
}

// Simulate a throw for the aiming preview: dotted path + resting spot.
export function previewPath(x, y, vx, vy, curl, stones) {
  const ghost = makeStone(-1, x, y);
  ghost.vx = vx; ghost.vy = vy; ghost.curl = curl; ghost.moving = true;
  const pts = [];
  const dt = 1 / 60;
  for (let t = 0; t < 9 && ghost.moving; t += dt) {
    stepStones([ghost], dt, false, ghost);
    if (pts.length === 0 || Math.hypot(ghost.x - pts[pts.length - 1].x, ghost.y - pts[pts.length - 1].y) > 26) {
      pts.push({ x: ghost.x, y: ghost.y });
    }
    for (const s of stones) {
      if (s.live && Math.hypot(s.x - ghost.x, s.y - ghost.y) < SHEET.stoneR * 2) {
        return { pts, hit: s, rest: { x: ghost.x, y: ghost.y } };
      }
    }
    if (ghost.x < SHEET.playLeft || ghost.x > SHEET.playRight || ghost.y < SHEET.backY) break;
  }
  return { pts, hit: null, rest: { x: ghost.x, y: ghost.y } };
}
