// main.js — LANTERN REACH: dawn mail flights through the storm season.
// State machine: hangar -> flight -> (front decision) -> report -> hangar.
// ?shot=hangar|flight|storm|report&seed=1 stages real states for screenshots.
import { SORTIES, AIRCRAFT, REFITS, FEATS, FRONTS, ALTERNATES } from './data-sorties.js';
import { createFlight, stepFlight, refitMods, stallSpeed, clamp } from './flight-model.js';
import { frontBand } from './weather-fronts.js';
import { gradeLanding } from './landing-grader.js';
import { buildReport, featsEarned } from './crash-investigator.js';
import { loadCareer, saveCareer, buyRefit, repairAircraft } from './hangar.js';
import { recordSortie, logSummary } from './career-log.js';
import { drawScene } from './terrain-render.js';
import { drawInstrumentPanel, drawTopHud, panel, text, roundRect, INK, AMBER, DIM, GOOD, WARN, BAD, LINE } from './hud-instruments.js';
import { ensureAudio, updateAudio, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1280; canvas.height = 720;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

let career = loadCareer();
let screen = 'hangar';           // hangar | flight | decision | report | log
let flight = null, result = null, reportLines = [], newFeats = [];
let paused = false, buttons = [], notice = '';
const keys = {};
let simT = 0, lastTs = performance.now();

const sortie = () => SORTIES[career.sortieIndex];
const aircraft = () => AIRCRAFT[career.aircraftIndex];
const mods = () => refitMods(career.refits, REFITS);

function launch() {
  flight = createFlight({ ...sortie() }, aircraft(), mods(), career.damage);
  flight.startDamage = career.damage;
  flight.speedKmh = 42; flight.throttle = 0.68;   // rolling start on the strip
  flight.events.push({ t: 0, text: `Rolled out of ${sortie().from} before dawn, ${sortie().cargo} aboard (${sortie().cargoKg} kg).` });
  flight.events.push({ t: 0, text: `${FRONTS[sortie().front].name} reported mid-route, crosswind ${sortie().windKt} kt.` });
  screen = 'flight'; paused = false; notice = '';
  ensureAudio();
}

function decide(choice) {
  flight.decisionMade = true; flight.decision = choice;
  if (choice === 'divert') {
    flight.diverted = true;
    flight.alternate = ALTERNATES[career.sortieIndex % ALTERNATES.length];
    const extra = Math.round(flight.sortie.distKm * 0.28);
    flight.sortie.distKm += extra;
    flight.events.push({ t: flight.time, text: `Diverted to ${flight.alternate} (+${extra} km, half pay). Pride is cheaper than a funeral.` });
  } else {
    flight.events.push({ t: flight.time, text: `Pressed on into the ${FRONTS[flight.sortie.front].name}. The mail must go through.` });
  }
  screen = 'flight';
}

function finishFlight(crashed) {
  flight.crashed = crashed; flight.landed = true;
  result = gradeLanding(flight);
  newFeats = featsEarned(flight, result, career);
  reportLines = buildReport(flight, result);
  if (!SHOT) {
    career.money = Math.max(0, career.money + result.net);
    career.damage = Math.min(flight.hullMax, flight.damage + result.landingDamage);
    if (!crashed) career.completed++;
    career.feats.push(...newFeats);
    recordSortie(career, flight, result);
    saveCareer(career);
  }
  screen = 'report';
}

function stepFlightScreen(dt) {
  const input = {
    pitch: (keys.ArrowUp || keys.KeyW ? 1 : 0) + (keys.ArrowDown || keys.KeyS ? -1 : 0),
    roll: (keys.ArrowRight || keys.KeyD ? 1 : 0) + (keys.ArrowLeft || keys.KeyA ? -1 : 0),
    throttleDelta: (keys.ShiftLeft || keys.ShiftRight || keys.Equal ? 1 : 0)
      + (keys.ControlLeft || keys.ControlRight || keys.Minus ? -1 : 0),
  };
  flight.braking = !!keys.Space;
  const weather = stepFlight(flight, input, dt);
  flight.inFront = weather.inFront;
  flight.frontName = FRONTS[flight.sortie.front].name;
  updateAudio(flight);

  if (!flight.decisionMade && flight.progress >= frontBand(flight.sortie).start && flight.airborne) {
    screen = 'decision'; return;
  }
  if (flight.airborne && flight.progress >= 1.0 && flight.altM > 150) {
    flight.distKm = flight.sortie.distKm * 0.9; flight.progress = 0.9;
    flight.events.push({ t: flight.time, text: 'Too high over the strip — went around for another approach.' });
    notice = 'TOO HIGH — GO AROUND';
  }
  if (flight.airborne && flight.altM <= 1.5 && flight.vsi <= 0.2 && flight.time > 4) {
    const atDest = flight.progress >= 0.965;
    const sink = Math.abs(Math.min(0, flight.vsi));
    const crashed = sink > 5.2 || flight.speedKmh > 215 || (!atDest && sink > 3.4);
    if (!atDest && !crashed) flight.events.push({ t: flight.time, text: 'Put her down short of destination — cargo ferried the last miles by boat.' });
    finishFlight(crashed);
  }
}

// ---------------------------------------------------------------- rendering
function backdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#0a1a30'); g.addColorStop(0.7, '#10263f'); g.addColorStop(1, '#1c3350');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(255,190,110,0.16)'; ctx.fillRect(0, 700, 1280, 20);
}
function button(x, y, w, h, label, action, primary = false) {
  buttons.push({ x, y, w, h, action });
  ctx.fillStyle = primary ? AMBER : 'rgba(20,42,68,0.95)';
  ctx.strokeStyle = primary ? '#ffd9a0' : LINE; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 7); ctx.fill(); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 6, 15, primary ? '#23160a' : INK, 'center', true);
}
function wrap(str, x, y, maxChars, size, color, lh = 17) {
  const words = str.split(' '); let line = '', yy = y;
  for (const w of words) {
    if ((line + ' ' + w).trim().length > maxChars) { text(ctx, line.trim(), x, yy, size, color); yy += lh; line = w; }
    else line += ' ' + w;
  }
  if (line.trim()) text(ctx, line.trim(), x, yy, size, color);
  return yy + lh;
}

function drawHangar() {
  backdrop();
  text(ctx, 'LANTERN REACH', 640, 46, 40, AMBER, 'center', true);
  text(ctx, '9 sorties · 3 aircraft · 14 refits · 16 feats · 3 storm fronts — dawn mail flights through the storm season',
       640, 72, 15.5, INK, 'center', true);
  // left: sorties
  panel(ctx, 22, 88, 396, 512, 'SORTIES — ↑↓ or click');
  SORTIES.forEach((s, i) => {
    const y = 116 + i * 53, sel = i === career.sortieIndex;
    buttons.push({ x: 30, y: y - 4, w: 380, h: 50, action: () => { career.sortieIndex = i; } });
    if (sel) { ctx.fillStyle = 'rgba(255,179,71,0.16)'; roundRect(ctx, 30, y - 4, 380, 50, 6); ctx.fill();
               ctx.strokeStyle = AMBER; ctx.stroke(); }
    text(ctx, `${i + 1}. ${s.name}`, 42, y + 14, 15.5, sel ? AMBER : INK, 'left', true);
    text(ctx, `${s.from} → ${s.to} · ${s.distKm}km · ${s.cargoKg}kg · ${FRONTS[s.front].glyph} ${s.windKt}kt`,
         42, y + 34, 12.5, DIM);
    text(ctx, `${s.pay}cr`, 400, y + 14, 15, GOOD, 'right', true);
  });
  // middle: aircraft + briefing + career
  panel(ctx, 432, 88, 396, 512, 'AIRCRAFT — ←→ or click');
  AIRCRAFT.forEach((a, i) => {
    const y = 116 + i * 86, sel = i === career.aircraftIndex;
    buttons.push({ x: 440, y: y - 4, w: 380, h: 80, action: () => { career.aircraftIndex = i; } });
    if (sel) { ctx.fillStyle = 'rgba(255,179,71,0.16)'; roundRect(ctx, 440, y - 4, 380, 80, 6); ctx.fill();
               ctx.strokeStyle = AMBER; ctx.stroke(); }
    ctx.fillStyle = a.color; ctx.fillRect(452, y + 4, 14, 14);
    text(ctx, a.name, 474, y + 17, 16.5, sel ? AMBER : INK, 'left', true);
    text(ctx, a.role, 812, y + 17, 12.5, DIM, 'right');
    text(ctx, `cruise ${a.cruiseKmh}km/h · tank ${a.fuelL}L · burn ${a.burnLph}L/h · load ${a.payloadKg}kg`, 452, y + 40, 12.5, INK);
    text(ctx, `stall ${a.stallKmh}km/h · hull ${a.hull} · ${a.desc}`, 452, y + 59, 12, DIM);
  });
  const s = sortie();
  panel(ctx, 440, 380, 380, 104);
  text(ctx, `BRIEFING: ${s.cargo}`, 452, 404, 14, AMBER, 'left', true);
  wrap(`${FRONTS[s.front].name} mid-route. ${s.note} Alternate strip available — diverting halves the pay but keeps you alive.`,
       452, 426, 46, 13, INK);
  const sum = logSummary(career);
  text(ctx, `CAREER  ${career.money} cr · flown ${sum.flown} · S x${sum.sGrades} · dmg ${Math.round(career.damage)}`,
       452, 516, 14.5, INK, 'left', true);
  text(ctx, `feats ${career.feats.length}/16 · refits ${career.refits.length}/14`, 452, 540, 13.5, DIM);
  button(440, 552, 228, 40, '✈  LAUNCH  (Enter)', launch, true);
  button(678, 552, 142, 40, career.damage > 0 ? 'REPAIR' : 'LOGBOOK (L)', () => {
    if (career.damage > 0) { const b = repairAircraft(career, mods()); notice = b ? `Repaired for ${b} cr.` : 'Not enough credits to repair.'; saveCareer(career); }
    else screen = 'log';
  });
  // right: refits + feats
  panel(ctx, 842, 88, 416, 512, 'REFITS — click to buy');
  REFITS.forEach((r, i) => {
    const y = 112 + i * 24.5, owned = career.refits.includes(r.id);
    const afford = career.money >= r.cost;
    buttons.push({ x: 850, y: y - 3, w: 400, h: 25, action: () => {
      if (buyRefit(career, r.id)) { notice = `Fitted: ${r.name}.`; saveCareer(career); }
      else if (!owned) notice = `Need ${r.cost} cr for ${r.name}.`;
    } });
    text(ctx, owned ? '✓' : '·', 856, y + 13, 14, owned ? GOOD : DIM, 'left', true);
    text(ctx, r.name, 876, y + 13, 13.5, owned ? GOOD : INK, 'left', owned);
    text(ctx, r.text, 1052, y + 13, 11.5, DIM);
    text(ctx, owned ? 'OWNED' : `${r.cost}cr`, 1246, y + 13, 12.5, owned ? GOOD : afford ? WARN : BAD, 'right', true);
  });
  text(ctx, 'FEATS', 854, 470, 12.5, AMBER, 'left', true);
  FEATS.forEach((f, i) => {
    const x = 854 + (i % 2) * 202, y = 490 + Math.floor(i / 2) * 15.5;
    const got = career.feats.includes(f.id);
    text(ctx, `${got ? '★' : '☆'} ${f.name}`, x, y, 11.5, got ? WARN : DIM, 'left', got);
  });
  text(ctx, notice || 'W/S pitch · A/D roll · Shift/Ctrl throttle · Space brake · P pause · R restart · M mute',
       640, 632, 14.5, notice ? WARN : DIM, 'center', !!notice);
  text(ctx, 'Fuel, engine heat, cargo weight, damage, icing and crosswind all bite each other. Land soft, land centred, watch the gauges.',
       640, 660, 13.5, DIM, 'center');
}

function drawFlight(t) {
  drawScene(ctx, flight, t);
  drawTopHud(ctx, flight);
  drawInstrumentPanel(ctx, flight, stallSpeed(flight));
  if (!flight.airborne) {
    panel(ctx, 390, 150, 500, 64);
    text(ctx, 'TAKE OFF: Shift = throttle up, then W / ↑ to climb', 640, 178, 17, AMBER, 'center', true);
    text(ctx, `stall ${Math.round(stallSpeed(flight))} km/h with ${flight.sortie.cargoKg} kg aboard`, 640, 202, 13.5, DIM, 'center');
  } else if (flight.progress > 0.86) {
    text(ctx, 'FINAL APPROACH — S/↓ descend · Shift/Ctrl throttle · Space brake', 640, 118, 16, AMBER, 'center', true);
  }
  if (notice) text(ctx, notice, 640, 146, 18, BAD, 'center', true);
  if (paused) {
    ctx.fillStyle = 'rgba(6,12,24,0.6)'; ctx.fillRect(0, 0, 1280, 720);
    text(ctx, 'PAUSED — P to resume', 640, 350, 34, AMBER, 'center', true);
  }
}

function drawDecision(t) {
  drawScene(ctx, flight, t);
  drawTopHud(ctx, flight);
  drawInstrumentPanel(ctx, flight, stallSpeed(flight));
  ctx.fillStyle = 'rgba(6,12,24,0.45)'; ctx.fillRect(0, 0, 1280, 720);
  const front = FRONTS[flight.sortie.front];
  panel(ctx, 290, 128, 700, 330);
  text(ctx, `${front.glyph}  FRONT DECISION`, 640, 172, 30, BAD, 'center', true);
  text(ctx, `${front.name} ahead · crosswind ${flight.sortie.windKt} kt · cargo ${flight.sortie.cargo}`, 640, 200, 15, INK, 'center', true);
  wrap(front.text, 340, 230, 76, 14.5, INK, 20);
  text(ctx, `fuel ${flight.fuelL.toFixed(0)}/${flight.fuelCap}L · engine ${Math.round(flight.tempC)}°C · damage ${Math.round(flight.damage)}/${flight.hullMax} · ice ${Math.round(flight.ice * 100)}%`,
       640, 292, 15, flight.tempC > 110 || flight.fuelL < flight.fuelCap * 0.25 ? BAD : WARN, 'center', true);
  button(330, 316, 300, 86, '', () => decide('continue'), true);
  text(ctx, '[1] PRESS ON', 480, 348, 20, '#23160a', 'center', true);
  text(ctx, 'full pay · turbulence, icing,', 480, 372, 13, '#4a3418', 'center');
  text(ctx, 'crosswind and hot engine ahead', 480, 390, 13, '#4a3418', 'center');
  button(650, 316, 300, 86, '', () => decide('divert'));
  text(ctx, '[2] DIVERT', 800, 348, 20, AMBER, 'center', true);
  text(ctx, `alternate strip · +${Math.round(flight.sortie.distKm * 0.28)} km · half pay`, 800, 372, 13, INK, 'center');
  text(ctx, 'calm air, more fuel burned', 800, 390, 13, DIM, 'center');
  text(ctx, 'The beacon keepers are watching. Choose like a mail pilot, not a gambler.', 640, 436, 13.5, DIM, 'center');
}

function drawReport() {
  backdrop();
  const dest = flight.diverted ? flight.alternate : flight.sortie.to;
  text(ctx, flight.crashed ? 'AIRCRAFT DOWN' : `DELIVERED — ${dest.toUpperCase()}`, 640, 52, 34,
       flight.crashed ? BAD : AMBER, 'center', true);
  text(ctx, `${flight.sortie.name} · ${flight.aircraft.name} · ${flight.sortie.cargo} (${flight.sortie.cargoKg} kg)`,
       640, 80, 15, DIM, 'center');
  // grade medallion
  ctx.fillStyle = 'rgba(255,179,71,0.14)'; ctx.strokeStyle = AMBER; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(150, 196, 82, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  text(ctx, result.grade, 150, 222, 84, AMBER, 'center', true);
  text(ctx, `score ${result.score}/100`, 150, 306, 16, INK, 'center', true);
  // score breakdown
  panel(ctx, 262, 112, 430, 300, 'LANDING SCORECARD');
  const rows = [['Touchdown softness', result.parts.touchdown], ['Centreline alignment', result.parts.alignment],
    ['Approach speed', result.parts.speed], ['Navigation rings', result.parts.rings],
    ['Cargo condition', result.parts.cargo], ['Fuel reserve', result.parts.fuelReserve],
    ['Airframe intact', result.parts.airframe]];
  rows.forEach(([label, v], i) => {
    const y = 152 + i * 36;
    text(ctx, label, 282, y, 14, INK);
    ctx.fillStyle = '#12263f'; roundRect(ctx, 282, y + 7, 300, 12, 3); ctx.fill();
    ctx.fillStyle = v >= 80 ? GOOD : v >= 55 ? WARN : BAD;
    roundRect(ctx, 282, y + 7, 300 * v / 100, 12, 3); ctx.fill();
    text(ctx, `${Math.round(v)}`, 594, y + 18, 14, INK, 'left', true);
  });
  // ledger
  panel(ctx, 262, 428, 430, 168, 'LEDGER');
  const ledger = [[flight.diverted ? 'Delivery pay (diverted, half)' : 'Delivery pay', result.gross],
    [`Ring bonus x${flight.ringHits}`, result.ringBonus], ['Repair bill', -result.repairBill]];
  ledger.forEach(([label, v], i) => {
    text(ctx, label, 282, 466 + i * 30, 14.5, INK);
    text(ctx, `${v >= 0 ? '+' : ''}${v} cr`, 672, 466 + i * 30, 14.5, v >= 0 ? GOOD : BAD, 'right', true);
  });
  text(ctx, 'NET', 282, 574, 17, AMBER, 'left', true);
  text(ctx, `${result.net >= 0 ? '+' : ''}${result.net} cr  ·  balance ${career.money} cr`, 672, 574, 17, AMBER, 'right', true);
  if (newFeats.length) {
    text(ctx, '★ FEAT UNLOCKED', 150, 356, 15, WARN, 'center', true);
    newFeats.forEach((id, i) => {
      const f = FEATS.find((x) => x.id === id);
      text(ctx, f ? f.name : id, 150, 382 + i * 24, 15, INK, 'center', true);
    });
  }
  // WHAT HAPPENED
  panel(ctx, 716, 112, 542, 484, 'WHAT HAPPENED — FLIGHT RECORDER');
  let y = 148;
  for (const line of reportLines.slice(-11)) {
    text(ctx, `T+${Math.floor(line.t / 60)}:${String(Math.floor(line.t % 60)).padStart(2, '0')}`, 736, y, 12.5, AMBER, 'left', true);
    y = wrap(line.text, 796, y, 56, 13.5, INK, 20) + 11;
    if (y > 578) break;
  }
  button(262, 622, 300, 48, 'NEXT SORTIE  (Enter)', () => {
    career.sortieIndex = Math.min(SORTIES.length - 1, career.sortieIndex + 1); screen = 'hangar';
  }, true);
  button(582, 622, 220, 48, 'HANGAR', () => { screen = 'hangar'; });
  button(822, 622, 220, 48, 'FLY AGAIN (R)', launch);
  text(ctx, 'Spend the pay on refits in the hangar — every one changes a real gauge.', 640, 696, 13, DIM, 'center');
}

function drawLog() {
  backdrop();
  text(ctx, 'PILOT LOGBOOK', 640, 64, 34, AMBER, 'center', true);
  panel(ctx, 240, 96, 800, 500);
  if (!career.log.length) text(ctx, 'No sorties flown yet. The dawn is waiting.', 640, 200, 16, DIM, 'center');
  career.log.slice(0, 14).forEach((e, i) => {
    const y = 140 + i * 32;
    text(ctx, e.sortie, 272, y, 15, INK, 'left', true);
    text(ctx, `${e.aircraft} · rings ${e.rings}${e.diverted ? ' · DIVERTED' : ''}${e.crashed ? ' · DOWN' : ''}`, 272, y + 18, 12, DIM);
    text(ctx, `${e.grade}  ${e.score}`, 900, y, 17, AMBER, 'right', true);
    text(ctx, `${e.net >= 0 ? '+' : ''}${e.net} cr`, 1010, y, 15, e.net >= 0 ? GOOD : BAD, 'right', true);
  });
  button(520, 622, 240, 46, 'BACK TO HANGAR', () => { screen = 'hangar'; }, true);
}

// ------------------------------------------------------------------- staging
function stageShot(name) {
  career = { money: 860, refits: ['tank', 'cowl', 'boots', 'gyro', 'flaps'],
    feats: ['first-flight', 'storm-rider', 'rings', 'cool-head', 'greased', 'heavy'],
    completed: 3, damage: 12, sortieIndex: 4, aircraftIndex: 1,
    log: [{ sortie: 'Ice Over the Reach', aircraft: 'Kestrel "Heron"', grade: 'A', score: 84, net: 318, rings: '6/6' }] };
  if (name === 'hangar') { screen = 'hangar'; return; }
  if (name === 'flight' || name === 'storm' || name === 'report') {
    career.sortieIndex = name === 'report' ? 5 : 4;
    launch();
    Object.assign(flight, { airborne: true, time: 214, speedKmh: 198, altM: 468, vsi: 1.2,
      heading: 87, lateral: 0.42, bank: 0.20, pitch: 0.10, throttle: 0.72,
      fuelL: 76, tempC: 97, damage: 12, ringHits: 4, progress: 0.88,
      distKm: flight.sortie.distKm * 0.88 });
    flight.rings.forEach((r, i) => { r.passed = i < 4 ? true : null; });
    if (flight.rings[4]) Object.assign(flight.rings[4], { at: 0.935, x: 0.42, altM: 470 });
    if (flight.rings[5]) Object.assign(flight.rings[5], { at: 0.97, x: -0.15, altM: 380 });
    flight.weather = { inFront: false, visibility: 1, turbulence: 0.12, gust: 0.2, crosswindKt: 8 };
    screen = 'flight';
  }
  if (name === 'storm') {
    Object.assign(flight, { progress: 0.52, distKm: flight.sortie.distKm * 0.52, speedKmh: 174,
      altM: 642, vsi: -2.4, bank: -0.32, pitch: -0.05, throttle: 0.94, fuelL: 41,
      tempC: 117, damage: 34, ice: 0.22, heading: 96, lateral: 0.34, inFront: true,
      frontName: FRONTS[flight.sortie.front].name });
    flight.weather = { inFront: true, visibility: 0.6, turbulence: 1, gust: 0.7, crosswindKt: 33 };
    screen = 'decision';
  }
  if (name === 'report') {
    Object.assign(flight, { time: 232, progress: 1, distKm: flight.sortie.distKm, speedKmh: 132, altM: 0,
      vsi: -0.8, lateral: 0.05, throttle: 0.12, fuelL: 44, tempC: 88, damage: 12,
      ringHits: 6, decision: 'continue', decisionMade: true, maxTempC: 109, braking: true });
    flight.rings.forEach((r, i) => { r.passed = i < 6; });
    flight.events = [
      { t: 0, text: 'Rolled out of Saint Brine before dawn, fever serum (cold box) aboard (160 kg).' },
      { t: 38, text: 'Lifted off Saint Brine with 160 kg aboard.' },
      { t: 96, text: 'Threaded navigation ring 3/7.' },
      { t: 151, text: 'Pressed on into the Rain Curtain Front. The mail must go through.' },
      { t: 188, text: 'Engine overheated — power derated. Throttle back or dive to cool her.' },
      { t: 226, text: 'Threaded navigation ring 6/7.' },
    ];
    finishFlight(false);
    newFeats = ['storm-rider', 'greased'];
    career.money = 860 + result.net;
  }
}

// --------------------------------------------------------------------- input
addEventListener('keydown', (e) => {
  keys[e.code] = true; ensureAudio();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyM') notice = toggleMute() ? 'Sound off.' : 'Sound on.';
  if (screen === 'hangar') {
    if (e.code === 'ArrowDown' || e.code === 'KeyS') career.sortieIndex = clamp(career.sortieIndex + 1, 0, 8);
    if (e.code === 'ArrowUp' || e.code === 'KeyW') career.sortieIndex = clamp(career.sortieIndex - 1, 0, 8);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') career.aircraftIndex = clamp(career.aircraftIndex + 1, 0, 2);
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') career.aircraftIndex = clamp(career.aircraftIndex - 1, 0, 2);
    if (e.code === 'Enter') launch();
    if (e.code === 'KeyL') screen = 'log';
  } else if (screen === 'decision') {
    if (e.code === 'Digit1' || e.code === 'KeyC') decide('continue');
    if (e.code === 'Digit2' || e.code === 'KeyV') decide('divert');
  } else if (screen === 'flight') {
    if (e.code === 'KeyP') paused = !paused;
    if (e.code === 'KeyR') launch();
  } else if (screen === 'report') {
    if (e.code === 'Enter') { career.sortieIndex = Math.min(8, career.sortieIndex + 1); screen = 'hangar'; }
    if (e.code === 'KeyR') launch();
  } else if (screen === 'log' && (e.code === 'Escape' || e.code === 'Enter')) screen = 'hangar';
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
canvas.addEventListener('click', (e) => {
  ensureAudio();
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * 1280 / r.width, y = (e.clientY - r.top) * 720 / r.height;
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.action(); break; }
  }
});

if (SHOT) stageShot(SHOT);

function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000); lastTs = ts;
  if (!SHOT) simT += dt;
  buttons = [];
  if (screen === 'flight' && !paused && !SHOT) stepFlightScreen(dt);
  const t = SHOT ? 12.4 : simT;
  if (screen === 'hangar') drawHangar();
  else if (screen === 'flight') drawFlight(t);
  else if (screen === 'decision') drawDecision(t);
  else if (screen === 'report') drawReport();
  else if (screen === 'log') drawLog();
  document.getElementById('status').textContent =
    `Lantern Reach, ${screen} screen. ${isMuted() ? 'Muted.' : ''}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
