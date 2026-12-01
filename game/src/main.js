// main.js — loop dan state Becak Malam.
//
// Layar: title → playing → gameover. Tiap malam (wave) berdurasi 80
// detik dengan target setoran; penumpang datang silih berganti,
// patience mereka terkuras, dan antar beruntun membangun rantai
// pengali ongkos. Tiga benturan keras merusak becak.

import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { makeRng, seedFrom } from './random.js';
import { BECAK_RADIUS, BELL_RADIUS, createBecak, knockback, ringBell, updateBecak } from './becak.js';
import { buildMarket, collidesWithStall, scatterCrowd, updateMarket, PLAY_BOTTOM, PLAY_LEFT, PLAY_RIGHT, PLAY_TOP } from './market.js';
import { canDeliver, canPickup, createPassenger, drainPatience, passengerLeft } from './passengers.js';
import { CHAIN_WINDOW_SECONDS, NIGHT_SECONDS, chainMultiplier, fareTotal, setoranTarget, tipFor } from './economy.js';
import { drawScene, VIEW_H, VIEW_W } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const shotParam = params.get('shot');
const rng = makeRng(seedParam ? seedFrom(seedParam) : (Date.now() % 2147483647));

const state = {
  screen: 'title',
  paused: false,
  time: 0,
  score: 0,
  lives: 3,
  night: 1,
  nightTimeLeft: NIGHT_SECONDS,
  earnings: 0,
  target: setoranTarget(1),
  chain: 0,
  chainTimer: 0,
  bestChain: 1,
  deliveries: 0,
  becak: createBecak(VIEW_W / 2, 560),
  market: buildMarket(rng, 1),
  passengers: [],
  carrying: null,
  particles: [],
  floats: [],
  gameOverReason: '',
  spawnTimer: 1.2,
  nextPassengerId: 1,
};

function addFloat(x, y, text, color) {
  state.floats.push({ x, y, text, color, life: 1.6, maxLife: 1.6 });
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 120;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      size: 2 + Math.random() * 4,
      color,
      life: 0.6 + Math.random() * 0.4,
      maxLife: 1,
    });
  }
}

function spawnPassenger() {
  const p = createPassenger(rng, state.market.stalls, state.nextPassengerId++);
  state.passengers.push(p);
}

function startNight(night) {
  state.night = night;
  state.nightTimeLeft = NIGHT_SECONDS;
  state.earnings = 0;
  state.target = setoranTarget(night);
  state.chain = 0;
  state.chainTimer = 0;
  state.market = buildMarket(rng, night);
  // Jangan biarkan gerobak parkir di titik becak muncul.
  for (const g of state.market.gerobak) {
    if (Math.abs(g.x - VIEW_W / 2) < 150 && Math.abs(g.y - 560) < 100) {
      g.x = 150;
    }
  }
  state.passengers = [];
  state.carrying = null;
  state.becak = createBecak(VIEW_W / 2, 560);
  state.spawnTimer = 0.8;
  spawnPassenger();
  spawnPassenger();
}

function startGame() {
  state.score = 0;
  state.lives = 3;
  state.deliveries = 0;
  state.bestChain = 1;
  state.particles = [];
  state.floats = [];
  state.screen = 'playing';
  startNight(1);
  audio.unlock();
  audio.startMusic();
}

function endGame(reason) {
  state.screen = 'gameover';
  state.gameOverReason = reason;
  state.carrying = null;
  audio.stopMusic();
  if (reason === 'setoran') audio.nightClear();
}

function pickupPassenger(p) {
  p.state = 'aboard';
  state.carrying = p;
  audio.pickup();
  addFloat(state.becak.x, state.becak.y - 46, `${p.name} naik!`, '#7de3ff');
}

function deliverPassenger(p) {
  const tip = tipFor(p.patience / p.maxPatience);
  const chainNow = state.chain + 1;
  const paid = fareTotal(p.fare, tip, chainNow);
  state.chain = chainNow;
  state.chainTimer = CHAIN_WINDOW_SECONDS;
  state.bestChain = Math.max(state.bestChain, chainMultiplier(chainNow));
  state.score += paid;
  state.earnings += paid;
  state.deliveries += 1;
  p.state = 'done';
  state.carrying = null;
  audio.coin(chainNow);
  burst(p.destX, p.destY, '#ffd23b', 18);
  addFloat(p.destX, p.destY - 30, `+${paid.toLocaleString('id-ID')}`, chainNow >= 2 ? '#ff9f1c' : '#06d6a0');
  if (chainNow >= 2) {
    addFloat(p.destX, p.destY - 56, `RANTAI x${chainMultiplier(chainNow)}!`, '#ff9f1c');
  }
}

function damageBecak(fromX, fromY, why) {
  if (state.becak.invulnerable > 0) return;
  state.lives -= 1;
  state.becak.invulnerable = 1.6;
  state.chain = 0;
  state.chainTimer = 0;
  knockback(state.becak, fromX, fromY, 320);
  audio.crash();
  burst(state.becak.x, state.becak.y, '#ff4d6d', 16);
  addFloat(state.becak.x, state.becak.y - 46, why, '#ff6b6b');
  if (state.lives <= 0) endGame('becak');
}

function updatePlaying(dt) {
  const b = state.becak;
  const market = state.market;

  updateBecak(b, input.moveVector(), dt, { left: PLAY_LEFT, right: PLAY_RIGHT, top: PLAY_TOP, bottom: PLAY_BOTTOM }, market.rainy);
  updateMarket(market, dt);

  // Bel: usir kerumunan dan kucing.
  if (input.wasPressed('Space') && ringBell(b)) {
    audio.bell();
    scatterCrowd(market, b.x, b.y, BELL_RADIUS);
  }

  // Kios menghalangi jalan: dorong keluar dan geser di sepanjang dinding.
  const stall = collidesWithStall(market, b.x, b.y, BECAK_RADIUS - 4);
  if (stall) {
    const cx = Math.max(stall.x, Math.min(b.x, stall.x + stall.w));
    const cy = Math.max(stall.y, Math.min(b.y, stall.y + stall.h));
    let dx = b.x - cx;
    let dy = b.y - cy;
    let d = Math.hypot(dx, dy);
    if (d < 0.01) {
      dx = 0;
      dy = -1;
      d = 1;
    }
    const r = BECAK_RADIUS - 4;
    b.x = cx + (dx / d) * r;
    b.y = cy + (dy / d) * r;
    // Buang hanya komponen kecepatan yang menembus dinding: becak
    // tetap bisa meluncur menyusuri kios menuju pintu depannya.
    const nx = dx / d;
    const ny = dy / d;
    const into = b.vx * nx + b.vy * ny;
    if (into < 0) {
      b.vx -= nx * into;
      b.vy -= ny * into;
    }
  }

  // Gerobak: tabrakan keras.
  for (const g of market.gerobak) {
    const dx = b.x - g.x;
    const dy = b.y - g.y;
    if (Math.abs(dx) < g.w / 2 + BECAK_RADIUS - 8 && Math.abs(dy) < g.h / 2 + BECAK_RADIUS - 8) {
      damageBecak(g.x, g.y, 'Duar! Gerobak!');
      break;
    }
  }

  // Kucing: bukan pembunuh — tabrakan membuat becak oleng, penumpang
  // kaget (patience -8), dan kucingnya lari. Nyawa hanya hilang karena
  // gerobak, supaya tiap kematian punya alasan yang jelas.
  for (const cat of market.cats) {
    const dx = b.x - cat.x;
    const dy = b.y - cat.y;
    if (dx * dx + dy * dy < (BECAK_RADIUS + 10) * (BECAK_RADIUS + 10)) {
      if (!cat.lastBump || state.time - cat.lastBump > 1.5) {
        cat.lastBump = state.time;
        knockback(b, cat.x, cat.y, 140);
        b.vx *= 0.5;
        b.vy *= 0.5;
        audio.bump();
        if (state.carrying) {
          state.carrying.patience = Math.max(0, state.carrying.patience - 8);
          addFloat(b.x, b.y - 46, 'Meong! Penumpang kaget', '#ffb347');
        } else {
          addFloat(b.x, b.y - 46, 'Meong!', '#ffb347');
        }
        cat.state = 'dart';
        const a = Math.atan2(cat.y - b.y, cat.x - b.x);
        cat.dartX = Math.cos(a) * 260;
        cat.dartY = Math.sin(a) * 260;
        cat.timer = 0.7;
      }
      break;
    }
  }

  // Genangan: memperlambat dan membuat penumpang makin tidak sabar.
  let inPuddle = false;
  for (const p of market.puddles) {
    const dx = (b.x - p.x) / p.rx;
    const dy = (b.y - p.y) / p.ry;
    if (dx * dx + dy * dy < 1) {
      inPuddle = true;
      b.vx *= Math.exp(-2.4 * dt);
      b.vy *= Math.exp(-2.4 * dt);
      if (b.splashCooldown <= 0 && b.speed > 60) {
        b.splashCooldown = 0.7;
        audio.splash();
        burst(b.x, b.y + 10, '#9fd8ff', 8);
      }
    }
  }

  // Kerumunan: menabrak pejalan kaki memperlambat dan menguras patience.
  let inCrowd = false;
  for (const p of market.crowd) {
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < (BECAK_RADIUS + p.size) * (BECAK_RADIUS + p.size)) {
      inCrowd = true;
      b.vx *= Math.exp(-1.6 * dt);
      b.vy *= Math.exp(-1.6 * dt);
      const d = Math.sqrt(d2) || 1;
      p.x -= (dx / d) * 26 * dt;
      p.y -= (dy / d) * 26 * dt;
    }
  }

  // Penumpang baru terus berdatangan.
  state.spawnTimer -= dt;
  const waiting = state.passengers.filter((p) => p.state === 'waiting').length;
  if (state.spawnTimer <= 0 && waiting < 3 + Math.min(2, state.night)) {
    spawnPassenger();
    state.spawnTimer = 4 + Math.random() * 3;
  }

  // Jemput penumpang yang menunggu.
  if (!state.carrying) {
    for (const p of state.passengers) {
      if (canPickup(p, b.x, b.y)) {
        pickupPassenger(p);
        break;
      }
    }
  }

  // Patience penumpang yang dibawa terkuras; habis = pergi kesal.
  if (state.carrying) {
    const p = state.carrying;
    drainPatience(p, dt, b.speed, inCrowd || inPuddle, market.rainy);
    if (p.patience <= 0) {
      passengerLeft(p);
      state.carrying = null;
      state.chain = 0;
      state.chainTimer = 0;
      addFloat(b.x, b.y - 46, 'Penumpang pergi kesal!', '#ff6b6b');
    } else if (canDeliver(p, b.x, b.y)) {
      deliverPassenger(p);
    }
  }

  // Penumpang yang menunggu juga kehabisan sabar.
  for (const p of state.passengers) {
    if (p.state === 'waiting') {
      p.patience -= 1.1 * dt;
      if (p.patience <= 0) passengerLeft(p);
    }
    if (p.state === 'left') {
      p.leftTimer -= dt;
      if (p.leftTimer <= 0) p.state = 'done';
    }
  }
  state.passengers = state.passengers.filter((p) => p.state !== 'done');

  // Chain mendingin.
  if (state.chainTimer > 0) {
    state.chainTimer -= dt;
    if (state.chainTimer <= 0) state.chain = 0;
  }

  // Partikel dan teks melayang.
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 60 * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const f of state.floats) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  state.floats = state.floats.filter((f) => f.life > 0);

  // Waktu malam habis: setoran menentukan nasib.
  state.nightTimeLeft -= dt;
  if (state.nightTimeLeft <= 0) {
    if (state.earnings >= state.target) {
      const bonus = 5000;
      state.score += bonus;
      addFloat(VIEW_W / 2, 300, `BONUS SETORAN +${bonus.toLocaleString('id-ID')}`, '#06d6a0');
      audio.nightClear();
      startNight(state.night + 1);
    } else {
      endGame('setoran');
    }
  }
}

function updateTitle(dt) {
  updateMarket(state.market, dt);
  const clicks = input.takeClicks();
  if (input.wasPressed('Enter') || clicks.length > 0) {
    audio.click();
    startGame();
  }
}

function updateGameOver(dt) {
  updateMarket(state.market, dt);
  const clicks = input.takeClicks();
  if (input.wasPressed('KeyR') || input.wasPressed('Enter') || clicks.length > 0) {
    audio.click();
    startGame();
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;

  if (input.wasPressed('KeyP') && state.screen === 'playing') {
    state.paused = !state.paused;
  }
  if (input.wasPressed('KeyR') && state.screen === 'playing') {
    startGame();
  }

  if (!state.paused) {
    if (state.screen === 'title') updateTitle(dt);
    else if (state.screen === 'playing') updatePlaying(dt);
    else if (state.screen === 'gameover') updateGameOver(dt);
  }

  drawScene(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Dua penumpang menunggu sejak awal supaya layar title sudah ramai.
spawnPassenger();
spawnPassenger();

// Kait baca-saja untuk play-test otomatis (tidak memengaruhi permainan).
window.__becakState = state;

// Mode ?shot= untuk screenshot: pementasan state game sungguhan.
if (shotParam) {
  stageShot(state, shotParam, seedParam ? seedFrom(seedParam) : 7, { startGame, startNight, spawnPassenger });
}

requestAnimationFrame(frame);
