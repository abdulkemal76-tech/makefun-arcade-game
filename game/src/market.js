// market.js — pasar malam itu sendiri: kios neon, gerobak, genangan,
// kucing liar, kerumunan, dan hujan gerimis.
//
// Pasar dibangun dari seed supaya deterministik: kios punya nama dan
// warna neon sendiri, gerobak melintas pelan, kucing berkeliaran,
// kerumunan berjalan mondar-mandir. Malam yang lebih larut = lebih
// ramai, dan mulai malam ke-2 hujan gerimis bisa turun dan membuat
// jalan licin.

export const PLAY_LEFT = 16;
export const PLAY_RIGHT = 1264;
export const PLAY_TOP = 196;
export const PLAY_BOTTOM = 784;

const STALL_NAMES = [
  { name: 'SATE AYAM', color: '#ff5d3b' },
  { name: 'BAKSO', color: '#ffd23b' },
  { name: 'ES TEH', color: '#3bd8ff' },
  { name: 'GORENGAN', color: '#ff9f1c' },
  { name: 'MARTABAK', color: '#ff4d8d' },
  { name: 'JAGUNG BAKAR', color: '#ffe14d' },
  { name: 'CILOK', color: '#7dff5e' },
  { name: 'SOTO AYAM', color: '#ff6b6b' },
  { name: 'KERAK TELOR', color: '#c58cff' },
  { name: 'ES CAMPUR', color: '#4de3ff' },
  { name: 'NASI GORENG', color: '#ffb347' },
  { name: 'RUJAK', color: '#8dff6e' },
];

const CAT_NAMES = ['Oyen', 'Mochi', 'Kiko', 'Tom'];

/** Bangun pasar untuk satu malam. `night` menaikkan kepadatan. */
export function buildMarket(rng, night) {
  const stalls = [];
  const topRow = [70, 300, 530, 760, 990];
  const bottomRow = [120, 350, 580, 810, 1040];
  const names = [...STALL_NAMES];
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }
  topRow.forEach((x, i) => {
    const s = names[i];
    stalls.push({ id: stalls.length, x, y: 104, w: 190, h: 76, name: s.name, color: s.color, steam: rng.next() * 10 });
  });
  bottomRow.forEach((x, i) => {
    const s = names[5 + i];
    stalls.push({ id: stalls.length, x, y: 700, w: 190, h: 76, name: s.name, color: s.color, steam: rng.next() * 10 });
  });
  // Dua kios pulau di tengah pasar: tujuan favorit penumpang.
  stalls.push({ id: stalls.length, x: 430, y: 380, w: 170, h: 70, name: names[10].name, color: names[10].color, steam: rng.next() * 10 });
  stalls.push({ id: stalls.length, x: 700, y: 380, w: 170, h: 70, name: names[11].name, color: names[11].color, steam: rng.next() * 10 });

  const gerobak = [];
  const gerobakCount = 2 + Math.min(3, night);
  const lanes = [225, 330, 540, 640];
  for (let i = 0; i < gerobakCount; i++) {
    // Sebar gerobak supaya tidak bertumpuk di satu titik.
    let x = rng.range(120, 1160);
    let guard = 0;
    while (gerobak.some((g) => g.y === lanes[i % lanes.length] && Math.abs(g.x - x) < 160) && guard < 12) {
      x = rng.range(120, 1160);
      guard++;
    }
    gerobak.push({
      x,
      y: lanes[i % lanes.length],
      w: 74,
      h: 40,
      vx: rng.pick([-1, 1]) * rng.range(26, 48),
      hue: rng.pick(['#e4572e', '#2e86ab', '#7a5c3e']),
    });
  }

  const puddles = [];
  const puddleCount = 3 + night;
  for (let i = 0; i < puddleCount; i++) {
    puddles.push({
      x: rng.range(120, 1160),
      y: rng.range(200, 660),
      rx: rng.range(34, 58),
      ry: rng.range(16, 26),
      phase: rng.next() * 10,
    });
  }

  const cats = [];
  for (let i = 0; i < 3; i++) {
    cats.push({
      name: CAT_NAMES[i % CAT_NAMES.length],
      x: rng.range(200, 1080),
      y: rng.range(220, 640),
      vx: 0,
      vy: 0,
      state: 'sit',
      timer: rng.range(1, 4),
      dartX: 0,
      dartY: 0,
    });
  }

  const crowd = [];
  const crowdCount = 10 + night * 5;
  for (let i = 0; i < crowdCount; i++) {
    crowd.push({
      x: rng.range(60, 1220),
      y: rng.range(190, 680),
      vx: 0,
      vy: 0,
      speed: rng.range(14, 34),
      dir: rng.range(0, Math.PI * 2),
      changeIn: rng.range(1, 4),
      color: rng.pick(['#f4d35e', '#ee964b', '#f95738', '#8ecae6', '#90be6d', '#f9c74f', '#f3722c']),
      size: rng.range(9, 13),
      flee: 0,
    });
  }

  const rainy = night >= 2 && rng.chance(0.75);
  return {
    stalls,
    gerobak,
    puddles,
    cats,
    crowd,
    rainy,
    rainDrops: [],
    time: 0,
  };
}

/** Titik jemput/tujuan di depan sebuah kios (sisi jalan). */
export function stallFront(stall) {
  if (stall.y < 200) return { x: stall.x + stall.w / 2, y: stall.y + stall.h + 26 };
  if (stall.y > 600) return { x: stall.x + stall.w / 2, y: stall.y - 26 };
  return { x: stall.x + stall.w / 2, y: stall.y + stall.h + 26 };
}

/** Apakah titik bertabrakan dengan kios mana pun? */
export function collidesWithStall(market, x, y, radius) {
  for (const s of market.stalls) {
    const cx = Math.max(s.x, Math.min(x, s.x + s.w));
    const cy = Math.max(s.y, Math.min(y, s.y + s.h));
    const dx = x - cx;
    const dy = y - cy;
    if (dx * dx + dy * dy < radius * radius) return s;
  }
  return null;
}

/** Usir kerumunan dan kucing di sekitar bel becak. */
export function scatterCrowd(market, x, y, radius) {
  for (const p of market.crowd) {
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy);
    if (d < radius && d > 1) {
      p.flee = 1.4;
      p.vx = (dx / d) * 130;
      p.vy = (dy / d) * 130;
    }
  }
  for (const cat of market.cats) {
    const dx = cat.x - x;
    const dy = cat.y - y;
    const d = Math.hypot(dx, dy);
    if (d < radius && d > 1) {
      cat.state = 'dart';
      cat.dartX = (dx / d) * 260;
      cat.dartY = (dy / d) * 260;
      cat.timer = 0.7;
    }
  }
}

/** Gerakkan gerobak, kucing, kerumunan, dan hujan satu langkah. */
export function updateMarket(market, dt, bounds) {
  market.time += dt;

  for (const g of market.gerobak) {
    g.x += g.vx * dt;
    if (g.x < 60) {
      g.x = 60;
      g.vx = Math.abs(g.vx);
    }
    if (g.x > 1220) {
      g.x = 1220;
      g.vx = -Math.abs(g.vx);
    }
  }

  for (const cat of market.cats) {
    cat.timer -= dt;
    if (cat.state === 'sit' && cat.timer <= 0) {
      if (Math.random() < 0.6) {
        cat.state = 'dart';
        const a = Math.random() * Math.PI * 2;
        cat.dartX = Math.cos(a) * 190;
        cat.dartY = Math.sin(a) * 190;
        cat.timer = 0.45;
      } else {
        cat.timer = 1 + Math.random() * 3;
      }
    } else if (cat.state === 'dart') {
      cat.x += cat.dartX * dt;
      cat.y += cat.dartY * dt;
      if (cat.timer <= 0) {
        cat.state = 'sit';
        cat.timer = 1 + Math.random() * 3;
      }
    }
    cat.x = Math.max(50, Math.min(1230, cat.x));
    cat.y = Math.max(185, Math.min(690, cat.y));
  }

  for (const p of market.crowd) {
    if (p.flee > 0) {
      p.flee -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-2.2 * dt);
      p.vy *= Math.exp(-2.2 * dt);
    } else {
      p.changeIn -= dt;
      if (p.changeIn <= 0) {
        p.dir = Math.random() * Math.PI * 2;
        p.changeIn = 2 + Math.random() * 4;
      }
      p.vx = Math.cos(p.dir) * p.speed;
      p.vy = Math.sin(p.dir) * p.speed;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    if (p.x < 40) p.x = 40;
    if (p.x > 1240) p.x = 1240;
    if (p.y < 180) p.y = 180;
    if (p.y > 690) p.y = 690;
  }

  if (market.rainy) {
    while (market.rainDrops.length < 90) {
      market.rainDrops.push({
        x: Math.random() * 1280,
        y: Math.random() * 800,
        speed: 420 + Math.random() * 260,
        len: 10 + Math.random() * 14,
      });
    }
    for (const drop of market.rainDrops) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.18 * dt;
      if (drop.y > 800) {
        drop.y = -20;
        drop.x = Math.random() * 1400;
      }
    }
  }
}
