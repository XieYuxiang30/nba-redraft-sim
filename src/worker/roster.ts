import type { Player, Scenario, Team } from '../shared/types';

const FILLER_PLAYERS: Player[] = [
  { name: 'Fill-In Guard', off: 45, def: 45, dur: 80, age: 26, pos: 'PG' },
  { name: 'Fill-In Wing A', off: 45, def: 45, dur: 80, age: 26, pos: 'SG' },
  { name: 'Fill-In Wing B', off: 45, def: 45, dur: 80, age: 26, pos: 'SF' },
  { name: 'Fill-In Forward', off: 45, def: 45, dur: 80, age: 26, pos: 'PF' },
  { name: 'Fill-In Center', off: 45, def: 45, dur: 80, age: 26, pos: 'C' },
];

export function applyScenario(
  teams: Record<string, Team>,
  scenario: Scenario,
  selectedPlayer: Player,
): Record<string, Team> {
  const cloned: Record<string, Team> = {};
  for (const [abbr, team] of Object.entries(teams)) {
    cloned[abbr] = { ...team, players: team.players.map((p) => ({ ...p })) };
  }

  const target = cloned[scenario.team];
  if (!target) return cloned;

  target.players = target.players.filter((p) => p.name !== scenario.realPickPlayerName);

  for (const filler of FILLER_PLAYERS) {
    if (target.players.length >= 10) break;
    if (!target.players.some((p) => p.name === filler.name)) target.players.push({ ...filler });
  }

  target.players.push({ ...selectedPlayer, isRookie: true });
  return cloned;
}

export function rotationWeights(team: Team): Array<{ player: Player; weight: number }> {
  const sorted = [...team.players]
    .sort((a, b) => (b.off + b.def) - (a.off + a.def))
    .slice(0, 8);
  const weights = [0.18, 0.18, 0.18, 0.12, 0.12, 0.12, 0.07, 0.07];
  return sorted.map((player, i) => ({ player, weight: weights[i] ?? 0.05 }));
}
