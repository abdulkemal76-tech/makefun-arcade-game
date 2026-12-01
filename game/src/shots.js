// shots.js — pementasan state game untuk screenshot (?shot=).
//
// ?shot=start  → layar title di pintu masuk pasar neon.
// ?shot=play   → permainan berjalan: becak membawa penumpang di tengah
//                pasar ramai, HUD lengkap (skor, nyawa, malam, setoran,
//                patience, rantai) terlihat jelas.
// ?shot=end    → layar game over dengan skor akhir + hasil setoran.
//
// Semua pementasan memakai state game sungguhan (bukan gambar tempel):
// becak, penumpang, dan pasar yang sama seperti saat dimainkan.

import { createPassenger } from './passengers.js';
import { stallFront } from './market.js';

export function stageShot(state, shot, seed, hooks) {
  const rngSeed = (seed * 2654435761) % 2147483647;
  let s = rngSeed;
  const next = () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };

  if (shot === 'start') {
    state.screen = 'title';
    state.time = 3.2;
    // Becak parkir di pintu masuk pasar, dua penumpang menunggu.
    state.becak.x = 640;
    state.becak.y = 660;
    state.becak.angle = -Math.PI / 2;
    // Dua penumpang menunggu di kios bawah paling ujung — jauh dari
    // becak dan dari satu sama lain, supaya tidak bertumpuk di cover.
    const bottom = state.market.stalls.filter((s) => s.y > 600).sort((a, b) => a.x - b.x);
    const waiting = state.passengers.filter((p) => p.state === 'waiting');
    waiting.forEach((p, i) => {
      const s = bottom[i === 0 ? 0 : bottom.length - 1];
      if (!s) return;
      p.fromStall = s;
      const front = stallFront(s);
      p.x = front.x;
      p.y = front.y;
    });
    return;
  }

  if (shot === 'play') {
    hooks.startGame();
    state.screen = 'playing';
    state.time = 12.5;
    // Skenario tengah permainan yang hidup.
    state.score = 47500;
    state.earnings = 17500;
    state.night = 2;
    state.target = 35000;
    state.nightTimeLeft = 47;
    state.chain = 2;
    state.chainTimer = 6.5;
    state.bestChain = 3;
    state.deliveries = 3;
    state.lives = 3;
    // Becak di jalur terbuka tengah pasar, sedang membawa penumpang.
    state.becak.x = 560;
    state.becak.y = 300;
    state.becak.angle = 0.35;
    state.becak.vx = 60;
    state.becak.vy = 20;
    state.becak.pedalPhase = 2.2;
    // Kebal selama pementasan supaya screenshot tidak menangkap becak
    // yang baru saja tertabrak (nyawa berkurang, rantai hilang).
    state.becak.invulnerable = 10;
    const waiting = state.passengers.filter((p) => p.state === 'waiting');
    const aboard = waiting[0] || state.passengers[0];
    if (aboard) {
      aboard.state = 'aboard';
      aboard.patience = 62;
      state.carrying = aboard;
      // Arahkan becak ke tujuan penumpang itu.
      const dest = stallFront(aboard.toStall);
      state.becak.angle = Math.atan2(dest.y - state.becak.y, dest.x - state.becak.x);
    }
    // Penumpang lain menunggu di kios sekitar.
    for (const p of state.passengers) {
      if (p.state === 'waiting') p.patience = 55 + next() * 40;
    }
    // Sedikit aksi: percikan koin dari antar terakhir (umur panjang
    // supaya masih terlihat saat screenshot diambil). Digelar di jalur
    // atas kanan yang kosong — JAUH dari becak (560,300) supaya tidak
    // menutupi pemain. Dipasang rendah karena teks naik ~65px selama
    // 1,8 detik menunggu screenshot, supaya hasil akhirnya mendarat
    // di jalan yang kosong (y ~255-280), bukan di atas kios.
    state.floats.push({ x: 880, y: 345, text: '+Rp9.000', color: '#06d6a0', life: 3, maxLife: 3 });
    state.floats.push({ x: 880, y: 319, text: 'RANTAI x3!', color: '#ff9f1c', life: 3, maxLife: 3 });
    return;
  }

  if (shot === 'end') {
    hooks.startGame();
    state.screen = 'gameover';
    state.time = 2.0;
    state.score = 68500;
    state.earnings = 28500;
    state.target = 35000;
    state.night = 2;
    state.nightTimeLeft = 0;
    state.deliveries = 5;
    state.bestChain = 3;
    state.lives = 2;
    state.gameOverReason = 'setoran';
    state.carrying = null;
    return;
  }
}
