// economy.js — ekonomi Becak Malam: ongkos, tip, fare-chain, setoran.
//
// Satu ekonomi menggerakkan routing, risiko, dan skor sekaligus:
//   - Ongkos dasar tumbuh dengan jarak antar kios.
//   - Tip menyusut mengikuti patience penumpang yang tersisa.
//   - Antar selagi chain timer masih panas melipatgandakan ongkos,
//     jadi merutekan tiga penjemputan dalam satu run lebih untung
//     daripada antar satu-satu.
//   - Tiap malam punya target setoran; gagal mencapainya = malam berakhir.

export const NIGHT_SECONDS = 80;

/** Target setoran (rupiah) untuk malam ke-n. Naik tiap malam. */
export function setoranTarget(night) {
  return 20000 + (night - 1) * 15000;
}

/** Ongkos dasar dari jarak tempuh antar kios (rupiah). */
export function baseFare(distancePx) {
  const km = Math.max(1, Math.round(distancePx / 140));
  return 3000 + km * 1500;
}

/** Tip maksimum (rupiah) untuk satu antar: menyusut dengan patience. */
export function tipFor(patience01) {
  const clamped = Math.max(0, Math.min(1, patience01));
  return Math.round(4000 * clamped);
}

/** Pengali chain: antar beruntun ke-1 = x1, ke-2 = x2, ... maksimal x5. */
export function chainMultiplier(chain) {
  return Math.min(5, Math.max(1, chain));
}

/** Total yang dibayar penumpang: (ongkos + tip) x pengali chain. */
export function fareTotal(fare, tip, chain) {
  return (fare + tip) * chainMultiplier(chain);
}

/** Berapa detik chain tetap "panas" setelah satu antar berhasil. */
export const CHAIN_WINDOW_SECONDS = 9;

/** Kecepatan patience terkuras per detik, sebelum pengali situasi. */
export const PATIENCE_DRAIN_PER_SECOND = 2.4;

/** Format rupiah pendek untuk HUD: 12500 -> "Rp12,5rb". */
export function formatRupiah(amount) {
  const n = Math.round(amount);
  if (n >= 1000) {
    const ribu = n / 1000;
    const shown = ribu % 1 === 0 ? String(ribu) : ribu.toFixed(1).replace('.', ',');
    return `Rp${shown}rb`;
  }
  return `Rp${n}`;
}
