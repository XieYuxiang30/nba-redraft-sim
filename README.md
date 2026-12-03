# NBA 选秀重选 · 全联盟赛季模拟器

> 我把 NBA 历史上最经典的选秀意难平，做成了一个全联盟赛季模拟器。你改写一支球队的选秀，然后整个 30 队、1230 场的赛季会完整跑完——伤病、季后赛、冠军，全部由球员数值驱动。三分钟，看你的选择如何改写一个赛季的联盟格局。

纯前端、无后端、无 UI 框架的 Vite + TypeScript 原型：选一个 2000–2010 年的经典选秀场景，替换一支球队的选择，然后在浏览器里跑完整个赛季，输出战绩、季后赛、伤病和判词。

## 本地运行

```bash
npm i && npm run seed && npm run dev
```

打开终端提示的本地地址即可。首次加载会把 JSON 数据写入浏览器 IndexedDB，后续模拟直接走缓存。

其他命令：

```bash
npm run seed          # 重新生成 public/data/（兜底种子，必定可用）
npm run test:engine   # Node 环境验证赛程、战绩、冠军与判词分布
npm run build         # tsc --noEmit && vite build
npm run preview       # 预览构建产物
python scripts/preprocess.py  # 可选：校验数据并尝试外部 API，失败会自动跳过
```

## 目录结构

```text
nba-redraft-sim/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── public/data/
│   ├── scenarios.json
│   ├── real-records.json
│   ├── teams/{season}.json
│   └── schedules/{season}.json
├── src/
│   ├── main.ts
│   ├── style.css
│   ├── shared/{types.ts,verdicts.ts}
│   ├── db/indexeddb.ts
│   ├── ui/{scenarioSelect.ts,simProgress.ts,resultPage.ts}
│   └── worker/{sim.worker.ts,engine.ts,roster.ts,injury.ts,schedule.ts,playoffs.ts,rng.ts}
├── scripts/
│   ├── preprocess.py
│   ├── test-engine.ts
│   └── seed-data.ts
└── README.md
```

## 数据格式

- `scenarios.json`：6 个场景，包含年份、球队、真实选择、备选新秀、新秀赛季评分与背景说明。
- `teams/{season}.json`：30 支球队，每队 10 名球员，球员含 `off/def/dur/age/pos`。
- `schedules/{season}.json`：每赛季 1230 场，30 队各 82 场（41 主 41 客）。
- `real-records.json`：每队真实赛季胜场、负场与季后赛轮次。轮次定义：`0=未进季后赛, 1=首轮, 2=半决赛, 3=分区决赛, 4=总决赛失利, 5=总冠军`。

`npm run seed` 会生成 5 个赛季数据：`2003-04`、`2005-06`、`2006-07`、`2007-08`、`2009-10`。其中前三个指定赛季为关键兜底数据，另外两个用于覆盖全部 6 个场景。

## 数据来源与兜底

优先级：`nba_api` / `nba2kapi` → Basketball-Reference 统计映射 → `scripts/seed-data.ts` 内置种子。

`scripts/seed-data.ts` 是必备兜底：它通过内置球队列表、球员评分和循环赛程算法生成全部 JSON。外部 API 不可用时，直接运行 `npm run seed` 即可获得完整数据，不会留下空文件夹，也不会阻塞开发。

评分是同赛季内的相对强弱估计，并非官方 2K 评分。新秀使用其对应赛季的保守评分，避免用生涯巅峰数值改写首年表现。

## 模拟机制

- 所有随机行为由 `mulberry32` 可种子化随机数驱动，未使用 `Math.random()`（默认种子除外）。
- 常规赛按 1230 场顺序推进，每场前判定伤病、更新轮换，再用加权进攻/防守和正态采样生成比分。
- 季后赛东西部各 8 队，1v8 / 2v7 / 3v6 / 4v5，七战四胜，2-2-1-1-1 主场顺序。
- Web Worker 负责全部计算，主线程通过 IndexedDB 缓存 JSON；Worker 失败时自动切到主线程同步模拟。
- 判词分为「封神 / 打脸 / 意难平 / 平行时空」，Canvas 判决卡可下载为 PNG。

## 已知局限

- 未实现交易、自由市场、选秀权交易和跨年阵容演变。
- 不逐回合模拟，比分为概率模型输出。
- 球员评分为简化估算，化学反应、教练体系与伤病复发未建模。
- 2003–2007 部分球队名称按现代缩写统一展示；真实战绩为内置快照并做了总胜场平衡校正。

## 虎扑 AI 工坊报名钩子

> "我把 NBA 历史上最经典的选秀意难平，做成了一个全联盟赛季模拟器。你改写一支球队的选秀，然后整个 30 队、1230 场的赛季会完整跑完——伤病、季后赛、冠军，全部由球员数值驱动。三分钟，看你的选择如何改写一个赛季的联盟格局。"
