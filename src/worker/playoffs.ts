import type { PlayoffMatchup, PlayoffRound, StandingsRow, Team } from '../shared/types';
import { availablePlayers, type InjuryTracker } from './injury';
import { playGame } from './schedule';

type Slot = [string, string];

export interface PlayoffResult {
  rounds: PlayoffRound[];
  champion: string;
}

function conferenceSeeds(standings: Record<string, StandingsRow>, conference: 'East' | 'West'): string[] {
  return Object.entries(standings)
    .filter(([, row]) => row.conference === conference)
    .sort((a, b) => {
      const winsDiff = b[1].wins - a[1].wins;
      if (winsDiff !== 0) return winsDiff;
      const pointDiff = b[1].pointDiff - a[1].pointDiff;
      if (pointDiff !== 0) return pointDiff;
      return a[0].localeCompare(b[0]);
    })
    .slice(0, 8)
    .map(([abbr]) => abbr);
}

function topOffPlayer(team: Team | undefined): string | undefined {
  if (!team || team.players.length === 0) return undefined;
  return [...team.players].sort((a, b) => b.off - a.off)[0]?.name;
}

function simulateSeries(
  highSeed: string,
  lowSeed: string,
  teams: Record<string, Team>,
  rng: () => number,
  tracker: InjuryTracker,
  startGameIndex: number,
): { matchup: PlayoffMatchup; nextGameIndex: number } {
  let highWins = 0;
  let lowWins = 0;
  let gameIndex = startGameIndex;
  const highBoost = topOffPlayer(teams[highSeed]);
  const lowBoost = topOffPlayer(teams[lowSeed]);

  while (highWins < 4 && lowWins < 4) {
    const gameNumber = gameIndex - startGameIndex;
    const highIsHome = [0, 1, 4, 6].includes(gameNumber);
    const homeAbbr = highIsHome ? highSeed : lowSeed;
    const awayAbbr = highIsHome ? lowSeed : highSeed;
    const highAvailable = availablePlayers(highSeed, teams[highSeed]?.players ?? [], tracker, gameIndex, rng);
    const lowAvailable = availablePlayers(lowSeed, teams[lowSeed]?.players ?? [], tracker, gameIndex, rng);
    const homePlayers = highIsHome ? highAvailable : lowAvailable;
    const awayPlayers = highIsHome ? lowAvailable : highAvailable;
    const score = playGame(
      teams[homeAbbr] ?? { name: homeAbbr, conference: 'East', players: [] },
      teams[awayAbbr] ?? { name: awayAbbr, conference: 'West', players: [] },
      rng,
      true,
      {
        homePlayers,
        awayPlayers,
        homeBoostPlayer: highIsHome ? highBoost : lowBoost,
        awayBoostPlayer: highIsHome ? lowBoost : highBoost,
      },
    );

    const homeWon = score.homeScore > score.awayScore;
    if (highIsHome) {
      if (homeWon) highWins += 1;
      else lowWins += 1;
    } else if (homeWon) {
      lowWins += 1;
    } else {
      highWins += 1;
    }
    gameIndex += 1;
  }

  return {
    matchup: {
      home: highSeed,
      away: lowSeed,
      winner: highWins >= 4 ? highSeed : lowSeed,
      seriesScore: `${highWins}-${lowWins}`,
    },
    nextGameIndex: gameIndex,
  };
}

function playConferenceRound(
  slots: Slot[],
  teams: Record<string, Team>,
  rng: () => number,
  tracker: InjuryTracker,
  gameIndex: number,
  matchups: PlayoffMatchup[],
): { winners: string[]; nextGameIndex: number } {
  const winners: string[] = [];
  let nextGameIndex = gameIndex;
  for (const [highSeed, lowSeed] of slots) {
    if (!highSeed || !lowSeed) continue;
    const result = simulateSeries(highSeed, lowSeed, teams, rng, tracker, nextGameIndex);
    matchups.push(result.matchup);
    winners.push(result.matchup.winner);
    nextGameIndex = result.nextGameIndex;
  }
  return { winners, nextGameIndex };
}

function pairWinners(winners: string[]): Slot[] {
  const slots: Slot[] = [];
  for (let i = 0; i + 1 < winners.length; i += 2) slots.push([winners[i] ?? '', winners[i + 1] ?? '']);
  return slots;
}

export function runPlayoffs(
  standings: Record<string, StandingsRow>,
  teams: Record<string, Team>,
  rng: () => number,
  tracker: InjuryTracker,
  startGameIndex: number,
): PlayoffResult {
  let eastSlots: Slot[] = [
    [conferenceSeeds(standings, 'East')[0] ?? '', conferenceSeeds(standings, 'East')[7] ?? ''],
    [conferenceSeeds(standings, 'East')[3] ?? '', conferenceSeeds(standings, 'East')[4] ?? ''],
    [conferenceSeeds(standings, 'East')[2] ?? '', conferenceSeeds(standings, 'East')[5] ?? ''],
    [conferenceSeeds(standings, 'East')[1] ?? '', conferenceSeeds(standings, 'East')[6] ?? ''],
  ];
  let westSlots: Slot[] = [
    [conferenceSeeds(standings, 'West')[0] ?? '', conferenceSeeds(standings, 'West')[7] ?? ''],
    [conferenceSeeds(standings, 'West')[3] ?? '', conferenceSeeds(standings, 'West')[4] ?? ''],
    [conferenceSeeds(standings, 'West')[2] ?? '', conferenceSeeds(standings, 'West')[5] ?? ''],
    [conferenceSeeds(standings, 'West')[1] ?? '', conferenceSeeds(standings, 'West')[6] ?? ''],
  ];

  const rounds: PlayoffRound[] = [];
  let gameIndex = startGameIndex;
  let eastFinalist = '';
  let westFinalist = '';
  const roundNames = ['首轮', '分区半决赛', '分区决赛', '总决赛'];

  for (let round = 0; round < 3; round += 1) {
    const matchups: PlayoffMatchup[] = [];
    const east = playConferenceRound(eastSlots, teams, rng, tracker, gameIndex, matchups);
    const west = playConferenceRound(westSlots, teams, rng, tracker, east.nextGameIndex, matchups);
    rounds.push({ name: roundNames[round] ?? `第${round + 1}轮`, matchups });
    gameIndex = west.nextGameIndex;
    if (round === 2) {
      eastFinalist = east.winners[0] ?? '';
      westFinalist = west.winners[0] ?? '';
    } else {
      eastSlots = pairWinners(east.winners);
      westSlots = pairWinners(west.winners);
    }
  }

  const finalMatchups: PlayoffMatchup[] = [];
  const finals = simulateSeries(
    eastFinalist,
    westFinalist,
    teams,
    rng,
    tracker,
    gameIndex,
  );
  finalMatchups.push(finals.matchup);
  rounds.push({ name: roundNames[3] ?? '总决赛', matchups: finalMatchups });

  return { rounds, champion: finals.matchup.winner };
}
