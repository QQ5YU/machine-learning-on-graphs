import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 7 — GraphSAGE (Hamilton et al., 2017): the previous generation
 * (GCN) was transductive — tied to the one graph it trained on.
 * GraphSAGE learns an aggregator *function* over sampled neighborhoods,
 * so unseen nodes get embeddings by simply running the function.
 * Learners flip transductive/inductive, drag fanout and depth into
 * neighborhood explosion, scrub a computation tree, and connect a
 * brand-new node to watch its embedding appear with no retraining.
 */

const baseNodes: SceneNode[] = [
  { id: 'A', x: 320, y: 200, label: 'A', sublabel: 'x_A', tone: 'accent' },
  { id: 'B', x: 175, y: 110, label: 'B', sublabel: 'h = 2' },
  { id: 'C', x: 465, y: 110, label: 'C', sublabel: 'h = 4' },
  { id: 'D', x: 320, y: 330, label: 'D', sublabel: 'h = 9' },
  { id: 'E', x: 80, y: 215, label: 'E', tone: 'muted' },
  { id: 'F', x: 560, y: 215, label: 'F', tone: 'muted' },
  { id: 'G', x: 320, y: 60, label: 'G', tone: 'muted' },
  { id: 'H', x: 150, y: 335, label: 'H', tone: 'muted' },
  { id: 'I', x: 490, y: 335, label: 'I', tone: 'muted' },
];

const baseEdges = [
  { from: 'A', to: 'B' },
  { from: 'A', to: 'C' },
  { from: 'A', to: 'D' },
  { from: 'B', to: 'E' },
  { from: 'B', to: 'G' },
  { from: 'C', to: 'F' },
  { from: 'C', to: 'G' },
  { from: 'D', to: 'H' },
  { from: 'D', to: 'I' },
  { from: 'E', to: 'H' },
  { from: 'F', to: 'I' },
];

const scene = (over: Partial<Scene> = {}): Scene => ({
  nodes: baseNodes,
  edges: baseEdges,
  ...over,
});

/** Clone nodes, applying per-id patches (sublabel / tone). */
const patch = (
  nodes: SceneNode[],
  patches: Record<string, Partial<SceneNode>>,
): SceneNode[] => nodes.map((n) => (patches[n.id] ? { ...n, ...patches[n.id] } : n));

const withA = (sublabel: string): SceneNode[] =>
  patch(baseNodes, { A: { sublabel } });

/* Fanout slider: center A with 8 candidate neighbors on a ring.
 * A 2-layer computation tree with fanout S touches 1 + S + S² slots. */
const ringPos: [number, number][] = [
  [320, 70], [450, 110], [520, 200], [450, 300],
  [320, 340], [190, 300], [120, 200], [190, 110],
];
const ringNodes = (s: number): SceneNode[] => [
  { id: 'A', x: 320, y: 200, label: 'A', sublabel: 'target', tone: 'accent' },
  ...ringPos.map(([x, y], i) => ({
    id: `N${i + 1}`,
    x,
    y,
    label: `n${i + 1}`,
    radius: 20,
    tone: (i < s ? 'success' : 'muted') as SceneNode['tone'],
  })),
];
const ringEdges = ringPos.map((_, i) => ({ from: 'A', to: `N${i + 1}` }));
const treeSlots = (s: number) => 1 + s + s * s;
const fanoutNotes: Record<number, ReturnType<typeof t>> = {
  1: t('S = 1：每層只抽 1 個鄰居，計算樹只有 1+1+1 = 3 個位置。便宜，但估計很吵。', 'S = 1: one sampled neighbor per layer; the computation tree has 1+1+1 = 3 slots. Cheap, but a noisy estimate.'),
  2: t('S = 2：1+2+4 = 7 個位置。注意第二層已經是第一層的兩倍。', 'S = 2: 1+2+4 = 7 slots. Notice layer two is already twice layer one.'),
  3: t('S = 3：1+3+9 = 13 個位置。成本主要花在最外層。', 'S = 3: 1+3+9 = 13 slots. Most of the cost sits in the outermost layer.'),
  4: t('S = 4：1+4+16 = 21 個位置。鄰居多一倍，樹不只大一倍。', 'S = 4: 1+4+16 = 21 slots. Doubling neighbors more than doubles the tree.'),
  5: t('S = 5：1+5+25 = 31 個位置，這已經是為了「一個」節點的表示。繼續拉。', 'S = 5: 1+5+25 = 31 slots — all for the representation of a single node. Keep dragging.'),
  6: t('S = 6：1+6+36 = 43 個位置。固定 fanout 的意義就在這裡：成本事先可算。', 'S = 6: 1+6+36 = 43 slots. This is the point of a fixed fanout: the cost is computable in advance.'),
  7: t('S = 7：1+7+49 = 57 個位置。真實圖裡 hub 的度數可以上千，不採樣就會爆。', 'S = 7: 1+7+49 = 57 slots. Real hubs can have degree in the thousands — without sampling, this explodes.'),
  8: t('S = 8：1+8+64 = 73 個位置。GraphSAGE 論文常用 S₁=25、S₂=10：外層反而抽得少。', 'S = 8: 1+8+64 = 73 slots. The GraphSAGE paper often uses S₁=25, S₂=10 — sampling less at the outer layer.'),
};

/* Depth slider: fanout fixed at 5, layers K = 1..5.
 * Touched slots = sum of 5^i for i = 0..K (neighborhood explosion). */
const depthSlots = (k: number) =>
  Array.from({ length: k + 1 }, (_, i) => 5 ** i).reduce((a, b) => a + b, 0);
const depthHighlight: Record<number, string[]> = {
  1: ['A', 'B', 'C', 'D'],
  2: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'],
  3: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'],
  4: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'],
  5: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'],
};
const depthNotes: Record<number, ReturnType<typeof t>> = {
  1: t('K = 1：1+5 = 6 個位置。視野一跳，成本很小。', 'K = 1: 1+5 = 6 slots. One-hop view, tiny cost.'),
  2: t('K = 2：1+5+25 = 31 個位置。這張玩具圖已經全部進視野了。', 'K = 2: 1+5+25 = 31 slots. This whole toy graph is already in view.'),
  3: t('K = 3：156 個位置。圖上看不出差別，但計算量翻了五倍。', 'K = 3: 156 slots. The figure looks the same, but the computation grew fivefold.'),
  4: t('K = 4：781 個位置。每一層都把成本乘上 fanout，這叫 neighborhood explosion。', 'K = 4: 781 slots. Every layer multiplies cost by the fanout — neighborhood explosion.'),
  5: t('K = 5：3906 個位置，為了一個節點。採樣壓住了度數，但壓不住深度。', 'K = 5: 3,906 slots, for one node. Sampling tames degree, but not depth.'),
};

export const lesson07: Lesson = {
  id: 'lesson-07',
  steps: [
    {
      id: 'l7-s1',
      category: 'problem',
      shortLabel: t('新節點來了', 'A new node arrives'),
      title: t('切換：新節點 U 來了，兩代模型怎麼辦？', 'Flip: new node U arrives — what do the two generations do?'),
      body: [
        t(
          'GCN 訓練時看的是整張固定的圖（transductive）。但真實世界每天都有新用戶、新論文。切換看看新節點 U 連上 F 之後，兩種模型各自發生什麼事。',
          'GCN trains on one fixed graph (transductive). But the real world adds new users and papers daily. Flip to see what happens in each model when new node U connects to F.',
        ),
      ],
      scene: scene({
        nodes: [...baseNodes, { id: 'U', x: 560, y: 330, label: 'U', sublabel: 'x_U', tone: 'warn' }],
        edges: [...baseEdges, { from: 'F', to: 'U', dashed: true, tone: 'warn' }],
        highlightNodeIds: ['U', 'F'],
        caption: t('虛線：剛出現的新節點 U，訓練時不存在', 'Dashed: brand-new node U, absent during training'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l7-i1',
        conceptTag: 'inductive-vs-transductive',
        goal: t('兩種命運都看過', 'See both fates'),
        modes: [
          {
            id: 'gcn',
            label: t('(a) GCN：transductive', '(a) GCN: transductive'),
            frame: {
              annotation: t(
                'GCN 的正規化與訓練都綁在這張圖上：U 一進來，鄰接結構變了，F 的正規化係數也變了。要給 U 表示，實務上得把新圖重新跑一遍、甚至重新訓練。',
                'GCN’s normalization and training are bound to this graph: once U arrives, the adjacency changes and even F’s normalization shifts. Giving U a representation means re-running — in practice often retraining — on the new graph.',
              ),
              scene: {
                panelLabel: '(a)',
                panelTitle: t('新節點沒有表示', 'No embedding for the new node'),
                nodes: [...baseNodes, { id: 'U', x: 560, y: 330, label: 'U', sublabel: 'h_U = ?', tone: 'warn' as const }],
                highlightNodeIds: ['U'],
                notation: 'h_U = ? (retrain?)',
              },
              metrics: [
                { label: t('新節點表示', 'New-node embedding'), value: '—', tone: 'warn' },
                { label: t('需要重訓', 'Retraining'), value: 'yes', tone: 'warn' },
              ],
            },
          },
          {
            id: 'sage',
            label: t('(b) GraphSAGE：inductive', '(b) GraphSAGE: inductive'),
            frame: {
              annotation: t(
                'GraphSAGE 學的不是每個節點的向量，而是一個聚合函數。U 帶著特徵 x_U 連上鄰居，把函數跑一遍，h_U 立刻就有了，函數沒見過 U 也沒關係。',
                'GraphSAGE learns not a vector per node but an aggregator function. U arrives with features x_U and a neighbor; run the function once and h_U exists — the function never needed to see U before.',
              ),
              scene: {
                panelLabel: '(b)',
                panelTitle: t('函數直接算出表示', 'The function computes it directly'),
                nodes: [...baseNodes, { id: 'U', x: 560, y: 330, label: 'U', sublabel: 'h_U', tone: 'success' as const }],
                edges: [...baseEdges, { from: 'F', to: 'U', tone: 'success' as const }],
                highlightNodeIds: ['U', 'F'],
                messages: [{ from: 'F', to: 'U', tone: 'success' }],
                notation: 'h_U = AGG(x_U, {x_F})',
              },
              metrics: [
                { label: t('新節點表示', 'New-node embedding'), value: 'h_U', tone: 'success' },
                { label: t('需要重訓', 'Retraining'), value: 'no', tone: 'success' },
              ],
            },
          },
        ],
        discovery: t(
          '關鍵轉念：從「學每個節點的向量」改成「學怎麼聚合鄰居」。函數可以泛化到沒看過的節點，這叫 inductive learning，像一般 ML 模型一樣。',
          'The key turn: from "learn a vector per node" to "learn how to aggregate neighbors." A function generalizes to unseen nodes — inductive learning, like an ordinary ML model.',
        ),
      },
    },
    {
      id: 'l7-s2',
      category: 'mechanism',
      shortLabel: t('計算樹', 'Computation tree'),
      title: t('拖動時間軸：為 A 抽一棵計算樹', 'Scrub: sample a computation tree for A'),
      body: [
        t(
          '要算 A 的表示，不需要整張圖，只需要 A 的鄰居、和鄰居的鄰居，而且每層只抽固定數量。拖動看這棵樹怎麼長出來、再怎麼由下往上聚合。',
          'Computing A’s representation needs not the whole graph — only A’s neighbors and their neighbors, a fixed number sampled per layer. Scrub to grow the tree, then aggregate bottom-up.',
        ),
      ],
      scene: scene({
        caption: t('計算樹：每個目標節點只帶著一棵採樣出來的鄰居樹', 'Computation tree: each target node carries only a sampled neighbor tree'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l7-i2',
        conceptTag: 'neighbor-sampling',
        goal: t('拖到最後一步，看聚合完成', 'Scrub to the final step and watch aggregation finish'),
        frames: [
          {
            label: t('(a) 目標節點', '(a) Target node'),
            annotation: t('起點：這一批（minibatch）要算的是 A 的表示。其他節點先不管。', 'Start: this minibatch needs A’s representation. The rest of the graph can wait.'),
            scene: { panelLabel: '(a)', panelTitle: t('目標節點', 'Target'), highlightNodeIds: ['A'], notation: 'target: A' },
            metrics: [{ label: t('樹的位置數', 'Tree slots'), value: '1' }],
          },
          {
            label: t('(b) 抽一跳鄰居', '(b) Sample 1-hop'),
            annotation: t('從 N(A) 抽固定數量 S₁ 個鄰居：這裡抽到 B、C、D。度數再大也只抽這麼多。', 'Sample a fixed S₁ neighbors from N(A): here B, C, D. However large the degree, only this many are drawn.'),
            scene: {
              panelLabel: '(b)',
              panelTitle: t('採樣一跳', 'Sample 1-hop'),
              highlightNodeIds: ['A', 'B', 'C', 'D'],
              highlightEdgeKeys: ['A->B', 'A->C', 'A->D'],
              notation: 'S₁(A) = {B, C, D}',
            },
            metrics: [{ label: t('樹的位置數', 'Tree slots'), value: '1 + 3 = 4' }],
          },
          {
            label: t('(c) 抽二跳鄰居', '(c) Sample 2-hop'),
            annotation: t('再為 B、C、D 各抽 S₂=2 個鄰居。注意 G 被抽到兩次，計算樹裡它是兩個位置，成本照算。', 'Sample S₂=2 neighbors for each of B, C, D. Note G is drawn twice — in the tree it occupies two slots, and both cost compute.'),
            scene: {
              panelLabel: '(c)',
              panelTitle: t('採樣二跳', 'Sample 2-hop'),
              highlightNodeIds: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'],
              notation: 'S₂(B)={E,G}, S₂(C)={F,G}, S₂(D)={H,I}',
            },
            metrics: [{ label: t('樹的位置數', 'Tree slots'), value: '1 + 3 + 6 = 10' }],
          },
          {
            label: t('(d) 由下往上聚合', '(d) Aggregate bottom-up'),
            annotation: t('先用二跳鄰居算出 h_B、h_C、h_D，再聚合進 A。整棵樹就是一次 forward pass。', 'First compute h_B, h_C, h_D from the 2-hop neighbors, then aggregate into A. The whole tree is one forward pass.'),
            scene: {
              panelLabel: '(d)',
              panelTitle: t('聚合', 'Aggregate'),
              nodes: patch(baseNodes, {
                A: { sublabel: 'h_A' }, B: { sublabel: 'h_B' },
                C: { sublabel: 'h_C' }, D: { sublabel: 'h_D' },
              }),
              highlightNodeIds: ['A'],
              messages: [
                { from: 'E', to: 'B' }, { from: 'G', to: 'B' },
                { from: 'F', to: 'C' }, { from: 'G', to: 'C' },
                { from: 'H', to: 'D' }, { from: 'I', to: 'D' },
                { from: 'B', to: 'A' }, { from: 'C', to: 'A' }, { from: 'D', to: 'A' },
              ],
              notation: 'h_A = AGG(h_A, {h_B, h_C, h_D})',
            },
            metrics: [{ label: t('樹的位置數', 'Tree slots'), value: '10 (fixed)' }],
          },
        ],
        discovery: t(
          '每個目標節點的成本 = 計算樹大小，事先固定、可預算。這同時解決了兩件事：hub 節點不會爆，訓練可以切成 minibatch。',
          'Each target’s cost is its computation-tree size — fixed and budgetable in advance. That solves two problems at once: hubs cannot explode, and training splits into minibatches.',
        ),
      },
    },
    {
      id: 'l7-s3',
      category: 'explore',
      shortLabel: t('Fanout 成本', 'Fanout cost'),
      title: t('拉動 fanout S：計算樹長多快？', 'Drag fanout S: how fast does the tree grow?'),
      body: [
        t(
          '綠色是這一層抽到的鄰居。拉大每層抽的數量 S，看兩層計算樹的位置數 1 + S + S² 怎麼變。',
          'Green nodes are this layer’s sampled neighbors. Drag S, the per-layer sample size, and watch the two-layer tree size 1 + S + S².',
        ),
      ],
      scene: {
        nodes: ringNodes(2),
        edges: ringEdges,
        highlightNodeIds: ['A'],
        caption: t('固定 fanout：每層只抽 S 個鄰居，度數再大也一樣', 'Fixed fanout: sample only S neighbors per layer, whatever the degree'),
        notation: 'slots = 1 + S + S²',
      },
      interaction: {
        kind: 'slider-experiment',
        id: 'l7-i3',
        conceptTag: 'fanout-cost',
        goal: t('把 S 拉大，看成本被 S² 主導', 'Drag S up and watch S² take over the cost'),
        paramLabel: t('每層採樣數 S', 'Samples per layer S'),
        min: 1,
        max: 8,
        step: 1,
        initial: 2,
        valuePrefix: 'S = ',
        goalAt: 6,
        meter: {
          label: t('計算樹成本（相對 S=8）', 'Tree cost (vs S=8)'),
          values: Object.fromEntries(
            [1, 2, 3, 4, 5, 6, 7, 8].map((s) => [s, Math.round((treeSlots(s) / treeSlots(8)) * 100)]),
          ),
        },
        frames: Object.fromEntries(
          [1, 2, 3, 4, 5, 6, 7, 8].map((s) => [
            s,
            {
              annotation: fanoutNotes[s],
              scene: {
                nodes: ringNodes(s),
                notation: `1 + ${s} + ${s}² = ${treeSlots(s)} slots`,
              },
              metrics: [
                { label: t('計算樹位置', 'Tree slots'), value: String(treeSlots(s)) },
                { label: t('最外層佔比', 'Outer-layer share'), value: `${Math.round(((s * s) / treeSlots(s)) * 100)}%` },
              ],
            },
          ]),
        ),
        discovery: t(
          '成本被最外層的 S² 主導，所以 fanout 是要仔細調的預算旋鈕：抽太少估計吵，抽太多算不完。固定數量正是 GraphSAGE 能上大圖的原因。',
          'Cost is dominated by the outer S² term, so fanout is a budget knob to tune carefully: too few is noisy, too many is unaffordable. The fixed count is exactly why GraphSAGE scales to big graphs.',
        ),
      },
    },
    {
      id: 'l7-s4',
      category: 'mechanism',
      shortLabel: t('三種聚合器', 'Three aggregators'),
      title: t('切換聚合器：mean、pool、LSTM', 'Flip aggregators: mean, pool, LSTM'),
      body: [
        t(
          'GraphSAGE 把「聚合函數」本身變成可學習的設計選擇，論文試了三種。鄰居是 2、4、9，A 自己是 1，切換看每種怎麼把鄰居壓成向量、再和自己 concat。',
          'GraphSAGE made the aggregator itself a learnable design choice; the paper tried three. Neighbors are 2, 4, 9 and A itself is 1 — flip to see how each compresses neighbors and concatenates with self.',
        ),
      ],
      scene: scene({
        nodes: patch(baseNodes, { A: { sublabel: 'h = 1' } }),
        highlightNodeIds: ['A', 'B', 'C', 'D'],
        caption: t('聚合器：把鄰居集合壓成向量，再與自己的表示拼接', 'Aggregator: compress the neighbor set, then concatenate with your own representation'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l7-i4',
        conceptTag: 'sage-aggregators',
        goal: t('三種聚合器都看過', 'Look at all three aggregators'),
        modes: [
          {
            id: 'mean',
            label: t('(a) Mean', '(a) Mean'),
            frame: {
              annotation: t('mean{2,4,9} = 5，再和自己 concat：[1 ‖ 5] 過一層線性變換。簡單穩定，論文裡表現就很好。', 'mean{2,4,9} = 5, concatenated with self: [1 ‖ 5] through a linear layer. Simple and stable — and already strong in the paper.'),
              scene: { panelLabel: '(a)', panelTitle: t('平均聚合', 'Mean aggregator'), nodes: withA('[1‖5] → h_A'), notation: 'CONCAT(h_A, mean{h_u})' },
            },
          },
          {
            id: 'pool',
            label: t('(b) Pooling', '(b) Pooling'),
            frame: {
              annotation: t('每個鄰居先過一個 MLP，再逐維取 max：這裡最強訊號 9 被保留。表達力更強，能挑出「最有代表性」的鄰居特徵。', 'Each neighbor passes through an MLP, then element-wise max: here the strongest signal 9 survives. More expressive — it can pick out the most representative neighbor features.'),
              scene: { panelLabel: '(b)', panelTitle: t('池化聚合', 'Pooling aggregator'), nodes: withA('[1‖9] → h_A'), highlightNodeIds: ['A', 'D'], notation: 'max_u MLP(h_u)' },
            },
          },
          {
            id: 'lstm',
            label: t('(c) LSTM', '(c) LSTM'),
            frame: {
              annotation: t('把鄰居排成序列 2 → 4 → 9 餵給 LSTM。表達力強，但鄰居本來沒有順序，得先隨機打亂，結果還會隨順序變。', 'Feed neighbors as a sequence 2 → 4 → 9 into an LSTM. Expressive, but neighbors have no natural order — they must be randomly permuted, and the result still depends on order.'),
              scene: { panelLabel: '(c)', panelTitle: t('序列聚合', 'LSTM aggregator'), nodes: withA('LSTM(2,4,9) → h_A'), notation: 'LSTM(h_{π(u)})' },
            },
          },
        ],
        discovery: t(
          '三種聚合器共同點：都對鄰居數量不敏感（抽幾個都行），而且都把「自己」和「鄰居」分開 concat，自己的資訊不會被平均掉。',
          'All three share two traits: they accept any neighbor count (whatever was sampled), and they concatenate self separately from neighbors — your own information is never averaged away.',
        ),
      },
    },
    {
      id: 'l7-s5',
      category: 'explore',
      shortLabel: t('探測新節點', 'Probe new nodes'),
      title: t('探測：三個沒看過的節點', 'Probe: three nodes never seen in training'),
      body: [
        t(
          '灰色是訓練圖，U、V、W 是訓練後才出現的新節點，各帶著自己的特徵。點它們，看表示怎麼算出來。',
          'Gray is the training graph; U, V, W arrived after training, each with its own features. Tap them and see how their embeddings are computed.',
        ),
      ],
      scene: {
        nodes: [
          { id: 'B', x: 140, y: 100, label: 'B', sublabel: 'h_B', tone: 'muted' },
          { id: 'C', x: 140, y: 300, label: 'C', sublabel: 'h_C', tone: 'muted' },
          { id: 'D', x: 310, y: 200, label: 'D', sublabel: 'h_D', tone: 'muted' },
          { id: 'U', x: 510, y: 80, label: 'U', sublabel: 'x_U', tone: 'accent' },
          { id: 'V', x: 510, y: 200, label: 'V', sublabel: 'x_V', tone: 'accent' },
          { id: 'W', x: 510, y: 320, label: 'W', sublabel: 'x_W', tone: 'accent' },
        ],
        edges: [
          { from: 'B', to: 'D' }, { from: 'C', to: 'D' },
          { from: 'U', to: 'D' }, { from: 'V', to: 'D' }, { from: 'V', to: 'B' },
          { from: 'W', to: 'C' },
        ],
        caption: t('新節點帶著特徵與邊出現，聚合函數照樣能算', 'New nodes arrive with features and edges; the aggregator just runs'),
      },
      interaction: {
        kind: 'probe',
        id: 'l7-i5',
        conceptTag: 'unseen-nodes',
        goal: t('探測 U、V 和 W', 'Probe U, V, and W'),
        minProbes: 3,
        targetNodeIds: ['U', 'V', 'W'],
        initialAnnotation: t('點新節點：亮起來的鄰居就是它聚合的對象。', 'Tap a new node: the lit neighbors are what it aggregates.'),
        nodeNotes: {
          U: t('U 只連到 D：h_U = AGG(x_U, {h_D})。鄰居只有一個也沒問題，函數照跑。', 'U connects only to D: h_U = AGG(x_U, {h_D}). One neighbor is fine — the function still runs.'),
          V: t('V 連到 D 和 B：h_V = AGG(x_V, {h_D, h_B})。鄰居越多，聚合的資訊越豐富。', 'V connects to D and B: h_V = AGG(x_V, {h_D, h_B}). More neighbors, richer aggregate.'),
          W: t('W 連到 C：h_W = AGG(x_W, {h_C})。注意三個新節點用的是同一個訓練好的函數，沒有任何一個需要標籤。', 'W connects to C: h_W = AGG(x_W, {h_C}). All three new nodes use the same trained function, and none of them needed a label.'),
          B: t('B 是訓練圖的舊節點，它的表示在訓練時就學好了。', 'B is an old training-graph node; its representation was learned during training.'),
          C: t('C 是訓練圖的舊節點。', 'C is an old training-graph node.'),
          D: t('D 是舊節點，同時是 U、V 的鄰居，新節點借用舊節點的表示。', 'D is an old node and neighbor to U and V — new nodes borrow old nodes’ representations.'),
        },
        discovery: t(
          '新節點不需要標籤、不需要重訓，只需要特徵和鄰居。這就是 inductive 的威力：模型學的是「怎麼看鄰居」，不是「每個節點是誰」。',
          'New nodes need no labels and no retraining — only features and neighbors. That is the power of inductive learning: the model learned how to look at neighbors, not who each node is.',
        ),
      },
    },
    {
      id: 'l7-s6',
      category: 'explore',
      shortLabel: t('連上新節點', 'Connect the new node'),
      title: t('親手連上 U：表示立刻出現', 'Connect U yourself: the embedding appears instantly'),
      body: [
        t(
          'U 剛註冊，還沒連任何人。點 U 再點 C，把它連進圖裡，看它的兩跳視野（亮起範圍）和鄰接矩陣怎麼變。',
          'U just signed up, connected to nobody. Tap U then C to wire it into the graph, and watch its two-hop view (the lit region) and the adjacency matrix.',
        ),
      ],
      scene: {
        nodes: [
          { id: 'A', x: 300, y: 200, label: 'A', sublabel: 'h_A', tone: 'muted' },
          { id: 'B', x: 160, y: 105, label: 'B', sublabel: 'h_B' },
          { id: 'C', x: 445, y: 105, label: 'C', sublabel: 'h_C' },
          { id: 'D', x: 160, y: 300, label: 'D', sublabel: 'h_D' },
          { id: 'E', x: 445, y: 300, label: 'E', sublabel: 'h_E' },
          { id: 'U', x: 575, y: 200, label: 'U', sublabel: 'x_U', tone: 'warn', radius: 24 },
        ],
        edges: [
          { from: 'A', to: 'B' }, { from: 'A', to: 'C' },
          { from: 'A', to: 'D' }, { from: 'A', to: 'E' },
          { from: 'B', to: 'D' }, { from: 'C', to: 'E' },
          { from: 'U', to: 'C', dashed: true, tone: 'accent' },
          { from: 'U', to: 'E', dashed: true, tone: 'muted' },
        ],
        highlightNodeIds: ['U'],
        matrix: true,
        caption: t('虛線：U 可以連的候選邊；右側是即時鄰接矩陣', 'Dashed: candidate edges for U; live adjacency matrix beside the graph'),
      },
      interaction: {
        kind: 'edge-editing',
        id: 'l7-i6',
        conceptTag: 'inductive-inference',
        goal: t('點 U 再點 C，連上第一條邊', 'Tap U, then C, to add its first edge'),
        focusNodeId: 'U',
        highlightHops: 2,
        showMatrix: true,
        goalCondition: { type: 'edge-present', pair: ['U', 'C'] },
        initialAnnotation: t(
          'U 現在是孤島：沒有鄰居可聚合，表示只能靠自己的特徵。連上 C 之後呢？',
          'U is an island right now: no neighbors to aggregate, so its representation rests on its own features alone. What changes once C is connected?',
        ),
        changedAnnotation: t(
          '矩陣裡 U–C 那格翻成 1，U 的兩跳視野立刻包含 C、A、E。跑一次聚合函數，h_U 就有了，沒有重訓，函數還是那個函數。',
          'The U–C cell flips to 1 and U’s two-hop view instantly includes C, A, E. Run the aggregator once and h_U exists — no retraining; the function is the same function.',
        ),
        discovery: t(
          '這就是 inductive 推論的日常：新節點連上邊、跑函數、拿到表示。推薦系統、社群平台每天都在做這件事。',
          'This is inductive inference as routine: new node connects, function runs, embedding appears. Recommenders and social platforms do this every day.',
        ),
      },
    },
    {
      id: 'l7-s7',
      category: 'explore',
      shortLabel: t('深度爆炸', 'Depth explosion'),
      title: t('拉動層數 K：採樣也壓不住深度', 'Drag layers K: sampling cannot tame depth'),
      body: [
        t(
          'fanout 固定抽 5 個。拉大層數 K，看為了算 A 一個節點，要碰多少位置。圖很快就全亮了，但成本還在漲。',
          'Fanout fixed at 5. Drag the layer count K and watch how many slots one node, A, forces you to touch. The graph lights up fully fast — yet the cost keeps climbing.',
        ),
      ],
      scene: scene({
        highlightNodeIds: depthHighlight[1],
        caption: t('層數 = 計算樹深度；每層成本乘上 fanout', 'Layers = tree depth; each layer multiplies cost by the fanout'),
        notation: 'slots = Σ 5^i',
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l7-i7',
        conceptTag: 'neighborhood-explosion',
        goal: t('把 K 拉到成本爆炸為止', 'Drag K until the cost explodes'),
        paramLabel: t('層數 K（fanout = 5）', 'Layers K (fanout = 5)'),
        min: 1,
        max: 5,
        step: 1,
        initial: 1,
        valuePrefix: 'K = ',
        goalAt: 4,
        meter: {
          label: t('碰到的位置（相對 K=5）', 'Slots touched (vs K=5)'),
          values: Object.fromEntries(
            [1, 2, 3, 4, 5].map((k) => [k, Math.round((depthSlots(k) / depthSlots(5)) * 100)]),
          ),
        },
        frames: Object.fromEntries(
          [1, 2, 3, 4, 5].map((k) => [
            k,
            {
              annotation: depthNotes[k],
              scene: {
                highlightNodeIds: depthHighlight[k],
                notation: `K=${k} · ${depthSlots(k)} slots`,
              },
              metrics: [
                { label: t('碰到的位置', 'Slots touched'), value: depthSlots(k).toLocaleString('en-US') },
                { label: t('感受野', 'Receptive field'), value: `${k}-hop` },
              ],
            },
          ]),
        ),
        discovery: t(
          'Neighborhood explosion：感受野只是一跳一跳長，成本卻是乘法成長。這是 GNN 實務上只疊 2–3 層的另一個原因，除了 over-smoothing，還有算不起。',
          'Neighborhood explosion: the receptive field grows one hop at a time, but cost grows multiplicatively. Another reason GNNs stack only 2–3 layers in practice — besides over-smoothing, depth is unaffordable.',
        ),
      },
    },
    {
      id: 'l7-s8',
      category: 'case',
      shortLabel: t('Minibatch 訓練', 'Minibatch training'),
      title: t('切換訓練方式：整圖 vs minibatch', 'Flip training: full graph vs minibatch'),
      body: [
        t(
          'GCN 每一步都要把整張圖放進記憶體。GraphSAGE 的計算樹讓訓練可以切批，切換看看差別。',
          'GCN must hold the whole graph in memory at every step. GraphSAGE’s computation trees let training split into batches — flip to compare.',
        ),
      ],
      scene: scene({
        caption: t('訓練方式：整圖一次算完，還是切成小批', 'Training: whole graph at once, or split into small batches'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l7-i8',
        conceptTag: 'minibatch-training',
        goal: t('兩種訓練方式都看過', 'See both training regimes'),
        modes: [
          {
            id: 'full',
            label: t('(a) Full-batch（GCN）', '(a) Full-batch (GCN)'),
            frame: {
              annotation: t('每一步都要算所有節點的表示，記憶體隨 |V| + |E| 成長。圖一大，單機就放不下，梯度也只能整圖算一次。', 'Every step computes representations for all nodes; memory grows with |V| + |E|. A big graph will not fit on one machine, and gradients come once per whole graph.'),
              scene: {
                panelLabel: '(a)',
                panelTitle: t('整圖訓練', 'Full-graph training'),
                highlightNodeIds: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'],
                notation: 'memory ∝ |V| + |E|',
              },
              metrics: [
                { label: t('每步節點數', 'Nodes per step'), value: '|V| (all)', tone: 'warn' },
                { label: t('記憶體', 'Memory'), value: '∝ |V|+|E|', tone: 'warn' },
              ],
            },
          },
          {
            id: 'mini',
            label: t('(b) Minibatch（GraphSAGE）', '(b) Minibatch (GraphSAGE)'),
            frame: {
              annotation: t('一批只挑幾個目標節點（這裡 A、B），各自帶著計算樹。批次大小固定，記憶體可預算，還能用 SGD 的標準工具鏈。', 'Each batch picks a few target nodes (here A, B), each carrying its computation tree. Batch size is fixed, memory is budgetable, and the standard SGD toolbox applies.'),
              scene: {
                panelLabel: '(b)',
                panelTitle: t('小批訓練', 'Minibatch training'),
                highlightNodeIds: ['A', 'B', 'C', 'D', 'E', 'G'],
                messages: [{ from: 'C', to: 'A' }, { from: 'D', to: 'A' }, { from: 'E', to: 'B' }, { from: 'G', to: 'B' }],
                notation: 'batch = {A, B} + trees',
              },
              metrics: [
                { label: t('每步節點數', 'Nodes per step'), value: 'batch × tree', tone: 'success' },
                { label: t('記憶體', 'Memory'), value: 'fixed budget', tone: 'success' },
              ],
            },
          },
        ],
        discovery: t(
          'Minibatch 是 GraphSAGE 能走出實驗室的關鍵：訓練變成標準的 SGD 流程，圖再大也只是批次更多。下一課的 PinSage 會把這件事推到十億節點。',
          'Minibatching is what let GraphSAGE leave the lab: training becomes standard SGD, and a bigger graph just means more batches. PinSage, two lessons on, pushes this to billions of nodes.',
        ),
      },
    },
    {
      id: 'l7-s9',
      category: 'mechanism',
      shortLabel: t('公式，一眼看懂', 'The formula, at a glance'),
      title: t('一行公式，點句子對照圖', 'One line of formula — tap lines to match the figure'),
      body: [
        t(
          'GraphSAGE 的一層就是你剛才操作過的步驟。點句子，圖上對應的部分會亮起來。',
          'One GraphSAGE layer is exactly the steps you just operated. Tap each line and the matching part of the figure lights up.',
        ),
      ],
      code: 'h_v^(k) = σ( W^(k) · CONCAT( h_v^(k−1),  AGG({ h_u^(k−1) : u ∈ S_k(v) }) ) )',
      notes: [
        {
          text: t('S_k(v)：第 k 層為 v 抽到的鄰居子集，固定數量，不是全部鄰居（步驟 2–3）。', 'S_k(v): the sampled neighbor subset for v at layer k — a fixed count, not all neighbors (steps 2–3).'),
          nodeIds: ['B', 'C', 'D'],
          edgeKeys: ['A->B', 'A->C', 'A->D'],
        },
        {
          text: t('AGG({…})：mean / pool / LSTM，把鄰居集合壓成一個向量（步驟 4）。', 'AGG({…}): mean / pool / LSTM, compressing the neighbor set into one vector (step 4).'),
          nodeIds: ['A'],
        },
        {
          text: t('CONCAT(h_v, …)：自己的表示分開拼接，不被鄰居平均掉。', 'CONCAT(h_v, …): your own representation is concatenated separately, never averaged away by neighbors.'),
          nodeIds: ['A'],
        },
        {
          text: t('W^(k) 是學出來的參數，學的是函數，所以新節點也能用（步驟 1、5、6）。', 'W^(k) is what gets learned — a function, so new nodes can use it too (steps 1, 5, 6).'),
          nodeIds: ['E', 'F', 'G', 'H', 'I'],
        },
      ],
      scene: scene({
        panelLabel: '(a)',
        panelTitle: t('GraphSAGE 一層', 'One GraphSAGE layer'),
        highlightNodeIds: ['A'],
        messages: [{ from: 'B', to: 'A' }, { from: 'C', to: 'A' }, { from: 'D', to: 'A' }],
        notation: 'AGG({h_u : u ∈ S_k(v)})',
        caption: t('公式的每個符號，都對應圖上的一個動作', 'Every symbol in the formula corresponds to an action on the graph'),
      }),
    },
    {
      id: 'l7-s10',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：學函數，不學向量', 'Recap: learn a function, not vectors'),
      body: [
        t(
          '點下面的句子回顧這一課的轉念。',
          'Tap the lines to recap this lesson’s turn.',
        ),
      ],
      notes: [
        {
          text: t('上一代卡在哪：GCN 綁在訓練的那張圖上，新節點進不來。', 'Where the last generation got stuck: GCN is bound to its training graph; new nodes cannot enter.'),
          nodeIds: ['F'],
        },
        {
          text: t('關鍵轉念：學聚合函數 + 固定 fanout 採樣，成本可預算、可 minibatch。', 'The key turn: learn an aggregator function plus fixed-fanout sampling — budgetable cost, minibatch training.'),
          nodeIds: ['A', 'B', 'C', 'D'],
          edgeKeys: ['A->B', 'A->C', 'A->D'],
        },
        {
          text: t('留下的問題：深度一加就 neighborhood explosion，而且每個鄰居被同等對待。', 'What remains: depth triggers neighborhood explosion, and every neighbor is treated equally.'),
          nodeIds: ['E', 'F', 'G', 'H', 'I'],
        },
      ],
      callout: {
        title: t('鄰居真的同等重要嗎？', 'Are neighbors really equally important?'),
        body: t(
          'GraphSAGE 解決了「新節點」與「大圖訓練」，但 mean 聚合把每個鄰居看得一樣重，重要鄰居和噪音鄰居同票。下一課先用 MPNN 把所有模型整理成同一套語言，再看 GAT 如何讓模型自己學每條邊的權重。',
          'GraphSAGE solved new nodes and big-graph training, but mean aggregation weights every neighbor alike — the crucial neighbor and the noisy one get one vote each. Next lesson, MPNN first unifies all models into one language, then GAT learns a weight for every edge.',
        ),
      },
      scene: scene({
        highlightNodeIds: ['A'],
        messages: [{ from: 'B', to: 'A' }, { from: 'C', to: 'A' }, { from: 'D', to: 'A' }],
        caption: t('GraphSAGE：聚合函數 + 鄰居採樣 = inductive', 'GraphSAGE: aggregator function + neighbor sampling = inductive'),
      }),
    },
  ],
};
