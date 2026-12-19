// crash-investigator.js — builds the post-flight WHAT HAPPENED report and
// decides which of the 16 feats this flight earned.
import { gradeWord } from './landing-grader.js';

export function buildReport(flight, result) {
  const lines = flight.events.map((e) => ({ t: e.t, text: e.text }));
  const dest = flight.diverted ? flight.alternate : flight.sortie.to;
  if (flight.crashed) {
    lines.push({ t: flight.time, text: `Came down short of ${dest}. Cargo ${flight.sortie.cargo} recovered by boat.` });
  } else {
    lines.push({ t: flight.time, text: `Touched down at ${dest} sinking ${result.sink.toFixed(1)} m/s, rolled ${result.rollM} m.` });
  }
  lines.push({ t: flight.time, text: `Peak engine temperature ${Math.round(flight.maxTempC)}°C; fuel remaining ${flight.fuelL.toFixed(0)} L of ${flight.fuelCap} L.` });
  if (flight.icePeak) lines.push({ t: flight.time, text: 'Wings carried a full load of ice at the worst of the front.' });
  if (result.landingDamage > 0) lines.push({ t: flight.time, text: `Landing bent the airframe (+${result.landingDamage} damage, repair ${result.repairBill} cr).` });
  lines.push({ t: flight.time, text: `Verdict ${result.grade} — ${gradeWord(result.grade)}` });
  return lines.sort((a, b) => a.t - b.t);
}

export function featsEarned(flight, result, career) {
  const earned = [];
  const delivered = !flight.crashed;
  const add = (id, ok) => { if (ok && !career.feats.includes(id)) earned.push(id); };
  add('first-flight', delivered);
  add('s-grade', result.grade === 'S');
  add('storm-rider', delivered && flight.decision === 'continue');
  add('wise-divert', delivered && flight.diverted);
  add('fumes', delivered && flight.fuelL / flight.fuelCap < 0.08);
  add('heavy', delivered && flight.sortie.cargoKg >= 300);
  add('rings', flight.ringHits === flight.rings.length && flight.rings.length > 0);
  add('icebreaker', delivered && flight.icePeak);
  add('cool-head', delivered && !flight.overheated);
  add('unscratched', delivered && result.landingDamage === 0 && flight.damage <= flight.startDamage);
  add('rich', career.money + result.net >= 1500);
  add('fleet', career.refits.length >= 7);
  add('veteran', career.completed + (delivered ? 1 : 0) >= 5);
  add('final', delivered && flight.sortie.id === 's9');
  add('greased', delivered && result.sink < 1);
  add('deadstick', delivered && flight.engineOut);
  return earned;
}
