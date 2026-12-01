// input.js — keyboard + mouse untuk Becak Malam.
//
// WASD / panah untuk mengayuh, Spasi untuk membunyikan bel, Enter untuk
// mulai, R untuk restart instan, klik mouse untuk tombol menu. Satu
// tempat untuk semua state tombol supaya loop game tidak membaca DOM.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const clicks = [];

  function keyCodeOf(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    const code = keyCodeOf(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      event.preventDefault();
    }
    if (!keys.has(code)) pressed.add(code);
    keys.add(code);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyCodeOf(event));
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    clicks.push({
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    });
  });

  return {
    /** Tombol sedang ditahan? */
    down(code) {
      return keys.has(code);
    },
    /** Tombol baru ditekan sejak frame lalu? (sekali pakai) */
    wasPressed(code) {
      return pressed.has(code);
    },
    /** Vektor gerak -1..1 dari WASD/panah. */
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.SQRT2;
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    /** Semua klik sejak frame lalu; mengosongkan antrean. */
    takeClicks() {
      const out = clicks.splice(0, clicks.length);
      return out;
    },
    /** Bersihkan tombol sekali-pakai di akhir frame. */
    endFrame() {
      pressed.clear();
    },
  };
}
