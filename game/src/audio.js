// audio.js — semua suara Becak Malam disintesis dengan WebAudio.
//
// Tidak ada file audio eksternal: bel becak, koin, dan musik pasar malam
// (gamelan pentatonik sederhana) dibuat dari osilator. AudioContext
// hanya dibuat setelah gestur pemain, sesuai aturan autoplay browser.

const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const MELODY = [0, 2, 4, 7, 9, 7, 4, 2, 0, -3, 0, 4, 7, 9, 12, 9, 7, 4, 2, 0];
const BASE_FREQ = 261.63; // C4

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicTimer = null;
  let step = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, at, dur, type, vol, slideTo) {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(vol, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  function noteFreq(semi) {
    return BASE_FREQ * Math.pow(2, semi / 12);
  }

  return {
    /** Panggil dari gestur pemain (klik / Enter) sebelum bunyi apa pun. */
    unlock() {
      ensure();
    },

    /** Bel becak: "tring-tring" dua nada, mengusir kerumunan. */
    bell() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      tone(1318, t, 0.22, 'sine', 0.5);
      tone(1760, t + 0.02, 0.22, 'sine', 0.4);
      tone(1318, t + 0.24, 0.26, 'sine', 0.5);
      tone(1760, t + 0.26, 0.26, 'sine', 0.4);
    },

    /** Koin masuk: arpeggio naik saat ongkos dibayar. */
    coin(chain) {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      const lift = Math.min(4, Math.max(0, chain - 1)) * 2;
      tone(noteFreq(12 + lift), t, 0.12, 'triangle', 0.5);
      tone(noteFreq(16 + lift), t + 0.07, 0.12, 'triangle', 0.5);
      tone(noteFreq(19 + lift), t + 0.14, 0.2, 'triangle', 0.55);
      tone(noteFreq(24 + lift), t + 0.21, 0.28, 'triangle', 0.5);
    },

    /** Penumpang naik: blip ramah. */
    pickup() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      tone(523, t, 0.1, 'sine', 0.45);
      tone(784, t + 0.08, 0.16, 'sine', 0.45);
    },

    /** Benturan ringan (kucing): duk pelan, tanpa dentuman. */
    bump() {
      const c = ensure();
      if (!c) return;
      tone(180, c.currentTime, 0.12, 'sine', 0.35, 90);
    },

    /** Tabrakan: dentuman rendah + bunyi becak oleng. */
    crash() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      tone(110, t, 0.3, 'sawtooth', 0.5, 55);
      tone(65, t, 0.35, 'square', 0.3, 40);
    },

    /** Cipratan genangan: bunyi air singkat. */
    splash() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      tone(900, t, 0.12, 'sine', 0.25, 300);
      tone(600, t + 0.05, 0.12, 'sine', 0.2, 220);
    },

    /** Klik menu. */
    click() {
      const c = ensure();
      if (!c) return;
      tone(880, c.currentTime, 0.06, 'sine', 0.3);
    },

    /** Jingle malam selesai: naik, pertanda setoran tercapai. */
    nightClear() {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime;
      [0, 4, 7, 12, 16, 19, 24].forEach((semi, i) => {
        tone(noteFreq(semi), t + i * 0.09, 0.22, 'triangle', 0.45);
      });
    },

    /** Musik pasar malam: loop pentatonik pelan + gong rendah. */
    startMusic() {
      const c = ensure();
      if (!c || musicTimer) return;
      musicTimer = window.setInterval(() => {
        if (!ctx) return;
        const t = ctx.currentTime + 0.02;
        const semi = MELODY[step % MELODY.length];
        tone(noteFreq(PENTATONIC[(semi + 12) % PENTATONIC.length] ?? semi), t, 0.5, 'triangle', 0.16);
        if (step % 8 === 0) tone(130.8, t, 0.9, 'sine', 0.22);
        if (step % 4 === 2) tone(noteFreq(-12), t, 0.3, 'sine', 0.12);
        step++;
      }, 300);
    },

    stopMusic() {
      if (musicTimer) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}
