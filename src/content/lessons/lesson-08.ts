import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 8 — MPNN (Gilmer et al., 2017) + GAT (Veličković et al., 2018).
 * By 2017 the zoo had many models; MPNN showed they share one skeleton
 * (message / update / readout). GAT then changed one part: instead of
 * treating neighbors equally, learn an attention weight α_ij per edge.
 * Learners flip the skeleton between GCN / GraphSAGE / GIN, probe
 * attention weights, drag softmax sharpness, scrub multi-head
 * concatenation, and add an irrelevant neighbor to watch attention
 * downweight it.
 */

const baseNodes: SceneNode[] = [
  { id: 'A', x: 320, y: 200, label: 'A', sublabel: 'h = 1', tone: 'accent' },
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

const patch = (
  nodes: SceneNode[],
  patches: Record<string, Partial<SceneNode>>,
): SceneNode[] => nodes.map((n) => (patches[n.id] ? { ...n, ...patches[n.id] } : n));

const withA = (sublabel: string): SceneNode[] =>
  patch(baseNodes, { A: { sublabel } });

/** Edges into A carrying attention labels α; the rest of the graph plain. */
const attnEdges = (ab: string, ac: string, ad: string) => [
  { from: 'B', to: 'A', label: `α=${ab}`, directed: true, tone: 'accent' as const },
  { from: 'C', to: 'A', label: `α=${ac}`, directed: true },
  { from: 'D', to: 'A', label: `α=${ad}`, directed: true, tone: 'muted' as const },
  { from: 'B', to: 'E' },
  { from: 'B', to: 'G' },
  { from: 'C', to: 'F' },
  { from: 'C', to: 'G' },
  { from: 'D', to: 'H' },
  { from: 'D', to: 'I' },
  { from: 'E', to: 'H' },
  { from: 'F', to: 'I' },
];

/* Softmax sharpness slider: attention scores e = [2, 1, 0] for B, C, D;
 * α = softmax(β·e). β = 0 is uniform (mean), large β is winner-take-all.
 * Neighbor values are 2, 4, 9, so A's aggregate is Σ α·h. */
const scores = [2, 1, 0];
const values = [2, 4, 9];
const alphasAt = (beta: number): number[] => {
  const exps = scores.map((s) => Math.exp(beta * s));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
};
const aggAt = (beta: number): number =>
  alphasAt(beta).reduce((acc, a, i) => acc + a * values[i], 0);
const fmt = (x: number) => x.toFixed(2);
const sharpNotes: Record<number, ReturnType<typeof t>> = {
  0: t('β = 0：softmax 把分數差異完全抹平，α = (⅓, ⅓, ⅓)。這就是平均聚合，鄰居同票。', 'β = 0: softmax flattens all score differences, α = (⅓, ⅓, ⅓). This is mean aggregation — one vote per neighbor.'),
  1: t('β = 1：α ≈ (0.67, 0.25, 0.09)。B 開始主導，但 C、D 還聽得見。', 'β = 1: α ≈ (0.67, 0.25, 0.09). B starts to dominate, but C and D are still audible.'),
  2: t('β = 2：α ≈ (0.87, 0.12, 0.02)。D 幾乎被靜音了。繼續拉。', 'β = 2: α ≈ (0.87, 0.12, 0.02). D is nearly muted. Keep dragging.'),
  3: t('β = 3：α ≈ (0.95, 0.05, 0.00)。A 的表示幾乎只由 B 決定。', 'β = 3: α ≈ (0.95, 0.05, 0.00). A’s representation is almost entirely decided by B.'),
  4: t('β = 4：α ≈ (0.98, 0.02, 0.00)。贏者全拿，專注，但也把其他鄰居的資訊丟光了。', 'β = 4: α ≈ (0.98, 0.02, 0.00). Winner-take-all — focused, but every other neighbor’s information is discarded.'),
};

export const lesson08: Lesson = {
  id: 'lesson-08',
  steps: [
    {
      id: 'l8-s1',
      category: 'problem',
      shortLabel: t('鄰居同票', 'Equal votes'),
      title: t('切換：每個鄰居都同票，合理嗎？', 'Flip: should every neighbor get one equal vote?'),
      body: [
        t(
          'A 是一篇機器學習論文。B 是高度相關的引用，C 普通，D 是離題又大聲的鄰居（h = 9）。切換平均與加權，看 A 被誰拉走。',
          'A is a machine-learning paper. B is a highly relevant citation, C is ordinary, D is off-topic and loud (h = 9). Flip between mean and weighted aggregation and see who drags A.',
        ),
      ],
      scene: scene({
        nodes: patch(baseNodes, { D: { tone: 'warn' } }),
        highlightNodeIds: ['A', 'B', 'C', 'D'],
        caption: t('鄰居重要性不同，但平均聚合一視同仁', 'Neighbors differ in importance, but mean aggregation treats them alike'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l8-i1',
        conceptTag: 'equal-neighbor-problem',
        goal: t('兩種聚合都看過', 'See both aggregations'),
        modes: [
          {
            id: 'mean',
            label: t('(a) 平均：同票', '(a) Mean: equal votes'),
            frame: {
              annotation: t('mean{2, 4, 9} = 5。離題的 D 用最大的數值把 A 拉走，相關的 B 反而被稀釋。GCN 與 GraphSAGE-mean 都是這樣。', 'mean{2, 4, 9} = 5. Off-topic D drags A with the largest value while relevant B gets diluted. GCN and GraphSAGE-mean both behave this way.'),
              scene: { panelLabel: '(a)', panelTitle: t('平均聚合', 'Mean aggregation'), nodes: withA('h = 5'), notation: 'mean{2,4,9} = 5' },
            },
          },
          {
            id: 'weighted',
            label: t('(b) 加權：學權重', '(b) Weighted: learn weights'),
            frame: {
              annotation: t('如果權重是 α = (0.55, 0.30, 0.15)：0.55·2 + 0.30·4 + 0.15·9 = 3.65。A 靠近相關的 B，D 的聲音被壓低。問題是：權重從哪來？', 'With weights α = (0.55, 0.30, 0.15): 0.55·2 + 0.30·4 + 0.15·9 = 3.65. A moves toward relevant B and D is turned down. The question: where do the weights come from?'),
              scene: {
                panelLabel: '(b)',
                panelTitle: t('加權聚合', 'Weighted aggregation'),
                nodes: patch(baseNodes, { A: { sublabel: 'h = 3.65' }, D: { tone: 'muted' } }),
                edges: attnEdges('0.55', '0.30', '0.15'),
                notation: 'Σ α_ij h_j = 3.65',
              },
            },
          },
        ],
        discovery: t(
          '上一代留下的問題就是這個：鄰居同票。解法不是人工指定權重，而是讓模型自己學，但在那之前，先看清所有模型其實共用同一副骨架。',
          'This is the problem the last generation left: equal neighbor votes. The fix is not hand-set weights but learned ones — but first, see that all these models share one skeleton.',
        ),
      },
    },
    {
      id: 'l8-s2',
      category: 'mechanism',
      shortLabel: t('MPNN 骨架', 'MPNN skeleton'),
      title: t('拖動時間軸：MPNN 的三個零件', 'Scrub: the three parts of MPNN'),
      body: [
        t(
          'Gilmer 等人（2017）把當時的各種 GNN 整理成同一個框架：message、update、readout。拖動看三個零件依序運作。',
          'Gilmer et al. (2017) organized the GNN zoo of the time into one framework: message, update, readout. Scrub to run the three parts in order.',
        ),
      ],
      scene: scene({
        caption: t('MPNN：message → update → readout', 'MPNN: message → update → readout'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l8-i2',
        conceptTag: 'mpnn-framework',
        goal: t('拖到最後一步，看 readout', 'Scrub to the final step and watch the readout'),
        frames: [
          {
            label: t('(a) Message', '(a) Message'),
            annotation: t('每條邊產生一則訊息：M(h_v, h_w, e_vw)，可以看自己、看鄰居、甚至看邊的屬性。GCN 的訊息只是正規化過的 h_w。', 'Each edge produces a message: M(h_v, h_w, e_vw) — it may look at self, neighbor, even edge attributes. GCN’s message is just a normalized h_w.'),
            scene: {
              panelLabel: '(a)',
              panelTitle: t('訊息函數 M', 'Message function M'),
              highlightNodeIds: ['A', 'B', 'C', 'D'],
              messages: [{ from: 'B', to: 'A' }, { from: 'C', to: 'A' }, { from: 'D', to: 'A' }],
              notation: 'm_v = Σ_w M(h_v, h_w, e_vw)',
            },
          },
          {
            label: t('(b) Update', '(b) Update'),
            annotation: t('節點用 U 把舊狀態與收到的訊息合成新狀態。GCN 的 U 很簡單；GraphSAGE 的 U 是 concat 後過線性層。', 'Each node uses U to merge its old state with received messages. GCN’s U is simple; GraphSAGE’s U concatenates then applies a linear layer.'),
            scene: {
              panelLabel: '(b)',
              panelTitle: t('更新函數 U', 'Update function U'),
              nodes: withA('h_A^(t+1)'),
              highlightNodeIds: ['A'],
              notation: 'h_v^(t+1) = U(h_v^(t), m_v)',
            },
          },
          {
            label: t('(c) 重複 T 輪', '(c) Repeat T rounds'),
            annotation: t('message 與 update 重複 T 輪，感受野一跳一跳擴大，和 Lesson 3 操作過的完全一樣。', 'Message and update repeat for T rounds, the receptive field growing hop by hop — exactly what you operated in Lesson 3.'),
            scene: {
              panelLabel: '(c)',
              panelTitle: t('多輪傳遞', 'Multiple rounds'),
              highlightNodeIds: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'],
              notation: 'T rounds → T-hop field',
            },
          },
          {
            label: t('(d) Readout', '(d) Readout'),
            annotation: t('最後 readout R 把所有節點狀態壓成整張圖的答案 ŷ，這是為分子性質預測這類圖層級任務準備的（Lesson 10）。', 'Finally readout R compresses all node states into a whole-graph answer ŷ — built for graph-level tasks like molecular property prediction (Lesson 10).'),
            scene: {
              panelLabel: '(d)',
              panelTitle: t('讀出函數 R', 'Readout function R'),
              nodes: patch(baseNodes, { A: { sublabel: 'ŷ = R({h_v})' } }),
              highlightNodeIds: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'],
              notation: 'ŷ = R({h_v^(T) : v ∈ V})',
            },
          },
        ],
        discovery: t(
          'MPNN 的貢獻是語言：之後每個新模型，都可以說成「改了 M、改了 U、或改了 R」。GAT 改的是 M，訊息要乘上學出來的權重。',
          'MPNN’s contribution is a language: every later model can be described as changing M, U, or R. GAT changes M — messages get multiplied by learned weights.',
        ),
      },
    },
    {
      id: 'l8-s3',
      category: 'mechanism',
      shortLabel: t('同一副骨架', 'One skeleton'),
      title: t('切換模型：GCN / SAGE / GIN 是同一件事？', 'Flip models: are GCN / SAGE / GIN the same thing?'),
      body: [
        t(
          '同一個 A、同一組鄰居 2、4、9（A 自己是 1）。切換三個模型，看它們在 MPNN 骨架裡各自選了什麼 M 與 U。',
          'Same A, same neighbors 2, 4, 9 (A itself is 1). Flip through three models and see what each chose for M and U inside the MPNN skeleton.',
        ),
      ],
      scene: scene({
        highlightNodeIds: ['A', 'B', 'C', 'D'],
        caption: t('同一副骨架，不同的 message / update 選擇', 'One skeleton, different message / update choices'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l8-i3',
        conceptTag: 'mpnn-unification',
        goal: t('三個模型都看過', 'Look at all three models'),
        modes: [
          {
            id: 'gcn',
            label: t('(a) GCN', '(a) GCN'),
            frame: {
              annotation: t('GCN：訊息 = 正規化過的鄰居表示，自己也算一個鄰居（self-loop）。簡化版：(1+2+4+9)/4 = 4。M 與 U 合併成一步平均。', 'GCN: message = normalized neighbor representation, self counted as a neighbor (self-loop). Simplified: (1+2+4+9)/4 = 4. M and U collapse into one averaging step.'),
              scene: { panelLabel: '(a)', panelTitle: t('GCN', 'GCN'), nodes: withA('h = 4'), notation: 'mean(N(A) ∪ {A}) = 4' },
            },
          },
          {
            id: 'sage',
            label: t('(b) GraphSAGE', '(b) GraphSAGE'),
            frame: {
              annotation: t('GraphSAGE：訊息只來自採樣的鄰居，U 把自己與鄰居聚合 concat：[1 ‖ 5]。自己和鄰居分開處理。', 'GraphSAGE: messages come only from sampled neighbors; U concatenates self with the neighbor aggregate: [1 ‖ 5]. Self and neighbors handled separately.'),
              scene: { panelLabel: '(b)', panelTitle: t('GraphSAGE', 'GraphSAGE'), nodes: withA('[1‖5] → h_A'), notation: 'CONCAT(h_A, mean{h_u})' },
            },
          },
          {
            id: 'gin',
            label: t('(c) GIN', '(c) GIN'),
            frame: {
              annotation: t('GIN：訊息用加總，自己乘上 (1+ε)：1 + (2+4+9) = 16。加總保留鄰居數量資訊，Lesson 11 會證明這為什麼最強。', 'GIN: messages are summed, self scaled by (1+ε): 1 + (2+4+9) = 16. Sum preserves neighbor-count information — Lesson 11 proves why that is strongest.'),
              scene: { panelLabel: '(c)', panelTitle: t('GIN', 'GIN'), nodes: withA('h = 16'), notation: '(1+ε)h_A + Σ h_u = 16' },
            },
          },
        ],
        discovery: t(
          '三個模型、同一副骨架，差別只在 M 與 U 的選擇。看懂這一點，之後的新模型都不再是全新的東西，都是在這副骨架上換零件。',
          'Three models, one skeleton, differing only in M and U. Once you see this, later models stop looking brand-new — they are part swaps on this skeleton.',
        ),
      },
    },
    {
      id: 'l8-s4',
      category: 'explore',
      shortLabel: t('探測注意力', 'Probe attention'),
      title: t('探測：每條邊的注意力權重 α', 'Probe: the attention weight α on each edge'),
      body: [
        t(
          'GAT（Veličković 等人，2018）讓每條邊帶一個學出來的權重 α_ij，鄰居的 α 加起來是 1。點 B、C、D，看權重為什麼這樣分。',
          'GAT (Veličković et al., 2018) puts a learned weight α_ij on every edge; a node’s incoming α values sum to 1. Tap B, C, D to see why the weights split this way.',
        ),
      ],
      scene: scene({
        nodes: patch(baseNodes, { A: { sublabel: 'h = 3.65' } }),
        edges: attnEdges('0.55', '0.30', '0.15'),
        highlightNodeIds: ['A'],
        caption: t('邊上的 α：A 對每個鄰居的注意力，總和為 1', 'α on edges: A’s attention to each neighbor, summing to 1'),
        notation: 'Σ_j α_Aj = 1',
      }),
      interaction: {
        kind: 'probe',
        id: 'l8-i4',
        conceptTag: 'attention-weights',
        goal: t('探測 B、C、D 三個鄰居', 'Probe neighbors B, C, and D'),
        minProbes: 3,
        targetNodeIds: ['B', 'C', 'D'],
        initialAnnotation: t('點鄰居節點，看它那條邊的 α 是怎麼來的。', 'Tap a neighbor to see where its edge’s α comes from.'),
        nodeNotes: {
          B: t('α_AB = 0.55：B 的特徵和 A 最合拍。α 由一對特徵算出：先把 Wh_A 與 Wh_B 拼接，過注意力向量 a，再 softmax。', 'α_AB = 0.55: B’s features align best with A’s. α comes from the feature pair: concatenate Wh_A and Wh_B, apply attention vector a, then softmax.'),
          C: t('α_AC = 0.30：C 中等相關。注意 α 不是距離、也不是度數，純粹由特徵相容性決定，所以新節點也能算。', 'α_AC = 0.30: C is moderately relevant. Note α is neither distance nor degree — purely feature compatibility, so it works for new nodes too.'),
          D: t('α_AD = 0.15：D 離題，注意力自動壓低它。沒有人告訴模型 D 不重要，是訓練訊號學出來的。', 'α_AD = 0.15: D is off-topic and attention turns it down automatically. Nobody told the model D matters less — the training signal taught it.'),
          A: t('A 收到加權和：0.55·2 + 0.30·4 + 0.15·9 = 3.65。權重總和固定為 1，鄰居再多也不會爆炸。', 'A receives the weighted sum: 0.55·2 + 0.30·4 + 0.15·9 = 3.65. Weights sum to 1, so more neighbors never cause explosion.'),
        },
        discovery: t(
          '注意力權重是「邊的函數」：由兩端特徵算出，不綁特定節點。所以 GAT 同時是 inductive 的，新節點、新邊，α 照樣算得出來。',
          'Attention weights are a function of the edge: computed from both endpoints’ features, bound to no specific node. So GAT is inductive too — new nodes and edges get their α computed on the spot.',
        ),
      },
    },
    {
      id: 'l8-s5',
      category: 'explore',
      shortLabel: t('注意力銳度', 'Attention sharpness'),
      title: t('拉動銳度 β：從平均到贏者全拿', 'Drag sharpness β: from mean to winner-take-all'),
      body: [
        t(
          '鄰居的注意力分數是 B=2、C=1、D=0。拉動 β 看 softmax 怎麼把分數變成權重，β=0 是平均，β 越大越專注。',
          'Neighbor attention scores are B=2, C=1, D=0. Drag β and watch softmax turn scores into weights — β=0 is the mean; larger β focuses harder.',
        ),
      ],
      scene: scene({
        nodes: patch(baseNodes, { A: { sublabel: `h = ${fmt(aggAt(0))}` } }),
        edges: attnEdges(fmt(alphasAt(0)[0]), fmt(alphasAt(0)[1]), fmt(alphasAt(0)[2])),
        highlightNodeIds: ['A', 'B', 'C', 'D'],
        caption: t('α = softmax(β·e)：β 控制注意力有多專注', 'α = softmax(β·e): β controls how focused attention is'),
        notation: 'α = softmax(β·e)',
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l8-i5',
        conceptTag: 'softmax-sharpness',
        goal: t('把 β 拉到注意力幾乎只看 B', 'Drag β until attention looks almost only at B'),
        paramLabel: t('銳度 β', 'Sharpness β'),
        min: 0,
        max: 4,
        step: 1,
        initial: 0,
        valuePrefix: 'β = ',
        goalAt: 3,
        meter: {
          label: t('最大權重 α_max', 'Largest weight α_max'),
          values: Object.fromEntries(
            [0, 1, 2, 3, 4].map((b) => [b, Math.round(Math.max(...alphasAt(b)) * 100)]),
          ),
        },
        frames: Object.fromEntries(
          [0, 1, 2, 3, 4].map((b) => {
            const al = alphasAt(b);
            return [
              b,
              {
                annotation: sharpNotes[b],
                scene: {
                  nodes: patch(baseNodes, { A: { sublabel: `h = ${fmt(aggAt(b))}` } }),
                  edges: attnEdges(fmt(al[0]), fmt(al[1]), fmt(al[2])),
                  notation: `β=${b} · α=(${al.map(fmt).join(', ')})`,
                },
                metrics: [
                  { label: t('A 的聚合值', 'A’s aggregate'), value: fmt(aggAt(b)) },
                  { label: t('最大權重', 'Max weight'), value: fmt(Math.max(...al)) },
                ],
              },
            ];
          }),
        ),
        discovery: t(
          '平均與贏者全拿是同一個 softmax 的兩端。GAT 學到的分數差異決定落在光譜哪裡，每個節點、每條邊都可以不一樣。',
          'Mean and winner-take-all are two ends of the same softmax. GAT’s learned score gaps decide where on the spectrum each node sits — differently for every node and edge.',
        ),
      },
    },
    {
      id: 'l8-s6',
      category: 'case',
      shortLabel: t('噪音鄰居', 'Noisy neighbor'),
      title: t('詐騙情境：切換平均與注意力', 'Fraud scenario: flip mean vs attention'),
      body: [
        t(
          'A 是正常用戶，鄰居 B、C 正常，D 是異常帳號（h = 20）。切換看異常訊號被放大、還是被注意力壓下。',
          'A is a normal user; B and C are normal neighbors, D is an anomalous account (h = 20). Flip to see whether the anomaly gets amplified or turned down by attention.',
        ),
      ],
      scene: scene({
        nodes: patch(baseNodes, { D: { sublabel: 'h = 20', tone: 'warn' } }),
        highlightNodeIds: ['A', 'D'],
        caption: t('異常鄰居 D（h = 20）混在正常鄰居之中', 'Anomalous neighbor D (h = 20) among normal neighbors'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l8-i6',
        conceptTag: 'attention-vs-mean',
        goal: t('兩種聚合都看過', 'See both aggregations'),
        modes: [
          {
            id: 'mean',
            label: t('(a) 平均', '(a) Mean'),
            frame: {
              annotation: t('mean{2, 4, 20} ≈ 8.67。一個異常鄰居就把 A 的表示拉到異常區，正常用戶看起來像詐騙同夥。', 'mean{2, 4, 20} ≈ 8.67. One anomalous neighbor drags A’s representation into anomaly territory — a normal user looks like an accomplice.'),
              scene: {
                panelLabel: '(a)',
                panelTitle: t('平均聚合', 'Mean aggregation'),
                nodes: patch(baseNodes, { A: { sublabel: 'h = 8.67', tone: 'warn' }, D: { sublabel: 'h = 20', tone: 'warn' } }),
                notation: 'mean{2,4,20} = 8.67',
              },
            },
          },
          {
            id: 'attn',
            label: t('(b) 注意力', '(b) Attention'),
            frame: {
              annotation: t('α = (0.6, 0.3, 0.1)：0.6·2 + 0.3·4 + 0.1·20 = 4.4。D 的特徵與 A 不合拍，權重自動變小，A 保持正常。', 'α = (0.6, 0.3, 0.1): 0.6·2 + 0.3·4 + 0.1·20 = 4.4. D’s features do not fit A’s, its weight shrinks automatically, and A stays normal.'),
              scene: {
                panelLabel: '(b)',
                panelTitle: t('注意力聚合', 'Attention aggregation'),
                nodes: patch(baseNodes, { A: { sublabel: 'h = 4.40', tone: 'success' }, D: { sublabel: 'h = 20', tone: 'muted' } }),
                edges: attnEdges('0.60', '0.30', '0.10'),
                notation: 'Σ α_ij h_j = 4.40',
              },
            },
          },
        ],
        discovery: t(
          '注意力是一種可學習的噪音抑制：不合拍的鄰居自動降權。但要記住，如果任務需要「發現異常」，把異常壓掉反而有害。權重該學成什麼樣，由任務決定。',
          'Attention is learnable noise suppression: ill-fitting neighbors are downweighted automatically. But if the task is to detect anomalies, suppressing them hurts. What the weights should learn is decided by the task.',
        ),
      },
    },
    {
      id: 'l8-s7',
      category: 'mechanism',
      shortLabel: t('多頭注意力', 'Multi-head attention'),
      title: t('拖動時間軸：三個注意力頭', 'Scrub: three attention heads'),
      body: [
        t(
          '一個注意力頭只能學一種「重要」的定義。GAT 同時跑多個頭，各看各的，最後拼接。拖動看三個頭各自關注誰。',
          'One attention head learns one definition of "important." GAT runs several heads in parallel, each attending differently, then concatenates. Scrub to see whom each head watches.',
        ),
      ],
      scene: scene({
        caption: t('多頭注意力：每個頭一組 α，結果拼接', 'Multi-head attention: one α set per head, results concatenated'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l8-i7',
        conceptTag: 'multi-head-attention',
        goal: t('拖到最後一步，看拼接', 'Scrub to the final step and watch the concatenation'),
        frames: [
          {
            label: t('(a) Head 1', '(a) Head 1'),
            annotation: t('Head 1 學會看「主題相關性」：α 主要給 B。產出 h_A^(1)。', 'Head 1 learned "topic relevance": α goes mostly to B. It produces h_A^(1).'),
            scene: {
              panelLabel: '(a)',
              panelTitle: t('Head 1：主題', 'Head 1: topic'),
              nodes: withA('h_A^(1)'),
              edges: attnEdges('0.70', '0.20', '0.10'),
              highlightNodeIds: ['A', 'B'],
              notation: 'α^(1) = (0.70, 0.20, 0.10)',
            },
          },
          {
            label: t('(b) Head 2', '(b) Head 2'),
            annotation: t('Head 2 學會看「權威性」：α 主要給 C。同一個鄰居集合，完全不同的權重。', 'Head 2 learned "authority": α goes mostly to C. Same neighbor set, completely different weights.'),
            scene: {
              panelLabel: '(b)',
              panelTitle: t('Head 2：權威', 'Head 2: authority'),
              nodes: withA('h_A^(2)'),
              edges: attnEdges('0.15', '0.65', '0.20'),
              highlightNodeIds: ['A', 'C'],
              notation: 'α^(2) = (0.15, 0.65, 0.20)',
            },
          },
          {
            label: t('(c) Head 3', '(c) Head 3'),
            annotation: t('Head 3 學會看「新穎性」：α 給了平常被壓低的 D，異常訊號在這個頭裡反而重要。', 'Head 3 learned "novelty": α goes to usually-suppressed D — the anomaly matters in this head.'),
            scene: {
              panelLabel: '(c)',
              panelTitle: t('Head 3：新穎', 'Head 3: novelty'),
              nodes: withA('h_A^(3)'),
              edges: attnEdges('0.20', '0.25', '0.55'),
              highlightNodeIds: ['A', 'D'],
              notation: 'α^(3) = (0.20, 0.25, 0.55)',
            },
          },
          {
            label: t('(d) 拼接', '(d) Concatenate'),
            annotation: t('三個頭的結果拼接：h_A = [h^(1) ‖ h^(2) ‖ h^(3)]。下一層自己決定用哪個頭的觀點。（最後一層通常改用平均。）', 'The three heads concatenate: h_A = [h^(1) ‖ h^(2) ‖ h^(3)]. The next layer decides which viewpoint to use. (The final layer usually averages instead.)'),
            scene: {
              panelLabel: '(d)',
              panelTitle: t('拼接三個頭', 'Concatenate heads'),
              nodes: withA('[h¹‖h²‖h³]'),
              highlightNodeIds: ['A', 'B', 'C', 'D'],
              notation: 'h_A = ‖_{k=1..3} h_A^(k)',
            },
          },
        ],
        discovery: t(
          '多頭 = 多種「重要」的定義並行，訓練也更穩定。這和 Transformer 的多頭注意力是同一個想法，GAT 與 Transformer 是同一年（2017–2018）的平行發明。',
          'Multi-head means several definitions of "important" in parallel, and stabler training. It is the same idea as Transformer multi-head attention — GAT and the Transformer were parallel inventions of 2017–2018.',
        ),
      },
    },
    {
      id: 'l8-s8',
      category: 'explore',
      shortLabel: t('加入無關鄰居', 'Add an irrelevant neighbor'),
      title: t('連上垃圾鄰居 X：注意力怎麼反應？', 'Connect spam neighbor X: how does attention react?'),
      body: [
        t(
          'X 是剛冒出來的垃圾帳號，想連上 A 蹭熱度。點 A 再點 X 連上它，看注意力給它多少權重。',
          'X is a fresh spam account trying to connect to A for reach. Tap A, then X, and see how much weight attention gives it.',
        ),
      ],
      scene: {
        nodes: [
          { id: 'A', x: 320, y: 200, label: 'A', sublabel: 'h = 3.65', tone: 'accent' },
          { id: 'B', x: 175, y: 110, label: 'B', sublabel: 'h = 2' },
          { id: 'C', x: 465, y: 110, label: 'C', sublabel: 'h = 4' },
          { id: 'D', x: 320, y: 330, label: 'D', sublabel: 'h = 9' },
          { id: 'X', x: 560, y: 320, label: 'X', sublabel: 'spam', tone: 'warn', radius: 24 },
          { id: 'E', x: 80, y: 215, label: 'E', tone: 'muted' },
          { id: 'G', x: 320, y: 60, label: 'G', tone: 'muted' },
        ],
        edges: [
          { from: 'B', to: 'A', label: 'α=0.55', directed: true, tone: 'accent' },
          { from: 'C', to: 'A', label: 'α=0.30', directed: true },
          { from: 'D', to: 'A', label: 'α=0.15', directed: true, tone: 'muted' },
          { from: 'B', to: 'E' },
          { from: 'B', to: 'G' },
          { from: 'C', to: 'G' },
          { from: 'A', to: 'X', dashed: true, tone: 'warn' },
        ],
        highlightNodeIds: ['A', 'X'],
        caption: t('虛線：垃圾帳號 X 想連上的邊', 'Dashed: the edge spam account X wants to add'),
      },
      interaction: {
        kind: 'edge-editing',
        id: 'l8-i8',
        conceptTag: 'attention-robustness',
        goal: t('點 A 再點 X，連上這條邊', 'Tap A, then X, to add the edge'),
        focusNodeId: 'A',
        highlightHops: 1,
        goalCondition: { type: 'edge-present', pair: ['A', 'X'] },
        initialAnnotation: t(
          '現在 α = (0.55, 0.30, 0.15)，總和 1。X 連進來之後，權重會怎麼重新分配？',
          'Right now α = (0.55, 0.30, 0.15), summing to 1. Once X connects, how will the weights redistribute?',
        ),
        changedAnnotation: t(
          'X 的特徵與 A 完全不合拍，softmax 只給它 α_AX ≈ 0.03，其餘權重等比例微縮。邊連上了，但影響幾乎為零，平均聚合可做不到這件事。',
          'X’s features fit A’s not at all, so softmax grants it only α_AX ≈ 0.03 and the rest shrink proportionally. The edge exists, yet its influence is near zero — mean aggregation cannot do that.',
        ),
        discovery: t(
          '注意力讓模型對無關鄰居天然有抵抗力：連邊不等於有影響力。但這也意味著 α 完全由特徵決定，特徵被操縱，權重就被操縱。',
          'Attention gives natural resistance to irrelevant neighbors: an edge no longer guarantees influence. But α is entirely feature-driven — manipulate the features and you manipulate the weights.',
        ),
      },
    },
    {
      id: 'l8-s9',
      category: 'mechanism',
      shortLabel: t('公式，一眼看懂', 'The formula, at a glance'),
      title: t('GAT 一行公式，點句子對照圖', 'GAT in one line — tap lines to match the figure'),
      body: [
        t(
          'GAT 的一層就是你剛才操作過的 α。點句子，圖上對應的部分會亮起來。',
          'One GAT layer is exactly the α you just operated. Tap each line and the matching part of the figure lights up.',
        ),
      ],
      code: 'α_ij = softmax_j( LeakyReLU( aᵀ[Wh_i ‖ Wh_j] ) ),   h_i′ = σ( Σ_j α_ij Wh_j )',
      notes: [
        {
          text: t('[Wh_i ‖ Wh_j]：把自己與鄰居的特徵拼接，α 由「這一對」決定（步驟 4 探測過）。', '[Wh_i ‖ Wh_j]: concatenate self and neighbor features — α is decided by the pair (probed in step 4).'),
          nodeIds: ['A', 'B'],
          edgeKeys: ['B->A'],
        },
        {
          text: t('a 是學出來的注意力向量：學的是「什麼樣的配對算重要」。', 'a is the learned attention vector: it learns what kind of pairing counts as important.'),
          nodeIds: ['A'],
        },
        {
          text: t('softmax_j：在所有鄰居間正規化，α 總和為 1（步驟 5 拉過銳度）。', 'softmax_j: normalize over all neighbors so α sums to 1 (sharpness dragged in step 5).'),
          nodeIds: ['B', 'C', 'D'],
          edgeKeys: ['B->A', 'C->A', 'D->A'],
        },
        {
          text: t('Σ α_ij Wh_j：加權和就是聚合，MPNN 裡改了 M 的那一步（步驟 2–3）。', 'Σ α_ij Wh_j: the weighted sum is the aggregation — the M-step change inside MPNN (steps 2–3).'),
          nodeIds: ['A'],
          edgeKeys: ['B->A', 'C->A', 'D->A'],
        },
      ],
      scene: scene({
        panelLabel: '(a)',
        panelTitle: t('GAT 一層', 'One GAT layer'),
        nodes: patch(baseNodes, { A: { sublabel: 'h = 3.65' } }),
        edges: attnEdges('0.55', '0.30', '0.15'),
        highlightNodeIds: ['A'],
        notation: 'h_A′ = σ(Σ α_Aj Wh_j)',
        caption: t('公式的每個符號，都對應圖上的一條邊或一個節點', 'Every symbol in the formula corresponds to an edge or a node in the figure'),
      }),
    },
    {
      id: 'l8-s10',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：統一語言 + 學權重', 'Recap: one language, learned weights'),
      body: [
        t(
          '點下面的句子回顧這一課的兩個進展。',
          'Tap the lines to recap this lesson’s two advances.',
        ),
      ],
      notes: [
        {
          text: t('MPNN：所有模型都是 message / update / readout 的選擇題。', 'MPNN: every model is a choice of message / update / readout.'),
          nodeIds: ['A', 'B', 'C', 'D'],
          edgeKeys: ['A->B', 'A->C', 'A->D'],
        },
        {
          text: t('GAT：鄰居不再同票，α_ij 由特徵配對學出來，多頭並行多種定義。', 'GAT: neighbors no longer vote equally; α_ij is learned from feature pairs, with multiple heads for multiple definitions.'),
          nodeIds: ['A'],
          edgeKeys: ['B->A', 'C->A', 'D->A'],
        },
        {
          text: t('留下的問題：這些都在論文的小資料集上驗證。真實圖有十億節點時呢？', 'What remains: all of this was validated on small paper datasets. What happens at a billion nodes?'),
          nodeIds: ['E', 'F', 'G', 'H', 'I'],
        },
      ],
      callout: {
        title: t('走出實驗室', 'Out of the lab'),
        body: t(
          '模型在論文資料集上很強，但真實世界有十億個節點：圖放不進一台機器、訓練資料以十億計、推論還要即時。下一課看 Pinterest 的 PinSage 如何把 GraphSAGE 的採樣推到工業規模。',
          'The models shine on paper datasets, but the real world has billions of nodes: the graph fits on no single machine, training examples number in the billions, and inference must be instant. Next lesson: how Pinterest’s PinSage pushed GraphSAGE-style sampling to industrial scale.',
        ),
      },
      scene: scene({
        nodes: patch(baseNodes, { A: { sublabel: 'h = 3.65' } }),
        edges: attnEdges('0.55', '0.30', '0.15'),
        highlightNodeIds: ['A'],
        caption: t('GAT：每條邊一個學出來的權重 α_ij', 'GAT: a learned weight α_ij on every edge'),
      }),
    },
  ],
};
