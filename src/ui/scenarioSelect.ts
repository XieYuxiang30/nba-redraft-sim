import type { Scenario } from '../shared/types';

function fill(element: Element | null, value: string): void {
  if (element) element.textContent = value;
}

export function renderScenarioSelect(
  scenarios: Scenario[],
  onSelect: (scenario: Scenario) => void,
): HTMLElement {
  const view = document.createElement('section');
  view.className = 'view scenario-view';
  view.innerHTML = `
    <header class="hero">
      <div class="hero-kicker">HUPU AI WORKSHOP · INTERNAL BUILD</div>
      <h1>选秀平行时空<span class="hero-separator">·</span>全联盟赛季模拟</h1>
      <p class="hero-subtitle">挑一个意难平的夜晚，改写一支球队的选择。剩下的 30 队、1230 场比赛，交给命运自己跑完。</p>
      <div class="hero-stats" aria-label="模拟规模">
        <span><strong>${scenarios.length}</strong> 个经典场景</span>
        <span><strong>30</strong> 支球队</span>
        <span><strong>1230</strong> 场比赛</span>
      </div>
    </header>
    <div class="section-heading">
      <h2>选择一个平行时空</h2>
      <p>每个场景都会重新运行对应赛季的完整常规赛与季后赛。</p>
    </div>
    <div class="scenario-grid" id="scenario-grid"></div>
  `;

  const grid = view.querySelector<HTMLDivElement>('#scenario-grid');
  if (!grid) return view;

  for (const scenario of scenarios) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'scenario-card';
    card.setAttribute('aria-label', `${scenario.year} 年 ${scenario.teamFullName}：${scenario.question}`);
    card.innerHTML = `
      <div class="scenario-card-top">
        <span class="year-chip"></span>
        <span class="team-chip"></span>
      </div>
      <h3 class="scenario-question"></h3>
      <p class="scenario-context"></p>
      <div class="scenario-card-bottom">
        <span class="real-pick-label">现实选择</span>
        <span class="real-pick-name"></span>
        <span class="card-arrow" aria-hidden="true">→</span>
      </div>
    `;
    fill(card.querySelector('.year-chip'), `${scenario.year}`);
    fill(card.querySelector('.team-chip'), `${scenario.team} · 第 ${scenario.pick} 顺位`);
    fill(card.querySelector('.scenario-question'), scenario.question);
    fill(card.querySelector('.scenario-context'), scenario.contextNote);
    fill(card.querySelector('.real-pick-name'), scenario.realPickPlayerName);
    card.addEventListener('click', () => onSelect(scenario));
    grid.append(card);
  }

  return view;
}
