// becak.js — kendali dan fisika becak.
//
// Becak dikayuh (akselerasi bertahap, bukan gerak instan), punya inersia
// dan selip saat hujan gerimis. Bel membunyikan "tring-tring" dan
// mengusir kerumunan di depan. Kondisi becak = lives: 3 benturan keras
// dan becak mogok.

export const BECAK_RADIUS = 26;
export const BECAK_MAX_SPEED = 285;
export const BECAK_ACCEL = 620;
export const BECAK_FRICTION = 2.6;
export const BELL_COOLDOWN = 1.4;
export const BELL_RADIUS = 130;
export const HIT_INVULNERABLE = 1.6;

export function createBecak(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    pedalling: false,
    pedalPhase: 0,
    bellCooldown: 0,
    invulnerable: 0,
    splashCooldown: 0,
    speed: 0,
  };
}

/** Satu langkah fisika: kayuh, gesek, selip hujan, dan batas arena. */
export function updateBecak(becak, move, dt, bounds, rainy) {
  const accel = rainy ? BECAK_ACCEL * 0.72 : BECAK_ACCEL;
  const friction = rainy ? BECAK_FRICTION * 0.45 : BECAK_FRICTION;
  const maxSpeed = rainy ? BECAK_MAX_SPEED * 0.92 : BECAK_MAX_SPEED;

  becak.pedalling = move.x !== 0 || move.y !== 0;
  if (becak.pedalling) {
    becak.vx += move.x * accel * dt;
    becak.vy += move.y * accel * dt;
    becak.pedalPhase += dt * 11;
  }
  const damp = Math.exp(-friction * dt);
  becak.vx *= damp;
  becak.vy *= damp;
  const speed = Math.hypot(becak.vx, becak.vy);
  if (speed > maxSpeed) {
    becak.vx = (becak.vx / speed) * maxSpeed;
    becak.vy = (becak.vy / speed) * maxSpeed;
  }
  becak.x += becak.vx * dt;
  becak.y += becak.vy * dt;

  // Tetap di dalam pasar; dinding memantulkan pelan.
  if (becak.x < bounds.left + BECAK_RADIUS) {
    becak.x = bounds.left + BECAK_RADIUS;
    becak.vx = Math.abs(becak.vx) * 0.3;
  }
  if (becak.x > bounds.right - BECAK_RADIUS) {
    becak.x = bounds.right - BECAK_RADIUS;
    becak.vx = -Math.abs(becak.vx) * 0.3;
  }
  if (becak.y < bounds.top + BECAK_RADIUS) {
    becak.y = bounds.top + BECAK_RADIUS;
    becak.vy = Math.abs(becak.vy) * 0.3;
  }
  if (becak.y > bounds.bottom - BECAK_RADIUS) {
    becak.y = bounds.bottom - BECAK_RADIUS;
    becak.vy = -Math.abs(becak.vy) * 0.3;
  }

  becak.speed = Math.hypot(becak.vx, becak.vy);
  if (becak.speed > 12) {
    becak.angle = Math.atan2(becak.vy, becak.vx);
  }
  if (becak.bellCooldown > 0) becak.bellCooldown -= dt;
  if (becak.invulnerable > 0) becak.invulnerable -= dt;
  if (becak.splashCooldown > 0) becak.splashCooldown -= dt;
}

/** Coba bunyikan bel; mengembalikan true bila bel berbunyi. */
export function ringBell(becak) {
  if (becak.bellCooldown > 0) return false;
  becak.bellCooldown = BELL_COOLDOWN;
  return true;
}

/** Dorong becak menjauh dari titik tabrakan (pentalan). */
export function knockback(becak, fromX, fromY, power) {
  const dx = becak.x - fromX;
  const dy = becak.y - fromY;
  const len = Math.hypot(dx, dy) || 1;
  becak.vx += (dx / len) * power;
  becak.vy += (dy / len) * power;
}
