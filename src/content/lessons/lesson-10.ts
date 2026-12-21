import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 10 — from nodes to whole graphs: readout (mean / sum / max,
 * Set2Set), hierarchical pooling (DiffPool 2018, TopK pooling), and
 * graph-level tasks such as molecular property prediction.
 */

const BLUE = '#c7d7f0';
const ORANGE = '#f3cf9f';
const GREEN = '#bfe0c8';
const ROSE = '#f2c4c4';
const GRAY = '#d9d9d9';

/* A toy molecule: two carbons, one oxygen, two hydrogens.
 * h values are the node embeddings after message passing. */
const molNodes: SceneNode[] = [
  { id: 'C1', x: 170, y: 200, label: 'C', sublabel: 'h = 2', fill: BLUE },
  { id: 'C2', x: 320, y: 200, label: 'C', sublabel: 'h = 2', fill: BLUE },
  { id: 'O', x: 460, y: 130, label: 'O', sublabel: 'h = 3', fill: ROSE },
  { id: 'H1', x: 110, y: 310, label: 'H', sublabel: 'h = 1', fill: GRAY, radius: 21 },
  { id: 'H2', x: 320, y: 320, label: 'H', sublabel: 'h = 1', fill: GRAY, radius: 21 },
];
const molEdges: Scene['edges'] = [
  { from: 'C1', to: 'C2', label: 'bond' },
  { from: 'C2', to: 'O', label: 'bond' },
  { from: 'C1', to: 'H1' },
  { from: 'C2', to: 'H2' },
];
const molScene = (over: Partial<Scene> = {}): Scene => ({
  nodes: molNodes,
  edges: molEdges,
  notation: 'G = (V, E),  h_v after MP',
  ...over,
});
const withGraphNode = (sublabel: string): SceneNode[] => [
  ...molNodes,
  { id: 'G', x: 545, y: 300, label: 'h_G', sublabel, tone: 'accent', radius: 34 },
];

/* Two graphs whose node values have the same mean but different sums. */
const pairNodes: SceneNode[] = [
  { id: 'a1', x: 130, y: 170, label: 'a₁', sublabel: 'h = 2', fill: BLUE },
  { id: 'a2', x: 250, y: 170, label: 'a₂', sublabel: 'h = 2', fill: BLUE },
  { id: 'GA', x: 190, y: 320, label: 'h_A', sublabel: '?', tone: 'accent', radius: 32 },
  { id: 'b1', x: 400, y: 110, label: 'b₁', sublabel: 'h = 2', fill: GREEN },
  { id: 'b2', x: 520, y: 110, label: 'b₂', sublabel: 'h = 2', fill: GREEN },
  { id: 'b3', x: 400, y: 230, label: 'b₃', sublabel: 'h = 2', fill: GREEN },
  { id: 'b4', x: 520, y: 230, label: 'b₄', sublabel: 'h = 2', fill: GREEN },
  { id: 'GB', x: 460, y: 340, label: 'h_B', sublabel: '?', tone: 'accent', radius: 32 },
];
const pairEdges: Scene['edges'] = [
  { from: 'a1', to: 'a2' },
  { from: 'b1', to: 'b2' }, { from: 'b2', to: 'b4' },
  { from: 'b4', to: 'b3' }, { from: 'b3', to: 'b1' },
];
const pairWith = (a: string, b: string): SceneNode[] =>
  pairNodes.map((n) =>
    n.id === 'GA' ? { ...n, sublabel: a } : n.id === 'GB' ? { ...n, sublabel: b } : n,
  );

/* DiffPool coarsening: 8 nodes → 3 supernodes → 1 graph vector. */
const diffNodes: SceneNode[] = [
  { id: 'n1', x: 110, y: 110, label: 'v₁', fill: BLUE },
  { id: 'n2', x: 210, y: 80, label: 'v₂', fill: BLUE },
  { id: 'n3', x: 190, y: 210, label: 'v₃', fill: BLUE },
  { id: 'n4', x: 330, y: 130, label: 'v₄', fill: ORANGE },
  { id: 'n5', x: 420, y: 90, label: 'v₅', fill: ORANGE },
  { id: 'n6', x: 400, y: 230, label: 'v₆', fill: ORANGE },
  { id: 'n7', x: 520, y: 170, label: 'v₇', fill: GREEN },
  { id: 'n8', x: 545, y: 300, label: 'v₈', fill: GREEN },
];
const diffEdges: Scene['edges'] = [
  { from: 'n1', to: 'n2' }, { from: 'n2', to: 'n3' }, { from: 'n1', to: 'n3' },
  { from: 'n3', to: 'n4' }, { from: 'n4', to: 'n5' }, { from: 'n5', to: 'n6' },
  { from: 'n4', to: 'n6' }, { from: 'n6', to: 'n7' }, { from: 'n7', to: 'n8' },
];
const superNodes: SceneNode[] = [
  { id: 'S1', x: 165, y: 150, label: 'S₁', sublabel: '{v₁,v₂,v₃}', fill: BLUE, radius: 40 },
  { id: 'S2', x: 385, y: 150, label: 'S₂', sublabel: '{v₄,v₅,v₆}', fill: ORANGE, radius: 40 },
  { id: 'S3', x: 535, y: 240, label: 'S₃', sublabel: '{v₇,v₈}', fill: GREEN, radius: 36 },
];
const superEdges: Scene['edges'] = [
  { from: 'S1', to: 'S2', label: 'w' },
  { from: 'S2', to: 'S3', label: 'w' },
];

/* Pooling-ratio slider: 8 nodes, keep 100% / 75% / 50% / 25%. */
const poolNodes = (keep: number): SceneNode[] =>
  diffNodes.map((n, i) =>
    i < keep
      ? { ...n, sublabel: 'keep' }
      : { ...n, fill: '#eeeeee', tone: 'muted' as const, sublabel: 'dropped', radius: 20 },
  );
const poolNotes: Record<number, ReturnType<typeof t>> = {
  100: t('保留全部 8 個節點：資訊完整，但下一層的計算量也最大。', 'Keep all 8 nodes: full information, but the next layer pays full compute.'),
  75: t('保留 6 個：丟掉 2 個，圖變小，訊息傳遞變便宜。', 'Keep 6: drop 2, the graph shrinks and message passing gets cheaper.'),
  50: t('保留 4 個：一半節點消失。被丟掉的結構，之後再也回不來。繼續往下拉。', 'Keep 4: half the nodes vanish. Dropped structure never comes back. Keep dragging down.'),
  25: t('只剩 2 個節點，壓縮到極限，整張圖幾乎只剩一個摘要。', 'Only 2 nodes remain — compression at its limit; the graph is nearly just a summary.'),
};

export const lesson10: Lesson = {
  id: 'lesson-10',
  steps: [
    {
      id: 'l10-s1',
      category: 'problem',
      shortLabel: t('任務換了層級', 'The task changed level'),
      title: t('切換任務：標一個原子，還是標整顆分子？', 'Flip the task: label one atom, or the whole molecule?'),
      body: [
        t(
          '上一代模型在節點分類與推薦上站穩了。但化學家問的是「這顆分子有沒有毒性」，標籤屬於整張圖，不屬於任何一個原子。切換兩種任務層級看看。',
          'The previous generation mastered node classification and recommendation. But chemists ask "is this molecule toxic?" — the label belongs to the whole graph, not to any single atom. Flip between the two task levels.',
        ),
      ],
      scene: molScene({
        caption: t('同一顆分子：節點層級標籤 vs 圖層級標籤', 'The same molecule: node-level label vs graph-level label'),
      }),
      metrics: [
        { label: t('節點數 |V|', 'Nodes |V|'), value: '5' },
        { label: t('圖層級標籤', 'Graph label'), value: 'y_G = ?' },
      ],
      interaction: {
        kind: 'toggle-compare',
        id: 'l10-i1',
        conceptTag: 'graph-level-task',
        goal: t('兩種任務層級都看過', 'See both task levels'),
        modes: [
          {
            id: 'node',
            label: t('(a) 節點任務', '(a) Node task'),
            frame: {
              annotation: t('節點任務：預測氧原子的性質。輸出是一個節點的 h_O，訊息傳遞做完就結束。', 'Node task: predict the oxygen atom’s property. The output is one node’s h_O; message passing finishes the job.'),
              scene: { panelLabel: '(a)', panelTitle: t('節點層級', 'Node level'), highlightNodeIds: ['O'], notation: 'ŷ_O = f(h_O)' },
            },
          },
          {
            id: 'graph',
            label: t('(b) 圖任務', '(b) Graph task'),
            frame: {
              annotation: t('圖任務：預測整顆分子的毒性。沒有任何一個節點能代表答案，必須先把五個 h_v 壓成一個 h_G。這個壓縮步驟叫 readout（讀出）。', 'Graph task: predict the whole molecule’s toxicity. No single node holds the answer — the five h_v must first be compressed into one h_G. That compression is the readout.'),
              scene: {
                panelLabel: '(b)', panelTitle: t('圖層級', 'Graph level'),
                nodes: withGraphNode('= READOUT({h_v})'),
                highlightNodeIds: ['C1', 'C2', 'O', 'H1', 'H2', 'G'],
                notation: 'h_G = READOUT({h_v : v ∈ V})',
              },
            },
          },
        ],
        discovery: t(
          '圖層級任務多了一個零件：readout。分子性質預測、程式碼分類、社交圖分類都要它。問題是，怎麼壓，才不丟掉重要的結構？',
          'Graph-level tasks add one part: the readout. Molecular property prediction, code classification, and social-graph classification all need it. The question: how to compress without losing the structure that matters?',
        ),
      },
    },
    {
      id: 'l10-s2',
      category: 'mechanism',
      shortLabel: t('三種 readout', 'Three readouts'),
      title: t('切換 readout：mean / sum / max 壓出什麼？', 'Flip the readout: what do mean / sum / max produce?'),
      body: [
        t(
          '五個原子的 h 是 2、2、3、1、1。切換三種最簡單的 readout，看 h_G 變成多少、各保留了什麼。',
          'The five atoms have h = 2, 2, 3, 1, 1. Flip through the three simplest readouts and see what h_G becomes and what each keeps.',
        ),
      ],
      scene: molScene({
        nodes: withGraphNode('?'),
        caption: t('Readout：把節點集合 {h_v} 壓成圖向量 h_G', 'Readout: compressing the node set {h_v} into a graph vector h_G'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l10-i2',
        conceptTag: 'readout',
        goal: t('三種 readout 都看過', 'Look at all three readouts'),
        modes: [
          {
            id: 'mean',
            label: t('平均 mean', 'Mean'),
            frame: {
              annotation: t('mean = (2+2+3+1+1)/5 = 1.8。反映「平均每個原子長什麼樣」，但分子大小被除掉了。', 'mean = (2+2+3+1+1)/5 = 1.8. It captures the average atom, but the molecule’s size is divided away.'),
              scene: { panelLabel: '(a)', nodes: withGraphNode('= 1.8'), notation: 'h_G = mean{h_v} = 1.8' },
              metrics: [{ label: t('h_G (mean)', 'h_G (mean)'), value: '1.8' }],
            },
          },
          {
            id: 'sum',
            label: t('加總 sum', 'Sum'),
            frame: {
              annotation: t('sum = 2+2+3+1+1 = 9。保留了總量與原子數，大分子自然得到更大的 h_G。', 'sum = 2+2+3+1+1 = 9. Keeps the total and the atom count — bigger molecules naturally get bigger h_G.'),
              scene: { panelLabel: '(b)', nodes: withGraphNode('= 9'), notation: 'h_G = Σ_v h_v = 9' },
              metrics: [{ label: t('h_G (sum)', 'h_G (sum)'), value: '9' }],
            },
          },
          {
            id: 'max',
            label: t('最大值 max', 'Max'),
            frame: {
              annotation: t('max = 3，只看見最「突出」的氧。適合偵測關鍵官能基，但其他四個原子全部被忽略。', 'max = 3: only the most prominent atom (oxygen) survives. Good for spotting a key functional group, blind to the other four atoms.'),
              scene: { panelLabel: '(c)', nodes: withGraphNode('= 3'), highlightNodeIds: ['O', 'G'], notation: 'h_G = max{h_v} = 3' },
              metrics: [{ label: t('h_G (max)', 'h_G (max)'), value: '3' }],
            },
          },
        ],
        discovery: t(
          'Readout 和鄰居聚合是同一種選擇：排列不變，但保留的資訊不同。差別在於這次壓的是整張圖，丟掉的資訊再也補不回來。',
          'Readout is the same choice as neighbor aggregation: permutation-invariant, but each keeps different information. The difference: now you compress the whole graph, and what is discarded is gone for good.',
        ),
      },
    },
    {
      id: 'l10-s3',
      category: 'explore',
      shortLabel: t('mean 丟掉大小', 'Mean loses size'),
      title: t('兩張圖切換 readout：誰分得出它們？', 'Two graphs, flip the readout: which one tells them apart?'),
      body: [
        t(
          '左圖 2 個節點、右圖 4 個節點，每個節點的 h 都是 2。切換 readout，看哪一種讓兩張圖的 h_G 不同。',
          'Left graph: 2 nodes. Right graph: 4 nodes. Every node has h = 2. Flip the readout and see which one makes the two h_G differ.',
        ),
      ],
      scene: {
        nodes: pairNodes,
        edges: pairEdges,
        panelLabel: '(a)',
        panelTitle: t('同 mean、不同大小', 'Same mean, different size'),
        notation: '|V_A| = 2,  |V_B| = 4',
        caption: t('兩張大小不同的圖，節點值卻完全一樣', 'Two graphs of different size with identical node values'),
      },
      interaction: {
        kind: 'toggle-compare',
        id: 'l10-i3',
        conceptTag: 'readout-size',
        goal: t('三種 readout 都試過，看哪種分得出兩張圖', 'Try all three readouts and see which separates the graphs'),
        modes: [
          {
            id: 'mean',
            label: t('(a) mean', '(a) Mean'),
            frame: {
              annotation: t('mean：h_A = 2，h_B = 2。兩張圖在模型眼中一模一樣，大小資訊被平均掉了。', 'Mean: h_A = 2 and h_B = 2. The two graphs look identical to the model — size was averaged away.'),
              scene: { panelLabel: '(a)', nodes: pairWith('= 2', '= 2'), notation: 'mean: h_A = h_B = 2' },
            },
          },
          {
            id: 'sum',
            label: t('(b) sum', '(b) Sum'),
            frame: {
              annotation: t('sum：h_A = 4，h_B = 8。原子數被數進去了，兩張圖立刻分開。分子量這類性質靠的就是這個。', 'Sum: h_A = 4, h_B = 8. Atom count is counted in, and the graphs separate instantly. Properties like molecular weight rely on exactly this.'),
              scene: { panelLabel: '(b)', nodes: pairWith('= 4', '= 8'), notation: 'sum: h_A = 4 ≠ h_B = 8' },
            },
          },
          {
            id: 'max',
            label: t('(c) max', '(c) Max'),
            frame: {
              annotation: t('max：h_A = h_B = 2。最大值只問「最突出的是誰」，不問「有幾個」。', 'Max: h_A = h_B = 2. Max asks "who stands out", never "how many".'),
              scene: { panelLabel: '(c)', nodes: pairWith('= 2', '= 2'), notation: 'max: h_A = h_B = 2' },
            },
          },
        ],
        discovery: t(
          'mean 與 max 丟掉圖的大小，sum 保留它。當性質和大小有關（分子量、總電荷），sum 是必要的，這個觀察在下一課會變成一條定理。',
          'Mean and max discard graph size; sum keeps it. When the property depends on size (molecular weight, total charge), sum is essential — next lesson, this observation becomes a theorem.',
        ),
      },
    },
    {
      id: 'l10-s4',
      category: 'explore',
      shortLabel: t('誰貢獻最多', 'Who contributes most'),
      title: t('探測原子：Set2Set 讓 readout 學會「看哪裡」', 'Probe atoms: Set2Set teaches readout where to look'),
      body: [
        t(
          '固定公式對每個原子一視同仁。Set2Set（2016，源自 MPNN 的 readout）改用注意力逐步讀取節點集合：每一步學一個查詢，決定這次看哪些原子。點原子看看它們的角色。',
          'Fixed formulas treat every atom alike. Set2Set (2016, the MPNN readout) instead reads the node set step by step with attention: each step learns a query deciding which atoms to look at. Tap atoms to see their roles.',
        ),
      ],
      scene: molScene({
        nodes: withGraphNode('Set2Set'),
        caption: t('Set2Set：注意力加權的逐步讀取，而非一次平均', 'Set2Set: step-by-step attention-weighted reading, not one flat average'),
      }),
      interaction: {
        kind: 'probe',
        id: 'l10-i4',
        conceptTag: 'set2set',
        goal: t('探測氧原子和至少兩個其他原子', 'Probe the oxygen and at least two other atoms'),
        minProbes: 3,
        targetNodeIds: ['O'],
        initialAnnotation: t('點原子：想像 Set2Set 的查詢正在掃描這顆分子，誰會被優先看見？', 'Tap atoms: imagine Set2Set’s query scanning this molecule — who gets seen first?'),
        nodeNotes: {
          O: t('氧 h = 3，是這顆分子的「官能基」，毒性、溶解度常由它決定。注意力很容易學會先盯住它。', 'Oxygen, h = 3, is the functional group — toxicity and solubility often hinge on it. Attention easily learns to fixate on it first.'),
          C1: t('碳骨架 h = 2：提供結構背景。Set2Set 第二步的查詢可能轉向骨架，補上第一步沒讀到的資訊。', 'Carbon skeleton, h = 2: structural context. Set2Set’s second query can turn to the skeleton, filling in what step one missed.'),
          C2: t('另一個碳 h = 2，連著氧。它的表示已經混入了氧的訊息，讀它等於間接讀到氧。', 'The other carbon, h = 2, bonded to oxygen. Its representation already absorbed oxygen’s message — reading it partly reads oxygen too.'),
          H1: t('氫 h = 1：通常貢獻很小。注意力可以給它接近零的權重，mean 卻被迫把它算進去。', 'Hydrogen, h = 1: usually a minor contributor. Attention can weight it near zero; mean is forced to count it.'),
          H2: t('另一個氫 h = 1。兩個氫在 mean 裡佔了 2/5 的權重，在 Set2Set 裡可以幾乎不佔。', 'Another hydrogen, h = 1. Two hydrogens take 2/5 of the weight under mean; under Set2Set, almost none.'),
          G: t('h_G 是多步讀取的累積結果：每一步讀一個加權摘要，查詢再依此更新。', 'h_G accumulates over reading steps: each step reads a weighted summary, then the query updates from it.'),
        },
        discovery: t(
          'Set2Set 把 readout 從固定公式升級成可學習的「閱讀過程」：看哪裡、看幾步都由資料決定。代價是更慢、更難解釋，但它證明 readout 本身值得設計。',
          'Set2Set upgrades readout from a fixed formula to a learnable reading process: where to look and for how many steps is decided by data. The price is speed and interpretability — but it proves readout itself is worth designing.',
        ),
      },
    },
    {
      id: 'l10-s5',
      category: 'mechanism',
      shortLabel: t('DiffPool 粗化', 'DiffPool coarsening'),
      title: t('拖動時間軸：DiffPool 把圖一層層縮小', 'Scrub the timeline: DiffPool shrinks the graph layer by layer'),
      body: [
        t(
          'Readout 只在最後壓一次。DiffPool（2018）借 CNN pooling 的想法：在中間就把節點軟分群成超節點，讓模型先學局部結構、再學全域。拖動看粗化過程。',
          'Readout compresses only at the end. DiffPool (2018) borrows CNN pooling: soft-cluster nodes into supernodes midway, so the model learns local structure first, global later. Scrub the coarsening.',
        ),
      ],
      scene: {
        nodes: diffNodes,
        edges: diffEdges,
        notation: 'S = softmax(GNN(A, X))',
        caption: t('DiffPool：可微分的軟分群 pooling', 'DiffPool: differentiable soft-clustering pooling'),
      },
      interaction: {
        kind: 'timeline-scrub',
        id: 'l10-i5',
        conceptTag: 'diffpool',
        goal: t('拖到最後：整張圖縮成一個向量', 'Scrub to the end: the whole graph becomes one vector'),
        frames: [
          {
            label: t('(a) 原圖', '(a) Original graph'),
            annotation: t('8 個節點，三種顏色暗示三個社群。DiffPool 的任務：自己學出這種分群，而不是人工指定。', '8 nodes; three colors hint at three communities. DiffPool’s job: learn this clustering itself, not be told it.'),
            scene: { panelLabel: '(a)', panelTitle: t('輸入圖', 'Input graph'), notation: 'n = 8 nodes' },
          },
          {
            label: t('(b) 軟指派', '(b) Soft assignment'),
            annotation: t('一個 GNN 輸出指派矩陣 S：每個節點屬於各群的機率。顏色就是它最可能屬於的群，全程可微分，梯度流得過去。', 'A GNN outputs the assignment matrix S: each node’s probability of belonging to each cluster. Color shows its most likely cluster — fully differentiable, gradients flow through.'),
            scene: {
              panelLabel: '(b)', panelTitle: t('學習分群 S', 'Learn assignment S'),
              highlightNodeIds: ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8'],
              notation: 'S ∈ R^(8×3), rows sum to 1',
            },
          },
          {
            label: t('(c) 超節點', '(c) Supernodes'),
            annotation: t('用 S 把節點合併成 3 個超節點，邊權重 w 由原圖的跨群邊算出。得到一張更小的「粗化圖」，可以再疊 GNN 層。', 'S merges nodes into 3 supernodes; edge weights w come from cross-cluster edges. The result is a smaller coarsened graph ready for more GNN layers.'),
            scene: {
              panelLabel: '(c)', panelTitle: t('粗化圖', 'Coarsened graph'),
              nodes: superNodes, edges: superEdges,
              notation: "X' = SᵀX,  A' = SᵀAS",
            },
          },
          {
            label: t('(d) 圖向量', '(d) Graph vector'),
            annotation: t('再 pooling 一次（或 readout），整張圖縮成一個 h_G。階層式：局部社群先成形，全域摘要後完成。', 'Pool once more (or read out) and the whole graph becomes one h_G. Hierarchical: local communities form first, the global summary last.'),
            scene: {
              panelLabel: '(d)', panelTitle: t('圖表示', 'Graph representation'),
              nodes: [{ id: 'G', x: 320, y: 200, label: 'h_G', sublabel: 'graph vector', tone: 'accent', radius: 44 }],
              edges: [],
              notation: '8 → 3 → 1',
            },
          },
        ],
        discovery: t(
          'DiffPool 把 CNN 的階層式抽象搬進圖：pooling 不再只是最後的壓縮，而是架構的一部分。代價是指派矩陣稠密，大圖上記憶體吃緊，這催生了更輕量的 pooling。',
          'DiffPool brings CNN-style hierarchical abstraction to graphs: pooling becomes part of the architecture, not just a final squeeze. The cost is a dense assignment matrix that strains memory on large graphs — motivating lighter pooling.',
        ),
      },
    },
    {
      id: 'l10-s6',
      category: 'explore',
      shortLabel: t('Pooling 比例', 'Pooling ratio'),
      title: t('拉動保留比例：壓多狠才不傷結構？', 'Drag the keep ratio: how hard can you compress?'),
      body: [
        t(
          'TopK pooling（2018）走輕量路線：給每個節點打分，只保留分數最高的 k 個。拉動保留比例，看圖被削掉多少。',
          'TopK pooling (2018) goes lightweight: score every node, keep only the top k. Drag the keep ratio and watch the graph get pared down.',
        ),
      ],
      scene: {
        nodes: poolNodes(8),
        edges: diffEdges,
        notation: 'keep top-k by score',
        caption: t('TopK pooling：依分數保留節點，其餘丟棄', 'TopK pooling: keep nodes by score, drop the rest'),
      },
      interaction: {
        kind: 'slider-experiment',
        id: 'l10-i6',
        conceptTag: 'topk-pooling',
        goal: t('把保留比例拉到最低，看圖剩下什麼', 'Drag the keep ratio to its lowest and see what remains'),
        paramLabel: t('保留比例', 'Keep ratio'),
        min: 25,
        max: 100,
        step: 25,
        initial: 100,
        valueSuffix: '%',
        goalAt: 25,
        goalDirection: 'at-most',
        meter: {
          label: t('保留節點數（/8）', 'Nodes kept (/8)'),
          values: { 25: 25, 50: 50, 75: 75, 100: 100 },
        },
        frames: {
          100: { annotation: poolNotes[100], scene: { nodes: poolNodes(8), notation: 'keep 8 / 8' } },
          75: { annotation: poolNotes[75], scene: { nodes: poolNodes(6), notation: 'keep 6 / 8' } },
          50: { annotation: poolNotes[50], scene: { nodes: poolNodes(4), notation: 'keep 4 / 8' } },
          25: { annotation: poolNotes[25], scene: { nodes: poolNodes(2), notation: 'keep 2 / 8' } },
        },
        discovery: t(
          'Pooling 比例是壓縮與資訊的拉鋸：壓太狠，被丟掉的節點連同它們的邊一起消失，後面的層無從補救。實務上常保留約一半，再靠多層階層慢慢縮。',
          'The pooling ratio trades compression against information: squeeze too hard and dropped nodes take their edges with them — later layers cannot recover them. In practice, keeping roughly half and shrinking gradually across layers is common.',
        ),
      },
    },
    {
      id: 'l10-s7',
      category: 'mechanism',
      shortLabel: t('分數從哪來', 'Where scores come from'),
      title: t('切換：TopK 的分數如何決定去留', 'Flip: how TopK scores decide who stays'),
      body: [
        t(
          'TopK 的分數不是人工給的：一個可學習的投影向量 p 對每個節點打分，s_v = h_v · p。切換看打分與篩選兩步。',
          'TopK scores are not hand-set: a learnable projection vector p scores each node, s_v = h_v · p. Flip between scoring and selecting.',
        ),
      ],
      scene: {
        nodes: diffNodes.map((n, i) => ({
          ...n,
          sublabel: `s = ${[0.9, 0.7, 0.4, 0.95, 0.6, 0.3, 0.8, 0.2][i]}`,
        })),
        edges: diffEdges,
        notation: 's_v = h_v · p / ‖p‖',
        caption: t('TopK pooling：可學習投影打分，保留最高分節點', 'TopK pooling: learnable projection scores, keep the highest'),
      },
      interaction: {
        kind: 'toggle-compare',
        id: 'l10-i7',
        conceptTag: 'topk-scoring',
        goal: t('打分與篩選都看過', 'See both scoring and selecting'),
        modes: [
          {
            id: 'score',
            label: t('(a) 打分', '(a) Score'),
            frame: {
              annotation: t('每個節點得到分數 s。分數高代表它在 p 方向上的表示突出，模型自己學會「什麼樣的節點重要」。', 'Each node gets a score s. High means its representation stands out along p — the model itself learns what makes a node important.'),
              scene: { panelLabel: '(a)', panelTitle: t('投影打分', 'Projection scoring'), notation: 's = [0.9, 0.7, 0.4, 0.95, 0.6, 0.3, 0.8, 0.2]' },
            },
          },
          {
            id: 'select',
            label: t('(b) 保留 top-4', '(b) Keep top-4'),
            frame: {
              annotation: t('保留 s 最高的 4 個（0.95、0.9、0.8、0.7），其餘連邊一起移除。和 DiffPool 不同：節點是被選或被丟，沒有軟合併。', 'Keep the 4 highest scores (0.95, 0.9, 0.8, 0.7); the rest are removed with their edges. Unlike DiffPool, nodes are kept or dropped — no soft merging.'),
              scene: {
                panelLabel: '(b)', panelTitle: t('篩選後', 'After selection'),
                nodes: diffNodes.map((n, i) =>
                  [0, 1, 3, 6].includes(i)
                    ? { ...n, sublabel: `s = ${[0.9, 0.7, 0.4, 0.95, 0.6, 0.3, 0.8, 0.2][i]}` }
                    : { ...n, fill: '#eeeeee', tone: 'muted' as const, sublabel: 'dropped', radius: 20 },
                ),
                notation: 'keep {v₁, v₂, v₄, v₇}',
              },
            },
          },
        ],
        discovery: t(
          '兩條 pooling 路線成形：DiffPool 軟合併、保留社群結構但昂貴；TopK 硬篩選、便宜但直接丟資訊。選哪條，取決於圖的大小與任務對結構的敏感度。',
          'Two pooling routes take shape: DiffPool soft-merges and preserves community structure but costs more; TopK hard-selects, cheap but discards information outright. The choice depends on graph size and how structure-sensitive the task is.',
        ),
      },
    },
    {
      id: 'l10-s8',
      category: 'case',
      shortLabel: t('改一條鍵', 'Change one bond'),
      title: t('連上新鍵：分子變了，h_G 跟著變', 'Add a bond: the molecule changes, h_G follows'),
      body: [
        t(
          '把 C₁ 和 O 連起來形成環（虛線是候選鍵）。觀察氧的兩跳鄰域如何改寫，readout 讀到的集合也隨之不同。',
          'Connect C₁ and O to close a ring (dashed = candidate bond). Watch oxygen’s two-hop neighborhood rewrite itself — the set readout sees changes with it.',
        ),
      ],
      scene: molScene({
        nodes: withGraphNode('READOUT({h_v})'),
        edges: [...molEdges, { from: 'C1', to: 'O', dashed: true, tone: 'accent', label: 'new bond?' }],
        highlightNodeIds: ['C1', 'O'],
        caption: t('虛線：候選新鍵 C₁–O，連上後成環', 'Dashed: candidate bond C₁–O; adding it closes a ring'),
      }),
      interaction: {
        kind: 'edge-editing',
        id: 'l10-i8',
        conceptTag: 'structure-sensitivity',
        goal: t('點 C₁ 再點 O，連上新鍵成環', 'Tap C₁, then O, to close the ring'),
        focusNodeId: 'O',
        highlightHops: 2,
        goalCondition: { type: 'edge-present', pair: ['C1', 'O'] },
        initialAnnotation: t(
          '亮起來的是氧兩跳內的鄰域。連上 C₁–O 之後，誰會新進入這個範圍？',
          'The lit region is oxygen’s two-hop neighborhood. Once C₁–O exists, who newly enters it?',
        ),
        changedAnnotation: t(
          '成環了：H₁ 現在離氧兩跳，氧的表示混入了新的結構訊息。原子沒變、特徵沒變，但 h_G 已經是另一個分子的表示。',
          'Ring closed: H₁ is now two hops from oxygen, and oxygen’s representation absorbs new structural signal. Same atoms, same features — but h_G now represents a different molecule.',
        ),
        discovery: t(
          '這正是圖層級任務的核心敏感度：readout 必須對結構變化有反應。環與鏈的性質天差地遠，模型要能從 h_G 分出來，能分到什麼程度？下一課給出理論答案。',
          'This is the core sensitivity graph-level tasks demand: readout must react to structural change. Rings and chains behave very differently, and the model must separate them from h_G — but how well can it, in principle? Next lesson gives the theoretical answer.',
        ),
      },
    },
    {
      id: 'l10-s9',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：從節點到整張圖', 'Recap: from nodes to whole graphs'),
      body: [
        t('點下面的句子回顧這一課的零件。', 'Tap the lines to recap this lesson’s parts.'),
      ],
      notes: [
        {
          text: t('圖層級任務需要 readout：把 {h_v} 壓成 h_G，分子性質預測是代表應用。', 'Graph-level tasks need a readout: compress {h_v} into h_G; molecular property prediction is the flagship use.'),
          nodeIds: ['C1', 'C2', 'O', 'H1', 'H2'],
        },
        {
          text: t('mean 丟掉圖大小、sum 保留、max 只看最突出者；Set2Set 讓讀取本身可學習。', 'Mean discards graph size, sum keeps it, max sees only the standout; Set2Set makes the reading itself learnable.'),
          nodeIds: ['O'],
        },
        {
          text: t('DiffPool 軟分群階層粗化，TopK 依分數硬篩選，pooling 成為架構的一部分。', 'DiffPool soft-clusters hierarchically, TopK hard-selects by score — pooling becomes part of the architecture.'),
          nodeIds: ['C1', 'C2'],
          edgeKeys: ['C1->C2'],
        },
      ],
      callout: {
        title: t('能做的任務變多了，但上限在哪？', 'The task list grew — but where is the ceiling?'),
        body: t(
          '節點、邊、整張圖都能預測了。但有個更根本的問題浮上來：訊息傳遞這套框架，最強能分辨什麼樣的圖？哪些不同的圖，在它眼中永遠一模一樣？下一課，Xu 等人（2019）用 Weisfeiler–Lehman 測試給出精確答案，並造出達到上限的 GIN。',
          'Nodes, edges, and whole graphs are all predictable now. But a deeper question surfaces: what is the strongest distinction message passing can ever make? Which different graphs look forever identical to it? Next lesson, Xu et al. (2019) answer precisely with the Weisfeiler–Lehman test — and build GIN to reach that ceiling.',
        ),
      },
      scene: molScene({
        nodes: withGraphNode('h_G'),
        highlightNodeIds: ['G'],
        messages: [
          { from: 'C1', to: 'C2' }, { from: 'C2', to: 'O' },
        ],
        caption: t('Readout 與 pooling：整張圖壓成一個向量', 'Readout and pooling: a whole graph in one vector'),
      }),
    },
  ],
};
