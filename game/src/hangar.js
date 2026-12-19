// hangar.js — career state: money, refits owned, feats, damage carried over.
import { REFITS } from './data-sorties.js';

const KEY = 'lantern-reach-career-v1';

export function freshCareer() {
  return { money: 240, refits: [], feats: [], completed: 0, damage: 0,
           sortieIndex: 0, aircraftIndex: 1, log: [] };
}

export function loadCareer() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...freshCareer(), ...JSON.parse(raw) };
  } catch { /* offline / private mode: fly without saving */ }
  return freshCareer();
}

export function saveCareer(career) {
  try { localStorage.setItem(KEY, JSON.stringify(career)); } catch { /* ignore */ }
}

export function buyRefit(career, refitId) {
  const refit = REFITS.find((r) => r.id === refitId);
  if (!refit || career.refits.includes(refitId) || career.money < refit.cost) return false;
  career.money -= refit.cost;
  career.refits.push(refitId);
  return true;
}

export function repairAircraft(career, mods) {
  const bill = Math.round(career.damage * 3.2 * (mods ? mods.repair : 1));
  if (career.damage <= 0 || career.money < bill) return 0;
  career.money -= bill;
  career.damage = 0;
  return bill;
}
