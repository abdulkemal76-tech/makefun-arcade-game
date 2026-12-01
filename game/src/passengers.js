// passengers.js — penumpang pasar malam.
//
// Tiap penumpang menunggu di depan kios, punya tujuan, dan patience
// meter yang terkuras — lebih cepat saat becak terjebak macet (pelan
// di tengah kerumunan) atau saat hujan. Tip menyusut bersama patience,
// jadi antar cepat = dibayar lebih.

import { PATIENCE_DRAIN_PER_SECOND, baseFare } from './economy.js';
import { stallFront } from './market.js';

const PASSENGER_NAMES = [
  'Bu Sari', 'Pak Budi', 'Mbak Rini', 'Mas Agus', 'Dek Lala', 'Kang Udin',
  'Bu Ratna', 'Mas Joko', 'Mbak Dewi', 'Pak Slamet', 'Neng Sinta', 'Bang Ipul',
];
const PASSENGER_COLORS = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f78c6b', '#c77dff', '#90be6d', '#f3722c'];

export const PICKUP_RADIUS = 52;
export const DELIVER_RADIUS = 56;

export function createPassenger(rng, stalls, id) {
  const from = rng.pick(stalls);
  let to = rng.pick(stalls);
  let guard = 0;
  while (to.id === from.id && guard < 20) {
    to = rng.pick(stalls);
    guard++;
  }
  const front = stallFront(from);
  const dest = stallFront(to);
  const dist = Math.hypot(dest.x - front.x, dest.y - front.y);
  return {
    id,
    name: rng.pick(PASSENGER_NAMES),
    color: rng.pick(PASSENGER_COLORS),
    fromStall: from,
    toStall: to,
    x: front.x + rng.range(-24, 24),
    y: front.y,
    destX: dest.x,
    destY: dest.y,
    patience: 100,
    maxPatience: 100,
    fare: baseFare(dist),
    state: 'waiting', // waiting | aboard | done | left
    waveBob: rng.next() * Math.PI * 2,
    leftTimer: 0,
  };
}

/** Patience terkuras: lebih cepat saat macet (becak pelan) dan hujan. */
export function drainPatience(passenger, dt, becakSpeed, inCrowd, rainy) {
  let rate = PATIENCE_DRAIN_PER_SECOND;
  if (becakSpeed < 70) rate *= 1.5; // terjebak macet
  if (inCrowd) rate *= 1.25;
  if (rainy) rate *= 1.3;
  passenger.patience = Math.max(0, passenger.patience - rate * dt);
  return passenger.patience;
}

/** Penumpang yang patience-nya habis pergi dengan kesal. */
export function passengerLeft(passenger) {
  passenger.state = 'left';
  passenger.leftTimer = 1.2;
}

/** Apakah becak cukup dekat untuk menjemput? */
export function canPickup(passenger, becakX, becakY) {
  if (passenger.state !== 'waiting') return false;
  const dx = passenger.x - becakX;
  const dy = passenger.y - becakY;
  return dx * dx + dy * dy < PICKUP_RADIUS * PICKUP_RADIUS;
}

/** Apakah becak sampai di tujuan penumpang yang dibawa? */
export function canDeliver(passenger, becakX, becakY) {
  if (passenger.state !== 'aboard') return false;
  const dx = passenger.destX - becakX;
  const dy = passenger.destY - becakY;
  return dx * dx + dy * dy < DELIVER_RADIUS * DELIVER_RADIUS;
}
