// terrain-render.js — dawn archipelago in chase view: sea, islands, lighthouse
// beams, navigation rings, the destination strip, and your own aeroplane.
import { AMBER, INK, DIM, text, roundRect } from './hud-instruments.js';

const W = 1280, H = 720, HORIZON = 330;

function seeded(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export function drawScene(ctx, flight, t) {
  const weather = flight.weather || { visibility: 1, inFront: false };
  const storm = weather.inFront ? 1 : 0;
  // sky: deep blue dawn to amber at the horizon, greyer inside a front
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  sky.addColorStop(0, storm ? '#16202e' : '#0b1e3a');
  sky.addColorStop(0.55, storm ? '#33414f' : '#274a73');
  sky.addColorStop(0.88, storm ? '#6b6a5e' : '#c97e4a');
  sky.addColorStop(1, storm ? '#8a7a5c' : '#f2a65a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, HORIZON + 60);
  // rising sun + glow
  const sunX = 880 - flight.lateral * 90, sunY = HORIZON - 46;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,214,150,0.95)'); glow.addColorStop(0.25, 'rgba(255,170,90,0.45)');
  glow.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffe3ae'; ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, Math.PI * 2); ctx.fill();
  // stars fading near the top
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 70; i++) {
    const sx = seeded(i) * W, sy = seeded(i + 90) * 150;
    ctx.globalAlpha = (1 - sy / 160) * (storm ? 0.15 : 0.8);
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  drawClouds(ctx, flight, t, storm);
  // sea
  const sea = ctx.createLinearGradient(0, HORIZON, 0, H);
  sea.addColorStop(0, storm ? '#22384a' : '#1d4e6e');
  sea.addColorStop(1, storm ? '#0d1c2a' : '#0a2c47');
  ctx.fillStyle = sea; ctx.fillRect(0, HORIZON, W, H - HORIZON);
  // sun glitter path + moving wave lines (speed made visible)
  ctx.fillStyle = 'rgba(255,190,110,0.20)';
  for (let i = 0; i < 46; i++) {
    const depth = ((i / 46) + (flight.distKm * 0.7) % (1 / 46)) % 1;
    const y = HORIZON + depth * depth * (H - HORIZON);
    const wdt = 26 + depth * 260 * (0.5 + seeded(i + Math.floor(flight.distKm * 8)) * 0.8);
    ctx.fillRect(sunX - wdt / 2 + (seeded(i * 3) - 0.5) * 60, y, wdt, 2 + depth * 3);
  }
  ctx.strokeStyle = 'rgba(180,220,240,0.16)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) {
    const depth = ((i / 12) + (flight.distKm * 0.55) % (1 / 12)) % 1;
    const y = HORIZON + 8 + depth * depth * (H - HORIZON - 20);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y + Math.sin(t + i) * 2); ctx.stroke();
  }
  drawIslands(ctx, flight, t);
  drawRings(ctx, flight, t);
  if (flight.progress > 0.86) drawRunway(ctx, flight, t);
  drawAircraft(ctx, flight, t);
  if (storm) drawStormOverlay(ctx, flight, t);
  if (weather.visibility < 0.8) { // rain curtain closes the world in
    ctx.fillStyle = `rgba(160,185,200,${(0.8 - weather.visibility) * 0.55})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawClouds(ctx, flight, t, storm) {
  for (let i = 0; i < 16; i++) {
    const drift = (seeded(i + 40) + flight.distKm * 0.02 + t * 0.002) % 1.2 - 0.1;
    const cx = drift * W - flight.lateral * 60, cy = 44 + seeded(i + 7) * 165;
    const s = 34 + seeded(i + 21) * 62;
    ctx.fillStyle = storm ? 'rgba(40,52,66,0.92)' : 'rgba(42,70,108,0.72)';
    for (const [ox, oy, r] of [[0, 0, 1], [-0.7, 0.16, 0.72], [0.72, 0.14, 0.78], [0.1, -0.3, 0.66]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox * s, cy + oy * s * 0.5, s * r, s * r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = storm ? 'rgba(120,130,140,0.25)' : 'rgba(255,170,110,0.28)';
    ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.22, s * 0.95, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawIslands(ctx, flight, t) {
  // islands slide past at parallax depths; two carry lighthouses with beams
  for (let i = 0; i < 7; i++) {
    const cycle = ((seeded(i + 200) + flight.distKm * (0.012 + i * 0.004)) % 1);
    const depth = 0.15 + cycle * 0.85;
    const baseY = HORIZON + depth * depth * 250;
    const ix = ((seeded(i + 300) * 1.4 - 0.2) - flight.lateral * depth * 0.35) * W;
    const wdt = 90 + depth * 420, hgt = 14 + depth * 78;
    ctx.fillStyle = i % 2 ? '#14304a' : '#1a3d57';
    ctx.beginPath();
    ctx.moveTo(ix - wdt / 2, baseY);
    ctx.quadraticCurveTo(ix - wdt * 0.18, baseY - hgt, ix, baseY - hgt * 0.92);
    ctx.quadraticCurveTo(ix + wdt * 0.22, baseY - hgt * 0.8, ix + wdt / 2, baseY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,180,110,0.20)';
    ctx.beginPath(); ctx.ellipse(ix, baseY + 4, wdt * 0.52, 5 + depth * 8, 0, 0, Math.PI * 2); ctx.fill();
    if (i === 1 || i === 4) drawLighthouse(ctx, ix + wdt * 0.12, baseY - hgt * 0.88, depth, t + i * 2);
  }
}

function drawLighthouse(ctx, x, y, depth, t) {
  const h = 34 + depth * 66;
  ctx.fillStyle = '#e8ddc8';
  ctx.beginPath(); ctx.moveTo(x - 5 - depth * 5, y); ctx.lineTo(x - 3, y - h);
  ctx.lineTo(x + 3, y - h); ctx.lineTo(x + 5 + depth * 5, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8452e';
  ctx.fillRect(x - 4.5, y - h * 0.62, 9, h * 0.18); ctx.fillRect(x - 4, y - h * 0.3, 8, h * 0.16);
  const lampY = y - h - 4;
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(x, lampY, 4 + depth * 3, 0, Math.PI * 2); ctx.fill();
  const ang = Math.sin(t * 0.55) * 0.5;
  for (const dir of [1, -1]) {
    const beam = ctx.createLinearGradient(x, lampY, x + dir * 330 * depth, lampY + Math.sin(ang) * 90 * dir);
    beam.addColorStop(0, 'rgba(255,233,168,0.5)'); beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam; ctx.beginPath();
    ctx.moveTo(x, lampY);
    ctx.lineTo(x + dir * 330 * depth, lampY + Math.sin(ang) * 90 * dir - 16 * depth);
    ctx.lineTo(x + dir * 330 * depth, lampY + Math.sin(ang) * 90 * dir + 16 * depth);
    ctx.closePath(); ctx.fill();
  }
}

function project(flight, atProgress, lateral, altM) {
  // pseudo-3D: things ahead shrink toward the vanishing point
  const ahead = Math.max(0.004, atProgress - flight.progress);
  const scale = Math.min(3.2, 0.16 / ahead);
  const x = W / 2 + (lateral - flight.lateral) * 330 * scale * 0.32;
  const y = HORIZON + 40 + (flight.altM - altM) * 0.16 * scale - ahead * 30;
  return { x, y, scale, ahead };
}

function drawRings(ctx, flight, t) {
  const nextRing = flight.rings.find((r) => r.passed === null);
  for (const ring of flight.rings) {
    if (ring.passed !== null || ring.at < flight.progress - 0.01) continue;
    const p = project(flight, ring.at, ring.x, ring.altM);
    if (p.ahead > 0.42) continue;
    const r = 26 * p.scale;
    ctx.strokeStyle = ring.at - flight.progress < 0.05 ? AMBER : 'rgba(255,179,71,0.75)';
    ctx.lineWidth = Math.max(2, 3.2 * p.scale * 0.5);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.82, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,233,168,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.8, r * 0.65, 0, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) { // beacon lamps around the ring
      const a = i / 8 * Math.PI * 2 + t * 1.5;
      ctx.fillStyle = (Math.floor(t * 3) + i) % 2 ? '#ffe9a8' : AMBER;
      ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.82, Math.max(1.6, p.scale), 0, Math.PI * 2); ctx.fill();
    }
    if (ring === nextRing && p.ahead < 0.2) text(ctx, 'NAV RING', p.x, p.y - r - 8, 12, AMBER, 'center', true);
  }
}

function drawRunway(ctx, flight, t) {
  const p = project(flight, 1.0, 0, 0);
  const wdt = 120 * p.scale * 0.55, len = 300 * p.scale * 0.55;
  const cx = W / 2 - flight.lateral * 260 * Math.min(1, p.scale * 0.4);
  const topY = HORIZON + 52, botY = Math.min(522, topY + len);
  ctx.fillStyle = '#1a3d57'; // destination island
  ctx.beginPath(); ctx.ellipse(cx, botY + 6, wdt * 2.1, 42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b2f36'; // strip
  ctx.beginPath();
  ctx.moveTo(cx - wdt * 0.32, topY); ctx.lineTo(cx + wdt * 0.32, topY);
  ctx.lineTo(cx + wdt, botY); ctx.lineTo(cx - wdt, botY); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f2e7cf'; ctx.lineWidth = 2.5; ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(cx, topY); ctx.lineTo(cx, botY); ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i < 6; i++) { // edge lamps, amber
    const f = i / 5, y = topY + (botY - topY) * f, half = wdt * (0.32 + 0.68 * f);
    ctx.fillStyle = (Math.floor(t * 2.4) + i) % 2 ? '#ffe9a8' : AMBER;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * half, y, 3.4, 0, Math.PI * 2); ctx.fill(); }
  }
  drawLighthouse(ctx, cx + wdt * 1.45, botY - 8, 0.85, t);
  text(ctx, flight.diverted ? flight.alternate.toUpperCase() : flight.sortie.to.toUpperCase(),
       cx, topY - 14, 15, INK, 'center', true);
  text(ctx, 'descend · slow · centre · SPACE to brake after touchdown', cx, botY + 30, 12.5, DIM, 'center');
}

export function drawAircraft(ctx, flight, t) {
  const bob = Math.sin(t * 2.1) * 4 + (flight.weather ? flight.weather.gust * flight.weather.turbulence * 9 : 0);
  const cx = W / 2 + flight.bank * 46, cy = 452 - flight.pitch * 42 + bob;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(flight.bank * 0.42);
  const body = flight.aircraft.color;
  // main wing (behind fuselage), slight dihedral, nav lights at the tips
  ctx.fillStyle = shade(body, -28);
  ctx.beginPath();
  ctx.moveTo(-252, 26); ctx.lineTo(-58, -2); ctx.lineTo(58, -2); ctx.lineTo(252, 26);
  ctx.lineTo(238, 44); ctx.lineTo(-238, 44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff5a4e'; ctx.beginPath(); ctx.arc(-248, 30, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5aff8a'; ctx.beginPath(); ctx.arc(248, 30, 5, 0, Math.PI * 2); ctx.fill();
  // tailplane + fin
  ctx.fillStyle = shade(body, -16);
  ctx.beginPath(); ctx.moveTo(-96, 66); ctx.lineTo(96, 66); ctx.lineTo(82, 82); ctx.lineTo(-82, 82); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-7, 78); ctx.lineTo(0, 6); ctx.lineTo(14, 4); ctx.lineTo(12, 78); ctx.closePath(); ctx.fill();
  ctx.fillStyle = AMBER; ctx.fillRect(-2, 8, 13, 9);
  // fuselage tapering toward the nose (away from us)
  const grad = ctx.createLinearGradient(0, -52, 0, 92);
  grad.addColorStop(0, shade(body, 26)); grad.addColorStop(1, shade(body, -34));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-17, -48); ctx.quadraticCurveTo(-30, 8, -26, 52);
  ctx.quadraticCurveTo(-20, 88, 0, 92); ctx.quadraticCurveTo(20, 88, 26, 52);
  ctx.quadraticCurveTo(30, 8, 17, -48); ctx.quadraticCurveTo(0, -58, -17, -48);
  ctx.closePath(); ctx.fill();
  // mail sacks strapped behind the cockpit
  ctx.fillStyle = '#8a6b42'; roundRect(ctx, -19, 30, 38, 26, 7); ctx.fill();
  ctx.strokeStyle = '#5e482a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-19, 43); ctx.lineTo(19, 43); ctx.stroke();
  text(ctx, 'MAIL', 0, 47, 10, '#f2e7cf', 'center', true);
  // cockpit canopy with dawn glint
  ctx.fillStyle = '#bfe0f2';
  ctx.beginPath(); ctx.ellipse(0, -16, 15, 25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-5, -26, 5, 11, -0.3, 0, Math.PI * 2); ctx.fill();
  // propeller: translucent disc + spinning blades at the nose
  if (!flight.engineOut) {
    ctx.fillStyle = 'rgba(220,230,240,0.13)';
    ctx.beginPath(); ctx.ellipse(0, -54, 66, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(40,32,24,0.85)'; ctx.lineWidth = 5;
    const a = t * (6 + flight.throttle * 34);
    for (const off of [0, Math.PI]) {
      ctx.beginPath(); ctx.moveTo(0, -54);
      ctx.lineTo(Math.cos(a + off) * 62, -54 + Math.sin(a + off) * 11); ctx.stroke();
    }
  }
  ctx.fillStyle = '#33291d'; ctx.beginPath(); ctx.arc(0, -54, 7, 0, Math.PI * 2); ctx.fill();
  // exhaust shimmer when hot
  if (flight.tempC > 104) {
    ctx.fillStyle = 'rgba(255,140,80,0.35)';
    ctx.beginPath(); ctx.ellipse(24, -34, 9, 20 + Math.sin(t * 22) * 5, 0.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawStormOverlay(ctx, flight, t) {
  ctx.fillStyle = 'rgba(16,24,38,0.34)'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(200,225,245,0.55)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const rx = (seeded(i + Math.floor(t * 9)) * (W + 200)) - 100;
    const ry = (seeded(i + 500 + Math.floor(t * 9)) * H);
    ctx.moveTo(rx, ry); ctx.lineTo(rx - 13, ry + 34);
  }
  ctx.stroke();
  if (flight.sortie.front === 'thunder' && seeded(Math.floor(t * 1.4)) > 0.86) {
    ctx.fillStyle = 'rgba(230,225,255,0.28)'; ctx.fillRect(0, 0, W, H); // lightning flash
  }
  if (flight.ice > 0.15) { // frost creeping in from the frame edges
    ctx.fillStyle = `rgba(210,238,250,${flight.ice * 0.30})`;
    ctx.fillRect(0, 0, W, 26 + flight.ice * 60); ctx.fillRect(0, H - 26 - flight.ice * 60, W, 26 + flight.ice * 60);
    ctx.fillRect(0, 0, 22 + flight.ice * 50, H); ctx.fillRect(W - 22 - flight.ice * 50, 0, 22 + flight.ice * 50, H);
  }
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
