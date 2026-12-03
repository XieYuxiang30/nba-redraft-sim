import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getVerdictType, type VerdictType } from '../src/shared/verdicts';
import type {
  Game,
  RealRecord,
  RealRecordsFile,
  Scenario,
  ScenariosFile,
  ScheduleFile,
  TeamsFile,
} from '../src/shared/types';
import { simulateSeason } from '../src/worker/engine';

async function readJson<T>(relativePath: string): Promise<T> {
  const file = path.join(process.cwd(), 'public', 'data', relativePath);
  return JSON.parse(await readFile(file, 'utf8')) as T;
}

function validateTeams(teamsFile: TeamsFile): void {
  const teams = Object.values(teamsFile.teams);
  if (teams.length !== 30) throw new Error(`expected 30 teams, got ${teams.length}`);
  for (const team of teams) {
    if (team.players.length < 10) throw new Error(`${team.name}: fewer than 10 players`);
  }
}

function validateSchedule(schedule: ScheduleFile): void {
  if (schedule.games.length !== 1230) throw new Error(`expected 1230 games, got ${schedule.games.length}`);
  const counts = new Map<string, number>();
  for (const game of schedule.games) {
    counts.set(game.home, (counts.get(game.home) ?? 0) + 1);
    counts.set(game.away, (counts.get(game.away) ?? 0) + 1);
  }
  for (const [abbr, count] of counts) {
    if (count !== 82) throw new Error(`${abbr}: expected 82 games, got ${count}`);
  }
  if (counts.size !== 30) throw new Error(`expected 30 teams in schedule, got ${counts.size}`);
}

async function main(): Promise<void> {
  const season = '2009-10';
  const [teamsFile, scheduleFile, scenariosFile, realRecords] = await Promise.all([
    readJson<TeamsFile>(`teams/${season}.json`),
    readJson<ScheduleFile>(`schedules/${season}.json`),
    readJson<ScenariosFile>('scenarios.json'),
    readJson<RealRecordsFile>('real-records.json'),
  ]);
  validateTeams(teamsFile);
  validateSchedule(scheduleFile);

  const scenario = scenariosFile.scenarios.find((item) => item.id === '2009-MEM-2');
  const selected = scenario?.options?.find((player) => player.name === 'Stephen Curry');
  if (!scenario || !selected) throw new Error('missing test scenario or prospect');

  const startedAt = performance.now();
  const result = simulateSeason(teamsFile.teams, scheduleFile.games, scenario, selected, realRecords, 20261003);
  const elapsed = performance.now() - startedAt;

  const totalWins = Object.values(result.standings).reduce((sum, row) => sum + row.wins, 0);
  const totalLosses = Object.values(result.standings).reduce((sum, row) => sum + row.losses, 0);
  if (totalWins !== 1230 || totalLosses !== 1230) {
    throw new Error(`standings imbalance: ${totalWins} wins / ${totalLosses} losses`);
  }
  if (elapsed >= 2000) throw new Error(`simulation too slow: ${elapsed.toFixed(1)}ms`);

  console.log('OK: schedule 1230 games, 30 teams x 82 games.');
  console.log(`Standings total: ${totalWins} wins / ${totalLosses} losses.`);
  console.log(`Champion: ${result.playoffs.champion}`);
  console.log(`Your team: ${result.yourTeamRecord.wins}-${result.yourTeamRecord.losses}, round ${result.yourTeamRecord.playoffRound}`);
  console.log(`Real record: ${result.realRecord.wins}-${result.realRecord.losses}, round ${result.realRecord.playoffRound}`);
  console.log(`Elapsed: ${elapsed.toFixed(1)}ms`);

  const distribution: Record<VerdictType, number> = { 封神: 0, 打脸: 0, 意难平: 0, 平行时空: 0 };
  for (let seed = 1; seed <= 20; seed += 1) {
    const sample = simulateSeason(teamsFile.teams, scheduleFile.games, scenario, selected, realRecords, seed * 7919);
    distribution[getVerdictType(sample.yourTeamRecord, sample.realRecord)] += 1;
  }
  console.log(`Verdict distribution (20 seeds): ${JSON.stringify(distribution)}`);

  const boundaries = getVerdictType({ wins: 70, losses: 12, playoffRound: 5 }, { wins: 40, losses: 42, playoffRound: 1 });
  const faceSlap = getVerdictType({ wins: 25, losses: 57, playoffRound: 0 }, { wins: 50, losses: 32, playoffRound: 3 });
  const lingering = getVerdictType({ wins: 41, losses: 41, playoffRound: 1 }, { wins: 40, losses: 42, playoffRound: 1 });
  const alternate = getVerdictType({ wins: 50, losses: 32, playoffRound: 1 }, { wins: 40, losses: 42, playoffRound: 0 });
  if (boundaries !== '封神' || faceSlap !== '打脸' || lingering !== '意难平' || alternate !== '平行时空') {
    throw new Error(`verdict boundary check failed: ${boundaries}/${faceSlap}/${lingering}/${alternate}`);
  }
  console.log('OK: all four verdict types are reachable.');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
