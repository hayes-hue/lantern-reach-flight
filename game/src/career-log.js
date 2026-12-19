// career-log.js — the pilot's logbook: one line per sortie flown.
export function recordSortie(career, flight, result) {
  const entry = {
    sortie: flight.sortie.name, aircraft: flight.aircraft.name,
    grade: result.grade, score: result.score, net: result.net,
    diverted: !!flight.diverted, crashed: !!flight.crashed,
    rings: `${flight.ringHits}/${flight.rings.length}`,
  };
  career.log.unshift(entry);
  career.log = career.log.slice(0, 24);
  return entry;
}

export function logSummary(career) {
  const flown = career.log.length;
  const sGrades = career.log.filter((e) => e.grade === 'S').length;
  const earned = career.log.reduce((sum, e) => sum + Math.max(0, e.net), 0);
  return { flown, sGrades, earned };
}
