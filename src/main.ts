import './style.css';
import { getJson } from './db/indexeddb';
import { getVerdictType, pickVerdictText } from './shared/verdicts';
import type { Player, Pos, Scenario, ScenariosFile, SeasonResult } from './shared/types';
import { renderResultPage } from './ui/resultPage';
import { renderScenarioSelect } from './ui/scenarioSelect';
import { renderSimProgress, type SimProgressView } from './ui/simProgress';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('Missing #app container');

let scenarios: Scenario[] = [];
let activeSimView: SimProgressView | null = null;

function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function fallbackOptions(scenario: Scenario): Player[] {
  const positions: Pos[] = ['PG', 'SG', 'SF', 'PF', 'C'];
  return scenario.alternatives.map((name, index) => ({
    name,
    off: 63,
    def: 56,
    dur: 80,
    age: 21,
    pos: positions[index % positions.length] ?? 'SF',
    isRookie: true,
  }));
}

function showLoading(): void {
  app!.innerHTML = `
    <div class="view loading-view">
      <div class="loading-mark">NBA</div>
      <p>正在加载选秀时空…</p>
    </div>
  `;
}

function showError(message: string): void {
  app!.innerHTML = `
    <div class="view error-view">
      <div class="panel error-box">
        <h1>加载失败</h1>
        <p class="error-message"></p>
        <button type="button" class="primary-button retry-button">重新加载</button>
      </div>
    </div>
  `;
  app!.querySelector('.error-message')!.textContent = message;
  app!.querySelector('.retry-button')!.addEventListener('click', () => void boot());
}

function showScenarioSelect(): void {
  activeSimView?.destroy();
  activeSimView = null;
  app!.replaceChildren(renderScenarioSelect(scenarios, showSim));
}

function showSim(scenario: Scenario): void {
  activeSimView?.destroy();
  activeSimView = renderSimProgress(
    scenario,
    scenario.options ?? fallbackOptions(scenario),
    {
      onBack: showScenarioSelect,
      onComplete: (result: SeasonResult, selectedName: string) => showResult(scenario, result, selectedName),
    },
  );
  app!.replaceChildren(activeSimView.element);
}

function showResult(scenario: Scenario, result: SeasonResult, selectedName: string): void {
  const seed = (Date.now() ^ hashText(`${scenario.id}:${selectedName}`)) >>> 0;
  const verdictType = getVerdictType(result.yourTeamRecord, result.realRecord);
  const verdictText = pickVerdictText(verdictType, seed);
  app!.replaceChildren(
    renderResultPage(result, scenario, verdictType, verdictText, selectedName, {
      onReplay: () => showSim(scenario),
      onBack: showScenarioSelect,
    }),
  );
}

async function boot(): Promise<void> {
  showLoading();
  try {
    const file = await getJson<ScenariosFile>('scenarios.json');
    scenarios = file.scenarios;
    if (!Array.isArray(scenarios) || scenarios.length === 0) throw new Error('场景数据为空');
    showScenarioSelect();
  } catch (error) {
    showError(error instanceof Error ? error.message : String(error));
  }
}

void boot();
