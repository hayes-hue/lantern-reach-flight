// landing-grader.js — touchdown judged on sink, speed, alignment, cargo, fuel.
import { clamp, weightFactor } from './flight-model.js';

export function gradeLanding(flight) {
  const sink = Math.abs(Math.min(0, flight.vsi));            // m/s at touchdown
  const speedOver = Math.max(0, flight.speedKmh - 150);
  const align = Math.abs(flight.lateral);                     // 0 = centreline
  const parts = {
    touchdown: clamp(100 - sink * 22, 0, 100),
    speed: clamp(100 - speedOver * 1.1, 0, 100),
    alignment: clamp(100 - align * 95, 0, 100),
    rings: flight.rings.length ? flight.ringHits / flight.rings.length * 100 : 100,
    cargo: clamp(100 - flight.cargoShifted * 55 - (flight.sortie.cargoKg > 300 ? sink * 4 : 0), 0, 100),
    fuelReserve: clamp(flight.fuelL / flight.fuelCap * 160, 0, 100),
    airframe: clamp(100 - flight.damage / flight.hullMax * 130, 0, 100),
  };
  let score = parts.touchdown * 0.30 + parts.alignment * 0.18 + parts.speed * 0.12
    + parts.rings * 0.12 + parts.cargo * 0.12 + parts.fuelReserve * 0.06 + parts.airframe * 0.10;
  if (flight.crashed) score = Math.min(score, 22);
  if (flight.diverted) score = Math.min(score, 88); // safe, but not the delivery promised
  const grade = score >= 90 ? 'S' : score >= 78 ? 'A' : score >= 62 ? 'B' : score >= 45 ? 'C' : 'D';

  // hard arrivals bend the aeroplane; oleo gear and light cargo forgive
  const landingDamage = Math.round(clamp((sink - 1.6) * 7 + speedOver * 0.12 + align * 6, 0, 60)
    * flight.mods.landingDamage * (0.7 + weightFactor(flight) * 0.6));
  const rollM = Math.round(180 + flight.speedKmh * 2.1 + weightFactor(flight) * 260 - (flight.braking ? 140 : 0));

  const gross = flight.crashed ? 0 : Math.round(flight.sortie.pay * (flight.diverted ? 0.55 : 1)
    * (0.55 + score / 100 * 0.65));
  const ringBonus = flight.ringHits * 12;
  const repairBill = Math.round(landingDamage * 3.2 * flight.mods.repair);
  return { sink, parts, score: Math.round(score), grade, landingDamage, rollM,
           gross, ringBonus, repairBill, net: gross + ringBonus - repairBill };
}

export function gradeWord(grade) {
  return { S:'Silk. The beacon keeper applauded.', A:'A proper mail-pilot landing.',
           B:'Firm, honest, cargo intact.', C:'Arrived. The aeroplane has opinions.',
           D:'Walked away from it. That is the good news.' }[grade];
}
