import type { InjuryEvent, Player } from '../shared/types';
import { pickIndex } from './rng';
import { rotationWeights } from './roster';

const GAMES_OUT_OPTIONS = [3, 5, 8, 12, 18];
const EMERGENCY_PLAYER: Player = { name: 'Emergency Replacement', off: 45, def: 45, dur: 80, age: 26, pos: 'SF' };

export interface InjuryTracker {
  outUntil: Map<string, number>;
  events: InjuryEvent[];
}

export function createInjuryTracker(): InjuryTracker {
  return { outUntil: new Map(), events: [] };
}

export function injuryProbability(player: Player): number {
  const durFactor = (100 - player.dur) / 100;
  const ageFactor = Math.max(0, (player.age - 28) / 10);
  return 0.0015 * (1 + durFactor * 3) * (1 + ageFactor);
}

export function sampleGamesOut(rng: () => number): number {
  return GAMES_OUT_OPTIONS[pickIndex(rng, GAMES_OUT_OPTIONS.length)] ?? 3;
}

export function availablePlayers(
  teamAbbr: string,
  players: Player[],
  tracker: InjuryTracker,
  gameIndex: number,
  rng: () => number,
): Player[] {
  for (const [key, until] of tracker.outUntil) {
    if (gameIndex >= until) tracker.outUntil.delete(key);
  }

  let available = players.filter((p) => !tracker.outUntil.has(`${teamAbbr}:${p.name}`));
  const candidates = rotationWeights({ name: teamAbbr, conference: 'East', players: available });

  for (const { player } of candidates) {
    if (rng() >= injuryProbability(player)) continue;
    const gamesOut = sampleGamesOut(rng);
    tracker.outUntil.set(`${teamAbbr}:${player.name}`, gameIndex + gamesOut);
    if (gamesOut >= 8) {
      tracker.events.push({ team: teamAbbr, player: player.name, gameIndex, gamesOut });
    }
    available = available.filter((p) => p.name !== player.name);
  }

  if (available.length < 9) {
    const missing = 9 - available.length;
    for (let i = 0; i < missing; i += 1) {
      available.push({ ...EMERGENCY_PLAYER, name: `${EMERGENCY_PLAYER.name} ${i + 1}` });
    }
  }

  return available;
}
