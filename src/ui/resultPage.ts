import { playoffRoundLabel, type VerdictType } from '../shared/verdicts';
import type { RealRecord, Scenario, SeasonResult } from '../shared/types';

interface ResultPageOptions {
  onReplay: () => void;
  onBack: () => void;
}

function fill(element: Element | null, value: string): void {
  if (element) element.textContent = value;
}

function comparisonClass(your: RealRecord, real: RealRecord): 'better' | 'worse' | 'same' {
  const winDiff = your.wins - real.wins;
  const roundDiff = your.playoffRound - real.playoffRound;
  if (winDiff > 0 || roundDiff > 0) return 'better';
  if (winDiff < 0 || roundDiff < 0) return 'worse';
  return 'same';
}

function comparisonNote(your: RealRecord, real: RealRecord): string {
  const winDiff = your.wins - real.wins;
  const roundDiff = your.playoffRound - real.playoffRound;
  const winText = winDiff === 0 ? '胜场持平' : winDiff > 0 ? `多 ${winDiff} 胜` : `少 ${Math.abs(winDiff)} 胜`;
  const roundText = roundDiff === 0 ? '轮次持平' : roundDiff > 0 ? `轮次 +${roundDiff}` : `轮次 ${roundDiff}`;
  return `${winText} · ${roundText}`;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  let line = '';
  let currentY = y;
  for (const char of [...text]) {
    const testLine = line + char;
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, currentY);
      line = char;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) ctx.fillText(line, x, currentY);
  return currentY;
}

export function renderVerdictCard(
  result: SeasonResult,
  scenario: Scenario,
  verdictType: VerdictType,
  verdictText: string,
  selectedName = '',
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#121214';
  ctx.fillRect(0, 0, 600, 800);
  const glow = ctx.createRadialGradient(300, 60, 20, 300, 60, 520);
  glow.addColorStop(0, 'rgba(240,90,40,0.24)');
  glow.addColorStop(1, 'rgba(18,18,20,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 600, 800);

  ctx.strokeStyle = 'rgba(232,232,232,0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(300, 430, 240, 0, Math.PI * 2);
  ctx.moveTo(20, 430);
  ctx.lineTo(580, 430);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#9a9aa0';
  ctx.font = '500 18px "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText('HUPU AI WORKSHOP · 选秀平行时空', 300, 62);

  ctx.fillStyle = '#e8e8e8';
  ctx.font = 'bold 34px "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText(`${scenario.year} · ${scenario.teamFullName}`, 300, 120);
  ctx.fillStyle = '#f05a28';
  ctx.font = '600 22px "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText(`第 ${scenario.pick} 顺位 · ${scenario.question}`, 300, 162);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(232,232,232,0.05)';
  ctx.fillRect(44, 214, 246, 220);
  ctx.fillRect(310, 214, 246, 220);
  ctx.fillStyle = '#9a9aa0';
  ctx.font = '500 18px "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText('你的选择', 68, 252);
  ctx.fillText('现实选择', 334, 252);
  ctx.fillStyle = '#e8e8e8';
  ctx.font = 'bold 25px "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText(selectedName || '未选择', 68, 300);
  ctx.fillText(scenario.realPickPlayerName, 334, 300);
  ctx.fillStyle = '#c8c8cc';
  ctx.font = '500 19px "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText(`${result.yourTeamRecord.wins}-${result.yourTeamRecord.losses}`, 68, 352);
  ctx.fillText(`${result.realRecord.wins}-${result.realRecord.losses}`, 334, 352);
  ctx.fillText(playoffRoundLabel(result.yourTeamRecord.playoffRound), 68, 392);
  ctx.fillText(playoffRoundLabel(result.realRecord.playoffRound), 334, 392);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f05a28';
  ctx.font = 'bold 40px "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText(verdictType, 300, 502);
  ctx.fillStyle = '#e8e8e8';
  ctx.font = '28px "Microsoft YaHei", system-ui, sans-serif';
  wrapText(ctx, verdictText, 300, 566, 500, 44);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#7f7f86';
  ctx.font = '500 17px "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText('虎扑 AI 工坊 · 选秀平行时空', 560, 752);
  return canvas;
}

export function renderResultPage(
  result: SeasonResult,
  scenario: Scenario,
  verdictType: VerdictType,
  verdictText: string,
  selectedName: string,
  options: ResultPageOptions,
): HTMLElement {
  const view = document.createElement('section');
  view.className = 'view result-view';
  view.innerHTML = `
    <div class="result-topbar">
      <button type="button" class="ghost-button back-button">← 换一个场景</button>
      <span class="result-tag">判决已生成 · ${scenario.season}</span>
    </div>
    <header class="result-header">
      <div class="hero-kicker">${scenario.year} · ${scenario.teamFullName} · 第 ${scenario.pick} 顺位</div>
      <h1>${scenario.question}</h1>
      <p>你选择了 <strong class="selected-name"></strong>，现实选择了 <span class="real-name"></span>。</p>
    </header>
    <section class="compare-section" aria-label="战绩对比">
      <div class="compare-card your-card">
        <span class="compare-label">你的球队</span>
        <strong class="compare-record"></strong>
        <span class="compare-round"></span>
        <span class="compare-note"></span>
      </div>
      <div class="compare-divider" aria-hidden="true">VS</div>
      <div class="compare-card real-card">
        <span class="compare-label">现实战绩</span>
        <strong class="compare-record"></strong>
        <span class="compare-round"></span>
        <span class="compare-note">历史原线</span>
      </div>
    </section>
    <div class="result-grid">
      <section class="playoff-section panel">
        <div class="panel-heading">
          <h2>季后赛树</h2>
          <span>冠军：<strong class="champion-name"></strong></span>
        </div>
        <div class="round-list"></div>
      </section>
      <section class="injury-section panel">
        <div class="panel-heading">
          <h2>伤病报告</h2>
          <span>仅显示缺阵 8 场及以上</span>
        </div>
        <div class="injury-list"></div>
      </section>
    </div>
    <section class="verdict-section">
      <div class="verdict-type"></div>
      <p class="verdict-text"></p>
    </section>
    <div class="result-actions">
      <button type="button" class="primary-button replay-button">再模拟一次</button>
      <button type="button" class="secondary-button change-button">换一个场景</button>
      <button type="button" class="secondary-button card-button">生成判决卡</button>
    </div>
  `;

  fill(view.querySelector('.selected-name'), selectedName);
  fill(view.querySelector('.real-name'), scenario.realPickPlayerName);
  fill(view.querySelector('.champion-name'), result.playoffs.champion);

  const yourClass = comparisonClass(result.yourTeamRecord, result.realRecord);
  const yourCard = view.querySelector<HTMLElement>('.your-card');
  yourCard?.classList.add(yourClass);
  fill(view.querySelector('.your-card .compare-record'), `${result.yourTeamRecord.wins}-${result.yourTeamRecord.losses}`);
  fill(view.querySelector('.your-card .compare-round'), playoffRoundLabel(result.yourTeamRecord.playoffRound));
  fill(view.querySelector('.your-card .compare-note'), comparisonNote(result.yourTeamRecord, result.realRecord));
  fill(view.querySelector('.real-card .compare-record'), `${result.realRecord.wins}-${result.realRecord.losses}`);
  fill(view.querySelector('.real-card .compare-round'), playoffRoundLabel(result.realRecord.playoffRound));

  const roundList = view.querySelector<HTMLDivElement>('.round-list');
  if (roundList) {
    for (const round of result.playoffs.rounds) {
      const block = document.createElement('div');
      block.className = 'round-block';
      const title = document.createElement('h3');
      title.textContent = round.name;
      block.append(title);
      for (const matchup of round.matchups) {
        const row = document.createElement('div');
        row.className = 'matchup-row';
        const teams = document.createElement('span');
        teams.className = 'matchup-teams';
        const home = document.createElement('span');
        home.textContent = matchup.home;
        if (matchup.winner === matchup.home) home.classList.add('matchup-winner');
        const away = document.createElement('span');
        away.textContent = matchup.away;
        if (matchup.winner === matchup.away) away.classList.add('matchup-winner');
        teams.append(home, document.createTextNode(' vs '), away);
        const score = document.createElement('span');
        score.className = 'series-score';
        score.textContent = matchup.seriesScore;
        row.append(teams, score);
        block.append(row);
      }
      roundList.append(block);
    }
  }

  const injuryList = view.querySelector<HTMLDivElement>('.injury-list');
  if (injuryList) {
    const longTerm = result.injuries.filter((injury) => injury.gamesOut >= 8);
    if (longTerm.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty-note';
      empty.textContent = '本季没有出现需要长期缺阵的伤病。';
      injuryList.append(empty);
    } else {
      for (const injury of longTerm) {
        const row = document.createElement('div');
        row.className = 'injury-row';
        row.textContent = `第 ${injury.gameIndex} 场，${injury.player} 缺阵 ${injury.gamesOut} 场`;
        const team = document.createElement('span');
        team.className = 'injury-team';
        team.textContent = injury.team;
        row.prepend(team);
        injuryList.append(row);
      }
    }
  }

  fill(view.querySelector('.verdict-type'), verdictType);
  fill(view.querySelector('.verdict-text'), verdictText);

  const replayButton = view.querySelector<HTMLButtonElement>('.replay-button');
  const changeButton = view.querySelector<HTMLButtonElement>('.change-button');
  const backButton = view.querySelector<HTMLButtonElement>('.back-button');
  const cardButton = view.querySelector<HTMLButtonElement>('.card-button');
  replayButton?.addEventListener('click', options.onReplay);
  changeButton?.addEventListener('click', options.onBack);
  backButton?.addEventListener('click', options.onBack);
  cardButton?.addEventListener('click', () => {
    const canvas = renderVerdictCard(result, scenario, verdictType, verdictText, selectedName);
    const link = document.createElement('a');
    link.download = `选秀判决卡-${scenario.id}.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.append(link);
    link.click();
    link.remove();
  });

  return view;
}
