import { createRng, pickIndex } from '../worker/rng';
import type { RealRecord } from './types';

export type VerdictType = '封神' | '打脸' | '意难平' | '平行时空';

export function getVerdictType(your: RealRecord, real: RealRecord): VerdictType {
  const wd = your.wins - real.wins;
  const rd = your.playoffRound - real.playoffRound;
  if (wd >= 12 || rd >= 2) return '封神';
  if (wd <= -12 || rd <= -2) return '打脸';
  if (Math.abs(wd) <= 5 && Math.abs(rd) <= 1) return '意难平';
  return '平行时空';
}

export const VERDICT_TEXT: Record<VerdictType, string[]> = {
  封神: [
    '你改写了这个赛季。现在压力来到现实中的 GM 这边。',
    '平行时空的你，已经在准备总冠军游行了。',
    '这一手，够你在步行街吹十年。',
  ],
  打脸: [
    '你改写了选秀，但没改写命运。现实中的 GM 正在庆幸自己没看走眼。',
    '有些坑，换个人选也填不平。',
    '你选了另一个人，但赛季说了同样的话。',
  ],
  意难平: [
    '你改变了过程，但没有改变结局。这大概就是 NBA 最残忍的地方。',
    '战绩差不多，但你永远会想：如果那一年选的是他，更衣室会不会不一样。',
    '平行时空里，你离正确只差一个顺位。',
  ],
  平行时空: [
    '这个赛季在另一个时间线里发生了，没有人知道哪边才是“正确”的。',
    '你制造了一个无法被证伪的平行宇宙。欢迎来到选秀模拟的尽头。',
    '历史没有如果，但你的模拟有。',
  ],
};

export function pickVerdictText(type: VerdictType, seed: number): string {
  const rng = createRng(seed);
  const options = VERDICT_TEXT[type];
  const index = pickIndex(rng, options.length);
  return options[index < 0 ? 0 : index];
}

export function playoffRoundLabel(round: number): string {
  const labels = ['未进季后赛', '首轮出局', '分区半决赛出局', '分区决赛出局', '总决赛失利', '总冠军'];
  return labels[Math.max(0, Math.min(5, Math.round(round)))] ?? labels[0];
}
