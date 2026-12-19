// weather-fronts.js — the three storm fronts and how they push the aeroplane.
import { FRONTS } from './data-sorties.js';

// A front occupies a band of the route. Entering it raises the divert decision.
export function frontBand(sortie) {
  return { start: 0.38, end: 0.72, front: FRONTS[sortie.front] };
}

export function weatherAt(flight) {
  const band = frontBand(flight.sortie);
  const inFront = flight.progress >= band.start && flight.progress <= band.end && !flight.diverted;
  const f = band.front;
  const gust = Math.sin(flight.time * 1.7) * 0.5 + Math.sin(flight.time * 4.3) * 0.3;
  if (!inFront) {
    return { inFront:false, front:f, crosswindKt: flight.sortie.windKt * 0.35,
             visibility: 1, turbulence: 0.12, icingRate: 0, gust };
  }
  return {
    inFront: true, front: f,
    crosswindKt: flight.sortie.windKt * f.crosswind * (1 + gust * 0.45),
    visibility: f.visibility * (flight.mods.visibility || 1),
    turbulence: f.turbulence,
    icingRate: f.icing,
    gust,
  };
}

// Ice melts off in warm low air, and de-ice boots shed it three times faster.
export function updateIcing(flight, weather, dt) {
  if (weather.icingRate > 0 && flight.altM > 350) {
    flight.ice = Math.min(1, flight.ice + weather.icingRate * dt * 0.022);
    if (flight.ice > 0.85) flight.icePeak = true;
  } else {
    const shed = (flight.mods.deice ? 0.09 : 0.03) * (flight.altM < 350 ? 1.6 : 1);
    flight.ice = Math.max(0, flight.ice - shed * dt);
  }
}
