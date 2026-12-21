import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 3 — message passing, operated by hand: scrub the rounds,
 * flip aggregators, toggle the self-loop, add a shortcut edge to
 * change the receptive field, and drag layer count into
 * over-smoothing (the approved prototype, now in the course).
 */

const baseNodes: SceneNode[] = [
  { id: 'A', x: 320, y: 205, label: 'A', sublabel: 'h = 1', tone: 'accent' },
  { id: 'B', x: 175, y: 115, label: 'B', sublabel: 'h = 2' },
  { id: 'C', x: 465, y: 115, label: 'C', sublabel: 'h = 4' },
  { id: 'D', x: 320, y: 335, label: 'D', sublabel: 'h = 9' },
  { id: 'E', x: 85, y: 275, label: 'E', tone: 'muted' },
  { id: 'F', x: 555, y: 275, label: 'F', tone: 'muted' },
  { id: 'G', x: 320, y: 55, label: 'G', tone: 'muted' },
  { id: 'H', x: 580, y: 95, label: 'H', tone: 'muted' },
];

const baseEdges = [
  { from: 'A', to: 'B' },
  { from: 'A', to: 'C' },
  { from: 'A', to: 'D' },
  { from: 'B', to: 'E' },
  { from: 'C', to: 'F' },
  { from: 'B', to: 'G' },
  { from: 'C', to: 'G' },
  { from: 'F', to: 'H' },
];

const scene = (over: Partial<Scene> = {}): Scene => ({
  nodes: baseNodes,
  edges: baseEdges,
  ...over,
});

const withA = (sublabel: string): SceneNode[] =>
  baseNodes.map((n) => (n.id === 'A' ? { ...n, sublabel } : n));

/* Over-smoothing diffusion: each layer mixes neighbor colors in,
 * exactly like the approved prototype. Frames + meter computed here. */
const startColor: Record<string, [number, number, number]> = {
  A: [66, 110, 180], B: [220, 120, 60], C: [90, 160, 110], D: [150, 150, 160],
  E: [220, 120, 60], F: [90, 160, 110], G: [66, 110, 180], H: [150, 150, 160],
};
const adjacency: Record<string, string[]> = {};
for (const n of baseNodes) adjacency[n.id] = [];
for (const e of baseEdges) {
  adjacency[e.from].push(e.to);
  adjacency[e.to].push(e.from);
}
function colorsAt(k: number): Record<string, [number, number, number]> {
  let cur: Record<string, [number, number, number]> = { ...startColor };
  for (let s = 0; s < k; s++) {
    const nxt: typeof cur = {};
    for (const n of baseNodes) {
      const nbs = adjacency[n.id];
      const mean = [0, 0, 0];
      for (const id of nbs)
        for (let i = 0; i < 3; i++) mean[i] += cur[id][i] / nbs.length;
      nxt[n.id] = cur[n.id].map(
        (v, i) => v * 0.45 + mean[i] * 0.55,
      ) as [number, number, number];
    }
    cur = nxt;
  }
  return cur;
}
function diffPct(k: number, base: number): number {
  const cols = colorsAt(k);
  let sum = 0;
  let cnt = 0;
  for (let i = 0; i < baseNodes.length; i++)
    for (let j = i + 1; j < baseNodes.length; j++) {
      const a = cols[baseNodes[i].id];
      const b = cols[baseNodes[j].id];
      sum += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      cnt++;
    }
  return Math.round(((sum / cnt) / base) * 100);
}
const diffBase = (() => {
  const cols = colorsAt(0);
  let sum = 0;
  let cnt = 0;
  for (let i = 0; i < baseNodes.length; i++)
    for (let j = i + 1; j < baseNodes.length; j++) {
      const a = cols[baseNodes[i].id];
      const b = cols[baseNodes[j].id];
      sum += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      cnt++;
    }
  return sum / cnt;
})();
const smoothNodes = (k: number): SceneNode[] => {
  const cols = colorsAt(k);
  return baseNodes.map((n) => ({
    ...n,
    sublabel: `h_${n.id}`,
    tone: 'default' as const,
    fill: `rgb(${cols[n.id].map((v) => Math.round(v)).join(',')})`,
  }));
};
const smoothNotes = [
  t('K = 0：還沒傳訊息，每個節點只有自己的特徵，顏色各不相同。', 'K = 0: no messages yet; each node has only its own features, all colors distinct.'),
  t('K = 1：每個節點看見一跳鄰居，顏色開始互相靠近。', 'K = 1: each node sees its 1-hop neighbors; colors start moving together.'),
  t('K = 2：資訊傳了兩跳，感受野變大，但節點也越來越難分辨。繼續拉。', 'K = 2: information traveled two hops; the receptive field grows, but nodes get harder to tell apart. Keep dragging.'),
  t('K = 3：大半張圖的顏色已經很接近了，每一層都在把鄰居平均進來。', 'K = 3: most of the graph is nearly one color — every layer averages neighbors in.'),
  t('節點幾乎變成同一個顏色了。這就是 over-smoothing。', 'The nodes are nearly one color. This is over-smoothing.'),
  t('再疊只會更一致。分類器面對一模一樣的表示，什麼都分不出來。', 'More layers only make it more uniform. Faced with identical representations, a classifier can distinguish nothing.'),
  t('K = 6：完全同色。這就是為什麼 GNN 通常只疊 2–3 層。', 'K = 6: completely uniform. This is why GNNs usually stack only 2–3 layers.'),
];

export const lesson03: Lesson = {
  id: 'lesson-03',
  steps: [
    {
      id: 'l3-s1',
      category: 'mechanism',
      shortLabel: t('分散式演算法', 'A distributed algorithm'),
      title: t('拖動時間軸：訊息傳遞的一輪', 'Scrub the timeline: one round of message passing'),
      body: [
        t(
          '把 GNN 想成分散式演算法：每個節點只和鄰居說話。拖動（或播放）看一輪怎麼運作，盯著 A。',
          'Think of a GNN as a distributed algorithm: each node talks only to its neighbors. Scrub (or play) one round and watch A.',
        ),
      ],
      scene: scene({
        caption: t('訊息傳遞：聚合鄰居 → 更新自己，同步進行', 'Message passing: aggregate neighbors → update yourself, in sync'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l3-i1',
        conceptTag: 'message-passing',
        goal: t('把時間軸拖到最後一步', 'Scrub the timeline to the final step'),
        frames: [
          {
            label: t('(a) 輸入圖', '(a) Input graph'),
            annotation: t('起點：每個節點帶著自己的表示 h。A 是 1，鄰居 B、C、D 分別是 2、4、9。', 'Start: each node carries its own representation h. A is 1; neighbors B, C, D are 2, 4, 9.'),
            scene: { panelLabel: '(a)', panelTitle: t('輸入圖', 'Input graph'), highlightNodeIds: ['A'], notation: 'h_v^(0) = x_v' },
          },
          {
            label: t('(b) 傳訊息', '(b) Send messages'),
            annotation: t('每個節點把自己的 h 沿邊送給鄰居，像 BFS 的一輪擴散，但傳的是向量。', 'Each node sends its h along edges to neighbors — like one BFS wave, except vectors travel instead of visits.'),
            scene: {
              panelLabel: '(b)',
              panelTitle: t('傳訊息', 'Send messages'),
              highlightNodeIds: ['A', 'B', 'C', 'D'],
              messages: [
                { from: 'B', to: 'A' }, { from: 'C', to: 'A' }, { from: 'D', to: 'A' },
                { from: 'A', to: 'B' }, { from: 'A', to: 'C' }, { from: 'A', to: 'D' },
              ],
              notation: 'm_{u→v} = h_u',
            },
          },
          {
            label: t('(c) 聚合', '(c) Aggregate'),
            annotation: t('A 把收到的訊息壓成一個向量：先用平均，(2 + 4 + 9) / 3 = 5。', 'A compresses the received messages into one vector: mean first, (2 + 4 + 9) / 3 = 5.'),
            scene: {
              panelLabel: '(c)',
              panelTitle: t('聚合鄰居', 'Aggregate neighbors'),
              highlightNodeIds: ['A'],
              highlightEdgeKeys: ['A->B', 'A->C', 'A->D'],
              nodes: withA('agg = 5'),
              notation: 'AGG({h_u : u ∈ N(A)}) = 5',
            },
          },
          {
            label: t('(d) 更新', '(d) Update'),
            annotation: t('A 結合自己的舊狀態與聚合結果，得到新的 h。所有節點同步做完，一層結束。', 'A combines its old state with the aggregate into a new h. Every node does this in sync — one layer done.'),
            scene: {
              panelLabel: '(d)',
              panelTitle: t('更新表示', 'Update representation'),
              highlightNodeIds: ['A'],
              nodes: withA('h = 5'),
              notation: 'h_A^(1) = UPDATE(h_A, agg)',
            },
          },
        ],
        discovery: t(
          '傳訊息 → 聚合 → 更新，這就是現代 GNN 的共同骨架。之後二十年的演化，都是在改這三個零件。',
          'Send → aggregate → update: the shared skeleton of modern GNNs. Twenty years of evolution are variations on these three parts.',
        ),
      },
    },
    {
      id: 'l3-s2',
      category: 'explore',
      shortLabel: t('誰在傳訊息', 'Who sends messages'),
      title: t('探測：第一輪，誰把訊息傳給 A？', 'Probe: in round one, who messages A?'),
      body: [
        t(
          '點 A 看它的訊息來源，再點幾個其他節點比較。',
          'Tap A to see where its messages come from, then tap a few others to compare.',
        ),
      ],
      scene: scene({
        caption: t('訊息只沿邊流動：來源 = 鄰居集合', 'Messages flow only along edges: sources = the neighborhood'),
      }),
      interaction: {
        kind: 'probe',
        id: 'l3-i2',
        conceptTag: 'message-sources',
        goal: t('探測 A 和至少一個其他節點', 'Probe A and at least one other node'),
        minProbes: 2,
        targetNodeIds: ['A'],
        initialAnnotation: t('點節點：亮起來的鄰居就是它這一輪的訊息來源。', 'Tap a node: the lit neighbors are its message sources this round.'),
        nodeNotes: {
          A: t('A 收到 B、C、D 的訊息。E、F、G、H 離 A 兩跳以上，第一輪還傳不到。', 'A receives from B, C, D. E, F, G, H are two or more hops away — round one cannot reach A from them.'),
          B: t('B 收到 A、E、G 的訊息。注意 B 的來源和 A 的來源幾乎不重疊。', 'B receives from A, E, G. Note B’s sources barely overlap with A’s.'),
          C: t('C 收到 A、F、G 的訊息。', 'C receives from A, F, G.'),
          D: t('D 只收到 A 的訊息，度數 1 的節點，訊息來源最單薄。', 'D receives only from A — a degree-1 node has the thinnest message source.'),
          E: t('E 只收到 B 的訊息。', 'E receives only from B.'),
          F: t('F 收到 C、H 的訊息。', 'F receives from C and H.'),
          G: t('G 收到 B、C 的訊息，它同時是兩邊的鄰居。', 'G receives from B and C — neighbor to both sides.'),
          H: t('H 只收到 F 的訊息，離 A 三跳。', 'H receives only from F, three hops from A.'),
        },
        discovery: t(
          '每個節點的訊息來源就是它的鄰居集合 N(v)，不大不少，恰好一跳。想看更遠，只能多疊幾層。',
          'Each node’s message sources are exactly its neighborhood N(v) — one hop, no more. To see further, stack more layers.',
        ),
      },
    },
    {
      id: 'l3-s3',
      category: 'mechanism',
      shortLabel: t('聚合函數', 'Aggregators'),
      title: t('切換聚合方式：A 的新值怎麼變？', 'Flip the aggregator: how does A’s new value change?'),
      body: [
        t(
          '鄰居訊息是 2、4、9。平均、加總、最大值，切換看看 A 變成多少，各丟掉了什麼資訊。',
          'Neighbor messages are 2, 4, 9. Mean, sum, max — flip and see what A becomes, and what each discards.',
        ),
      ],
      scene: scene({
        highlightNodeIds: ['A', 'B', 'C', 'D'],
        caption: t('聚合：把鄰居訊息壓成一個向量，方式不同、丟掉的資訊不同', 'Aggregation: compressing neighbor messages; each way discards different information'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l3-i3',
        conceptTag: 'aggregation',
        goal: t('三種聚合都看過', 'Look at all three aggregators'),
        modes: [
          {
            id: 'mean',
            label: t('平均 mean', 'Mean'),
            frame: {
              annotation: t('mean = (2+4+9)/3 = 5。穩定、不受鄰居數量影響，但丟掉了「有幾個鄰居」的資訊。', 'mean = (2+4+9)/3 = 5. Stable and degree-independent, but it discards how many neighbors there were.'),
              scene: { panelLabel: '(a)', nodes: withA('h = 5'), notation: 'mean{2,4,9} = 5' },
            },
          },
          {
            id: 'sum',
            label: t('加總 sum', 'Sum'),
            frame: {
              annotation: t('sum = 2+4+9 = 15。保留了鄰居數量與總量，但 hub 節點的數值會爆炸，需要正規化。', 'sum = 2+4+9 = 15. Keeps count and total, but hub values explode without normalization.'),
              scene: { panelLabel: '(b)', nodes: withA('h = 15'), notation: 'sum{2,4,9} = 15' },
            },
          },
          {
            id: 'max',
            label: t('最大值 max', 'Max'),
            frame: {
              annotation: t('max = 9。只保留最強的訊號，其餘全部丟掉，對異常訊號敏感，對多數意見無感。', 'max = 9. Keeps only the strongest signal and discards the rest — sensitive to anomalies, deaf to majority opinion.'),
              scene: { panelLabel: '(c)', nodes: withA('h = 9'), notation: 'max{2,4,9} = 9' },
            },
          },
        ],
        discovery: t(
          '三種聚合都對鄰居順序不敏感（排列不變），但保留的資訊不同。GCN 用正規化平均，GIN 用加總（Lesson 11 會證明為什麼），GraphSAGE 三種都試。',
          'All three are order-insensitive (permutation-invariant) but keep different information. GCN uses normalized mean, GIN uses sum (Lesson 11 proves why), GraphSAGE tries all three.',
        ),
      },
    },
    {
      id: 'l3-s4',
      category: 'mechanism',
      shortLabel: t('更新與自己', 'Update and self'),
      title: t('切換 self-loop：別忘了自己的狀態', 'Toggle the self-loop: do not forget your own state'),
      body: [
        t(
          '聚合只看鄰居的話，A 自己的 h = 1 就消失了。切換看看把自己也算進去的差別。',
          'Aggregating only neighbors makes A’s own h = 1 vanish. Flip to see what including yourself changes.',
        ),
      ],
      scene: scene({
        highlightNodeIds: ['A'],
        caption: t('更新：結合自己的舊狀態與鄰居聚合', 'Update: combine your old state with the neighbor aggregate'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l3-i4',
        conceptTag: 'self-loop',
        goal: t('兩種都看過', 'See both'),
        modes: [
          {
            id: 'without',
            label: t('(a) 不含自己', '(a) Without self'),
            frame: {
              annotation: t('只平均鄰居：(2+4+9)/3 = 5。A 自己的 1 完全消失，下一層的 A 對自己一無所知。', 'Neighbors only: (2+4+9)/3 = 5. A’s own 1 vanishes entirely — next layer’s A knows nothing about itself.'),
              scene: { panelLabel: '(a)', nodes: withA('h = 5'), notation: 'mean(N(A)) = 5' },
            },
          },
          {
            id: 'with',
            label: t('(b) 含自己', '(b) With self'),
            frame: {
              annotation: t('把自己也算進平均：(1+2+4+9)/4 = 4。等價於給每個節點加一條 self-loop 邊，GCN 的招牌動作。', 'Include yourself in the mean: (1+2+4+9)/4 = 4. Equivalent to adding a self-loop edge to every node — GCN’s signature move.'),
              scene: {
                panelLabel: '(b)',
                nodes: withA('h = 4'),
                highlightNodeIds: ['A', 'B', 'C', 'D'],
                notation: 'mean(N(A) ∪ {A}) = 4',
              },
            },
          },
        ],
        discovery: t(
          '更新步驟的設計問題就是「自己佔多少權重」。太少會忘記自己，太多又學不到鄰居，之後的模型在這裡各有取捨。',
          'The update step’s design question is how much weight you give yourself. Too little and you forget yourself; too much and neighbors teach you nothing — later models trade this off differently.',
        ),
      },
    },
    {
      id: 'l3-s5',
      category: 'mechanism',
      shortLabel: t('感受野', 'Receptive field'),
      title: t('拖動輪數：A 的視野一層一跳擴大', 'Scrub the rounds: A’s view grows one hop per layer'),
      body: [
        t(
          '一層看一跳。拖動時間軸，看資訊從多遠的地方流進 A。',
          'One layer, one hop. Scrub and watch how far away information flows into A from.',
        ),
      ],
      scene: scene({
        caption: t('層數 = 感受野半徑', 'Layers = receptive-field radius'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l3-i5',
        conceptTag: 'receptive-field',
        goal: t('拖到第三輪，看最遠的 H 進入 A 的視野', 'Scrub to round three and watch distant H enter A’s view'),
        frames: [
          {
            label: t('第 0 層', 'Layer 0'),
            annotation: t('還沒開始：A 只知道自己（h = 1）。', 'Before starting: A knows only itself (h = 1).'),
            scene: { highlightNodeIds: ['A'], notation: 'receptive field: {A}' },
          },
          {
            label: t('第 1 層', 'Layer 1'),
            annotation: t('一層後：B、C、D 的資訊進了 A。視野半徑 1 跳。', 'After one layer: B, C, D have flowed into A. Radius 1 hop.'),
            scene: {
              highlightNodeIds: ['A', 'B', 'C', 'D'],
              messages: [{ from: 'B', to: 'A' }, { from: 'C', to: 'A' }, { from: 'D', to: 'A' }],
              notation: 'receptive field: 1 hop',
            },
          },
          {
            label: t('第 2 層', 'Layer 2'),
            annotation: t('兩層後：E、F、G 的資訊先進 B、C，再進 A，2-hop 鄰居進入視野。', 'After two layers: E, F, G flow into B and C first, then into A — 2-hop neighbors enter the view.'),
            scene: {
              highlightNodeIds: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
              messages: [
                { from: 'E', to: 'B' }, { from: 'G', to: 'B' },
                { from: 'F', to: 'C' }, { from: 'G', to: 'C' },
              ],
              notation: 'receptive field: 2 hops',
            },
          },
          {
            label: t('第 3 層', 'Layer 3'),
            annotation: t('三層後：最遠的 H（3 跳）也進了 A 的視野。整張圖都在感受野裡。', 'After three layers: even H (3 hops away) is in A’s view. The whole graph is inside the receptive field.'),
            scene: {
              highlightNodeIds: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
              messages: [{ from: 'H', to: 'F' }],
              notation: 'receptive field: 3 hops = whole graph',
            },
          },
        ],
        discovery: t(
          '層數就是感受野半徑，和 CNN 的 kernel 堆疊同理。想看遠就疊深，但下一步你會親手看到疊深的代價。',
          'Layers are the receptive-field radius, just like stacking CNN kernels. Stack deeper to see further — but next you will produce the cost of depth with your own hands.',
        ),
      },
    },
    {
      id: 'l3-s6',
      category: 'explore',
      shortLabel: t('捷徑邊', 'Shortcut edge'),
      title: t('連一條捷徑：讓 H 一步到達 A', 'Add a shortcut: bring H one step from A'),
      body: [
        t(
          'H 現在離 A 三跳。連上 A–H，看看 A 兩層之內的視野怎麼變（亮起來的範圍）。',
          'H is three hops from A. Connect A–H and watch A’s two-layer view (the lit region) change.',
        ),
      ],
      scene: scene({
        edges: [...baseEdges, { from: 'A', to: 'H', dashed: true, tone: 'accent' }],
        highlightNodeIds: ['A', 'H'],
        caption: t('虛線：捷徑邊 A–H，連上後感受野立刻改寫', 'Dashed: shortcut A–H; adding it rewrites the receptive field instantly'),
      }),
      interaction: {
        kind: 'edge-editing',
        id: 'l3-i6',
        conceptTag: 'receptive-field',
        goal: t('點 A 再點 H，連上捷徑邊', 'Tap A, then H, to add the shortcut'),
        focusNodeId: 'A',
        highlightHops: 2,
        goalCondition: { type: 'edge-present', pair: ['A', 'H'] },
        initialAnnotation: t(
          '亮起來的是 A 兩層之內的視野：H 在圈外。連上 A–H 之後呢？',
          'The lit region is A’s view within two layers: H sits outside it. What happens once A–H exists?',
        ),
        changedAnnotation: t(
          'H 直接跳進 A 的 1-hop 鄰居，連 F 也變成 2-hop。一條捷徑邊，整個感受野改寫。',
          'H jumps straight into A’s 1-hop neighborhood, and F becomes 2-hop too. One shortcut rewrites the whole receptive field.',
        ),
        discovery: t(
          '感受野由圖結構決定，不只由層數決定。真實圖裡的捷徑（或缺失的邊）會深刻影響資訊流動，這是 over-squashing（Lesson 15）的伏筆。',
          'The receptive field is decided by graph structure, not just layer count. Shortcuts (or missing edges) in real graphs profoundly shape information flow — foreshadowing over-squashing (Lesson 15).',
        ),
      },
    },
    {
      id: 'l3-s7',
      category: 'explore',
      shortLabel: t('疊太深的代價', 'The cost of depth'),
      title: t('拉動層數 K：把節點拉成同一個顏色', 'Drag layer count K: pull every node to one color'),
      body: [
        t(
          '不用猜。直接拉滑桿改變層數，看圖自己告訴你疊深會發生什麼事。也可以回想上一步的感受野。',
          'No guessing. Drag the layer count and let the graph show you what depth does. Recall the receptive field from the last step.',
        ),
      ],
      scene: scene({
        nodes: smoothNodes(0),
        caption: t('顏色 = 節點表示 h_v；顏色越接近，表示越相似', 'Color = node representation h_v; closer colors mean more similar representations'),
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l3-i7',
        conceptTag: 'over-smoothing',
        goal: t('把層數拉到所有節點變成同一個顏色', 'Drag the layers until every node is the same color'),
        paramLabel: t('層數 K', 'Layers K'),
        min: 0,
        max: 6,
        step: 1,
        initial: 0,
        valuePrefix: 'K = ',
        goalAt: 4,
        meter: {
          label: t('節點間平均差異', 'Mean pairwise difference'),
          values: Object.fromEntries(
            [0, 1, 2, 3, 4, 5, 6].map((k) => [k, diffPct(k, diffBase)]),
          ),
        },
        frames: Object.fromEntries(
          [0, 1, 2, 3, 4, 5, 6].map((k) => [
            k,
            {
              annotation: smoothNotes[k],
              scene: {
                nodes: smoothNodes(k),
                notation: `h^(${k}) · diff ${diffPct(k, diffBase)}%`,
              },
            },
          ]),
        ),
        discovery: t(
          '你親手把 over-smoothing 做出來了：層數太多，所有表示趨於一致。這是 GNN 疊不深的根本原因，Lesson 15 專門處理它。',
          'You produced over-smoothing with your own hands: too many layers and all representations converge. This is why GNNs cannot go deep — Lesson 15 is devoted to it.',
        ),
      },
    },
    {
      id: 'l3-s8',
      category: 'explore',
      shortLabel: t('情境選型', 'Scenario choice'),
      title: t('詐騙偵測：切換聚合看異常訊號', 'Fraud detection: flip aggregators and watch the anomaly'),
      body: [
        t(
          'A 是正常用戶，鄰居裡混了一個異常值 9。切換平均與最大值，看異常訊號被稀釋還是被保留。',
          'A is a normal user; one neighbor carries an anomalous 9. Flip between mean and max and see whether the anomaly is diluted or preserved.',
        ),
      ],
      scene: scene({
        highlightNodeIds: ['A', 'D'],
        caption: t('異常鄰居 D（h = 9）混在正常鄰居之中', 'Anomalous neighbor D (h = 9) hiding among normal neighbors'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l3-i8',
        conceptTag: 'aggregation-choice',
        goal: t('兩種聚合都看過', 'See both aggregators'),
        modes: [
          {
            id: 'mean',
            label: t('(a) 平均', '(a) Mean'),
            frame: {
              annotation: t('mean = 5：異常的 9 被 2 和 4 稀釋，A 看起來毫無異狀。詐騙訊號被平均掉了。', 'mean = 5: the anomalous 9 is diluted by 2 and 4; A looks perfectly normal. The fraud signal got averaged away.'),
              scene: { panelLabel: '(a)', nodes: withA('h = 5'), notation: 'mean{2,4,9} = 5' },
            },
          },
          {
            id: 'max',
            label: t('(b) 最大值', '(b) Max'),
            frame: {
              annotation: t('max = 9：異常訊號完整保留，A 的表示立刻亮起警訊。但代價是對噪音也一樣敏感。', 'max = 9: the anomaly survives intact and A’s representation flags it. The price: equal sensitivity to noise.'),
              scene: { panelLabel: '(b)', nodes: withA('h = 9'), highlightNodeIds: ['A', 'D'], notation: 'max{2,4,9} = 9' },
            },
          },
        ],
        discovery: t(
          '聚合選擇就是訊號取捨：平均信任多數，最大值信任極端。沒有萬用答案，只有和任務匹配的選擇，這是之後每一代模型都在回答的問題。',
          'Choosing an aggregator is choosing which signal to trust: mean trusts the majority, max trusts the extreme. No universal answer, only a match to the task — the question every later generation answers.',
        ),
      },
    },
    {
      id: 'l3-s9',
      category: 'mechanism',
      shortLabel: t('公式，一眼看懂', 'The formula, at a glance'),
      title: t('把整台引擎寫成一行，點句子對照圖', 'The whole engine in one line — tap lines to match the figure'),
      body: [
        t(
          '公式只是把你剛才操作過的步驟寫下來。點下面的句子，圖上對應的部分會亮起來。',
          'The formula just writes down what you have been operating. Tap each line and the matching part of the figure lights up.',
        ),
      ],
      code: 'h_v^(k+1) = UPDATE( h_v^(k),  AGG({ h_u^(k) : u ∈ N(v) }) )',
      notes: [
        {
          text: t('N(v)：v 的鄰居集合，訊息來源，恰好一跳（步驟 2 探測過）。', 'N(v): v’s neighborhood — the message sources, exactly one hop (probed in step 2).'),
          nodeIds: ['B', 'C', 'D'],
          edgeKeys: ['A->B', 'A->C', 'A->D'],
        },
        {
          text: t('AGG({…})：把鄰居訊息壓成一個向量，平均、加總、最大值（步驟 3 切換過）。', 'AGG({…}): compress neighbor messages into one vector — mean, sum, or max (flipped in step 3).'),
          nodeIds: ['A'],
        },
        {
          text: t('UPDATE(h_v, …)：結合自己的舊狀態，別忘了 self-loop（步驟 4）。', 'UPDATE(h_v, …): combine with your own old state — remember the self-loop (step 4).'),
          nodeIds: ['A'],
          edgeKeys: ['A->B', 'A->C', 'A->D'],
        },
        {
          text: t('上標 (k) 是層數：疊 k 層，感受野 k 跳；疊太多就 over-smoothing（步驟 5–7）。', 'Superscript (k) is the layer: k layers, k-hop receptive field; too many and over-smoothing strikes (steps 5–7).'),
          nodeIds: ['E', 'F', 'G', 'H'],
        },
      ],
      scene: scene({
        panelLabel: '(a)',
        panelTitle: t('訊息傳遞一層', 'One message-passing layer'),
        highlightNodeIds: ['A'],
        messages: [{ from: 'B', to: 'A' }, { from: 'C', to: 'A' }, { from: 'D', to: 'A' }],
        notation: 'AGG({h_u : u ∈ N(v)})',
        caption: t('公式的每個符號，都對應圖上的一個動作', 'Every symbol in the formula corresponds to an action on the graph'),
      }),
    },
    {
      id: 'l3-s10',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：引擎已經在你手裡', 'Recap: the engine is in your hands'),
      body: [
        t(
          '點下面的句子回顧，你剛才親手操作過這台引擎的每個零件。',
          'Tap the lines to recap — you have operated every part of this engine yourself.',
        ),
      ],
      notes: [
        {
          text: t('傳訊息 → 聚合 → 更新：現代 GNN 的共同骨架。', 'Send → aggregate → update: the shared skeleton of modern GNNs.'),
          nodeIds: ['A', 'B', 'C', 'D'],
          edgeKeys: ['A->B', 'A->C', 'A->D'],
        },
        {
          text: t('聚合方式決定保留什麼資訊；更新決定自己佔多少權重。', 'The aggregator decides what information survives; the update decides your own weight.'),
          nodeIds: ['A'],
        },
        {
          text: t('層數 = 感受野，但疊太深會 over-smoothing，你親手拉出來過。', 'Layers = receptive field, but too deep means over-smoothing — you dragged it into existence.'),
          nodeIds: ['E', 'F', 'G', 'H'],
        },
      ],
      callout: {
        title: t('用五個問題檢視訊息傳遞', 'Message passing through the five questions'),
        body: t(
          '資訊從哪來？鄰居。傳多遠？層數決定。如何聚合？mean / sum / max。保持什麼？排列不變。如何擴展？，還沒回答。下一章回到源頭：1997 年的遞迴 GNN 與淺層嵌入，看這台引擎是怎麼一步步長出來的。',
          'Where does information come from? Neighbors. How far? Layer count decides. How aggregated? Mean / sum / max. What is preserved? Permutation invariance. How does it scale? — unanswered. Next chapter returns to the source: 1997 recursive GNNs and shallow embeddings, to see how this engine grew piece by piece.',
        ),
      },
      scene: scene({
        highlightNodeIds: ['A'],
        messages: [{ from: 'B', to: 'A' }, { from: 'C', to: 'A' }, { from: 'D', to: 'A' }],
        caption: t('訊息傳遞骨架：之後二十年都在改它的零件', 'The message-passing skeleton: twenty years of modifying its parts'),
      }),
    },
  ],
};
