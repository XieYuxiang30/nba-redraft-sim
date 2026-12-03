import { getJson } from '../db/indexeddb';
import type {
  Player,
  RealRecordsFile,
  Scenario,
  ScenariosFile,
  ScheduleFile,
  SeasonResult,
  TeamsFile,
  WorkerRequest,
  WorkerResponse,
} from '../shared/types';
import { simulateSeason } from '../worker/engine';

interface SimProgressOptions {
  onComplete: (result: SeasonResult, selectedName: string) => void;
  onBack: () => void;
}

export interface SimProgressView {
  element: HTMLElement;
  destroy: () => void;
}

export function renderSimProgress(
  scenario: Scenario,
  playerOptions: Player[],
  options: SimProgressOptions,
): SimProgressView {
  const view = document.createElement('section');
  view.className = 'view sim-view';
  view.innerHTML = `
    <div class="sim-topbar">
      <button type="button" class="ghost-button back-button">← 返回场景</button>
      <span class="season-chip"></span>
    </div>
    <header class="sim-header">
      <div class="hero-kicker">改写选秀 · ${scenario.teamFullName}</div>
      <h1 class="sim-question"></h1>
      <p class="context-note"></p>
    </header>
    <section class="choice-panel" aria-labelledby="choice-title">
      <h2 id="choice-title">你会选择谁？</h2>
      <div class="choice-list"></div>
    </section>
    <section class="launch-panel">
      <button type="button" class="primary-button start-button" disabled>开始模拟 <span class="start-season"></span> 赛季</button>
      <p class="launch-hint">选择新秀后才会启动模拟。全部计算都在你的浏览器内完成。</p>
    </section>
    <section class="progress-panel" hidden aria-live="polite">
      <div class="progress-copy">
        <span class="progress-title">联盟赛季正在重演</span>
        <span class="progress-count">0 / 1230</span>
      </div>
      <div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <div class="progress-fill"></div>
      </div>
      <p class="progress-note">伤病、轮换、比分与季后赛都由球员数值实时驱动。</p>
    </section>
    <section class="error-panel" hidden role="alert"></section>
  `;

  const backButton = view.querySelector<HTMLButtonElement>('.back-button');
  const startButton = view.querySelector<HTMLButtonElement>('.start-button');
  const choiceList = view.querySelector<HTMLDivElement>('.choice-list');
  const progressPanel = view.querySelector<HTMLElement>('.progress-panel');
  const progressCount = view.querySelector<HTMLElement>('.progress-count');
  const progressFill = view.querySelector<HTMLElement>('.progress-fill');
  const progressTrack = view.querySelector<HTMLElement>('.progress-track');
  const errorPanel = view.querySelector<HTMLElement>('.error-panel');

  if (!backButton || !startButton || !choiceList || !progressPanel || !progressCount || !progressFill || !progressTrack || !errorPanel) {
    return { element: view, destroy: () => undefined };
  }

  view.querySelector('.season-chip')!.textContent = `${scenario.season} 赛季`;
  view.querySelector('.sim-question')!.textContent = scenario.question;
  view.querySelector('.context-note')!.textContent = scenario.contextNote;
  view.querySelector('.start-season')!.textContent = scenario.season;

  let selectedPlayer: Player | null = null;
  let worker: Worker | null = null;
  let syncFallbackUsed = false;
  let finished = false;
  const choiceButtons: HTMLButtonElement[] = [];

  const setControlsDisabled = (disabled: boolean): void => {
    backButton.disabled = disabled;
    startButton.disabled = disabled || selectedPlayer === null;
    for (const button of choiceButtons) button.disabled = disabled;
  };

  const showProgress = (): void => {
    errorPanel.hidden = true;
    progressPanel.hidden = false;
    setControlsDisabled(true);
  };

  const updateProgress = (gameIndex: number, totalGames: number): void => {
    const percent = Math.min(100, (gameIndex / totalGames) * 100);
    progressFill.style.width = `${percent}%`;
    progressCount.textContent = `${gameIndex} / ${totalGames}`;
    progressTrack.setAttribute('aria-valuenow', percent.toFixed(0));
  };

  const showError = (message: string): void => {
    errorPanel.textContent = `模拟失败：${message}`;
    errorPanel.hidden = false;
    progressPanel.hidden = true;
    setControlsDisabled(false);
  };

  const finish = (result: SeasonResult, selectedName: string): void => {
    if (finished) return;
    finished = true;
    worker?.terminate();
    worker = null;
    options.onComplete(result, selectedName);
  };

  const runSync = async (): Promise<void> => {
    try {
      const [scenariosFile, teamsFile, scheduleFile, realRecords] = await Promise.all([
        getJson<ScenariosFile>('scenarios.json'),
        getJson<TeamsFile>(`teams/${scenario.season}.json`),
        getJson<ScheduleFile>(`schedules/${scenario.season}.json`),
        getJson<RealRecordsFile>('real-records.json'),
      ]);
      const currentScenario = scenariosFile.scenarios.find((item) => item.id === scenario.id) ?? scenario;
      const picked = currentScenario.options?.find((p) => p.name === selectedPlayer?.name) ?? selectedPlayer;
      if (!picked) throw new Error('未找到选中的新秀');
      const result = simulateSeason(
        teamsFile.teams,
        scheduleFile.games,
        currentScenario,
        picked,
        realRecords,
        Date.now(),
        updateProgress,
      );
      finish(result, picked.name);
    } catch (error) {
      showError(error instanceof Error ? error.message : String(error));
    }
  };

  const handleWorkerMessage = async (event: MessageEvent<WorkerResponse>): Promise<void> => {
    const message = event.data;
    if (message.type === 'NEED_DATA') {
      const payload: Record<string, unknown> = {};
      try {
        for (const key of message.payload.keys) payload[key] = await getJson(key);
        worker?.postMessage({ type: 'DATA_RESPONSE', payload } satisfies WorkerRequest);
      } catch (error) {
        showError(error instanceof Error ? error.message : String(error));
      }
      return;
    }
    if (message.type === 'SIM_PROGRESS') {
      updateProgress(message.payload.gameIndex, message.payload.totalGames);
      return;
    }
    if (message.type === 'SIM_COMPLETE') {
      finish(message.payload, selectedPlayer?.name ?? '');
      return;
    }
    if (message.type === 'SIM_ERROR') {
      if (!syncFallbackUsed) {
        syncFallbackUsed = true;
        worker?.terminate();
        worker = null;
        await runSync();
        return;
      }
      showError(message.payload.message);
    }
  };

  const start = (): void => {
    if (!selectedPlayer || finished) return;
    showProgress();
    updateProgress(0, 1230);

    try {
      worker = new Worker(new URL('../worker/sim.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (event) => void handleWorkerMessage(event);
      worker.onerror = () => {
        if (syncFallbackUsed) return;
        syncFallbackUsed = true;
        worker?.terminate();
        worker = null;
        void runSync();
      };
      worker.postMessage({
        type: 'RUN_SIM',
        payload: {
          season: scenario.season,
          scenarioId: scenario.id,
          selectedPlayerName: selectedPlayer.name,
        },
      } satisfies WorkerRequest);
    } catch {
      syncFallbackUsed = true;
      void runSync();
    }
  };

  for (const player of playerOptions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice-button';
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = `
      <span class="choice-name"></span>
      <span class="choice-meta"></span>
      <span class="choice-rating"></span>
    `;
    button.querySelector('.choice-name')!.textContent = player.name;
    button.querySelector('.choice-meta')!.textContent = `${player.pos} · ${player.age} 岁 · 新秀赛季`;
    button.querySelector('.choice-rating')!.textContent = `攻 ${player.off} / 防 ${player.def} / 耐 ${player.dur}`;
    button.addEventListener('click', () => {
      if (backButton.disabled) return;
      selectedPlayer = player;
      for (const choice of choiceButtons) {
        const active = choice === button;
        choice.classList.toggle('selected', active);
        choice.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
      startButton.disabled = false;
    });
    choiceButtons.push(button);
    choiceList.append(button);
  }

  backButton.addEventListener('click', () => {
    if (backButton.disabled) return;
    options.onBack();
  });
  startButton.addEventListener('click', start);

  return {
    element: view,
    destroy: () => {
      worker?.terminate();
      worker = null;
    },
  };
}
