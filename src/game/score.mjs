/* Glitch in Kochi scoring. The game imports this to show points and /api/leaderboard imports it to compute
   the ranked score, so there is one formula. Only finished Monsoon (hard) runs are ranked. */

/** What the levels contain. Update these if the levels in engine.js change. */
export const LIMITS = { chips: 125, gems: 16, stomps: 27 };
/** A floor well under the fastest plausible run through all six stops (not measured). */
export const MIN_SECONDS = 60;

export const POINTS = { finish: 5000, chip: 50, gem: 500, stomp: 100, death: -200, perSecondUnderPar: 10, par: 900 };

/** @param {{chips: number, gems: number, stomps: number, deaths: number, time: number, finished: boolean}} r */
export function scoreRun(r) {
  const pickups = r.chips * POINTS.chip + r.gems * POINTS.gem + r.stomps * POINTS.stomp + r.deaths * POINTS.death;
  const bonus = r.finished ? POINTS.finish + Math.max(0, POINTS.par - Math.floor(r.time)) * POINTS.perSecondUnderPar : 0;
  return Math.max(0, pickups + bonus);
}
