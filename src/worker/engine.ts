import type { Game, RealRecord, Scenario, SeasonResult, StandingsRow, Team } from '../shared/types';
import { availablePlayers, createInjuryTracker } from './injury';
import { runPlayoffs } from './playoffs';
import { createRng } from './rng';
import { applyScenario } from './roster';
import { playGame } from './schedule';

function playoffRoundFor(team: string, rounds: SeasonResult['playoffs']['rounds'], champion: string): number {
  if (champion === team) return 5;
  const roundScores = [1, 2, 3, 4];
  for (let i = rounds.length - 1; i >= 0; i -= 1) {
    const matchups = rounds[i]?.matchups ?? [];
    if (matchups.some((m) => m.home === team || m.away === team)) {
      return roundScores[i] ?? 0;
    }
  }
  return 0;
}

export function simulateSeason(
  teams: Record<string, Team>,
  schedule: Game[],
  scenario: Scenario,
  selected: Team['players'][number],
  realRecords: Record<string, Record<string, RealRecord>>,
  seed: number,
  onProgress?: (n: number, total: number) => void,
): SeasonResult {
  const rng = createRng(seed);
  const rewritten = applyScenario(teams, scenario, selected);
  const tracker = createInjuryTracker();
  const standings: Record<string, StandingsRow> = {};

  for (const abbr of Object.keys(rewritten)) {
    const conference = rewritten[abbr]?.conference ?? 'East';
    standings[abbr] = { wins: 0, losses: 0, pointDiff: 0, conference };
  }

  schedule.forEach((game, gameIndex) => {
    const homeTeam = rewritten[game.home];
    const awayTeam = rewritten[game.away];
    if (!homeTeam || !awayTeam) return;

    const homePlayers = availablePlayers(game.home, homeTeam.players, tracker, gameIndex, rng);
    const awayPlayers = availablePlayers(game.away, awayTeam.players, tracker, gameIndex, rng);
    const score = playGame(homeTeam, awayTeam, rng, false, { homePlayers, awayPlayers });
    const diff = score.homeScore - score.awayScore;
    const homeRow = standings[game.home];
    const awayRow = standings[game.away];
    if (homeRow && awayRow) {
      if (diff > 0) {
        homeRow.wins += 1;
        awayRow.losses += 1;
      } else {
        awayRow.wins += 1;
        homeRow.losses += 1;
      }
      homeRow.pointDiff += diff;
      awayRow.pointDiff -= diff;
    }

    if (gameIndex % 100 === 0) onProgress?.(gameIndex, schedule.length);
  });

  onProgress?.(schedule.length, schedule.length);

  const playoffs = runPlayoffs(standings, rewritten, rng, tracker, schedule.length);
  const yourRow = standings[scenario.team];
  const realRecord = realRecords[scenario.season]?.[scenario.team] ?? { wins: 0, losses: 0, playoffRound: 0 };

  return {
    standings,
    playoffs,
    injuries: tracker.events,
    yourTeamRecord: {
      wins: yourRow?.wins ?? 0,
      losses: yourRow?.losses ?? 0,
      playoffRound: playoffRoundFor(scenario.team, playoffs.rounds, playoffs.champion),
    },
    realRecord,
  };
}
