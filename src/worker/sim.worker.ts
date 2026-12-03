import type {
  Player,
  RealRecordsFile,
  Scenario,
  ScenariosFile,
  ScheduleFile,
  TeamsFile,
  WorkerRequest,
  WorkerResponse,
} from '../shared/types';
import { simulateSeason } from './engine';

const ctx = self as unknown as DedicatedWorkerGlobalScope;
let pendingRun: Extract<WorkerRequest, { type: 'RUN_SIM' }> | null = null;
const data: Record<string, unknown> = {};

function post(message: WorkerResponse): void {
  ctx.postMessage(message);
}

function fallbackProspect(name: string): Player {
  return { name, off: 61, def: 54, dur: 80, age: 21, pos: 'SF', isRookie: true };
}

async function runPending(): Promise<void> {
  if (!pendingRun) return;
  const request = pendingRun;
  pendingRun = null;

  try {
    const { season, scenarioId, selectedPlayerName, seed } = request.payload;
    const scenariosFile = data['scenarios.json'] as ScenariosFile | undefined;
    const teamsFile = data[`teams/${season}.json`] as TeamsFile | undefined;
    const scheduleFile = data[`schedules/${season}.json`] as ScheduleFile | undefined;
    const realRecords = data['real-records.json'] as RealRecordsFile | undefined;

    if (!scenariosFile || !teamsFile || !scheduleFile || !realRecords) {
      throw new Error('模拟数据未就绪');
    }

    const scenario: Scenario | undefined = scenariosFile.scenarios.find((item) => item.id === scenarioId);
    if (!scenario) throw new Error(`找不到场景 ${scenarioId}`);
    const selected: Player = scenario.options?.find((p) => p.name === selectedPlayerName)
      ?? fallbackProspect(selectedPlayerName);

    const result = simulateSeason(
      teamsFile.teams,
      scheduleFile.games,
      scenario,
      selected,
      realRecords,
      seed ?? Date.now(),
      (gameIndex, totalGames) => post({ type: 'SIM_PROGRESS', payload: { gameIndex, totalGames } }),
    );
    post({ type: 'SIM_COMPLETE', payload: result });
  } catch (error) {
    post({ type: 'SIM_ERROR', payload: { message: error instanceof Error ? error.message : String(error) } });
  }
}

ctx.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const message = event.data;
  if (message.type === 'RUN_SIM') {
    pendingRun = message;
    const season = message.payload.season;
    post({
      type: 'NEED_DATA',
      payload: {
        keys: ['scenarios.json', `teams/${season}.json`, `schedules/${season}.json`, 'real-records.json'],
      },
    });
    return;
  }

  if (message.type === 'DATA_RESPONSE') {
    Object.assign(data, message.payload);
    void runPending();
  }
};
