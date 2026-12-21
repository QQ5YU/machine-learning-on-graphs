import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 16 — scale and labels run out at the same time. Cluster-GCN
 * (2019) and GraphSAINT (2020) make training fit by sampling subgraphs;
 * GraphCL (2020) and GraphMAE (2022) learn from unlabeled graphs by
 * contrast and masking, so pretraining can precede fine-tuning.
 */

const pos: Record<string, [number, number]> = {
  A: [110, 90], B: [230, 75], C: [350, 90], D: [480, 80],
  E: [95, 205], F: [225, 200], G: [355, 205], H: [500, 200],
  I: [120, 320], J: [250, 325], K: [380, 320], L: [515, 315],
};
const ids = Object.keys(pos);
const baseEdges = [
  { from: 'A', to: 'B' }, { from: 'B', to: 'C' }, { from: 'C', to: 'D' },
  { from: 'A', to: 'E' }, { from: 'B', to: 'F' }, { from: 'C', to: 'G' }, { from: 'D', to: 'H' },
  { from: 'E', to: 'F' }, { from: 'F', to: 'G' }, { from: 'G', to: 'H' },
  { from: 'E', to: 'I' }, { from: 'F', to: 'J' }, { from: 'G', to: 'K' }, { from: 'H', to: 'L' },
  { from: 'I', to: 'J' }, { from: 'J', to: 'K' }, { from: 'K', to: 'L' },
  { from: 'B', to: 'E' }, { from: 'F', to: 'C' }, { from: 'G', to: 'J' }, { from: 'H', to: 'K' },
];
const palette = ['#7aa7d9', '#e0a458', '#8fbf8f', '#c98bb9', '#d98a7a', '#8ab8c9'];
const nodes = (over: Partial<Record<string, Partial<SceneNode>>> = {}): SceneNode[] =>
  ids.map((id) => ({ id, x: pos[id][0], y: pos[id][1], label: id, ...over[id] }));
const scene = (over: Partial<Scene> = {}): Scene => ({ nodes: nodes(), edges: baseEdges, ...over });

/* Cluster assignments for k = 1..6: contiguous blocks, so cut edges
 * are exactly the edges crossing block boundaries. */
const clusterOf = (k: number): Record<string, number> => {
  const per = Math.ceil(ids.length / k);
  return Object.fromEntries(ids.map((id, i) => [id, Math.min(k - 1, Math.floor(i / per))]));
};
const clustered = (k: number): Partial<Scene> => {
  const c = clusterOf(k);
  return {
    nodes: nodes(Object.fromEntries(ids.map((id) => [id, { fill: palette[c[id]], sublabel: `cluster ${c[id] + 1}` }]))),
    edges: baseEdges.map((e) => (c[e.from] === c[e.to] ? e : { ...e, dashed: true, tone: 'warn' as const })),
    notation: `k = ${k} clusters · batch ≈ ${Math.round(1200 / k)}k nodes`,
  };
};
const cutCount = (k: number) => {
  const c = clusterOf(k);
  return baseEdges.filter((e) => c[e.from] !== c[e.to]).length;
};
const clusterNotes: Record<number, ReturnType<typeof t>> = {
  1: t('k = 1：整張圖就是一個 batch。資訊完整，但記憶體隨全圖大小線性成長，十億節點放不進一張 GPU。', 'k = 1: the whole graph is one batch. Complete information, but memory grows with the full graph — a billion nodes do not fit on one GPU.'),
  2: t('k = 2：切成兩半，每個 batch 只載入一半節點。虛線是被切斷的邊，這一輪傳不了訊息。', 'k = 2: two halves; each batch loads half the nodes. Dashed edges are cut — no messages cross them this round.'),
  3: t('k = 3：batch 更小、訓練更像一般 SGD 的 minibatch。代價是更多邊被切斷，鄰居看不全。', 'k = 3: smaller batches, training looks more like ordinary SGD minibatches. The price: more cut edges, incomplete neighborhoods.'),
  4: t('k = 4：Cluster-GCN 的典型工作點附近，記憶體可控，切邊還不算太多。', 'k = 4: near Cluster-GCN’s typical working point — memory under control, cut edges still modest.'),
  5: t('k = 5：batch 很小了。注意虛線越來越多：模型越來越常在「缺鄰居」的子圖上學習。', 'k = 5: batches are small now. Notice the growing dashed edges: the model increasingly learns on subgraphs missing neighbors.'),
  6: t('k = 6：記憶體最小，但近半邊被切斷。Cluster-GCN 的補救：每個 epoch 重新分群、隨機合併多個 cluster 當一個 batch，讓切邊不總是同一批。', 'k = 6: minimal memory, but nearly half the edges are cut. Cluster-GCN’s remedy: re-partition each epoch and merge several clusters per batch, so the cut edges keep changing.'),
};

const sampled = (keep: string[], note: string): Partial<Scene> => ({
  nodes: nodes(Object.fromEntries(ids.map((id) => [id, keep.includes(id)
    ? { tone: 'accent' as const, sublabel: note }
    : { tone: 'muted' as const, sublabel: 'not sampled' }]))),
  edges: baseEdges.map((e) => (keep.includes(e.from) && keep.includes(e.to) ? e : { ...e, dashed: true, tone: 'muted' as const })),
  highlightNodeIds: keep,
});

const maskAt = (ratio: number): Partial<Scene> => {
  const nMask = Math.round((ids.length * ratio) / 100);
  const masked = ids.filter((_, i) => i % Math.max(1, Math.floor(ids.length / Math.max(1, nMask))) === 0).slice(0, nMask);
  return {
    nodes: nodes(Object.fromEntries(ids.map((id) => [id, masked.includes(id)
      ? { tone: 'warn' as const, sublabel: '[MASK]' }
      : { sublabel: `x_${id}` }]))),
    highlightNodeIds: masked,
    notation: `mask ratio = ${ratio}% · reconstruct x_v from neighbors`,
  };
};
const maskNotes: Record<number, ReturnType<typeof t>> = {
  0: t('遮罩 0%：什麼都沒遮，模型直接抄輸入就能過關，學不到東西。', '0% masked: nothing hidden; the model can copy its input and learn nothing.'),
  25: t('遮罩 25%：被遮的節點要靠鄰居的特徵猜回自己的 x_v，這就是自監督訊號，不需要任何標籤。', '25% masked: masked nodes must guess their own x_v from neighbors — that is the self-supervised signal, no labels needed.'),
  50: t('遮罩 50%：GraphMAE 發現圖特徵冗餘很高，遮一半仍然猜得回來，而且學到的表示更好。', '50% masked: GraphMAE found graph features highly redundant — half can be hidden, still reconstructed, and representations improve.'),
  75: t('遮罩 75%：只剩四分之一特徵可見。任務很難，但正因如此，編碼器被迫真正理解鄰居結構，而不是背答案。', '75% masked: only a quarter of features remain visible. Hard — and exactly why the encoder must truly understand neighborhood structure instead of memorizing.'),
};

export const lesson16: Lesson = {
  id: 'lesson-16',
  steps: [
    {
      id: 'l16-s1', category: 'problem',
      shortLabel: t('圖太大', 'The graph is too big'),
      title: t('切換：全圖訓練 vs 切成 cluster', 'Flip: full-graph training vs cluster partition'),
      body: [t('上一課的病灶是架構；這一課換成規模與標籤。全圖訓練要把所有節點與邊放進記憶體，切換看看 Cluster-GCN（2019）怎麼切。', 'Last lesson’s pathologies were architectural; this one is about scale and labels. Full-graph training loads every node and edge into memory — flip to see how Cluster-GCN (2019) cuts it.')],
      scene: scene({ caption: t('一張圖，兩種訓練方式：整張載入，或分群輪流載入', 'One graph, two training regimes: load it whole, or load cluster by cluster') }),
      interaction: {
        kind: 'toggle-compare', id: 'l16-i1', conceptTag: 'cluster-gcn',
        goal: t('兩種訓練方式都看過', 'See both training regimes'),
        modes: [
          { id: 'full', label: t('(a) 全圖訓練', '(a) Full graph'), frame: {
            annotation: t('全圖一次載入：每條邊都在、鄰居完整。但節點數上億時，啟動值與鄰接矩陣直接塞爆 GPU 記憶體。', 'Whole graph at once: every edge present, neighborhoods complete. But at hundreds of millions of nodes, activations and adjacency overflow GPU memory.'),
            scene: { panelLabel: '(a)', notation: 'batch = V (all nodes)', highlightNodeIds: ids },
          } },
          { id: 'cluster', label: t('(b) Cluster 分群', '(b) Cluster partition'), frame: {
            annotation: t('先用圖分割把節點切成密度高的 cluster，每輪只載入一（或幾）個 cluster 當 minibatch。虛線是被切斷的跨群邊。', 'Partition nodes into dense clusters first; each step loads one (or a few) clusters as a minibatch. Dashed lines are cut cross-cluster edges.'),
            scene: { panelLabel: '(b)', ...clustered(4) },
          } },
        ],
        discovery: t('轉念：訓練不必一次看完整張圖。把圖切成子圖輪流餵，GNN 就能像一般深度學習一樣用 minibatch SGD，代價是切邊暫時消失。', 'The reframe: training need not see the whole graph at once. Feed subgraphs in rotation and GNNs train with minibatch SGD like everything else — at the price of temporarily vanished cut edges.'),
      },
    },
    {
      id: 'l16-s2', category: 'explore',
      shortLabel: t('切多細？', 'How fine to cut?'),
      title: t('拉動 cluster 數：記憶體與切邊的拉鋸', 'Drag the cluster count: memory vs cut edges'),
      body: [t('切越細，batch 越小、記憶體越省，但被切斷的邊越多。拉到最細，感受這個取捨的極端。', 'Finer cuts mean smaller batches and less memory, but more severed edges. Drag to the extreme and feel the trade-off.')],
      scene: scene({ ...clustered(1), caption: t('顏色 = cluster；虛線 = 被切斷、這一輪傳不了訊息的邊', 'Color = cluster; dashed = cut edges that carry no messages this round') }),
      interaction: {
        kind: 'slider-experiment', id: 'l16-i2', conceptTag: 'partition-tradeoff',
        goal: t('把 cluster 數拉到最細，看切邊佔多少', 'Drag clusters to the finest cut and watch the cut edges'),
        paramLabel: t('cluster 數 k', 'Clusters k'), min: 1, max: 6, step: 1, initial: 1,
        valuePrefix: 'k = ', goalAt: 6,
        meter: { label: t('每 batch 記憶體（相對）', 'Memory per batch (relative)'),
          values: Object.fromEntries([1, 2, 3, 4, 5, 6].map((k) => [k, Math.round(100 / k)])) },
        frames: Object.fromEntries([1, 2, 3, 4, 5, 6].map((k) => [k, {
          annotation: clusterNotes[k],
          scene: clustered(k),
          metrics: [{ label: t('被切斷的邊', 'Cut edges'), value: `${cutCount(k)} / ${baseEdges.length}`, tone: k >= 5 ? 'warn' as const : 'default' as const }],
        }])),
        discovery: t('規模問題的解法永遠是取捨：用「暫時看不全鄰居」換「放得進記憶體」。隨機重分群讓每個 epoch 切的邊不同，偏差被平均掉。', 'Scale solutions are always trade-offs: temporarily incomplete neighborhoods in exchange for fitting in memory. Random re-partitioning changes the cut each epoch, averaging the bias away.'),
      },
    },
    {
      id: 'l16-s3', category: 'mechanism',
      shortLabel: t('GraphSAINT 採樣', 'GraphSAINT sampling'),
      title: t('切換採樣方式：子圖怎麼抽？', 'Flip the sampler: how is the subgraph drawn?'),
      body: [t('GraphSAINT（2020）不切群，而是每輪隨機抽一張子圖。切換三種抽法，看亮起來的子圖長什麼樣。', 'GraphSAINT (2020) does not partition; it samples a fresh subgraph each step. Flip through three samplers and watch the lit subgraph change shape.')],
      scene: scene({ caption: t('亮起來的節點 = 這一輪抽中的子圖；虛線 = 子圖外的邊', 'Lit nodes = this step’s sampled subgraph; dashed = edges outside it') }),
      interaction: {
        kind: 'toggle-compare', id: 'l16-i3', conceptTag: 'graphsaint-samplers',
        goal: t('三種採樣都看過', 'See all three samplers'),
        modes: [
          { id: 'node', label: t('(a) 抽節點', '(a) Node sampler'), frame: {
            annotation: t('隨機抽一批節點，取它們之間的邊。簡單，但抽中的節點可能彼此不相連，子圖碎成孤島。', 'Sample nodes uniformly and keep edges among them. Simple, but sampled nodes may be disconnected — the subgraph shatters into islands.'),
            scene: { panelLabel: '(a)', ...sampled(['A', 'C', 'F', 'H', 'J', 'L'], 'sampled'), notation: 'node sampler' },
          } },
          { id: 'edge', label: t('(b) 抽邊', '(b) Edge sampler'), frame: {
            annotation: t('隨機抽邊，端點一起進子圖。保證每條抽中的邊都完整，子圖連通性好得多。', 'Sample edges; their endpoints come along. Every sampled edge is intact, so connectivity is far better.'),
            scene: { panelLabel: '(b)', ...sampled(['B', 'C', 'F', 'G', 'J', 'K'], 'sampled'), notation: 'edge sampler' },
          } },
          { id: 'walk', label: t('(c) 隨機遊走', '(c) Random walk'), frame: {
            annotation: t('從種子節點出發隨機遊走，沿途節點進子圖。子圖天然連通、保留局部結構，像在圖上隨機逛一圈取景。', 'Random walks from seed nodes; visited nodes form the subgraph. Naturally connected, preserving local structure — like framing a random stroll through the graph.'),
            scene: { panelLabel: '(c)', ...sampled(['E', 'F', 'G', 'J', 'K', 'I'], 'visited'), notation: 'random-walk sampler' },
          } },
        ],
        discovery: t('三種抽法都在回答同一件事：子圖要多像原圖？抽得越有結構，梯度越接近全圖訓練，但還差一步校正。', 'All three answer one thing: how much should the subgraph resemble the full graph? More structure, closer gradients — but one correction is still missing.'),
      },
    },
    {
      id: 'l16-s4', category: 'mechanism',
      shortLabel: t('採樣偏差校正', 'Correcting sampler bias'),
      title: t('探測：誰被抽中的機率比較高？', 'Probe: who gets sampled more often?'),
      body: [t('抽邊或遊走時，度數高的節點更容易被抽中，梯度會偏向它們。點幾個節點，比較被抽中的機率。', 'Edge and walk sampling favor high-degree nodes, biasing gradients toward them. Tap a few nodes and compare sampling probabilities.')],
      scene: scene({ caption: t('節點大小不一是錯覺，度數才是採樣機率的來源', 'Degree, not size, drives sampling probability') }),
      interaction: {
        kind: 'probe', id: 'l16-i4', conceptTag: 'sampler-normalization',
        goal: t('探測一個 hub 和一個邊緣節點', 'Probe a hub and a peripheral node'),
        minProbes: 2, targetNodeIds: ['F', 'A'],
        initialAnnotation: t('點節點：看它的度數，以及採樣時被抽中的相對機率。', 'Tap a node: see its degree and relative sampling probability.'),
        nodeNotes: {
          A: t('A 度數 3（B、E 加上 B–E 三角）。邊緣節點被抽中機會少，梯度貢獻被低估。', 'A has degree 3. Peripheral nodes are sampled rarely, so their gradient contribution is underestimated.'),
          F: t('F 度數 5，是 hub：抽邊、遊走都更容易碰到它。若不校正，模型會過度迎合 hub 鄰居。', 'F has degree 5 — a hub. Edge and walk samplers hit it far more often; uncorrected, the model over-fits hub neighborhoods.'),
          G: t('G 度數 5，同樣是 hub。GraphSAINT 用採樣機率的倒數加權，把偏差除掉。', 'G also has degree 5. GraphSAINT weights by inverse sampling probability to divide the bias out.'),
          L: t('L 度數 2，角落節點。校正後它少數被抽中的那幾次，權重會被放大補回來。', 'L has degree 2, a corner node. After correction, its rare appearances get up-weighted to compensate.'),
        },
        discovery: t('GraphSAINT 的關鍵不是抽法，而是 normalization：用採樣機率校正聚合與損失，讓子圖梯度在期望上等於全圖梯度。抽樣從「近似湊合」變成「無偏估計」。', 'GraphSAINT’s key is not the sampler but normalization: correcting aggregation and loss by sampling probabilities so subgraph gradients match full-graph gradients in expectation. Sampling becomes an unbiased estimator, not a hack.'),
      },
    },
    {
      id: 'l16-s5', category: 'mechanism',
      shortLabel: t('沒有標籤怎麼辦', 'When labels run out'),
      title: t('切換增強：GraphCL 的兩個視角', 'Flip augmentations: GraphCL’s two views'),
      body: [t('規模解決了，標籤卻很貴。GraphCL（2020）把同一張圖用兩種方式擾動，要求模型認出「這是同一張圖」。切換擾動方式。', 'Scale is handled, but labels are expensive. GraphCL (2020) perturbs one graph two ways and asks the model to recognize “same graph”. Flip the perturbations.')],
      scene: scene({ caption: t('同一張圖的擾動視角：增強後仍應被認成同一張圖', 'Perturbed views of one graph: still recognizable as the same graph') }),
      interaction: {
        kind: 'toggle-compare', id: 'l16-i5', conceptTag: 'graphcl-augmentations',
        goal: t('四種增強都看過', 'See all four augmentations'),
        modes: [
          { id: 'edge-drop', label: t('(a) 丟邊', '(a) Edge drop'), frame: {
            annotation: t('隨機丟掉一部分邊（虛線）。結構被擾動，但圖的身份不變，模型要學對邊的缺失不敏感。', 'Randomly drop some edges (dashed). Structure is perturbed, identity is not — the model learns insensitivity to missing edges.'),
            scene: { panelLabel: '(a)', notation: 'view = edge dropping',
              edges: baseEdges.map((e, i) => (i % 3 === 0 ? { ...e, dashed: true, tone: 'warn' as const } : e)) },
          } },
          { id: 'node-drop', label: t('(b) 丟節點', '(b) Node drop'), frame: {
            annotation: t('隨機丟掉節點（變灰）。剩下的子圖仍要能代表整張圖，像遮住照片一角還認得出場景。', 'Randomly drop nodes (greyed). The remainder must still represent the whole — like recognizing a scene with one corner covered.'),
            scene: { panelLabel: '(b)', notation: 'view = node dropping',
              nodes: nodes({ C: { tone: 'muted', sublabel: 'dropped' }, H: { tone: 'muted', sublabel: 'dropped' }, J: { tone: 'muted', sublabel: 'dropped' } }) },
          } },
          { id: 'feat-mask', label: t('(c) 遮特徵', '(c) Feature mask'), frame: {
            annotation: t('隨機遮掉節點特徵的某些維度。模型不能只靠單一特徵維度認圖。', 'Randomly mask feature dimensions. The model cannot identify the graph from a single feature dimension.'),
            scene: { panelLabel: '(c)', notation: 'view = attribute masking',
              nodes: nodes(Object.fromEntries(ids.map((id, i) => [id, { sublabel: i % 2 ? '[x, 0, x]' : '[0, x, x]' }]))) },
          } },
          { id: 'subgraph', label: t('(d) 子圖', '(d) Subgraph'), frame: {
            annotation: t('隨機遊走取一塊子圖當視角。局部要能對應全域，這正是採樣訓練順手送的增強。', 'A random-walk subgraph as the view. Local must match global — an augmentation sampling training gives for free.'),
            scene: { panelLabel: '(d)', notation: 'view = subgraph sampling', ...sampled(['E', 'F', 'G', 'J', 'K', 'I'], 'view') },
          } },
        ],
        discovery: t('對比學習的訊號：同一張圖的兩個視角拉近、不同圖推遠。不需要標籤，圖自己當自己的老師，增強的選擇決定了模型學到什麼不變性。', 'The contrastive signal: pull two views of the same graph together, push different graphs apart. No labels; the graph teaches itself — and the augmentation choice decides which invariance is learned.'),
      },
    },
    {
      id: 'l16-s6', category: 'explore',
      shortLabel: t('GraphMAE 遮罩', 'GraphMAE masking'),
      title: t('拉動遮罩比例：遮掉特徵再猜回來', 'Drag the mask ratio: hide features, guess them back'),
      body: [t('GraphMAE（2022）換個自監督任務：遮掉節點特徵，讓模型從鄰居重建。把遮罩拉到 75%，看還剩什麼。', 'GraphMAE (2022) picks a different self-supervised task: mask node features and reconstruct them from neighbors. Drag masking to 75% and see what remains.')],
      scene: scene({ ...maskAt(0), caption: t('橘色 [MASK]：特徵被遮住的節點，要靠鄰居猜回 x_v', 'Orange [MASK]: nodes whose features are hidden, to be guessed from neighbors') }),
      interaction: {
        kind: 'slider-experiment', id: 'l16-i6', conceptTag: 'graphmae',
        goal: t('把遮罩比例拉到 75%', 'Drag the mask ratio to 75%'),
        paramLabel: t('遮罩比例', 'Mask ratio'), min: 0, max: 75, step: 25, initial: 0,
        valueSuffix: '%', goalAt: 75,
        meter: { label: t('可見特徵比例', 'Visible features'), values: { 0: 100, 25: 75, 50: 50, 75: 25 } },
        frames: Object.fromEntries([0, 25, 50, 75].map((r) => [r, {
          annotation: maskNotes[r], scene: maskAt(r),
        }])),
        discovery: t('遮得越兇、任務越難、表示越好，和影像 MAE 同一個發現。重建損失就是免費的監督訊號，整張無標籤圖都能拿來預訓練。', 'Heavier masking, harder task, better representations — the same discovery as image MAE. Reconstruction loss is free supervision; whole unlabeled graphs become pretraining data.'),
      },
    },
    {
      id: 'l16-s7', category: 'mechanism',
      shortLabel: t('預訓練→微調', 'Pretrain → fine-tune'),
      title: t('拖動時間軸：先自學，再上工', 'Scrub the timeline: self-study first, then the job'),
      body: [t('把前兩步合起來，就是語言模型那套流程搬到圖上。拖動看兩個階段怎麼銜接。', 'Combine the last two steps and the language-model recipe arrives on graphs. Scrub to see how the stages connect.')],
      scene: scene({ caption: t('兩階段：無標籤預訓練學表示，少量標籤微調做任務', 'Two stages: unlabeled pretraining learns representations; few labels fine-tune the task') }),
      interaction: {
        kind: 'timeline-scrub', id: 'l16-i7', conceptTag: 'pretrain-finetune',
        goal: t('拖到微調階段', 'Scrub to the fine-tuning stage'),
        frames: [
          { label: t('(a) 無標籤大圖', '(a) Unlabeled graph'),
            annotation: t('起點：一張很大的圖，幾乎沒有標籤。傳統監督學習在這裡無從下手。', 'Start: a huge graph with almost no labels. Supervised learning has nothing to hold on to.'),
            scene: { panelLabel: '(a)', notation: 'G = (V, E), labels ≈ ∅', nodes: nodes(Object.fromEntries(ids.map((id) => [id, { sublabel: `x_${id}` }]))) } },
          { label: t('(b) 自監督預訓練', '(b) Self-supervised pretraining'),
            annotation: t('用 GraphCL 對比或 GraphMAE 重建在整張圖上訓練編碼器，訊號來自圖本身，規模越大越好。', 'Train the encoder on the whole graph with GraphCL contrast or GraphMAE reconstruction — signal from the graph itself; bigger is better.'),
            scene: { panelLabel: '(b)', ...maskAt(50), notation: 'pretrain: reconstruct / contrast' } },
          { label: t('(c) 表示就緒', '(c) Representations ready'),
            annotation: t('編碼器學會了「什麼樣的鄰居結構長什麼樣」。每個節點現在有一個有意義的 h_v，還沒看過任何任務標籤。', 'The encoder has learned what neighborhood structures look like. Every node now has a meaningful h_v, without seeing any task label.'),
            scene: { panelLabel: '(c)', notation: 'h_v = Encoder(x_v, N(v))',
              nodes: nodes(Object.fromEntries(ids.map((id, i) => [id, { fill: palette[i % 3], sublabel: `h_${id}` }]))) } },
          { label: t('(d) 少量標籤微調', '(d) Fine-tune on few labels'),
            annotation: t('最後只用少量標籤（亮起來的節點）微調分類頭。預訓練把「理解圖」和「做任務」拆開了。', 'Finally fine-tune a classifier head on a handful of labels (lit nodes). Pretraining separates “understanding graphs” from “doing the task”.'),
            scene: { panelLabel: '(d)', notation: 'fine-tune: few labeled nodes', highlightNodeIds: ['B', 'G', 'J'],
              nodes: nodes({ B: { tone: 'success', sublabel: 'label: 1' }, G: { tone: 'success', sublabel: 'label: 0' }, J: { tone: 'success', sublabel: 'label: 1' } }) } },
        ],
        discovery: t('能不能像語言模型一樣先預訓練再遷移？這一課的答案是：可以，至少在同一張（或同類）圖上。跨圖遷移是後面章節的野心。', 'Can graphs pretrain and transfer like language models? This lesson’s answer: yes, at least within the same or similar graphs. Cross-graph transfer is a later chapter’s ambition.'),
      },
    },
    {
      id: 'l16-s8', category: 'explore',
      shortLabel: t('標籤越少越值', 'Fewer labels, more value'),
      title: t('拉動標籤量：預訓練的價值在哪', 'Drag the label budget: where pretraining pays'),
      body: [t('預訓練不是免費的。拉動可用標籤的比例，看它在什麼時候最值得。', 'Pretraining is not free. Drag the label budget and see when it pays off most.')],
      scene: scene({ caption: t('綠色 = 有標籤的節點；其餘靠預訓練表示撐住', 'Green = labeled nodes; the rest lean on pretrained representations') }),
      interaction: {
        kind: 'slider-experiment', id: 'l16-i8', conceptTag: 'label-efficiency',
        goal: t('把標籤量拉到最低，看預訓練撐住多少', 'Drag labels to the minimum and see what pretraining carries'),
        paramLabel: t('標籤比例', 'Label ratio'), min: 0, max: 100, step: 25, initial: 100,
        valueSuffix: '%', goalAt: 0, goalDirection: 'at-most',
        meter: { label: t('預訓練帶來的增益（示意）', 'Pretraining gain (illustrative)'),
          values: { 0: 90, 25: 65, 50: 40, 75: 20, 100: 5 } },
        frames: Object.fromEntries([0, 25, 50, 75, 100].map((r) => {
          const nLab = Math.round((ids.length * r) / 100);
          const labeled = ids.slice(0, nLab);
          const notes: Record<number, ReturnType<typeof t>> = {
            100: t('標籤 100%：監督訊號充足，從零訓練也學得好，預訓練增益很小。', '100% labels: supervision is plentiful; training from scratch does fine and pretraining adds little.'),
            75: t('標籤 75%：預訓練開始有幫助，但還不是決定性的。', '75% labels: pretraining starts to help, but is not yet decisive.'),
            50: t('標籤 50%：一半節點沒標籤。預訓練表示讓微調不用從零學結構。', '50% labels: half the nodes unlabeled. Pretrained representations spare fine-tuning from learning structure from zero.'),
            25: t('標籤 25%：從零訓練開始過擬合這少數標籤；預訓練的先驗撐住了泛化。', '25% labels: from-scratch training starts overfitting the few labels; the pretrained prior carries generalization.'),
            0: t('標籤趨近 0：只剩預訓練表示加極少標籤（或零樣本提示）。這正是預訓練最值錢的場景，也是真實大圖的常態。', 'Labels near 0: only pretrained representations plus a handful of labels (or zero-shot prompts). This is where pretraining is worth most — and it is the norm on real large graphs.'),
          };
          return [r, {
            annotation: notes[r],
            scene: {
              highlightNodeIds: labeled,
              notation: `labeled = ${r}%`,
              nodes: nodes(Object.fromEntries(ids.map((id) => [id, labeled.includes(id)
                ? { tone: 'success' as const, sublabel: 'label' }
                : { tone: 'muted' as const, sublabel: 'h_v (pretrained)' }]))),
            },
          }];
        })),
        discovery: t('標籤越稀缺，預訓練越值錢。真實世界的大圖恰好標籤最稀缺，這就是自監督在 2020 年後成為主線的原因。', 'The scarcer the labels, the more pretraining is worth. Real large graphs are exactly where labels are scarcest — why self-supervision became the mainline after 2020.'),
      },
    },
    {
      id: 'l16-s9', category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：放得下、學得動、不用標籤', 'Recap: fits, trains, needs no labels'),
      body: [t('點下面的句子回顧這一課的三個轉念。', 'Tap the lines to recap this lesson’s three reframes.')],
      notes: [
        { text: t('Cluster-GCN 切群、GraphSAINT 抽子圖加校正：訓練不必一次看完整張圖。', 'Cluster-GCN partitions; GraphSAINT samples with correction: training need not see the whole graph at once.'),
          nodeIds: ['A', 'B', 'E', 'F'], edgeKeys: ['A->B', 'E->F'] },
        { text: t('GraphCL 對比、GraphMAE 遮罩重建：圖自己當自己的老師。', 'GraphCL contrasts, GraphMAE masks and reconstructs: the graph teaches itself.'),
          nodeIds: ['F', 'G', 'J', 'K'] },
        { text: t('預訓練→微調把「理解圖」和「做任務」拆開，標籤稀缺時最值錢。', 'Pretrain → fine-tune separates understanding graphs from doing tasks, paying most when labels are scarce.'),
          nodeIds: ['B', 'G', 'J'] },
      ],
      callout: {
        title: t('留下的問題', 'The question left behind'),
        body: t('預訓練的想法出現了，但局部傳遞本身是不是該被換掉？再怎麼預訓練，訊息還是只能一跳一跳走、疊深就 over-smoothing。下一課把 Transformer 的全域 attention 搬進圖裡。', 'Pretraining is on the table — but should local message passing itself be replaced? However well pretrained, messages still crawl one hop at a time and depth still over-smooths. Next lesson brings the Transformer’s global attention into the graph.'),
      },
      scene: scene({ ...clustered(4), caption: t('分群訓練 + 自監督預訓練：規模與標籤的雙重解法', 'Partitioned training + self-supervised pretraining: answers to scale and labels') }),
    },
  ],
};
