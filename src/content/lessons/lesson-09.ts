import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 9 — PinSage (Ying et al., 2018, Pinterest): GNNs leave the lab.
 * The reported graph has 3 billion nodes and 18 billion edges, with
 * 7.5 billion training examples. The answers are systems answers:
 * random-walk importance sampling instead of uniform neighbor sampling,
 * MapReduce precomputation, CPU-producer / GPU-consumer minibatching,
 * hard negatives with curriculum, and offline training + online serving.
 * Scale numbers beyond the reported ones are framed as illustrative.
 *
 * Figure: bipartite pin–board graph. P0 is the query pin, B1/B2 are
 * boards (collections), P1–P5 are candidate pins reached via boards.
 */

const baseNodes: SceneNode[] = [
  { id: 'P0', x: 120, y: 200, label: 'P0', sublabel: 'query pin', tone: 'accent' },
  { id: 'B1', x: 320, y: 120, label: 'B1', sublabel: 'board' },
  { id: 'B2', x: 320, y: 285, label: 'B2', sublabel: 'board' },
  { id: 'P1', x: 520, y: 60, label: 'P1', radius: 22 },
  { id: 'P2', x: 520, y: 130, label: 'P2', radius: 22 },
  { id: 'P3', x: 520, y: 200, label: 'P3', radius: 22 },
  { id: 'P4', x: 520, y: 270, label: 'P4', radius: 22 },
  { id: 'P5', x: 520, y: 340, label: 'P5', radius: 22 },
];

const baseEdges = [
  { from: 'P0', to: 'B1' },
  { from: 'P0', to: 'B2' },
  { from: 'B1', to: 'P1' },
  { from: 'B1', to: 'P2' },
  { from: 'B1', to: 'P3' },
  { from: 'B2', to: 'P3' },
  { from: 'B2', to: 'P4' },
  { from: 'B2', to: 'P5' },
];

const scene = (over: Partial<Scene> = {}): Scene => ({
  nodes: baseNodes,
  edges: baseEdges,
  ...over,
});

const patch = (
  nodes: SceneNode[],
  patches: Record<string, Partial<SceneNode>>,
): SceneNode[] => nodes.map((n) => (patches[n.id] ? { ...n, ...patches[n.id] } : n));

/* Random-walk visit counts (toy illustration, 100 walks from P0):
 * importance is concentrated — the top neighbor alone takes 42%. */
const visitCounts: Record<string, number> = { P1: 42, P2: 27, P3: 16, P4: 9, P5: 6 };
const ranked = ['P1', 'P2', 'P3', 'P4', 'P5'];
const coverageAt = (topT: number) =>
  ranked.slice(0, topT).reduce((acc, id) => acc + visitCounts[id], 0);
const countNodes = (highlight: string[]): SceneNode[] =>
  baseNodes.map((n) =>
    visitCounts[n.id]
      ? {
          ...n,
          sublabel: `${visitCounts[n.id]} visits`,
          tone: (highlight.includes(n.id) ? 'success' : 'muted') as SceneNode['tone'],
        }
      : n,
  );

/* Scale slider: |V| = 10^e. Illustrative arithmetic: edges ≈ 6|V|
 * (matching the reported 18B/3B ratio), embedding memory ≈ 1 KB/node
 * (256-dim float32). The reported PinSage graph sits beyond e = 9. */
const scaleLabel = (e: number) =>
  e < 6 ? `${10 ** (e - 3)}K` : e < 9 ? `${10 ** (e - 6)}M` : '1B';
const memLabel = (e: number) =>
  e <= 5 ? `${10 ** (e - 3)} MB` : e <= 8 ? `${10 ** (e - 6)} GB` : '1 TB';
const scaleNotes: Record<number, ReturnType<typeof t>> = {
  3: t('|V| = 1K：論文資料集的量級。整圖放進 GPU 毫無壓力，full-batch 就夠了。', '|V| = 1K: paper-dataset scale. The whole graph fits on a GPU easily; full-batch is fine.'),
  4: t('|V| = 10K：還是實驗室規模。embedding 約 10 MB（示意估算）。', '|V| = 10K: still lab scale. Embeddings around 10 MB (illustrative estimate).'),
  5: t('|V| = 100K：開始需要認真看待記憶體，但單機還撐得住。', '|V| = 100K: memory deserves attention now, but one machine still copes.'),
  6: t('|V| = 1M：embedding 約 1 GB。full-batch 每一步掃全圖，開始變成浪費。', '|V| = 1M: embeddings around 1 GB. Full-batch scanning the whole graph each step starts to look wasteful.'),
  7: t('|V| = 10M：embedding 約 10 GB，鄰接結構還沒算。minibatch 變成必需品。繼續拉。', '|V| = 10M: embeddings around 10 GB, adjacency not yet counted. Minibatching becomes a necessity. Keep dragging.'),
  8: t('|V| = 100M：embedding 約 100 GB。圖放不進一台機器，採樣與分散式前處理登場。', '|V| = 100M: embeddings around 100 GB. The graph fits on no single machine; sampling and distributed preprocessing enter.'),
  9: t('|V| = 1B：embedding 約 1 TB。而 PinSage 論文報告的圖是 30 億節點、180 億邊，比這還大三倍。', '|V| = 1B: embeddings around 1 TB. And the graph PinSage reports is 3 billion nodes and 18 billion edges — three times larger still.'),
};

export const lesson09: Lesson = {
  id: 'lesson-09',
  steps: [
    {
      id: 'l9-s1',
      category: 'problem',
      shortLabel: t('規模爆炸', 'Scale explosion'),
      title: t('拉動規模：圖大到放不進一台機器', 'Drag the scale: too big for one machine'),
      body: [
        t(
          '前幾課的圖只有幾個節點。拉動指數 e，看 |V| = 10^e 時 embedding 記憶體怎麼漲（示意估算：256 維 float32 ≈ 每節點 1 KB）。',
          'Previous lessons had a handful of nodes. Drag the exponent e and watch embedding memory as |V| = 10^e (illustrative estimate: 256-dim float32 ≈ 1 KB per node).',
        ),
      ],
      scene: scene({
        caption: t('Pin–board 二部圖：pin 連到收藏它的 board（示意小圖）', 'Pin–board bipartite graph: pins connect to boards that collect them (toy figure)'),
        notation: '|V| = 10^e',
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l9-i1',
        conceptTag: 'industrial-scale',
        goal: t('把規模拉到十億節點', 'Drag the scale to a billion nodes'),
        paramLabel: t('圖規模指數 e', 'Graph scale exponent e'),
        min: 3,
        max: 9,
        step: 1,
        initial: 3,
        valuePrefix: '|V| = 10^',
        goalAt: 9,
        meter: {
          label: t('規模（對數刻度）', 'Scale (log axis)'),
          values: Object.fromEntries(
            [3, 4, 5, 6, 7, 8, 9].map((e) => [e, Math.round(((e - 3) / 6) * 100)]),
          ),
        },
        frames: Object.fromEntries(
          [3, 4, 5, 6, 7, 8, 9].map((e) => [
            e,
            {
              annotation: scaleNotes[e],
              scene: {
                highlightNodeIds:
                  e <= 4 ? ['P0'] : e <= 6 ? ['P0', 'B1', 'B2'] : ['P0', 'B1', 'B2', 'P1', 'P2', 'P3', 'P4', 'P5'],
                notation: `|V| = ${scaleLabel(e)} · emb ≈ ${memLabel(e)}`,
              },
              metrics: [
                { label: t('節點數 |V|', 'Nodes |V|'), value: scaleLabel(e), tone: e >= 8 ? ('warn' as const) : undefined },
                { label: t('邊數（示意 ≈6|V|）', 'Edges (illustrative ≈6|V|)'), value: e < 9 ? scaleLabel(e).replace(/(\d+)([KM])/, (_, n, u) => `${6 * Number(n)}${u}`) : '6B' },
                { label: t('Embedding 記憶體', 'Embedding memory'), value: memLabel(e), tone: e >= 8 ? ('warn' as const) : undefined },
              ],
            },
          ]),
        ),
        discovery: t(
          'PinSage 論文報告的規模：30 億節點、180 億邊、75 億個訓練樣本。full-batch 在這裡不是慢，是不可能。接下來每一招都是系統招：採樣、前處理、流水線。',
          'The scale PinSage reports: 3 billion nodes, 18 billion edges, 7.5 billion training examples. Full-batch here is not slow, it is impossible. Every move that follows is a systems move: sampling, preprocessing, pipelines.',
        ),
      },
    },
    {
      id: 'l9-s2',
      category: 'mechanism',
      shortLabel: t('隨機漫步', 'Random walks'),
      title: t('拖動時間軸：用隨機漫步量重要性', 'Scrub: measuring importance with random walks'),
      body: [
        t(
          'GraphSAGE 均勻抽鄰居；PinSage 先問「哪些鄰居重要」。從 query pin P0 出發隨機漫步，數每個 pin 被拜訪幾次。拖動看。',
          'GraphSAGE samples neighbors uniformly; PinSage first asks which neighbors matter. Random walks start at query pin P0 and count visits to each pin. Scrub to watch.',
        ),
      ],
      scene: scene({
        caption: t('隨機漫步：pin → board → pin，拜訪次數即重要性', 'Random walks: pin → board → pin; visit count is importance'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l9-i2',
        conceptTag: 'importance-sampling',
        goal: t('拖到最後一步，看鄰居排名', 'Scrub to the final step and see the neighbor ranking'),
        frames: [
          {
            label: t('(a) 出發點', '(a) Starting point'),
            annotation: t('P0 是使用者正在看的 pin。要推薦相關 pin，先找出圖上「離 P0 近」的節點。', 'P0 is the pin the user is viewing. To recommend related pins, first find nodes that are "close" to P0 in the graph.'),
            scene: { panelLabel: '(a)', panelTitle: t('Query pin', 'Query pin'), highlightNodeIds: ['P0'], notation: 'start: P0' },
          },
          {
            label: t('(b) 一次漫步', '(b) One walk'),
            annotation: t('一次漫步：P0 → B1 → P1（pin 到 board 再到 pin）。被同一個 board 收藏，就是一種相關性訊號。', 'One walk: P0 → B1 → P1 (pin to board to pin). Being collected by the same board is itself a relevance signal.'),
            scene: {
              panelLabel: '(b)',
              panelTitle: t('一次漫步', 'One walk'),
              highlightNodeIds: ['P0', 'B1', 'P1'],
              highlightEdgeKeys: ['P0->B1', 'B1->P1'],
              messages: [{ from: 'P0', to: 'B1' }, { from: 'B1', to: 'P1' }],
              notation: 'P0 → B1 → P1',
            },
          },
          {
            label: t('(c) 很多次漫步', '(c) Many walks'),
            annotation: t('跑很多次漫步（示意：100 次），數拜訪次數。P1 被拜訪 42 次，P5 只有 6 次，重要性高度集中。', 'Run many walks (illustrative: 100) and count visits. P1 is visited 42 times, P5 only 6 — importance is highly concentrated.'),
            scene: {
              panelLabel: '(c)',
              panelTitle: t('拜訪次數', 'Visit counts'),
              nodes: countNodes(['P1', 'P2']),
              highlightNodeIds: ['P0', 'P1', 'P2'],
              notation: 'visits: 42, 27, 16, 9, 6',
            },
            metrics: [
              { label: t('P1 拜訪佔比', 'P1 visit share'), value: '42%' },
              { label: t('P5 拜訪佔比', 'P5 visit share'), value: '6%' },
            ],
          },
          {
            label: t('(d) 取 top-T 鄰居', '(d) Keep top-T neighbors'),
            annotation: t('只保留拜訪次數最高的 top-T 個鄰居，拜訪次數正規化成聚合權重 w。鄰居集合從「全部」變成「重要的一小撮」。', 'Keep only the top-T most-visited neighbors, with visit counts normalized into aggregation weights w. The neighborhood shrinks from "everyone" to "the important few."'),
            scene: {
              panelLabel: '(d)',
              panelTitle: t('重要性鄰居', 'Importance neighbors'),
              nodes: countNodes(['P1', 'P2', 'P3']),
              highlightNodeIds: ['P0', 'P1', 'P2', 'P3'],
              notation: 'w_j = visits_j / Σ visits',
            },
          },
        ],
        discovery: t(
          '重要性採樣同時做了兩件事：選鄰居（top-T）和給權重（拜訪佔比）。聚合時重要的鄰居聲音大，有點像注意力，但權重來自圖結構的漫步統計，不是學出來的。',
          'Importance sampling does two things at once: it selects neighbors (top-T) and weights them (visit share). Important neighbors speak louder in aggregation — attention-like, but the weights come from walk statistics over graph structure, not from learning.',
        ),
      },
    },
    {
      id: 'l9-s3',
      category: 'explore',
      shortLabel: t('探測重要性', 'Probe importance'),
      title: t('探測：每個候選 pin 的重要性權重', 'Probe: each candidate pin’s importance weight'),
      body: [
        t(
          '邊旁的數字是示意拜訪次數。點 P1 和 P5 對照，再點一個中間的，看權重怎麼分配。',
          'Numbers beside the pins are illustrative visit counts. Tap P1 and P5 to contrast them, plus one in between, and see how weight is distributed.',
        ),
      ],
      scene: scene({
        nodes: countNodes(['P1']),
        highlightNodeIds: ['P0'],
        caption: t('拜訪次數 → 重要性權重 w（示意數字）', 'Visit counts → importance weights w (illustrative numbers)'),
        notation: 'w_j = visits_j / 100',
      }),
      interaction: {
        kind: 'probe',
        id: 'l9-i3',
        conceptTag: 'importance-weights',
        goal: t('探測 P1、P5 和至少一個其他 pin', 'Probe P1, P5, and at least one other pin'),
        minProbes: 3,
        targetNodeIds: ['P1', 'P5'],
        initialAnnotation: t('點候選 pin，看它的拜訪次數與權重。', 'Tap a candidate pin to see its visit count and weight.'),
        nodeNotes: {
          P1: t('P1：42 次拜訪，w = 0.42。漫步最常走到它，和 P0 被同一批 board 反覆收藏，相關性最強。', 'P1: 42 visits, w = 0.42. Walks reach it most often — repeatedly co-collected with P0 by the same boards; strongest relevance.'),
          P2: t('P2：27 次，w = 0.27。第二重要，聚合時聲音次大。', 'P2: 27 visits, w = 0.27. Second most important; second-loudest voice in aggregation.'),
          P3: t('P3：16 次，w = 0.16。兩個 board 都連得到它，但漫步分散，權重中等。', 'P3: 16 visits, w = 0.16. Reachable from both boards, yet walks disperse, so its weight is middling.'),
          P4: t('P4：9 次，w = 0.09。邊緣鄰居，top-T 很小時會被捨棄。', 'P4: 9 visits, w = 0.09. A fringe neighbor, dropped when top-T is small.'),
          P5: t('P5：6 次，w = 0.06。幾乎不被漫步走到，均勻採樣卻會給它和 P1 一樣的機會。', 'P5: 6 visits, w = 0.06. Walks almost never reach it — yet uniform sampling would give it the same chance as P1.'),
          P0: t('P0 是漫步的出發點：重要性永遠是「相對於誰」的重要。', 'P0 is where walks start: importance is always importance relative to someone.'),
          B1: t('B1 是收藏 P0 的 board，漫步經它走到 P1、P2、P3。', 'B1 collects P0; walks pass through it to P1, P2, P3.'),
          B2: t('B2 是另一個收藏 P0 的 board，通往 P3、P4、P5。', 'B2 also collects P0, leading to P3, P4, P5.'),
        },
        discovery: t(
          '重要性分佈是長尾的：前兩個鄰居就佔了 69% 的拜訪。這正是採樣可以大刀砍鄰居數、卻不太損失資訊的原因。',
          'Importance is long-tailed: the top two neighbors hold 69% of visits. That is why sampling can cut the neighbor count aggressively while losing little information.',
        ),
      },
    },
    {
      id: 'l9-s4',
      category: 'mechanism',
      shortLabel: t('均勻 vs 重要性', 'Uniform vs importance'),
      title: t('切換採樣：均勻抽 vs 重要性抽', 'Flip sampling: uniform vs importance'),
      body: [
        t(
          '預算只夠聚合 2 個鄰居。切換 GraphSAGE 的均勻採樣與 PinSage 的重要性採樣，看抽到的鄰居品質差多少。',
          'The budget allows aggregating only 2 neighbors. Flip between GraphSAGE uniform sampling and PinSage importance sampling and compare the quality of what gets drawn.',
        ),
      ],
      scene: scene({
        nodes: countNodes([]),
        caption: t('同樣抽 2 個鄰居，抽法決定資訊量', 'Same budget of 2 neighbors; the sampling rule decides the information'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l9-i4',
        conceptTag: 'sampling-strategy',
        goal: t('兩種採樣都看過', 'See both sampling rules'),
        modes: [
          {
            id: 'uniform',
            label: t('(a) 均勻採樣', '(a) Uniform sampling'),
            frame: {
              annotation: t('均勻抽 2 個（示意抽到 P4、P5）：每個鄰居機會相等，結果聚合的是最不相關的兩個，拜訪佔比合計只有 15%。', 'Uniform draw of 2 (illustratively P4, P5): every neighbor has equal chance, so the aggregate uses the two least relevant, holding just 15% of visit share.'),
              scene: {
                panelLabel: '(a)',
                panelTitle: t('均勻採樣', 'Uniform sampling'),
                nodes: countNodes(['P4', 'P5']),
                highlightNodeIds: ['P0', 'P4', 'P5'],
                notation: 'sample ~ Uniform(N(P0))',
              },
              metrics: [{ label: t('覆蓋拜訪佔比', 'Visit share covered'), value: '15%', tone: 'warn' }],
            },
          },
          {
            id: 'importance',
            label: t('(b) 重要性採樣', '(b) Importance sampling'),
            frame: {
              annotation: t('取 top-2（P1、P2），權重依拜訪次數正規化：w ≈ (0.61, 0.39)。同樣 2 個鄰居，覆蓋 69% 的重要性。', 'Take top-2 (P1, P2) with weights normalized by visits: w ≈ (0.61, 0.39). Same 2 neighbors, covering 69% of the importance.'),
              scene: {
                panelLabel: '(b)',
                panelTitle: t('重要性採樣', 'Importance sampling'),
                nodes: countNodes(['P1', 'P2']),
                highlightNodeIds: ['P0', 'P1', 'P2'],
                notation: 'top-2 by visits, w=(0.61, 0.39)',
              },
              metrics: [{ label: t('覆蓋拜訪佔比', 'Visit share covered'), value: '69%', tone: 'success' }],
            },
          },
        ],
        discovery: t(
          '同樣的計算預算，採樣策略決定資訊量。PinSage 的聚合是重要性加權平均，把預算花在最相關的鄰居身上。',
          'Same compute budget, but the sampling rule decides the information. PinSage aggregates with an importance-weighted mean — spending the budget on the most relevant neighbors.',
        ),
      },
    },
    {
      id: 'l9-s5',
      category: 'explore',
      shortLabel: t('Top-T 預算', 'Top-T budget'),
      title: t('拉動 T：保留幾個鄰居才夠？', 'Drag T: how many neighbors are enough?'),
      body: [
        t(
          '拉大保留的鄰居數 T，看覆蓋的重要性（拜訪佔比）怎麼漲，和成本怎麼漲。',
          'Drag T, the number of neighbors kept, and watch covered importance (visit share) grow — and cost with it.',
        ),
      ],
      scene: scene({
        nodes: countNodes(['P1']),
        caption: t('Top-T：重要性覆蓋 vs 聚合成本（示意數字）', 'Top-T: importance coverage vs aggregation cost (illustrative numbers)'),
        notation: 'coverage(T) = Σ_{j≤T} w_j',
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l9-i5',
        conceptTag: 'top-t-budget',
        goal: t('把 T 拉大，看邊際收益遞減', 'Drag T up and watch diminishing returns'),
        paramLabel: t('保留鄰居數 T', 'Neighbors kept T'),
        min: 1,
        max: 5,
        step: 1,
        initial: 1,
        valuePrefix: 'T = ',
        goalAt: 4,
        meter: {
          label: t('重要性覆蓋率', 'Importance coverage'),
          values: Object.fromEntries([1, 2, 3, 4, 5].map((t_) => [t_, coverageAt(t_)])),
        },
        frames: Object.fromEntries(
          [1, 2, 3, 4, 5].map((topT) => [
            topT,
            {
              annotation:
                topT === 1
                  ? t('T = 1：只留 P1，覆蓋 42%。最便宜，但 P0 的表示只聽一個鄰居。', 'T = 1: keep only P1, covering 42%. Cheapest, but P0’s representation listens to a single neighbor.')
                  : topT === 2
                    ? t('T = 2：覆蓋 69%。多一個鄰居，多 27% 的重要性。', 'T = 2: coverage 69%. One more neighbor adds 27% of importance.')
                    : topT === 3
                      ? t('T = 3：覆蓋 85%。邊際收益開始變小：這次只多 16%。', 'T = 3: coverage 85%. Marginal gains are shrinking: this one added 16%.')
                      : topT === 4
                        ? t('T = 4：覆蓋 94%，但成本是 T=2 的兩倍，換來的只有多 9%。', 'T = 4: coverage 94%, but at twice the cost of T=2 for only 9% more.')
                        : t('T = 5：全部保留，覆蓋 100%，等於沒採樣。長尾鄰居的資訊不值它的成本。', 'T = 5: keep everyone, 100% coverage — that is no sampling at all. The long tail is not worth its cost.'),
              scene: {
                nodes: countNodes(ranked.slice(0, topT)),
                highlightNodeIds: ['P0', ...ranked.slice(0, topT)],
                notation: `T=${topT} · coverage ${coverageAt(topT)}%`,
              },
              metrics: [
                { label: t('重要性覆蓋', 'Importance coverage'), value: `${coverageAt(topT)}%` },
                { label: t('相對成本', 'Relative cost'), value: `${topT}×` },
              ],
            },
          ]),
        ),
        discovery: t(
          '長尾分佈讓「砍鄰居」幾乎免費：少數鄰居扛起大部分重要性。工業系統的藝術，就是在覆蓋率曲線的膝蓋處停下來。',
          'The long-tailed distribution makes cutting neighbors nearly free: a few neighbors carry most of the importance. The industrial art is stopping at the knee of the coverage curve.',
        ),
      },
    },
    {
      id: 'l9-s6',
      category: 'case',
      shortLabel: t('Hard negatives', 'Hard negatives'),
      title: t('切換負樣本：隨機、困難、課程式', 'Flip negatives: random, hard, curriculum'),
      body: [
        t(
          '訓練目標：P0 的表示要靠近正樣本 P1（常被一起收藏）、遠離負樣本。切換負樣本的挑法，看學習訊號怎麼變。',
          'Training goal: P0’s representation should sit near positive P1 (often co-collected) and far from negatives. Flip how negatives are chosen and watch the learning signal change.',
        ),
      ],
      scene: {
        nodes: [
          { id: 'P0', x: 140, y: 200, label: 'P0', sublabel: 'query', tone: 'accent' },
          { id: 'B1', x: 330, y: 120, label: 'B1', sublabel: 'board' },
          { id: 'B2', x: 330, y: 285, label: 'B2', sublabel: 'board' },
          { id: 'P1', x: 530, y: 110, label: 'P1', sublabel: 'positive', tone: 'success' },
          { id: 'P3', x: 530, y: 220, label: 'P3', sublabel: 'hard neg?', tone: 'warn' },
          { id: 'R', x: 140, y: 70, label: 'R', sublabel: 'random pin', tone: 'muted' },
        ],
        edges: [
          { from: 'P0', to: 'B1' }, { from: 'P0', to: 'B2' },
          { from: 'B1', to: 'P1' }, { from: 'B1', to: 'P3' },
          { from: 'B2', to: 'P3' },
        ],
        caption: t('正樣本、困難負樣本與隨機負樣本', 'Positive, hard negative, and random negative'),
      },
      interaction: {
        kind: 'toggle-compare',
        id: 'l9-i6',
        conceptTag: 'hard-negatives',
        goal: t('三種負樣本策略都看過', 'See all three negative strategies'),
        modes: [
          {
            id: 'random',
            label: t('(a) 隨機負樣本', '(a) Random negative'),
            frame: {
              annotation: t('隨機抽的 R 和 P0 毫無關係，模型輕鬆就能分開，margin 早就滿足，幾乎沒有梯度訊號。太簡單的考題學不到東西。', 'Random R is unrelated to P0; the model separates them trivially — the margin is already satisfied and gradient signal nearly vanishes. Too-easy questions teach nothing.'),
              scene: { panelLabel: '(a)', panelTitle: t('隨機負樣本', 'Random negative'), highlightNodeIds: ['P0', 'P1', 'R'], notation: 'loss ≈ 0 (too easy)' },
            },
          },
          {
            id: 'hard',
            label: t('(b) Hard negative', '(b) Hard negative'),
            frame: {
              annotation: t('P3 和 P0 共享 board、圖上很近，卻沒有被一起收藏，模型很容易把它誤判成正樣本。這種「像但不是」的負樣本，梯度訊號最強。', 'P3 shares boards with P0 and sits close in the graph, yet was never co-collected — easily mistaken for a positive. Such "similar but not" negatives carry the strongest gradient signal.'),
              scene: { panelLabel: '(b)', panelTitle: t('困難負樣本', 'Hard negative'), highlightNodeIds: ['P0', 'P1', 'P3'], notation: 'max-margin vs hard neg' },
            },
          },
          {
            id: 'curriculum',
            label: t('(c) Curriculum', '(c) Curriculum'),
            frame: {
              annotation: t('但一開始就全用 hard negatives 會讓訓練不穩定。PinSage 用 curriculum：先隨機、再逐步提高負樣本難度，像教材由淺入深。', 'But all-hard negatives from the start destabilize training. PinSage uses a curriculum: start random, gradually raise negative difficulty — like a textbook going easy to hard.'),
              scene: { panelLabel: '(c)', panelTitle: t('課程式學習', 'Curriculum learning'), highlightNodeIds: ['P0', 'P1', 'P3', 'R'], notation: 'random → hard, gradually' },
            },
          },
        ],
        discovery: t(
          '75 億個訓練樣本裡，品質比數量更關鍵：負樣本挑得好，每個樣本都有學習訊號。採樣策略從推論一路管到訓練。',
          'Among 7.5 billion training examples, quality beats quantity: well-chosen negatives make every example carry signal. Sampling strategy governs everything from inference back to training.',
        ),
      },
    },
    {
      id: 'l9-s7',
      category: 'mechanism',
      shortLabel: t('生產者–消費者', 'Producer–consumer'),
      title: t('拖動時間軸：工業級訓練流水線', 'Scrub: the industrial training pipeline'),
      body: [
        t(
          '圖放不進一台機器，訓練就變成流水線工程。拖動看 PinSage 的四個階段：前處理、組批次、訓練、產出 embedding。',
          'When the graph fits on no single machine, training becomes pipeline engineering. Scrub PinSage’s four stages: preprocessing, batch assembly, training, embedding production.',
        ),
      ],
      scene: scene({
        caption: t('流水線：MapReduce 前處理 → CPU 組批 → GPU 訓練 → embedding', 'Pipeline: MapReduce preprocessing → CPU batches → GPU training → embeddings'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l9-i7',
        conceptTag: 'producer-consumer',
        goal: t('拖到最後一步，看 embedding 產出', 'Scrub to the final step and watch embeddings come out'),
        frames: [
          {
            label: t('(a) MapReduce 前處理', '(a) MapReduce preprocessing'),
            annotation: t('隨機漫步與 top-T 鄰居清單在分散式叢集上預先算好（MapReduce）。訓練時不用即時漫步，查表就好。', 'Random walks and top-T neighbor lists are precomputed on a distributed cluster (MapReduce). During training there is no live walking — just table lookups.'),
            scene: { panelLabel: '(a)', panelTitle: t('預算鄰居清單', 'Precompute neighbor lists'), highlightNodeIds: ['P0', 'B1', 'B2'], notation: 'walks → top-T lists' },
          },
          {
            label: t('(b) CPU 組 minibatch', '(b) CPUs assemble minibatches'),
            annotation: t('CPU 生產者依鄰居清單組出 minibatch 的子圖，源源不斷餵給 GPU。組批是 CPU 密集、訓練是 GPU 密集，分工剛好。', 'CPU producers assemble minibatch subgraphs from the neighbor lists and feed the GPU continuously. Batch assembly is CPU-bound, training GPU-bound — a natural division of labor.'),
            scene: {
              panelLabel: '(b)',
              panelTitle: t('生產者組批', 'Producers build batches'),
              highlightNodeIds: ['P0', 'P1', 'P2'],
              messages: [{ from: 'P1', to: 'B1' }, { from: 'P2', to: 'B1' }, { from: 'B1', to: 'P0' }],
              notation: 'CPU producers → batches',
            },
          },
          {
            label: t('(c) GPU 訓練', '(c) GPU trains'),
            annotation: t('GPU 消費者只做一件事：對 minibatch 跑聚合函數、算 loss、更新參數。永遠不等待資料。', 'The GPU consumer does one thing: run aggregators on minibatches, compute loss, update parameters. It never waits for data.'),
            scene: { panelLabel: '(c)', panelTitle: t('消費者訓練', 'Consumer trains'), highlightNodeIds: ['P0'], notation: 'GPU consumer → SGD' },
          },
          {
            label: t('(d) 產出 embedding', '(d) Produce embeddings'),
            annotation: t('訓練完，跑一遍推論為所有 pin 與 board 產出 embedding，存進索引供線上查詢。', 'After training, an inference pass produces embeddings for all pins and boards, stored in an index for online lookup.'),
            scene: {
              panelLabel: '(d)',
              panelTitle: t('全圖推論', 'Full-graph inference'),
              nodes: patch(baseNodes, { P0: { sublabel: 'emb_P0', tone: 'success' } }),
              highlightNodeIds: ['P0', 'B1', 'B2', 'P1', 'P2', 'P3', 'P4', 'P5'],
              notation: 'embeddings → index',
            },
          },
        ],
        discovery: t(
          '這一課的模型部分其實不大（重要性加權聚合），真正的工作量在系統：前處理、流水線、索引。GNN 走出實驗室，靠的是工程。',
          'The model part of this lesson is small (importance-weighted aggregation); the real work is systems: preprocessing, pipelines, indexes. GNNs left the lab on engineering.',
        ),
      },
    },
    {
      id: 'l9-s8',
      category: 'case',
      shortLabel: t('離線 vs 線上', 'Offline vs online'),
      title: t('切換：離線訓練與線上推論', 'Flip: offline training vs online inference'),
      body: [
        t(
          '推薦要即時回應，但訓練要掃過十億級資料。切換看 PinSage 如何把兩件事拆開。',
          'Recommendations must answer instantly, yet training sweeps billions of examples. Flip to see how PinSage splits the two.',
        ),
      ],
      scene: scene({
        caption: t('離線算 embedding，線上做最近鄰搜尋', 'Embeddings computed offline; nearest-neighbor search online'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l9-i8',
        conceptTag: 'offline-online-serving',
        goal: t('離線與線上都看過', 'See both offline and online'),
        modes: [
          {
            id: 'offline',
            label: t('(a) 離線訓練', '(a) Offline training'),
            frame: {
              annotation: t('離線階段慢慢來：用歷史收藏紀錄訓練聚合函數，再為全部 pin/board 預算 embedding 存入索引。貴，但可以排程。', 'Offline takes its time: train aggregators on historical co-collection records, then precompute embeddings for all pins and boards into an index. Expensive, but schedulable.'),
              scene: {
                panelLabel: '(a)',
                panelTitle: t('離線：訓練 + 預算', 'Offline: train + precompute'),
                highlightNodeIds: ['P0', 'B1', 'B2', 'P1', 'P2', 'P3', 'P4', 'P5'],
                notation: 'train → embeddings → index',
              },
              metrics: [
                { label: t('時間預算', 'Time budget'), value: 'hours (batch)' },
                { label: t('產出', 'Output'), value: 'embedding index' },
              ],
            },
          },
          {
            id: 'online',
            label: t('(b) 線上推論', '(b) Online inference'),
            frame: {
              annotation: t('線上階段只做查表與最近鄰搜尋：使用者看 P0，就在 embedding 空間找最近的 pin 推薦。貴的計算早就做完了。', 'Online does only lookups and nearest-neighbor search: the user views P0, so find the closest pins in embedding space. The expensive computation already happened.'),
              scene: {
                panelLabel: '(b)',
                panelTitle: t('線上：最近鄰搜尋', 'Online: nearest neighbors'),
                nodes: patch(baseNodes, {
                  P0: { sublabel: 'emb_P0' },
                  P1: { tone: 'success' }, P2: { tone: 'success' },
                }),
                highlightNodeIds: ['P0', 'P1', 'P2'],
                notation: 'NN search in embedding space',
              },
              metrics: [
                { label: t('時間預算', 'Time budget'), value: 'real-time' },
                { label: t('產出', 'Output'), value: 'recommendations' },
              ],
            },
          },
        ],
        discovery: t(
          '離線/線上拆分是工業 ML 的基本功：把昂貴計算搬到離線，線上只留查表。GNN 的 embedding 正好是兩邊的介面。',
          'The offline/online split is industrial ML basics: move expensive computation offline, leave only lookups online. GNN embeddings are exactly the interface between the two sides.',
        ),
      },
    },
    {
      id: 'l9-s9',
      category: 'explore',
      shortLabel: t('新 pin 上架', 'A new pin arrives'),
      title: t('連上新 pin：推薦立刻更新', 'Connect the new pin: recommendations update at once'),
      body: [
        t(
          '新 pin Pn 剛上傳，還沒被任何 board 收藏。點 Pn 再點 B1，把它連進圖裡，看它如何進入推薦池。',
          'New pin Pn was just uploaded, collected by no board yet. Tap Pn, then B1, to wire it into the graph and watch it enter the recommendation pool.',
        ),
      ],
      scene: {
        nodes: [
          { id: 'P0', x: 140, y: 200, label: 'P0', sublabel: 'query pin', tone: 'accent' },
          { id: 'B1', x: 330, y: 120, label: 'B1', sublabel: 'board' },
          { id: 'B2', x: 330, y: 285, label: 'B2', sublabel: 'board' },
          { id: 'P1', x: 520, y: 200, label: 'P1', sublabel: 'emb_P1', tone: 'success' },
          { id: 'P2', x: 520, y: 310, label: 'P2', radius: 22 },
          { id: 'Pn', x: 540, y: 70, label: 'Pn', sublabel: 'new pin', tone: 'warn', radius: 24 },
        ],
        edges: [
          { from: 'P0', to: 'B1' }, { from: 'P0', to: 'B2' },
          { from: 'B1', to: 'P1' }, { from: 'B2', to: 'P1' },
          { from: 'B2', to: 'P2' },
          { from: 'Pn', to: 'B1', dashed: true, tone: 'accent' },
          { from: 'Pn', to: 'B2', dashed: true, tone: 'muted' },
        ],
        highlightNodeIds: ['Pn'],
        caption: t('虛線：新 pin Pn 可以連上的 board', 'Dashed: boards the new pin Pn can connect to'),
      },
      interaction: {
        kind: 'edge-editing',
        id: 'l9-i9',
        conceptTag: 'new-item-inference',
        goal: t('點 Pn 再點 B1，連上第一條邊', 'Tap Pn, then B1, to add its first edge'),
        focusNodeId: 'Pn',
        highlightHops: 2,
        goalCondition: { type: 'edge-present', pair: ['Pn', 'B1'] },
        initialAnnotation: t(
          'Pn 是孤島：沒有 board、沒有鄰居，推薦系統對它一無所知。連上 B1 之後呢？',
          'Pn is an island: no board, no neighbors, and the recommender knows nothing about it. What changes once B1 is connected?',
        ),
        changedAnnotation: t(
          'Pn 的兩跳視野立刻包含 B1、P0、P1。用訓練好的聚合函數跑一遍，emb_Pn 就有了，它馬上能出現在 P0 的推薦清單裡，不用等下一次離線訓練。',
          'Pn’s two-hop view instantly includes B1, P0, P1. Run the trained aggregator once and emb_Pn exists; it can appear in P0’s recommendations right away — no waiting for the next offline training run.',
        ),
        discovery: t(
          '這是 GraphSAGE 的 inductive 能力在工業場景的回報：新內容一上架就能被推薦。代價是鄰居清單與漫步統計需要定期刷新，圖的變化才會被完整反映。',
          'This is GraphSAGE’s inductive ability paying off industrially: new content is recommendable the moment it lands. The price: neighbor lists and walk statistics need periodic refresh for graph changes to fully register.',
        ),
      },
    },
    {
      id: 'l9-s10',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：規模是系統問題', 'Recap: scale is a systems problem'),
      body: [
        t(
          '點下面的句子回顧 PinSage 的每一招。',
          'Tap the lines to recap each of PinSage’s moves.',
        ),
      ],
      notes: [
        {
          text: t('上一代卡在哪：模型在小資料集上很強，但圖有 30 億節點、180 億邊。', 'Where the last generation got stuck: strong models on small datasets, but the graph has 3 billion nodes and 18 billion edges.'),
          nodeIds: ['P0', 'B1', 'B2'],
        },
        {
          text: t('關鍵招式：隨機漫步重要性採樣（選鄰居 + 給權重）、MapReduce 前處理、生產者–消費者流水線、hard negatives + curriculum。', 'The key moves: random-walk importance sampling (select and weight neighbors), MapReduce preprocessing, producer–consumer pipeline, hard negatives with curriculum.'),
          nodeIds: ['P1', 'P2'],
          edgeKeys: ['B1->P1', 'B1->P2'],
        },
        {
          text: t('留下的問題：到目前為止都在算「節點」的表示。如果任務要分類的是整張圖呢？', 'What remains: so far everything computes node representations. What if the task is to classify a whole graph?'),
          nodeIds: ['P3', 'P4', 'P5'],
        },
      ],
      callout: {
        title: t('從節點到整張圖', 'From nodes to whole graphs'),
        body: t(
          '規模問題暫時有解了，但任務不只有節點分類與推薦，分子性質預測要的是整張圖的向量。下一課回到 MPNN 的 readout：如何把一整張圖壓縮成一個向量，又不丟掉結構？',
          'Scale had a working answer, but tasks go beyond node classification and recommendation — molecular property prediction needs one vector for a whole graph. Next lesson returns to MPNN’s readout: how do you compress a whole graph into one vector without losing its structure?',
        ),
      },
      scene: scene({
        nodes: patch(baseNodes, { P0: { sublabel: 'emb_P0', tone: 'success' } }),
        highlightNodeIds: ['P0', 'P1', 'P2'],
        caption: t('PinSage：重要性採樣 + 系統工程 = 十億級 GNN', 'PinSage: importance sampling + systems engineering = billion-scale GNN'),
      }),
    },
  ],
};
