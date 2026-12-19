// hud-instruments.js — the lit instrument panel: every simulated system
// gets a visible gauge, amber on deep blue, one monospace instrument face.

export const INK = '#f2e7cf', AMBER = '#ffb347', DIM = '#9db4c6', PANEL = 'rgba(8,18,34,0.88)',
  GOOD = '#8fd18a', WARN = '#ffd166', BAD = '#ff7a66', LINE = '#35506e';
export const FONT = '"Courier New", ui-monospace, monospace';

export function text(ctx, str, x, y, size = 15, color = INK, align = 'left', bold = false) {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
  ctx.fillText(str, x, y);
}

export function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PANEL; ctx.strokeStyle = LINE; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 8); ctx.fill(); ctx.stroke();
  if (title) text(ctx, title, x + 12, y + 21, 12.5, AMBER, 'left', true);
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// A round dial with a needle, red arc near the limit.
export function gauge(ctx, cx, cy, r, label, value, min, max, unit, dangerAbove = null, dangerBelow = null) {
  const frac = Math.max(0, Math.min(1, (value - min) / (max - min)));
  ctx.fillStyle = '#0d1d33'; ctx.strokeStyle = AMBER; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#54708c'; ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7));
    ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2)); ctx.stroke();
  }
  if (dangerAbove !== null) arcBand(ctx, cx, cy, r - 4, (dangerAbove - min) / (max - min), 1, BAD);
  if (dangerBelow !== null) arcBand(ctx, cx, cy, r - 4, 0, (dangerBelow - min) / (max - min), BAD);
  const a = Math.PI * 0.75 + frac * Math.PI * 1.5;
  const danger = (dangerAbove !== null && value > dangerAbove) || (dangerBelow !== null && value < dangerBelow);
  ctx.strokeStyle = danger ? BAD : AMBER; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9)); ctx.stroke();
  ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
  text(ctx, label, cx, cy + r * 0.52, 10.5, DIM, 'center', true);
  text(ctx, `${Math.round(value)}${unit}`, cx, cy + r + 15, 13, danger ? BAD : INK, 'center', true);
}
function arcBand(ctx, cx, cy, r, f0, f1, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 3.5; ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.75 + f0 * Math.PI * 1.5, Math.PI * 0.75 + f1 * Math.PI * 1.5);
  ctx.stroke();
}

export function bar(ctx, x, y, w, label, frac, color, valueText) {
  text(ctx, label, x, y + 4, 11.5, DIM, 'left', true);
  ctx.fillStyle = '#12263f'; roundRect(ctx, x + 86, y - 8, w, 13, 3); ctx.fill();
  if (frac > 0.01) { ctx.fillStyle = color; roundRect(ctx, x + 86, y - 8, Math.max(3, w * Math.min(1, frac)), 13, 3); ctx.fill(); }
  text(ctx, valueText, x + 92 + w, y + 4, 12.5, INK, 'left', true);
}

export function drawInstrumentPanel(ctx, flight, stallKmh) {
  const y = 560;
  panel(ctx, 18, y, 1244, 146);
  gauge(ctx, 92, y + 62, 44, 'FUEL', flight.fuelL, 0, flight.fuelCap, 'L', null, flight.fuelCap * 0.18);
  gauge(ctx, 212, y + 62, 44, 'ENGINE', flight.tempC, 40, 140, '°C', 112, null);
  gauge(ctx, 332, y + 62, 44, 'AIRSPEED', flight.speedKmh, 0, 320, '', null, stallKmh);
  gauge(ctx, 452, y + 62, 44, 'ALTITUDE', flight.altM, 0, 2000, 'm');
  // artificial horizon
  const hx = 572, hy = y + 62;
  ctx.save(); ctx.beginPath(); ctx.arc(hx, hy, 44, 0, Math.PI * 2); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-flight.bank * 0.7);
  ctx.fillStyle = '#2c5f8a'; ctx.fillRect(-60, -70 + flight.pitch * 26, 120, 70);
  ctx.fillStyle = '#4a3b28'; ctx.fillRect(-60, flight.pitch * 26, 120, 70);
  ctx.restore();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy, 44, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = AMBER; ctx.beginPath();
  ctx.moveTo(hx - 26, hy); ctx.lineTo(hx - 8, hy); ctx.moveTo(hx + 8, hy); ctx.lineTo(hx + 26, hy); ctx.stroke();
  text(ctx, 'HORIZON', hx, hy + 59, 10.5, DIM, 'center', true);
  // right-hand bars: throttle, damage, ice, cargo
  const bx = 660;
  bar(ctx, bx, y + 30, 190, 'THROTTLE', flight.throttle, AMBER, `${Math.round(flight.throttle * 100)}%`);
  const dmgFrac = flight.damage / flight.hullMax;
  bar(ctx, bx, y + 58, 190, 'DAMAGE', dmgFrac, dmgFrac > 0.5 ? BAD : WARN, `${Math.round(flight.damage)}/${flight.hullMax}`);
  bar(ctx, bx, y + 86, 190, 'WING ICE', flight.ice, flight.ice > 0.5 ? BAD : '#bfe6f2', `${Math.round(flight.ice * 100)}%`);
  bar(ctx, bx, y + 114, 190, 'CARGO', flight.sortie.cargoKg / flight.aircraft.payloadKg, GOOD,
      `${flight.sortie.cargoKg}kg${flight.cargoShifted > 0.25 ? ' SHIFTED' : ''}`);
  // VSI + stall + warnings
  text(ctx, `VSI ${flight.vsi >= 0 ? '+' : ''}${flight.vsi.toFixed(1)} m/s`, 1010, y + 36, 15, INK, 'left', true);
  text(ctx, `STALL ${Math.round(stallKmh)} km/h`, 1010, y + 62, 14, flight.stallWarn ? BAD : DIM, 'left', true);
  const warns = [];
  if (flight.stallWarn) warns.push('⚠ STALL');
  if (flight.tempC > 112) warns.push('⚠ ENGINE HOT');
  if (flight.fuelL < flight.fuelCap * 0.18) warns.push('⚠ FUEL LOW');
  if (flight.ice > 0.5) warns.push('⚠ ICING');
  if (flight.engineOut) warns.push('⚠ ENGINE OUT');
  warns.slice(0, 3).forEach((w, i) => text(ctx, w, 1010, y + 90 + i * 22, 15, BAD, 'left', true));
  if (!warns.length) text(ctx, 'ALL GAUGES GREEN', 1010, y + 90, 13, GOOD, 'left', true);
}

export function drawTopHud(ctx, flight) {
  panel(ctx, 18, 14, 520, 64);
  text(ctx, `SPD ${Math.round(flight.speedKmh)} km/h`, 36, 42, 21, INK, 'left', true);
  text(ctx, `HDG ${String(Math.round(flight.heading)).padStart(3, '0')}°`, 238, 42, 21, INK, 'left', true);
  text(ctx, `ALT ${Math.round(flight.altM)} m`, 398, 42, 21, INK, 'left', true);
  const left = Math.max(0, flight.sortie.distKm - flight.distKm);
  text(ctx, `${flight.sortie.from} → ${flight.diverted ? flight.alternate : flight.sortie.to} · ${left.toFixed(1)} km · rings ${flight.ringHits}/${flight.rings.length}`,
       36, 68, 13.5, DIM);
  // route progress with front band + ring markers
  panel(ctx, 742, 14, 520, 64);
  text(ctx, flight.inFront ? `IN FRONT: ${flight.frontName}` : 'ROUTE', 760, 38, 13, flight.inFront ? BAD : AMBER, 'left', true);
  const x0 = 760, x1 = 1244, yy = 56;
  ctx.fillStyle = 'rgba(201,162,232,0.35)';
  ctx.fillRect(x0 + (x1 - x0) * 0.38, yy - 7, (x1 - x0) * 0.34, 14);
  ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x1, yy); ctx.stroke();
  for (const ring of flight.rings) {
    ctx.fillStyle = ring.passed === null ? DIM : ring.passed ? GOOD : BAD;
    ctx.beginPath(); ctx.arc(x0 + (x1 - x0) * ring.at, yy, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = AMBER;
  const px = x0 + (x1 - x0) * Math.min(1, flight.progress);
  ctx.beginPath(); ctx.moveTo(px, yy - 10); ctx.lineTo(px - 6, yy - 20); ctx.lineTo(px + 6, yy - 20); ctx.closePath(); ctx.fill();
  text(ctx, '✈', px, yy + 18, 13, AMBER, 'center');
}
