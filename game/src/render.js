// render.js — semua gambar Becak Malam di atas canvas 2D.
//
// Pasar malam digambar dari kode: kios dengan papan neon, lampu
// gantung, uap gerobak, genangan, kucing, kerumunan, dan becak dengan
// penumpangnya. HUD selalu terbaca: skor di tengah atas, nyawa di
// pojok kiri, malam di pojok kanan, setoran dan patience di bawahnya.

import { formatRupiah, chainMultiplier, tipFor } from './economy.js';
import { BECAK_RADIUS } from './becak.js';
import { stallFront } from './market.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-8, -3, -4, -9, 0, -4);
  ctx.bezierCurveTo(4, -9, 8, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function neonText(ctx, text, x, y, font, color, glow) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = glow || color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.85;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Lantai pasar: aspal gelap, garis jalan, dan lampu gantung. */
function drawGround(ctx, state) {
  const g = ctx.createLinearGradient(0, 64, 0, VIEW_H);
  g.addColorStop(0, '#1c1430');
  g.addColorStop(0.5, '#241a3d');
  g.addColorStop(1, '#160f26');
  ctx.fillStyle = g;
  ctx.fillRect(0, 64, VIEW_W, VIEW_H - 64);

  // Jalur aspal utama: lebih terang dari lantai supaya jalurnya
  // langsung kebaca, dengan garis tepi tipis sebagai pembatas.
  ctx.fillStyle = '#372c55';
  ctx.fillRect(0, 190, VIEW_W, 150);
  ctx.fillStyle = '#372c55';
  ctx.fillRect(0, 470, VIEW_W, 150);
  ctx.fillStyle = '#574a86';
  ctx.fillRect(0, 190, VIEW_W, 3);
  ctx.fillRect(0, 337, VIEW_W, 3);
  ctx.fillRect(0, 470, VIEW_W, 3);
  ctx.fillRect(0, 617, VIEW_W, 3);

  // Garis putus-putus tengah jalan.
  ctx.fillStyle = '#ffd23b';
  ctx.globalAlpha = 0.55;
  for (let x = 20; x < VIEW_W; x += 64) {
    ctx.fillRect(x, 262, 34, 5);
    ctx.fillRect(x, 542, 34, 5);
  }
  ctx.globalAlpha = 1;

  // Lampu gantung melintasi pasar.
  drawStringLights(ctx, 0, 188, VIEW_W, 188, state.time, '#ffd23b');
  drawStringLights(ctx, 0, 452, VIEW_W, 452, state.time + 2, '#ff7ab8');
  drawStringLights(ctx, 0, 668, VIEW_W, 668, state.time + 4, '#7de3ff');
}

function drawStringLights(ctx, x0, y0, x1, y1, time, color) {
  ctx.save();
  ctx.strokeStyle = '#0c0a18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, y0 + 26, x1, y1);
  ctx.stroke();
  const bulbs = 16;
  for (let i = 0; i <= bulbs; i++) {
    const t = i / bulbs;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + 26 * 2 * t * (1 - t) * 2 + Math.sin(time * 2 + i) * 1.5;
    const glow = 0.55 + 0.45 * Math.sin(time * 3 + i * 1.7);
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12 * glow;
    ctx.fill();
  }
  ctx.restore();
}

function drawStalls(ctx, market) {
  for (const s of market.stalls) {
    // Badan kios.
    ctx.save();
    ctx.fillStyle = '#3a2b52';
    roundRect(ctx, s.x, s.y, s.w, s.h, 8);
    ctx.fill();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Atap bergaris.
    ctx.fillStyle = s.color;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(s.x + 4, s.y + 4, s.w - 8, 14);
    ctx.globalAlpha = 1;
    // Papan nama neon.
    neonText(ctx, s.name, s.x + s.w / 2, s.y + s.h / 2 + 8, 'bold 20px system-ui, sans-serif', '#ffffff', s.color);
    // Uap dari gerobak makanan.
    for (let i = 0; i < 3; i++) {
      const ph = (market.time * 0.5 + s.steam + i * 0.33) % 1;
      ctx.globalAlpha = 0.28 * (1 - ph);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x + s.w / 2 + Math.sin(ph * 9 + i) * 10, s.y - 6 - ph * 34, 5 + ph * 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawPuddles(ctx, market) {
  for (const p of market.puddles) {
    ctx.save();
    ctx.fillStyle = '#2f6fb2';
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#9fd8ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx * 0.7, p.ry * 0.6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawGerobak(ctx, market) {
  for (const g of market.gerobak) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.fillStyle = g.hue;
    roundRect(ctx, -g.w / 2, -g.h / 2, g.w, g.h, 6);
    ctx.fill();
    ctx.fillStyle = '#f4e3c1';
    ctx.fillRect(-g.w / 2 + 6, -g.h / 2 + 6, g.w - 12, 12);
    ctx.fillStyle = '#222';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GEROBAK', 0, 1);
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(-g.w / 2 + 12, g.h / 2 - 2, 7, 0, Math.PI * 2);
    ctx.arc(g.w / 2 - 12, g.h / 2 - 2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCats(ctx, market) {
  for (const cat of market.cats) {
    ctx.save();
    ctx.translate(cat.x, cat.y);
    ctx.fillStyle = '#f2a541';
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(11, -3, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(7, -8);
    ctx.lineTo(9, -14);
    ctx.lineTo(12, -8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(13, -8);
    ctx.lineTo(15, -14);
    ctx.lineTo(17, -8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f2a541';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.quadraticCurveTo(-20, -8, -18, -16);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(cat.name).width;
    ctx.fillStyle = 'rgba(8, 4, 18, 0.75)';
    roundRect(ctx, cat.x - tw / 2 - 7, cat.y - 29, tw + 14, 16, 7);
    ctx.fill();
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(cat.name, cat.x, cat.y - 21);
    ctx.restore();
  }
}

function drawCrowd(ctx, market) {
  for (const p of market.crowd) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b1d42';
    ctx.beginPath();
    ctx.arc(0, -p.size * 0.55, p.size * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPassengers(ctx, state) {
  for (const p of state.passengers) {
    if (p.state === 'done') continue;
    if (p.state === 'left') {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.leftTimer);
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff6b6b';
      ctx.fillText('Kesal, pergi!', p.x, p.y - 34);
      ctx.restore();
      continue;
    }
    if (p.state !== 'waiting') continue;
    const bob = Math.sin(state.time * 4 + p.waveBob) * 3;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    // Penanda "!" berdenyut di atas penumpang yang menunggu.
    const pulse = 1 + 0.18 * Math.sin(state.time * 5 + p.waveBob);
    ctx.fillStyle = '#ffe14d';
    ctx.shadowColor = '#ffe14d';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, -30, 11 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1c1430';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, -30);
    // Badan penumpang.
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b1d42';
    ctx.beginPath();
    ctx.arc(0, -7, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Label nama + tujuan dalam SATU chip gelap, di sisi yang menjauhi
    // kios: penumpang di depan kios bawah memakai chip di atas gelembung
    // "!" (jauh dari tepi kios), yang lain di bawah badan. Di layar
    // title label disembunyikan supaya cover tetap bersih.
    if (state.screen !== 'title') {
      const label = `${p.name} → ${p.toStall.name}`;
      ctx.save();
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(label).width;
      const chipW = tw + 18;
      const chipH = 20;
      const aboveStall = p.fromStall.y > 600;
      const cy = aboveStall ? p.y - 62 : p.y + 32;
      ctx.fillStyle = 'rgba(8, 4, 18, 0.88)';
      roundRect(ctx, p.x - chipW / 2, cy - chipH / 2, chipW, chipH, 9);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 225, 77, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, p.x, cy + 0.5);
      ctx.restore();
    }
  }
}

/** Panah penunjuk tujuan + cincin berdenyut di kios tujuan. */
function drawDestination(ctx, state) {
  const p = state.carrying;
  if (!p) return;
  const s = p.toStall;
  const cx = s.x + s.w / 2;
  const cy = s.y + s.h / 2;
  const pulse = 1 + 0.12 * Math.sin(state.time * 6);
  ctx.save();
  ctx.strokeStyle = '#ffe14d';
  ctx.lineWidth = 4;
  ctx.shadowColor = '#ffe14d';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.ellipse(cx, cy, (s.w / 2 + 12) * pulse, (s.h / 2 + 10) * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Panah dari becak ke tujuan.
  const dx = cx - state.becak.x;
  const dy = cy - state.becak.y;
  const d = Math.hypot(dx, dy);
  if (d > 130) {
    const ax = state.becak.x + (dx / d) * 64;
    const ay = state.becak.y + (dy / d) * 64;
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.fillStyle = '#ffe14d';
    ctx.shadowColor = '#ffe14d';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawBecak(ctx, state) {
  const b = state.becak;
  const carrying = state.carrying;
  // Cincin pijar di bawah becak: pemain harus langsung ketemu matanya.
  ctx.save();
  ctx.strokeStyle = '#ffe14d';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#ffe14d';
  ctx.shadowBlur = 14;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 6, 48, 30, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(b.x, b.y);
  if (b.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  ctx.rotate(b.angle);
  // Becak digambar 1,35x supaya langsung terlihat di tengah pasar.
  ctx.scale(1.35, 1.35);
  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(2, 10, 34, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Roda depan + roda belakang.
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(26, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-24, -13, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-24, 13, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#cfd6e4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(26, 0, 5, 0, Math.PI * 2);
  ctx.stroke();
  // Badan becak: kabin penumpang + tempat duduk pengayuh.
  ctx.fillStyle = '#e4572e';
  roundRect(ctx, -34, -20, 44, 40, 9);
  ctx.fill();
  ctx.fillStyle = '#ffd23b';
  roundRect(ctx, -34, -20, 44, 10, 9);
  ctx.fill();
  // Kanopi.
  ctx.fillStyle = '#2e86ab';
  ctx.beginPath();
  ctx.moveTo(-34, -20);
  ctx.quadraticCurveTo(-14, -34, 8, -20);
  ctx.lineTo(8, -12);
  ctx.quadraticCurveTo(-14, -24, -34, -12);
  ctx.closePath();
  ctx.fill();
  // Penumpang di kabin.
  if (carrying) {
    ctx.fillStyle = carrying.color;
    ctx.beginPath();
    ctx.arc(-16, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b1d42';
    ctx.beginPath();
    ctx.arc(-16, -6, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pengayuh.
  const pedal = Math.sin(b.pedalPhase) * 4;
  ctx.fillStyle = '#f4d35e';
  ctx.beginPath();
  ctx.arc(14, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1d42';
  ctx.beginPath();
  ctx.arc(14, -5, 4, 0, Math.PI * 2);
  ctx.fill();
  // Kaki mengayuh.
  ctx.strokeStyle = '#2b1d42';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, 4);
  ctx.lineTo(20 + pedal, 12);
  ctx.stroke();
  // Bel di setang.
  ctx.fillStyle = '#ffe14d';
  ctx.beginPath();
  ctx.arc(30, -6, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Panah penanda pemain di atas becak (tidak ikut berputar).
  const bob = Math.sin(state.time * 5) * 3;
  ctx.save();
  ctx.translate(b.x, b.y - 52 + bob);
  ctx.fillStyle = '#ffe14d';
  ctx.shadowColor = '#ffe14d';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = '#1c1430';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(-9, -6);
  ctx.lineTo(9, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const f of state.floats) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = f.color;
    ctx.shadowColor = f.color;
    ctx.shadowBlur = 8;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function drawRain(ctx, market) {
  if (!market.rainy) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(160, 200, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const d of market.rainDrops) {
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - d.len * 0.18, d.y + d.len);
  }
  ctx.stroke();
  ctx.restore();
}

/** HUD: skor tengah atas, nyawa pojok kiri, malam pojok kanan, setoran + patience. */
function drawHUD(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 20, 0.88)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = '#ffd23b';
  ctx.fillRect(0, 64, VIEW_W, 3);

  // Nyawa: kondisi becak, pojok kiri.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('BECAK', 18, 16);
  for (let i = 0; i < 3; i++) {
    const color = i < state.lives ? '#ff4d6d' : '#3a2b52';
    drawHeart(ctx, 34 + i * 30, 40, 20, color);
  }

  // Skor di tengah atas.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23b';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('SKOR', VIEW_W / 2, 15);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText(formatRupiah(state.score), VIEW_W / 2, 40);

  // Malam + sisa waktu, pojok kanan.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7de3ff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`MALAM ${state.night}${state.market.rainy ? ' • HUJAN' : ''}`, VIEW_W - 18, 15);
  const t = Math.max(0, state.nightTimeLeft);
  const mm = Math.floor(t / 60);
  const ss = Math.floor(t % 60).toString().padStart(2, '0');
  ctx.fillStyle = t < 15 ? '#ff6b6b' : '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${mm}:${ss}`, VIEW_W - 18, 40);

  // Bar setoran di bawah skor; teksnya di DALAM bar supaya tidak
  // menempel ke tepi kios atas.
  const barW = 320;
  const barX = VIEW_W / 2 - barW / 2;
  const barY = 69;
  const frac = Math.min(1, state.earnings / state.target);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, barX - 2, barY - 2, barW + 4, 22, 10);
  ctx.fill();
  ctx.fillStyle = '#2b1d42';
  roundRect(ctx, barX, barY, barW, 18, 8);
  ctx.fill();
  ctx.fillStyle = frac >= 1 ? '#06d6a0' : '#ffb347';
  if (frac > 0) {
    roundRect(ctx, barX, barY, Math.max(18, barW * frac), 18, 8);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 4;
  ctx.fillText(`SETORAN ${formatRupiah(state.earnings)} / ${formatRupiah(state.target)}`, VIEW_W / 2, barY + 9);
  ctx.shadowBlur = 0;

  // Chain aktif.
  if (state.chain >= 2) {
    const cx = VIEW_W / 2 + 260;
    ctx.save();
    ctx.fillStyle = '#ff9f1c';
    ctx.shadowColor = '#ff9f1c';
    ctx.shadowBlur = 12;
    roundRect(ctx, cx - 58, 14, 116, 36, 10);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1c1430';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`RANTAI x${chainMultiplier(state.chain)}`, cx, 32);
    ctx.restore();
    // Chain timer.
    const cw = 116;
    ctx.fillStyle = '#2b1d42';
    ctx.fillRect(cx - cw / 2, 54, cw, 5);
    ctx.fillStyle = '#ffe14d';
    ctx.fillRect(cx - cw / 2, 54, cw * Math.max(0, state.chainTimer / 9), 5);
  }

  // Info penumpang yang dibawa ada di chip HUD tetap kiri bawah
  // (lihat drawCarryingChip), bukan melayang di atas becak.
}

/** Chip HUD tetap di kiri bawah: penumpang yang sedang dibawa
 *  (nama, tujuan, bar patience, tip). Tidak lagi melayang di atas
 *  becak supaya pemain selalu terlihat. */
function drawCarryingChip(ctx, state) {
  const p = state.carrying;
  if (!p) return;
  const pf = p.patience / p.maxPatience;
  const x = 16;
  const y = 632;
  const w = 284;
  const h = 62;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 4, 18, 0.92)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd23b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(x + 16, y + 17, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`${p.name} → ${p.toStall.name}`, x + 28, y + 17);
  ctx.fillStyle = '#2b1d42';
  roundRect(ctx, x + 14, y + 30, w - 28, 10, 5);
  ctx.fill();
  ctx.fillStyle = pf > 0.5 ? '#06d6a0' : pf > 0.25 ? '#ffb347' : '#ff4d6d';
  if (pf > 0) {
    roundRect(ctx, x + 14, y + 30, Math.max(10, (w - 28) * pf), 10, 5);
    ctx.fill();
  }
  ctx.fillStyle = pf > 0.25 ? '#ffe14d' : '#ff8fa3';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText(`SABAR ${Math.ceil(p.patience)}%  •  TIP ${formatRupiah(tipFor(pf))}`, x + 14, y + 51);
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 4, 18, 0.68)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Panel gelap SOLID di belakang semua teks judul: tidak ada kios,
  // sprite, atau label yang boleh tampak menembus teks.
  ctx.fillStyle = '#0d0819';
  ctx.globalAlpha = 0.97;
  roundRect(ctx, 210, 140, 860, 460, 18);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255, 210, 59, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  neonText(ctx, 'BECAK MALAM', VIEW_W / 2, 210, 'bold 84px system-ui, sans-serif', '#ffd23b', '#ff9f1c');
  neonText(ctx, 'ANTAR PENUMPANG • KEJAR SETORAN', VIEW_W / 2, 268, 'bold 26px system-ui, sans-serif', '#7de3ff', '#2e86ab');
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Kayuh becakmu melewati pasar malam. Jemput penumpang di kios yang menyala,', VIEW_W / 2, 340);
  ctx.fillText('antar sebelum sabarnya habis, dan kejar setoran tiap malam.', VIEW_W / 2, 368);
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('Antar beruntun selagi RANTAI panas = ongkos berlipat. Bel (Spasi) mengusir kerumunan.', VIEW_W / 2, 412);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('WASD / Panah — mengayuh      Spasi — bel      R — restart', VIEW_W / 2, 470);
  const blink = 0.6 + 0.4 * Math.sin(state.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#06d6a0';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('TEKAN ENTER ATAU KLIK UNTUK MULAI', VIEW_W / 2, 540);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#b9a8d9';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Malam 1 — setoran Rp20rb dalam 80 detik. Hujan gerimis mulai malam ke-2.', VIEW_W / 2, 590);
  ctx.restore();
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 4, 18, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Panel gelap SOLID di belakang teks game over, seperti di title.
  ctx.fillStyle = '#0d0819';
  ctx.globalAlpha = 0.97;
  roundRect(ctx, 240, 130, 800, 440, 18);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255, 77, 109, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  const brokeDown = state.gameOverReason === 'becak';
  neonText(ctx, brokeDown ? 'BECAK MOGOK!' : 'SETORAN TAK TERCAPAI!', VIEW_W / 2, 190, 'bold 64px system-ui, sans-serif', '#ff4d6d', '#ff4d6d');
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(
    brokeDown
      ? 'Becakmu mogok setelah tiga benturan keras di pasar.'
      : `Setoran malam ${state.night} tidak tercapai — ${formatRupiah(state.earnings)} dari ${formatRupiah(state.target)}.`,
    VIEW_W / 2,
    248,
  );
  ctx.fillStyle = '#ffd23b';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('SKOR AKHIR', VIEW_W / 2, 320);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText(formatRupiah(state.score), VIEW_W / 2, 392);
  ctx.fillStyle = '#b9a8d9';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText(
    `Penumpang diantar: ${state.deliveries}   •   Malam tercapai: ${state.night - 1}   •   Rantai terbaik: x${state.bestChain}`,
    VIEW_W / 2,
    452,
  );
  const blink = 0.6 + 0.4 * Math.sin(state.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#06d6a0';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('TEKAN R ATAU KLIK UNTUK MAIN LAGI', VIEW_W / 2, 530);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawPausedHint(ctx) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 6, 20, 0.7)';
  roundRect(ctx, 1280 / 2 - 190, 360, 380, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('JEDA — tekan P untuk lanjut', 1280 / 2, 388);
  ctx.restore();
}

/** Gambar satu frame penuh sesuai layar aktif. */
export function drawScene(ctx, state) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawGround(ctx, state);
  drawPuddles(ctx, state.market);
  drawStalls(ctx, state.market);
  drawGerobak(ctx, state.market);
  drawCats(ctx, state.market);
  drawCrowd(ctx, state.market);
  drawPassengers(ctx, state);
  drawDestination(ctx, state);
  drawBecak(ctx, state);
  drawCarryingChip(ctx, state);
  drawParticles(ctx, state);
  drawRain(ctx, state.market);
  if (state.screen === 'playing' || state.screen === 'gameover') {
    drawHUD(ctx, state);
  }
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'gameover') drawGameOver(ctx, state);
  if (state.paused) drawPausedHint(ctx);
}
