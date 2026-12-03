export type Pos = 'PG' | 'SG' | 'SF' | 'PF' | 'C';

export interface Player {
  name: string;
  off: number;
  def: number;
  dur: number;
  age: number;
  pos: Pos;
  isRookie?: boolean;
}

export interface Team {
  name: string;
  conference: 'East' | 'West';
  players: Player[];
}

export interface Game {
  gameId: number;
  home: string;
  away: string;
}

export interface Scenario {
  id: string;
  year: number;
  season: string;
  team: string;
  teamFullName: string;
  pick: number;
  question: string;
  realPickPlayerName: string;
  alternatives: string[];
  contextNote: string;
  options?: Player[];
}

export interface RealRecord {
  wins: number;
  losses: number;
  playoffRound: number;
}

export interface StandingsRow {
  wins: number;
  losses: number;
  pointDiff: number;
  conference: 'East' | 'West';
}

export interface PlayoffMatchup {
  home: string;
  away: string;
  winner: string;
  seriesScore: string;
}

export interface PlayoffRound {
  name: string;
  matchups: PlayoffMatchup[];
}

export interface InjuryEvent {
  team: string;
  player: string;
  gameIndex: number;
  gamesOut: number;
}

export interface SeasonResult {
  standings: Record<string, StandingsRow>;
  playoffs: {
    rounds: PlayoffRound[];
    champion: string;
  };
  injuries: InjuryEvent[];
  yourTeamRecord: RealRecord;
  realRecord: RealRecord;
}

export interface TeamsFile {
  season: string;
  teams: Record<string, Team>;
}

export interface ScheduleFile {
  season: string;
  games: Game[];
}

export interface ScenariosFile {
  scenarios: Scenario[];
}

export type RealRecordsFile = Record<string, Record<string, RealRecord>>;

export type WorkerRequest =
  | {
      type: 'RUN_SIM';
      payload: { season: string; scenarioId: string; selectedPlayerName: string; seed?: number };
    }
  | { type: 'DATA_RESPONSE'; payload: Record<string, unknown> };

export type WorkerResponse =
  | { type: 'SIM_PROGRESS'; payload: { gameIndex: number; totalGames: number } }
  | { type: 'SIM_COMPLETE'; payload: SeasonResult }
  | { type: 'SIM_ERROR'; payload: { message: string } }
  | { type: 'NEED_DATA'; payload: { keys: string[] } };
