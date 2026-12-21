import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 6 — GCN (Kipf & Welling 2017): ChebNet cut to first order,
 * one shared parameter, renormalized adjacency Â = D^-1/2 (A+I) D^-1/2.
 * Semi-supervised node classification on a citation graph; the
 * transductive limit bridges to GraphSAGE.
 */

const BLUE = '#7aa2d6';
const ORANGE = '#e0a26a';
const GRAY = '#c9c4ba';

/* Citation graph: A labeled blue, E labeled orange, rest unlabeled. */
const citeNodes: SceneNode[] = [
  { id: 'A', x: 150, y: 125, label: 'A', sublabel: 'label: ML', fill: BLUE },
  { id: 'B', x: 225, y: 225, label: 'B', sublabel: '?', fill: GRAY },
  { id: 'C', x: 115, y: 320, label: 'C', sublabel: '?', fill: GRAY },
  { id: 'D', x: 320, y: 115, label: 'D', sublabel: '?', fill: GRAY },
  { id: 'E', x: 465, y: 125, label: 'E', sublabel: 'label: DB', fill: ORANGE },
  { id: 'F', x: 535, y: 235, label: 'F', sublabel: '?', fill: GRAY },
  { id: 'G', x: 440, y: 325, label: 'G', sublabel: '?', fill: GRAY },
  { id: 'H', x: 325, y: 300, label: 'H', sublabel: '?', fill: GRAY },
];

const citeEdges = [
  { from: 'A', to: 'B' }, { from: 'B', to: 'C' }, { from: 'A', to: 'D' },
  { from: 'D', to: 'E' }, { from: 'E', to: 'F' }, { from: 'F', to: 'G' },
  { from: 'E', to: 'H' }, { from: 'H', to: 'D' }, { from: 'B', to: 'H' },
  { from: 'C', to: 'H' }, { from: 'G', to: 'H' },
];

const scene = (over: Partial<Scene> = {}): Scene => ({
  nodes: citeNodes,
  edges: citeEdges,
  ...over,
});

const adjacency: Record<string, string[]> = {};
for (const n of citeNodes) adjacency[n.id] = [];
for (const e of citeEdges) {
  adjacency[e.from].push(e.to);
  adjacency[e.to].push(e.from);
}

/* Label-color diffusion: each layer mixes neighbor colors in
 * (self included), exactly the GCN aggregation picture. Frames and
 * the "still distinguishable" meter are computed from the mixing. */
const startRGB: Record<string, [number, number, number]> = {
  A: [122, 162, 214], E: [224, 162, 106],
  B: [201, 196, 186], C: [201, 196, 186], D: [201, 196, 186],
  F: [201, 196, 186], G: [201, 196, 186], H: [201, 196, 186],
};
function colorsAt(k: number): Record<string, [number, number, number]> {
  let cur = { ...startRGB };
  for (let s = 0; s < k; s++) {
    const nxt: typeof cur = {};
    for (const n of citeNodes) {
      const ids = [n.id, ...adjacency[n.id]];
      const mean = [0, 0, 0];
      for (const id of ids)
        for (let i = 0; i < 3; i++) mean[i] += cur[id][i] / ids.length;
      nxt[n.id] = mean as [number, number, number];
    }
    cur = nxt;
  }
  return cur;
}
function spreadPct(k: number): number {
  const cols = colorsAt(k);
  let sum = 0;
  let cnt = 0;
  for (let i = 0; i < citeNodes.length; i++)
    for (let j = i + 1; j < citeNodes.length; j++) {
      const a = cols[citeNodes[i].id];
      const b = cols[citeNodes[j].id];
      sum += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      cnt++;
    }
  const base = (() => {
    const c0 = colorsAt(1);
    let s = 0;
    let c = 0;
    for (let i = 0; i < citeNodes.length; i++)
      for (let j = i + 1; j < citeNodes.length; j++) {
        const a = c0[citeNodes[i].id];
        const b = c0[citeNodes[j].id];
        s += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        c++;
      }
    return s / c;
  })();
  return Math.min(100, Math.round(((sum / cnt) / base) * 100));
}
const diffusedNodes = (k: number): SceneNode[] => {
  const cols = colorsAt(k);
  return citeNodes.map((n) => ({
    ...n,
    fill: `rgb(${cols[n.id].map((v) => Math.round(v)).join(',')})`,
    sublabel:
      n.id === 'A' ? 'label: ML' : n.id === 'E' ? 'label: DB' : `h^(${k})`,
  }));
};
const layerNotes = [
  t('K = 0：只有 A（ML，藍）和 E（DB，橘）有標籤，其餘全灰。分類器無從下手，除非讓標籤沿引用邊傳播。', 'K = 0: only A (ML, blue) and E (DB, orange) are labeled; the rest are gray. A classifier has nothing to work with — unless labels propagate along citation edges.'),
  t('K = 1：一層之後，A、E 的鄰居染上了顏色。B、D 偏藍，F、H 偏橘，表示開始攜帶類別訊號。', 'K = 1: after one layer, A’s and E’s neighbors are tinted. B, D lean blue; F, H lean orange — representations start carrying class signal.'),
  t('K = 2：兩層之後全圖都有顏色，左右兩區大致分開。GCN 論文用的正是 2 層，感受野兩跳，剛好。', 'K = 2: after two layers the whole graph is colored, left and right regions roughly separated. The GCN paper used exactly 2 layers — a two-hop receptive field, just right.'),
  t('K = 3：顏色開始互相污染，中間地帶變髒。繼續拉，看看會發生什麼事（上一章的 over-smoothing 還記得嗎？）。', 'K = 3: colors start contaminating each other; the middle turns muddy. Keep dragging and see what happens (remember over-smoothing?).'),
  t('K = 4：全圖趨向同一個髒色，類別訊號被平均殆盡。這就是 GCN 只疊 2 層的原因。', 'K = 4: the whole graph converges to one muddy color; class signal is averaged away. This is why GCN stacks only 2 layers.'),
];

/* Normalization demo: center A with a hub neighbor H (degree 6,
 * shown with stub leaves) and two ordinary neighbors. Values are
 * illustrative; the arithmetic in annotations is exact. */
const hubNodes: SceneNode[] = [
  { id: 'A', x: 320, y: 205, label: 'A', sublabel: 'x_A = 1', tone: 'accent' },
  { id: 'B', x: 175, y: 115, label: 'B', sublabel: 'x_B = 2' },
  { id: 'C', x: 175, y: 310, label: 'C', sublabel: 'x_C = 3' },
  { id: 'H', x: 475, y: 205, label: 'H', sublabel: 'x_H = 10', tone: 'warn', radius: 34 },
  { id: 'L1', x: 560, y: 80, label: '·', tone: 'muted', radius: 14 },
  { id: 'L2', x: 585, y: 175, label: '·', tone: 'muted', radius: 14 },
  { id: 'L3', x: 585, y: 265, label: '·', tone: 'muted', radius: 14 },
  { id: 'L4', x: 545, y: 345, label: '·', tone: 'muted', radius: 14 },
];
const hubEdges = [
  { from: 'A', to: 'B' }, { from: 'A', to: 'C' }, { from: 'A', to: 'H' },
  { from: 'H', to: 'L1' }, { from: 'H', to: 'L2' },
  { from: 'H', to: 'L3' }, { from: 'H', to: 'L4' },
];
const hubScene = (aSub: string, notation: string): Partial<Scene> => ({
  nodes: hubNodes.map((n) =>
    n.id === 'A' ? { ...n, sublabel: aSub } : n,
  ),
  edges: hubEdges,
  highlightNodeIds: ['A', 'H'],
  notation,
});

export const lesson06: Lesson = {
  id: 'lesson-06',
  steps: [
    {
      id: 'l6-s1',
      category: 'mechanism',
      shortLabel: t('簡化五步', 'Five simplifications'),
      title: t('拖動時間軸：ChebNet 如何被砍成 GCN', 'Scrub: how ChebNet was cut down into GCN'),
      body: [
        t(
          'Kipf & Welling（2017）沒有發明新公式，他們做了一連串大膽的簡化。拖動看每一步砍掉什麼。',
          'Kipf & Welling (2017) invented no new formula; they made a chain of bold simplifications. Scrub and see what each step cuts away.',
        ),
      ],
      scene: scene({
        caption: t('引用圖：節點是論文，邊是引用，少數節點有類別標籤', 'Citation graph: nodes are papers, edges citations, few nodes labeled'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l6-i1',
        conceptTag: 'gcn-simplification',
        goal: t('把簡化拖到最後一步', 'Scrub the simplification to its final step'),
        frames: [
          {
            label: t('(a) ChebNet 起點', '(a) ChebNet starting point'),
            annotation: t('起點：ChebNet 的 K 次多項式濾波器，K+1 個參數 θ₀…θ_K，半徑 K 跳。', 'Start: ChebNet’s degree-K polynomial filter, K+1 parameters θ₀…θ_K, radius K hops.'),
            scene: {
              panelLabel: '(a)',
              notation: 'y = Σ θ_k T_k(L̃) x',
              highlightNodeIds: ['A', 'B', 'D'],
            },
          },
          {
            label: t('(b) 砍到一階 K = 1', '(b) Cut to first order K = 1'),
            annotation: t('第一刀：K = 1，只看自己和一跳鄰居。想看更遠？疊第二層就好，層數取代多項式階數。', 'First cut: K = 1, only self and 1-hop neighbors. Want to see farther? Stack a second layer — layers replace polynomial order.'),
            scene: {
              panelLabel: '(b)',
              notation: 'y = θ₀x + θ₁L̃x',
              highlightNodeIds: ['A', 'B', 'D'],
              messages: [{ from: 'B', to: 'A' }, { from: 'D', to: 'A' }],
            },
          },
          {
            label: t('(c) 近似 λ_max ≈ 2', '(c) Approximate λ_max ≈ 2'),
            annotation: t('第二刀：把最大特徵值近似為 2，縮放後的拉普拉斯簡化成 L̃ ≈ I − D^-1/2 A D^-1/2。不用再估計譜的範圍。', 'Second cut: approximate the largest eigenvalue as 2, so the scaled Laplacian simplifies to L̃ ≈ I − D^-1/2 A D^-1/2. No more estimating the spectral range.'),
            scene: {
              panelLabel: '(c)',
              notation: 'L̃ ≈ I − D^-1/2 A D^-1/2',
            },
          },
          {
            label: t('(d) 參數綁定 θ = θ₀ = −θ₁', '(d) Tie parameters θ = θ₀ = −θ₁'),
            annotation: t('第三刀：兩個參數綁成一個 θ，公式塌縮成 y = θ(I + D^-1/2 A D^-1/2)x。自己和鄰居共用同一個權重矩陣，參數減半，過擬合也減輕。', 'Third cut: tie the two parameters into one θ; the formula collapses to y = θ(I + D^-1/2 A D^-1/2)x. Self and neighbors share one weight matrix — half the parameters, less overfitting.'),
            scene: {
              panelLabel: '(d)',
              notation: 'y = θ(I + D^-1/2 A D^-1/2)x',
            },
          },
          {
            label: t('(e) 重正規化 Â', '(e) Renormalize Â'),
            annotation: t('最後一修：I + D^-1/2 A D^-1/2 的特徵值可能超過 1，疊層會數值爆炸。改成先加 self-loop 再正規化：Â = D̃^-1/2 (A+I) D̃^-1/2。這就是 GCN。', 'Final fix: I + D^-1/2 A D^-1/2 can have eigenvalues above 1, exploding when stacked. Instead add self-loops first, then normalize: Â = D̃^-1/2 (A+I) D̃^-1/2. This is GCN.'),
            scene: {
              panelLabel: '(e)',
              notation: 'Â = D̃^-1/2 (A+I) D̃^-1/2',
              highlightNodeIds: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
            },
          },
        ],
        discovery: t(
          '五步簡化之後，譜完全消失了：剩下的就是「正規化的鄰居聚合 + 一個權重矩陣」。上一課的問題，能不能只剩鄰居聚合，答案是可以，而且效果更好。',
          'After five simplifications the spectrum is gone entirely: what remains is normalized neighbor aggregation plus one weight matrix. Last lesson’s question — can it be just neighbor aggregation — is answered yes, and it works better.',
        ),
      },
    },
    {
      id: 'l6-s2',
      category: 'mechanism',
      shortLabel: t('A + I 的 self-loop', 'The A + I self-loop'),
      title: t('切換：沒有 self-loop，自己的特徵去哪了？', 'Flip: without the self-loop, where does your own feature go?'),
      body: [
        t(
          'Â 裡的「+I」不是裝飾。切換看 A 的新表示：只聚合鄰居 vs 把自己也算進去。',
          'The "+I" in Â is not decoration. Flip and watch A’s new representation: neighbors only vs including itself.',
        ),
      ],
      scene: scene({
        nodes: citeNodes.map((n) => ({
          ...n,
          sublabel: n.id === 'A' ? 'x_A (ML)' : n.sublabel,
        })),
        highlightNodeIds: ['A', 'B', 'D'],
        caption: t('A 的鄰居是 B、D；A 自己的特徵是 ML 類別的線索', 'A’s neighbors are B and D; A’s own feature carries the ML clue'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l6-i2',
        conceptTag: 'gcn-self-loop',
        goal: t('兩種都看過', 'See both'),
        modes: [
          {
            id: 'no-self',
            label: t('(a) 只用 A（無 self-loop）', '(a) Plain A (no self-loop)'),
            frame: {
              annotation: t('只平均鄰居 B、D：A 自己的 ML 特徵完全消失，新表示只剩鄰居的平均。標籤節點連自己的身分都保不住。', 'Averaging only neighbors B and D: A’s own ML feature vanishes; the new representation is purely the neighbor mean. Even a labeled node cannot keep its own identity.'),
              scene: {
                panelLabel: '(a)',
                nodes: citeNodes.map((n) =>
                  n.id === 'A' ? { ...n, sublabel: 'h_A = mean(B,D)', fill: GRAY } : n,
                ),
                notation: 'h_A = mean(h_B, h_D)',
              },
            },
          },
          {
            id: 'with-self',
            label: t('(b) A + I（含 self-loop）', '(b) A + I (with self-loop)'),
            frame: {
              annotation: t('加了 self-loop，A 把自己也算進平均：h_A = mean(A, B, D)。自己的特徵留下來了，再和鄰居訊息混合。', 'With the self-loop, A counts itself in the mean: h_A = mean(A, B, D). Its own feature survives and mixes with neighbor messages.'),
              scene: {
                panelLabel: '(b)',
                nodes: citeNodes.map((n) =>
                  n.id === 'A' ? { ...n, sublabel: 'h_A = mean(A,B,D)' } : n,
                ),
                highlightNodeIds: ['A', 'B', 'D'],
                notation: 'h_A = mean(h_A, h_B, h_D)',
              },
            },
          },
        ],
        discovery: t(
          '「+I」同時做兩件事：保住自己的特徵、穩定數值（重正規化）。一個加號，兩個問題一起解決，這是 GCN 最被低估的一筆。',
          'The "+I" does two jobs at once: preserving your own feature and stabilizing numerics (renormalization). One plus sign solving two problems — GCN’s most underrated stroke.',
        ),
      },
    },
    {
      id: 'l6-s3',
      category: 'explore',
      shortLabel: t('正規化方式', 'Normalization variants'),
      title: t('切換正規化：hub 節點會不會淹沒 A？', 'Flip normalization: does the hub drown A?'),
      body: [
        t(
          'A 的鄰居裡有個 hub H（度數 5，x_H = 10），另外 B = 2、C = 3，A 自己 = 1。切換三種正規化，看 A 的新值被誰主宰。',
          'Among A’s neighbors sits a hub H (degree 5, x_H = 10), plus B = 2, C = 3, and A itself = 1. Flip three normalizations and see who dominates A’s new value.',
        ),
      ],
      scene: {
        nodes: hubNodes,
        edges: hubEdges,
        caption: t('hub H 連著許多葉子節點（小圓點）：它的訊息天生比較「大聲」', 'Hub H connects to many leaves (small dots): its message is naturally "louder"'),
      },
      interaction: {
        kind: 'toggle-compare',
        id: 'l6-i3',
        conceptTag: 'normalization',
        goal: t('三種正規化都看過', 'See all three normalizations'),
        modes: [
          {
            id: 'none',
            label: t('(a) 不正規化（加總）', '(a) None (sum)'),
            frame: {
              annotation: t('直接加總：1 + 2 + 3 + 10 = 16，hub 的 10 佔了六成以上。鄰居越多、度數越高的節點，數值越爆炸。', 'Plain sum: 1 + 2 + 3 + 10 = 16, and the hub’s 10 is over sixty percent. More neighbors and higher degree mean exploding values.'),
              scene: {
                panelLabel: '(a)',
                ...hubScene('h_A = 16', 'h_A = Σ x = 16'),
              },
            },
          },
          {
            id: 'row',
            label: t('(b) 列正規化（平均）', '(b) Row norm (mean)'),
            frame: {
              annotation: t('除以自己的度數（含 self-loop 共 4）：16 / 4 = 4。數值穩定了，但 hub 和普通鄰居同權重，hub 廣播給所有人的訊息，在每個人那裡都一樣大聲。', 'Divide by own degree (4 including self-loop): 16 / 4 = 4. Values stabilize, but the hub weighs the same as any neighbor — its broadcast is equally loud everywhere.'),
              scene: {
                panelLabel: '(b)',
                ...hubScene('h_A = 4', 'h_A = (1/4)Σ x = 4'),
              },
            },
          },
          {
            id: 'sym',
            label: t('(c) 對稱正規化 Â', '(c) Symmetric Â'),
            frame: {
              annotation: t('每條邊的權重是 1/√(deg_u·deg_v)：hub 的邊被它自己的高度數壓小。h_A ≈ 1/4·1 + 1/√8·2 + 1/√8·3 + 1/√24·10 ≈ 4.1，hub 的貢獻從 10 降到約 2.0，和普通鄰居同量級。', 'Each edge weighs 1/√(deg_u·deg_v): the hub’s edges are shrunk by its own high degree. h_A ≈ 1/4·1 + 1/√8·2 + 1/√8·3 + 1/√24·10 ≈ 4.1; the hub’s contribution falls from 10 to about 2.0 — the same scale as ordinary neighbors.'),
              scene: {
                panelLabel: '(c)',
                ...hubScene('h_A ≈ 4.1', 'Â_uv = 1/√(d̃_u d̃_v)'),
              },
            },
          },
        ],
        discovery: t(
          '對稱正規化是雙向的禮貌：接收方除以自己的度數，發送方也除以自己的，hub 不能對所有人同時大聲。這正是 Â = D̃^-1/2 (A+I) D̃^-1/2 兩邊各掛一個 D̃^-1/2 的原因。',
          'Symmetric normalization is two-way politeness: the receiver divides by its degree and so does the sender — a hub cannot shout at everyone at once. That is why Â = D̃^-1/2 (A+I) D̃^-1/2 carries a D̃^-1/2 on both sides.',
        ),
      },
    },
    {
      id: 'l6-s4',
      category: 'case',
      shortLabel: t('半監督設定', 'Semi-supervised setup'),
      title: t('探測：只有兩個標籤，怎麼學？', 'Probe: only two labels — how does it learn?'),
      body: [
        t(
          'GCN 的招牌場景：整張引用圖只有少數節點有標籤（半監督）。點節點看誰有標籤、誰靠傳播。',
          'GCN’s signature setting: only a few nodes in the whole citation graph are labeled (semi-supervised). Tap nodes to see who has a label and who relies on propagation.',
        ),
      ],
      scene: scene({
        caption: t('半監督節點分類：標籤稀少，但圖結構人人有份', 'Semi-supervised node classification: labels are scarce, graph structure is shared by all'),
      }),
      interaction: {
        kind: 'probe',
        id: 'l6-i4',
        conceptTag: 'semi-supervised',
        goal: t('探測兩個有標籤的節點和一個沒標籤的', 'Probe both labeled nodes and one unlabeled'),
        minProbes: 3,
        targetNodeIds: ['A', 'E'],
        initialAnnotation: t('點節點：藍 A 和橘 E 是唯二有標籤的論文。', 'Tap nodes: blue A and orange E are the only labeled papers.'),
        nodeNotes: {
          A: t('A 有標籤（ML）。訓練時只有 A、E 的預測誤差被計算，但梯度會沿邊流到鄰居，塑造它們的表示。', 'A is labeled (ML). Only A’s and E’s prediction errors count in training — but gradients flow along edges to neighbors, shaping their representations.'),
          E: t('E 有標籤（DB）。兩個標籤撐起整張圖的學習，靠的是同質性：相連的論文通常同類。', 'E is labeled (DB). Two labels carry the whole graph’s learning, powered by homophily: linked papers are usually same-class.'),
          B: t('B 沒標籤，但它連著 A。聚合讓 B 的表示帶上 A 的 ML 訊號，分類器自然把它判向 ML。', 'B is unlabeled but linked to A. Aggregation gives B’s representation A’s ML signal, so the classifier naturally leans ML.'),
          C: t('C 沒標籤，離 A 兩跳。2 層 GCN 剛好讓 A 的訊號傳到 C。', 'C is unlabeled, two hops from A. A 2-layer GCN lets A’s signal reach exactly C.'),
          D: t('D 沒標籤，夾在 A、E 之間，兩邊訊號都收到，是最難判的節點。', 'D is unlabeled, sandwiched between A and E — receiving both signals, the hardest node to call.'),
          F: t('F 沒標籤，連著 E，訊號偏 DB。', 'F is unlabeled, linked to E, signal leaning DB.'),
          G: t('G 沒標籤，離 E 兩跳，靠第二層傳播。', 'G is unlabeled, two hops from E, reached by the second layer.'),
          H: t('H 沒標籤，同時連到兩邊的鄰居，訊號混合。', 'H is unlabeled and linked to both sides; its signal is mixed.'),
        },
        discovery: t(
          '半監督的魔法：標籤只在少數節點算誤差，但每層聚合讓所有節點的表示互相牽動。圖結構本身成了正則化，這是 GCN 在引用網路上大勝的原因。',
          'The semi-supervised magic: loss is computed at few nodes, but each aggregation layer entangles every node’s representation. Graph structure itself becomes the regularizer — why GCN won big on citation networks.',
        ),
      },
    },
    {
      id: 'l6-s5',
      category: 'explore',
      shortLabel: t('疊幾層', 'How many layers'),
      title: t('拉動層數：標籤顏色傳播到全圖', 'Drag layers: label colors spread across the graph'),
      body: [
        t(
          '拉動 GCN 層數，看標籤訊號如何一層一跳擴散，也看它什麼時候開始變髒。',
          'Drag the GCN layer count and watch label signal spread one hop per layer — and when it starts turning muddy.',
        ),
      ],
      scene: scene({
        nodes: diffusedNodes(0),
        caption: t('顏色 = 表示攜帶的類別訊號（藍 ML、橘 DB、灰未知）', 'Color = class signal in the representation (blue ML, orange DB, gray unknown)'),
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l6-i5',
        conceptTag: 'gcn-depth',
        goal: t('把層數拉到 2，讓全圖都有顏色', 'Drag to 2 layers so the whole graph is colored'),
        paramLabel: t('GCN 層數 K', 'GCN layers K'),
        min: 0,
        max: 4,
        step: 1,
        initial: 0,
        valuePrefix: 'K = ',
        goalAt: 2,
        meter: {
          label: t('節點間可分辨度', 'Node distinguishability'),
          values: Object.fromEntries(
            [0, 1, 2, 3, 4].map((k) => [k, spreadPct(k)]),
          ),
        },
        frames: Object.fromEntries(
          [0, 1, 2, 3, 4].map((k) => [
            k,
            {
              annotation: layerNotes[k],
              scene: {
                nodes: diffusedNodes(k),
                notation: `H^(${k}) = Â H^(${Math.max(0, k - 1)}) W`,
              },
            },
          ]),
        ),
        discovery: t(
          '2 層是甜蜜點：訊號傳遍全圖、類別還分得開。再疊就 over-smoothing。GCN 論文的 2 層不是隨便選的，是感受野與平滑之間的平衡。',
          'Two layers is the sweet spot: signal covers the graph while classes stay separable. More layers and over-smoothing strikes. The GCN paper’s 2 layers were no accident — a balance between receptive field and smoothing.',
        ),
      },
    },
    {
      id: 'l6-s6',
      category: 'case',
      shortLabel: t('加邊改預測', 'An edge changes the prediction'),
      title: t('連一條引用邊：H 的預測會倒向哪邊？', 'Add a citation: which way does H’s prediction tip?'),
      body: [
        t(
          'H 同時連到兩邊的鄰居，預測搖擺不定。連上 H–A 這條引用邊，看 H 的鄰居組成如何改變。',
          'H links to neighbors on both sides and its prediction wavers. Add the citation H–A and watch H’s neighborhood change.',
        ),
      ],
      scene: scene({
        edges: [...citeEdges, { from: 'H', to: 'A', dashed: true, tone: 'accent' }],
        highlightNodeIds: ['H'],
        caption: t('虛線：候選引用邊 H–A，連上後 H 多了一個 ML 鄰居', 'Dashed: candidate citation H–A; adding it gives H an ML neighbor'),
      }),
      interaction: {
        kind: 'edge-editing',
        id: 'l6-i6',
        conceptTag: 'edge-changes-prediction',
        goal: t('點 H 再點 A，連上引用邊', 'Tap H, then A, to add the citation'),
        focusNodeId: 'H',
        highlightHops: 1,
        goalCondition: { type: 'edge-present', pair: ['H', 'A'] },
        initialAnnotation: t('H 的鄰居是 E、D、B、C、G，DB 標籤節點 E 在其中，ML 訊號只能繞道而來。連上 H–A 之後，聚合的天平會怎麼動？', 'H’s neighbors are E, D, B, C, G — including DB-labeled E, while ML signal only arrives indirectly. Once H–A is added, how does the aggregation balance move?'),
        changedAnnotation: t('H 現在直接連到 ML 標籤節點 A：下一層聚合裡多了一份一手的 ML 訊號，H 的表示被拉向藍色，預測跟著倒向 ML。', 'H now links directly to ML-labeled A: the next aggregation includes first-hand ML signal, H’s representation is pulled toward blue, and its prediction tips toward ML.'),
        discovery: t(
          'GCN 的預測是鄰居的函數：改一條邊，聚合就改，預測就跟著改。這也是它對圖結構敏感、且必須整張圖一起算的原因，伏筆在下一步。',
          'A GCN prediction is a function of the neighborhood: change one edge and the aggregate — hence the prediction — changes with it. That is also why it is sensitive to structure and must process the whole graph at once — foreshadowed next.',
        ),
      },
    },
    {
      id: 'l6-s7',
      category: 'problem',
      shortLabel: t('只能直推', 'Transductive only'),
      title: t('切換：新論文來了，GCN 怎麼辦？', 'Flip: a new paper arrives — what does GCN do?'),
      body: [
        t(
          'GCN 訓練時整張圖都在場（直推式 transductive）。切換看新節點加入時發生什麼事。',
          'GCN trains with the whole graph present (transductive). Flip and see what happens when a new node arrives.',
        ),
      ],
      scene: scene({
        nodes: [
          ...citeNodes,
          { id: 'Z', x: 565, y: 70, label: 'Z', sublabel: 'new paper', tone: 'warn' as const },
        ],
        edges: [...citeEdges, { from: 'E', to: 'Z', dashed: true, tone: 'warn' as const }],
        caption: t('新論文 Z（虛線邊）：訓練時它不在圖裡', 'New paper Z (dashed edge): it was not in the graph during training'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l6-i7',
        conceptTag: 'transductive-limit',
        goal: t('兩種情境都看過', 'See both situations'),
        modes: [
          {
            id: 'transductive',
            label: t('(a) 訓練時的圖', '(a) The training graph'),
            frame: {
              annotation: t('Â 是用整張訓練圖算好的固定矩陣，H = ÂXW 一次算完所有節點。節點集合在訓練前就凍結了。', 'Â is a fixed matrix computed from the whole training graph; H = ÂXW computes all nodes at once. The node set froze before training began.'),
              scene: {
                panelLabel: '(a)',
                highlightNodeIds: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
                notation: 'H = Â X W  (fixed Â)',
              },
            },
          },
          {
            id: 'new-node',
            label: t('(b) 新節點 Z 加入', '(b) New node Z arrives'),
            frame: {
              annotation: t('Z 加入後，Â 的維度變了、E 的度數變了、正規化係數全要重算，實務上等於重新訓練。每天有新論文的真實系統受不了這個。', 'Once Z arrives, Â changes dimension, E’s degree changes, and every normalization coefficient must be recomputed — in practice, retraining. A real system with new papers daily cannot afford that.'),
              scene: {
                panelLabel: '(b)',
                highlightNodeIds: ['Z', 'E'],
                notation: 'Â changes → retrain?',
              },
            },
          },
        ],
        discovery: t(
          'GCN 只能在看過的圖上運作。新節點每天都在出現，怎麼辦？需要一個學「聚合函數」而不是學「這張圖的表示」的模型，下一課的 GraphSAGE。',
          'GCN only works on the graph it trained on. New nodes arrive every day — then what? We need a model that learns an aggregation function rather than this graph’s representations — next lesson’s GraphSAGE.',
        ),
      },
    },
    {
      id: 'l6-s8',
      category: 'mechanism',
      shortLabel: t('公式，一眼看懂', 'The formula, at a glance'),
      title: t('GCN 一層寫成一行，點句子對照圖', 'One GCN layer in one line — tap lines to match the figure'),
      body: [
        t(
          '你已經操作過每個零件了。點下面的句子，把公式和圖對起來。',
          'You have operated every part already. Tap the lines to match formula to figure.',
        ),
      ],
      code: 'H^(k+1) = σ( Â H^(k) W^(k) ),   Â = D̃^-1/2 (A+I) D̃^-1/2',
      notes: [
        {
          text: t('A + I：鄰接矩陣加 self-loop，保住自己的特徵（步驟 2 切換過）。', 'A + I: adjacency plus self-loops — preserving your own feature (flipped in step 2).'),
          nodeIds: ['A'],
        },
        {
          text: t('D̃^-1/2 … D̃^-1/2：對稱正規化，hub 不能對所有人同時大聲（步驟 3）。', 'D̃^-1/2 … D̃^-1/2: symmetric normalization; a hub cannot shout at everyone at once (step 3).'),
          nodeIds: ['A', 'B', 'D'],
          edgeKeys: ['A->B', 'A->D'],
        },
        {
          text: t('Â H^(k)：一次矩陣乘法 = 所有節點同時聚合鄰居，訊息傳遞的矩陣寫法。', 'Â H^(k): one matrix multiply = every node aggregating neighbors simultaneously — message passing in matrix form.'),
          nodeIds: ['B', 'C', 'D', 'E', 'F', 'G', 'H'],
        },
        {
          text: t('W^(k) 與 σ：可學習的特徵變換加非線性。疊 2 層是甜蜜點（步驟 5 拉過）。', 'W^(k) and σ: learnable feature transform plus nonlinearity. Two layers is the sweet spot (dragged in step 5).'),
          nodeIds: ['A', 'E'],
        },
      ],
      scene: scene({
        panelLabel: '(a)',
        panelTitle: t('GCN 一層', 'One GCN layer'),
        highlightNodeIds: ['A'],
        messages: [{ from: 'B', to: 'A' }, { from: 'D', to: 'A' }],
        notation: 'Â = D̃^-1/2 (A+I) D̃^-1/2',
        caption: t('公式的每個符號，都對應你操作過的一個動作', 'Every symbol corresponds to an action you have operated'),
      }),
    },
    {
      id: 'l6-s9',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：簡單，是最強的武器', 'Recap: simplicity as the strongest weapon'),
      body: [
        t('點下面的句子回顧 GCN 為什麼引爆了整個領域。', 'Tap the lines to recap why GCN ignited the field.'),
      ],
      notes: [
        {
          text: t('譜卷積砍到一階、參數綁定、重正規化：剩下的就是正規化鄰居聚合（步驟 1 拖過五步簡化）。', 'Spectral convolution cut to first order, parameters tied, renormalized: what remains is normalized neighbor aggregation (the five cuts, scrubbed in step 1).'),
          nodeIds: ['A', 'B', 'D'],
          edgeKeys: ['A->B', 'A->D'],
        },
        {
          text: t('半監督 + 2 層：少數標籤沿引用邊傳播，全圖一起學（步驟 4–5）。', 'Semi-supervised + 2 layers: few labels propagate along citations; the whole graph learns together (steps 4–5).'),
          nodeIds: ['A', 'E'],
        },
        {
          text: t('代價：直推式，新節點來了就要重算 Â、近乎重訓（步驟 7）。', 'The price: transductive — a new node forces Â recomputation, near-retraining (step 7).'),
          nodeIds: ['F', 'G', 'H'],
        },
      ],
      callout: {
        title: t('下一課：GraphSAGE 與歸納學習', 'Next: GraphSAGE and inductive learning'),
        body: t(
          'GCN 只能在看過的圖上運作。新節點每天都在出現，怎麼辦？GraphSAGE（2017）改學聚合函數本身，並採樣固定數量的鄰居，讓模型能處理沒看過的節點，像一般 ML 模型一樣泛化。',
          'GCN only works on the graph it trained on. New nodes arrive every day — then what? GraphSAGE (2017) learns the aggregator itself and samples a fixed number of neighbors, so the model handles unseen nodes — generalizing like an ordinary ML model.',
        ),
      },
      scene: scene({
        nodes: diffusedNodes(2),
        caption: t('2 層 GCN 之後：標籤訊號傳遍引用圖', 'After 2 GCN layers: label signal has spread across the citation graph'),
      }),
    },
  ],
};
