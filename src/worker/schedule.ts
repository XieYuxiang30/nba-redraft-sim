import type { Player, Team } from '../shared/types';
import { rotationWeights } from './roster';

const FALLBACK_PLAYER: Player = { name: 'Fallback', off: 45, def: 45, dur: 80, age: 26, pos: 'SF' };

export function expectedScore(ownOff: number, oppDef: number, isHome: boolean, isPlayoff: boolean): number {
  const base = isHome ? (isPlayoff ? 104 : 102) : 98;
  return base + 0.35 * (ownOff - 50) - 0.28 * (oppDef - 50);
}

export function gaussian(rng: () => number, mean: number, std = 10): number {
  const u1 = Math.max(rng(), Number.EPSILON);
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + z * std;
}

function fillRotation(players: Player[]): Player[] {
  const filled = [...players];
  let n = 1;
  while (filled.length < 8) {
    filled.push({ ...FALLBACK_PLAYER, name: `${FALLBACK_PLAYER.name} ${n++}` });
  }
  return filled;
}

function weightedRating(players: Player[], key: 'off' | 'def', boostPlayer?: string): number {
  const team: Team = { name: 'rotation', conference: 'East', players: fillRotation(players) };
  const weights = rotationWeights(team);
  let adjusted = weights.map((entry) => ({
    ...entry,
    weight: entry.player.name === boostPlayer ? entry.weight * 1.1 : entry.weight,
  }));
  const total = adjusted.reduce((sum, entry) => sum + entry.weight, 0) || 1;
  adjusted = adjusted.map((entry) => ({ ...entry, weight: entry.weight / total }));
  return adjusted.reduce((sum, entry) => sum + entry.player[key] * entry.weight, 0);
}

export interface PlayGameOptions {
  homePlayers?: Player[];
  awayPlayers?: Player[];
  homeBoostPlayer?: string;
  awayBoostPlayer?: string;
}

export function playGame(
  homeTeam: Team,
  awayTeam: Team,
  rng: () => number,
  isPlayoff = false,
  options: PlayGameOptions = {},
): { homeScore: number; awayScore: number } {
  const homePlayers = options.homePlayers ?? homeTeam.players;
  const awayPlayers = options.awayPlayers ?? awayTeam.players;
  const homeOff = weightedRating(homePlayers, 'off', options.homeBoostPlayer);
  const homeDef = weightedRating(homePlayers, 'def', options.homeBoostPlayer);
  const awayOff = weightedRating(awayPlayers, 'off', options.awayBoostPlayer);
  const awayDef = weightedRating(awayPlayers, 'def', options.awayBoostPlayer);

  const homeScore = Math.max(60, Math.round(gaussian(rng, expectedScore(homeOff, awayDef, true, isPlayoff))));
  const awayScore = Math.max(60, Math.round(gaussian(rng, expectedScore(awayOff, homeDef, false, isPlayoff))));
  return homeScore === awayScore ? { homeScore: homeScore + 1, awayScore } : { homeScore, awayScore };
}
