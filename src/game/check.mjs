/* Glitch in Kochi: compares what a replay of a recording produced with what was posted. Used by /organisers and the
   tests. The replay itself runs in the game (GIK.check in engine.js). */
import { scoreRun } from "./score.mjs";

/**
 * @param {{time: number, deaths: number, chips: number, gems: number, stomps: number, score: number}} posted
 *   as stored by the server (time rounded to 0.1 s)
 * @param {{error?: string|null, finished?: boolean, steps?: number, end?: number, time?: number, deaths?: number,
 *   chips?: number, gems?: number, stomps?: number}} result what GIK.check returned
 * @returns {string[]} the differences, in plain words. Empty means the replay matches.
 */
export function compareRun(posted, result) {
  if (result.error) return [result.error];
  const out = [];
  if (!result.finished) out.push("The replay doesn't reach the end of the game.");
  else if (result.steps !== result.end) out.push(`The replay finishes at step ${result.steps}, the recording at step ${result.end}.`);
  const time = Math.round(result.time * 10) / 10;
  if (time !== posted.time) out.push(`Time: replay ${time}s, posted ${posted.time}s.`);
  for (const k of ["deaths", "chips", "gems", "stomps"]) if (result[k] !== posted[k]) out.push(`${k[0].toUpperCase() + k.slice(1)}: replay ${result[k]}, posted ${posted[k]}.`);
  const score = scoreRun({ ...result, finished: !!result.finished });
  if (score !== posted.score) out.push(`Score: replay ${score}, posted ${posted.score}.`);
  return out;
}
