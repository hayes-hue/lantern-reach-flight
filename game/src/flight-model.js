// flight-model.js — fuel, engine temperature, cargo weight, damage, stall.
// Every gauge on the panel is one of these numbers; systems bite each other:
// heavy cargo -> slow climb -> full throttle -> hot engine -> lost power.
import { weatherAt, updateIcing } from './weather-fronts.js';

export function refitMods(ownedIds, refits) {
  const has = (id) => ownedIds.includes(id);
  return {
    fuelCapacity: has('tank') ? 1.35 : 1,
    power: has('radial') ? 1.12 : 1,
    cooling: has('cowl') ? 1.45 : 1,
    climb: has('prop') ? 1.18 : 1,
    deice: has('boots'),
    crosswind: has('gyro') ? 0.6 : 1,
    stallDelta: has('flaps') ? -12 : 0,
    landingDamage: has('gear') ? 0.5 : 1,
    hullBonus: has('spar') ? 35 : 0,
    overstress: has('spar') ? 0.6 : 1,
    burn: has('mixture') ? 0.82 : 1,
    cargoShift: has('straps') ? 0.4 : 1,
    visibility: has('lamp') ? 1.5 : 1,
    fuelFeed: has('pump'),
    repair: has('patch') ? 0.55 : 1,
    owned: ownedIds.slice(),
    refitCount: ownedIds.length,
    _refits: refits,
  };
}

export function createFlight(sortie, aircraft, mods, startDamage = 0) {
  const fuelCap = Math.round(aircraft.fuelL * mods.fuelCapacity);
  const rings = [];
  for (let i = 0; i < sortie.rings; i++) {
    rings.push({ at: (i + 1) / (sortie.rings + 1), x: Math.sin(i * 2.4 + sortie.distKm) * 0.45,
                 altM: 240 + ((i * 137) % 340), passed: null });
  }
  return {
    sortie, aircraft, mods, rings,
    time: 0, progress: 0, distKm: 0,
    speedKmh: 0, altM: 0, vsi: 0, heading: 84, lateral: 0, bank: 0, pitch: 0,
    throttle: 0, fuelL: fuelCap, fuelCap,
    tempC: 62, ice: 0, icePeak: false,
    damage: startDamage, startDamage, hullMax: aircraft.hull + mods.hullBonus,
    airborne: false, landed: false, crashed: false, engineOut: false,
    diverted: false, decisionMade: false, inFront: false, frontName: '',
    overheated: false, stallWarn: false, events: [], ringHits: 0,
    cargoShifted: 0, maxTempC: 62, touchdown: null,
  };
}

export function weightFactor(flight) {
  // 0 = empty, 1 = at payload limit. Heavy = lazy climb, high stall, long roll.
  return Math.min(1.15, flight.sortie.cargoKg / flight.aircraft.payloadKg);
}
export function stallSpeed(flight) {
  return flight.aircraft.stallKmh + flight.mods.stallDelta
    + weightFactor(flight) * 22 + flight.ice * 34 + flight.damage * 0.06;
}

function log(flight, text) { flight.events.push({ t: flight.time, text }); }

export function stepFlight(flight, input, dt) {
  const ac = flight.aircraft, mods = flight.mods;
  const weather = weatherAt(flight);
  flight.weather = weather;
  flight.time += dt;

  // --- throttle & engine -------------------------------------------------
  flight.throttle = clamp(flight.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  const overheatDerate = flight.tempC > 118 ? 0.62 : flight.tempC > 108 ? 0.85 : 1;
  const damageDerate = 1 - Math.min(0.35, flight.damage / flight.hullMax * 0.5);
  const power = flight.engineOut ? 0
    : flight.throttle * mods.power * overheatDerate * damageDerate;

  // --- speed: power vs drag, climb bleeds speed, dive gains it -----------
  const target = ac.maxKmh * (0.32 + 0.72 * power) - flight.pitch * 46 - weightFactor(flight) * 14;
  flight.speedKmh += (target - flight.speedKmh) * Math.min(1, dt * 0.55);
  if (!flight.airborne && flight.speedKmh > stallSpeed(flight) + 6 && input.pitch > 0.15) {
    flight.airborne = true; log(flight, `Lifted off ${flight.sortie.from} with ${flight.sortie.cargoKg} kg aboard.`);
  }

  // --- pitch / roll, dulled by damage and cargo --------------------------
  const agility = ac.agility * (1 - Math.min(0.45, flight.damage / flight.hullMax * 0.6));
  flight.pitch = clamp(flight.pitch + (input.pitch * agility - flight.pitch * 1.4) * dt * 2.2, -1, 1);
  flight.bank = clamp(flight.bank + (input.roll * agility - flight.bank * 1.6) * dt * 2.4, -1, 1);
  flight.heading = (flight.heading + flight.bank * dt * 14 + 360) % 360;
  flight.lateral = clamp(flight.lateral + flight.bank * dt * 0.55
    + weather.crosswindKt * 0.0016 * mods.crosswind * dt * 10 * (weather.inFront ? 1 : 0.3), -1.25, 1.25);

  // --- vertical: climb needs power and speed; ice and weight steal lift --
  const lift = clamp((flight.speedKmh - stallSpeed(flight)) / 60, -0.6, 1);
  flight.stallWarn = flight.airborne && flight.speedKmh < stallSpeed(flight) + 9;
  const climbRate = flight.airborne
    ? (flight.pitch * 13.5 * mods.climb * (0.45 + power) - (1 - lift) * 7 - flight.ice * 4.5
       - weightFactor(flight) * 1.8) : 0;
  flight.vsi += (climbRate - flight.vsi) * Math.min(1, dt * 1.8);
  if (flight.airborne) flight.altM = Math.max(0, flight.altM + flight.vsi * dt);
  flight.altM = Math.min(flight.altM, 2600);

  // turbulence shakes cargo loose and stresses a damaged airframe
  if (weather.inFront && weather.turbulence > 0.7 && flight.airborne) {
    flight.cargoShifted = Math.min(1, flight.cargoShifted + dt * 0.02 * mods.cargoShift);
    if (Math.abs(weather.gust) > 0.72) {
      flight.damage = Math.min(flight.hullMax, flight.damage + dt * 1.5 * mods.overstress);
    }
  }

  // --- fuel: throttle, climb and headwind all drink ----------------------
  if (!flight.engineOut) {
    const headwind = 1 + weather.crosswindKt / 220;
    const burn = ac.burnLph * mods.burn * (0.25 + flight.throttle * 1.05)
      * (1 + Math.max(0, flight.pitch) * 0.35) * headwind;
    flight.fuelL = Math.max(0, flight.fuelL - burn * dt / 60 * 1.1); // time-compressed route
    if (flight.fuelL <= 0 && flight.airborne) {
      flight.engineOut = true; log(flight, 'Engine quit — tanks dry. Gliding for any flat water or field.');
    }
  }
  // steep climb without an aux pump starves the carburettor
  if (!mods.fuelFeed && flight.pitch > 0.75 && flight.throttle > 0.85 && !flight.engineOut) {
    flight.tempC += dt * 2.5;
  }

  // --- engine temperature: full throttle cooks, dive and throttle-back cool
  const heat = flight.throttle * flight.throttle * 20 - Math.max(0, -flight.pitch) * 9;
  const cool = (flight.tempC - 58) * 0.055 * mods.cooling * (0.6 + flight.speedKmh / 220);
  flight.tempC = clamp(flight.tempC + (heat - cool * 4.2) * dt, 40, 142);
  flight.maxTempC = Math.max(flight.maxTempC, flight.tempC);
  if (flight.tempC > 118 && !flight.overheated) {
    flight.overheated = true;
    log(flight, 'Engine overheated — power derated. Throttle back or dive to cool her.');
  }

  updateIcing(flight, weather, dt);
  if (flight.ice > 0.55 && !flight.iceWarned) {
    flight.iceWarned = true;
    log(flight, 'Ice building on the wings — lift fading, stall speed climbing.');
  }

  // --- route progress (time-compressed so a sortie is a few minutes) -----
  if (flight.airborne && !flight.landed) {
    const groundKmh = Math.max(40, flight.speedKmh - weather.crosswindKt * 0.4);
    flight.distKm += groundKmh / 3600 * dt * 9;
    flight.progress = clamp(flight.distKm / flight.sortie.distKm, 0, 1.05);
  }

  // navigation rings
  for (const ring of flight.rings) {
    if (ring.passed === null && flight.progress >= ring.at) {
      const dx = Math.abs(flight.lateral - ring.x);
      const dAlt = Math.abs(flight.altM - ring.altM);
      ring.passed = dx < 0.34 && dAlt < 300;
      if (ring.passed) { flight.ringHits++; log(flight, `Threaded navigation ring ${flight.ringHits}/${flight.rings.length}.`); }
      else log(flight, 'Missed a navigation ring — the beacon keeper will grumble.');
    }
  }
  return weather;
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
