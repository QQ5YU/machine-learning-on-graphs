import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 5 — spectral convolution: Bruna (2014) defines convolution
 * through the graph Laplacian's eigenvectors; ChebNet (2016) makes
 * it local and cheaper with Chebyshev polynomials. Beautiful, but
 * still expensive and rigid — setting up GCN's simplification.
 */

const baseNodes: SceneNode[] = [
  { id: 'A', x: 320, y: 200, label: 'A', sublabel: 'x_A = 10', tone: 'accent' },
  { id: 'B', x: 185, y: 110, label: 'B', sublabel: 'x_B = 2' },
  { id: 'C', x: 455, y: 110, label: 'C', sublabel: 'x_C = 4' },
  { id: 'D', x: 320, y: 330, label: 'D', sublabel: 'x_D = 9' },
  { id: 'E', x: 85, y: 260, label: 'E', sublabel: 'x_E = 1', tone: 'muted' },
  { id: 'F', x: 555, y: 260, label: 'F', sublabel: 'x_F = 3', tone: 'muted' },
  { id: 'G', x: 140, y: 345, label: 'G', sublabel: 'x_G = 6', tone: 'muted' },
  { id: 'H', x: 500, y: 345, label: 'H', sublabel: 'x_H = 5', tone: 'muted' },
];

const baseEdges = [
  { from: 'A', to: 'B' }, { from: 'A', to: 'C' }, { from: 'A', to: 'D' },
  { from: 'B', to: 'E' }, { from: 'B', to: 'G' },
  { from: 'C', to: 'F' }, { from: 'C', to: 'H' },
  { from: 'D', to: 'G' }, { from: 'D', to: 'H' },
  { from: 'E', to: 'G' }, { from: 'F', to: 'H' },
];

const scene = (over: Partial<Scene> = {}): Scene => ({
  nodes: baseNodes,
  edges: baseEdges,
  ...over,
});

/* Signal values on the base graph, for Laplacian readouts.
 * (Lx)_v = deg(v)·x_v − Σ_{u∈N(v)} x_u, computed by hand here. */
const signal: Record<string, number> = {
  A: 10, B: 2, C: 4, D: 9, E: 1, F: 3, G: 6, H: 5,
};
const adjacency: Record<string, string[]> = {};
for (const n of baseNodes) adjacency[n.id] = [];
for (const e of baseEdges) {
  adjacency[e.from].push(e.to);
  adjacency[e.to].push(e.from);
}
const laplacianAt = (id: string): number =>
  adjacency[id].length * signal[id] -
  adjacency[id].reduce((s, u) => s + signal[u], 0);

/* Frequency slider: a path graph of 8 nodes carrying the signal
 * cos(π·k·i/7) — an eigenvector-like wave. k = 0 is constant
 * (smoothest), larger k oscillates faster. Colors interpolate
 * blue (−1) → pale (0) → red (+1); meter = Dirichlet energy
 * Σ(x_i − x_j)² over edges, computed from the signal itself. */
const pathIds = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8'];
const pathEdges = pathIds.slice(1).map((id, i) => ({
  from: pathIds[i],
  to: id,
}));
const waveValue = (k: number, i: number): number =>
  Math.cos((Math.PI * k * i) / 7);
const waveColor = (v: number): string => {
  const lo = [90, 130, 200];
  const mid = [235, 232, 225];
  const hi = [215, 110, 80];
  const mix = (a: number[], b: number[], s: number) =>
    a.map((c, j) => Math.round(c + (b[j] - c) * s));
  const rgb = v < 0 ? mix(mid, lo, -v) : mix(mid, hi, v);
  return `rgb(${rgb.join(',')})`;
};
const waveNodes = (k: number): SceneNode[] =>
  pathIds.map((id, i) => ({
    id,
    x: 70 + i * 72,
    y: 200,
    label: `${i + 1}`,
    sublabel: waveValue(k, i).toFixed(2),
    fill: waveColor(waveValue(k, i)),
  }));
const dirichlet = (k: number): number => {
  let s = 0;
  for (let i = 0; i < 7; i++) {
    const d = waveValue(k, i) - waveValue(k, i + 1);
    s += d * d;
  }
  return s;
};
const dirichletPct = (k: number): number =>
  Math.round((dirichlet(k) / dirichlet(4)) * 100);
const waveNotes = [
  t('k = 0：所有節點同值（常數訊號）。相鄰差異為零，這是最「平滑」的訊號，對應最小特徵值 λ = 0。', 'k = 0: every node equal (constant signal). Neighbor differences are zero — the smoothest possible signal, eigenvalue λ = 0.'),
  t('k = 1：訊號緩緩地從 +1 降到 −1。相鄰節點很接近，整體像一座緩坡。', 'k = 1: the signal eases from +1 down to −1. Neighbors stay close; the whole thing is one gentle slope.'),
  t('k = 2：兩個波峰波谷。相鄰差異變大，訊號開始「粗糙」。', 'k = 2: two peaks and troughs. Neighbor differences grow; the signal turns rougher.'),
  t('k = 3：振盪更密。紅藍交替越來越頻繁，高頻成分。', 'k = 3: denser oscillation. Red-blue alternation quickens — high-frequency content.'),
  t('k = 4：幾乎每個節點都和鄰居相反。這是圖上能承載的最粗糙訊號，對應大特徵值。', 'k = 4: nearly every node opposes its neighbors. The roughest signal this graph can carry, at a large eigenvalue.'),
];

/* ChebNet hop radius: BFS layers from A on the base graph. */
const hopSets: string[][] = [
  ['A'],
  ['A', 'B', 'C', 'D'],
  ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
  ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
];
const hopNotes = [
  t('K = 0：多項式只有常數項，濾波器只看節點自己，沒有鄰居資訊。', 'K = 0: the polynomial is a constant term only; the filter sees just the node itself — no neighbor information.'),
  t('K = 1：一次多項式 = 自己 + 一跳鄰居。這正是之後 GCN 的形狀，先記住它。', 'K = 1: a first-order polynomial = self + 1-hop neighbors. Exactly the shape GCN will take — remember it.'),
  t('K = 2：兩跳鄰居進來了（這張小圖已經全覆蓋）。感受野半徑 = K，和疊 K 層同理。', 'K = 2: 2-hop neighbors join (this small graph is already fully covered). Receptive-field radius = K, like stacking K layers.'),
  t('K = 3：半徑再擴大，但這張圖已經沒有更遠的節點了。真實大圖上，K 就是你願意付的計算半徑。', 'K = 3: the radius grows again, but this graph has nothing farther. On a real large graph, K is the compute radius you are willing to pay for.'),
];

/* Low-pass demo: neighbor-mean smoothing of the base signal. */
const smoothed = (id: string): number => {
  const ids = [id, ...adjacency[id]];
  return ids.reduce((s, u) => s + signal[u], 0) / ids.length;
};

export const lesson05: Lesson = {
  id: 'lesson-05',
  steps: [
    {
      id: 'l5-s1',
      category: 'problem',
      shortLabel: t('沒有格子', 'No grid'),
      title: t('切換：影像有格子，圖沒有', 'Flip: images have a grid, graphs do not'),
      body: [
        t(
          'CNN 的卷積靠三件事：固定的格子、可以平移的 kernel、每個位置相同的鄰居形狀。切換到圖，看看哪一件還成立。',
          'CNN convolution rests on three things: a fixed grid, a translatable kernel, the same neighborhood shape everywhere. Flip to a graph and see which survive.',
        ),
      ],
      scene: scene({
        caption: t('圖：鄰居數量與形狀每個節點都不同', 'Graph: every node has a different neighborhood size and shape'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l5-i1',
        conceptTag: 'no-translation',
        goal: t('兩種結構都看過', 'See both structures'),
        modes: [
          {
            id: 'grid',
            label: t('(a) 影像格子', '(a) Image grid'),
            frame: {
              annotation: t('格子上每個像素都有恰好 4 個鄰居（上下左右），kernel 滑到哪都一樣，平移有定義，卷積有定義。', 'On a grid every pixel has exactly 4 neighbors (up/down/left/right) and the kernel looks the same wherever it slides — translation is defined, so convolution is defined.'),
              scene: {
                panelLabel: '(a)',
                nodes: [0, 1, 2].flatMap((r) =>
                  [0, 1, 2].map((c) => ({
                    id: `g${r}${c}`,
                    x: 220 + c * 100,
                    y: 100 + r * 100,
                    label: `${r},${c}`,
                    tone:
                      r === 1 && c === 1
                        ? ('accent' as const)
                        : ('default' as const),
                  })),
                ),
                edges: [
                  { from: 'g00', to: 'g01' }, { from: 'g01', to: 'g02' },
                  { from: 'g10', to: 'g11' }, { from: 'g11', to: 'g12' },
                  { from: 'g20', to: 'g21' }, { from: 'g21', to: 'g22' },
                  { from: 'g00', to: 'g10' }, { from: 'g10', to: 'g20' },
                  { from: 'g01', to: 'g11' }, { from: 'g11', to: 'g21' },
                  { from: 'g02', to: 'g12' }, { from: 'g12', to: 'g22' },
                ],
                highlightNodeIds: ['g11', 'g01', 'g21', 'g10', 'g12'],
                notation: 'kernel 3×3, shift anywhere',
              },
            },
          },
          {
            id: 'graph',
            label: t('(b) 圖', '(b) Graph'),
            frame: {
              annotation: t('圖上 A 有 3 個鄰居、E 只有 2 個，形狀各異，也沒有「往右移一格」這回事。kernel 無處安放，卷積必須重新定義。', 'On the graph A has 3 neighbors, E has 2, shapes all differ, and there is no "shift one cell right". The kernel has nowhere to sit — convolution must be redefined.'),
              scene: {
                panelLabel: '(b)',
                highlightNodeIds: ['A', 'B', 'C', 'D'],
                notation: 'deg(A)=3, deg(E)=2, no shift',
              },
            },
          },
        ],
        discovery: t(
          '空間域的卷積搬不過來。Bruna 等人（2014）的轉念：去頻率域定義。訊號處理裡，卷積 = 頻率域逐點相乘，只要圖有「頻率」，卷積就有定義。',
          'Spatial convolution does not transplant. Bruna et al. (2014) changed domain: define it in the frequency domain. In signal processing, convolution = pointwise multiplication in frequency — if a graph has "frequencies", convolution is defined.',
        ),
      },
    },
    {
      id: 'l5-s2',
      category: 'mechanism',
      shortLabel: t('圖拉普拉斯', 'Graph Laplacian'),
      title: t('探測：L = D − A 在量什麼？', 'Probe: what does L = D − A measure?'),
      body: [
        t(
          '圖的頻率來自拉普拉斯矩陣 L = D − A（D 是度數對角矩陣）。點節點看 (Lx)_v：它比較節點和鄰居平均差多少。',
          'Graph frequencies come from the Laplacian L = D − A (D the degree diagonal). Tap nodes to see (Lx)_v: how far a node sits from its neighbor average.',
        ),
      ],
      code: '(Lx)_v = deg(v)·x_v − Σ_{u∈N(v)} x_u',
      scene: scene({
        panelLabel: '(a)',
        panelTitle: t('圖訊號 x', 'Graph signal x'),
        notation: 'L = D − A',
        caption: t('訊號 x 掛在節點上；L 量測每個節點與鄰居的不一致程度', 'Signal x lives on nodes; L measures each node’s disagreement with its neighbors'),
      }),
      interaction: {
        kind: 'probe',
        id: 'l5-i2',
        conceptTag: 'laplacian-intuition',
        goal: t('探測 A 和至少兩個其他節點', 'Probe A and at least two other nodes'),
        minProbes: 3,
        targetNodeIds: ['A'],
        initialAnnotation: t('點節點：讀出它的 (Lx) 值，自己乘度數，減鄰居總和。', 'Tap a node: read its (Lx) — degree times itself, minus the neighbor sum.'),
        nodeNotes: Object.fromEntries(
          baseNodes.map((n) => {
            const nbs = adjacency[n.id];
            const nbSum = nbs.reduce((s, u) => s + signal[u], 0);
            return [
              n.id,
              t(
                `${n.id}：x = ${signal[n.id]}，鄰居 ${nbs.join('、')} 總和 ${nbSum}。(Lx) = ${nbs.length}×${signal[n.id]} − ${nbSum} = ${laplacianAt(n.id)}。${Math.abs(laplacianAt(n.id)) >= 10 ? '和鄰居差很多，訊號在這裡很「粗糙」。' : '和鄰居接近，訊號在這裡平滑。'}`,
                `${n.id}: x = ${signal[n.id]}, neighbors ${nbs.join(', ')} sum to ${nbSum}. (Lx) = ${nbs.length}×${signal[n.id]} − ${nbSum} = ${laplacianAt(n.id)}. ${Math.abs(laplacianAt(n.id)) >= 10 ? 'Far from its neighbors — the signal is rough here.' : 'Close to its neighbors — the signal is smooth here.'}`,
              ),
            ];
          }),
        ),
        discovery: t(
          'L 是「不一致量測器」：訊號越平滑，Lx 越接近零。它的特徵向量就是圖上的傅立葉基底，下一步親手拉出頻率。',
          'L is a disagreement meter: the smoother the signal, the closer Lx is to zero. Its eigenvectors are the Fourier basis on the graph — next, drag the frequency yourself.',
        ),
      },
    },
    {
      id: 'l5-s3',
      category: 'explore',
      shortLabel: t('圖上的頻率', 'Frequency on a graph'),
      title: t('拉動頻率 k：從平滑到振盪', 'Drag frequency k: from smooth to oscillating'),
      body: [
        t(
          '一條路徑圖，訊號是特徵向量式的波。拉動 k，看「頻率」在圖上長什麼樣子（顏色 = 訊號值）。',
          'A path graph carrying an eigenvector-like wave. Drag k and see what "frequency" looks like on a graph (color = signal value).',
        ),
      ],
      scene: {
        nodes: waveNodes(0),
        edges: pathEdges,
        caption: t('路徑圖上的波：k 越大，相鄰節點差異越大', 'Waves on a path graph: larger k, larger neighbor differences'),
        notation: 'x_i = cos(π·k·i/7)',
      },
      interaction: {
        kind: 'slider-experiment',
        id: 'l5-i3',
        conceptTag: 'graph-frequency',
        goal: t('把 k 拉到最大，讓相鄰節點幾乎全相反', 'Drag k to the max until neighbors nearly all oppose each other'),
        paramLabel: t('頻率 k', 'Frequency k'),
        min: 0,
        max: 4,
        step: 1,
        initial: 0,
        valuePrefix: 'k = ',
        goalAt: 4,
        meter: {
          label: t('粗糙度 Σ(x_i−x_j)²', 'Roughness Σ(x_i−x_j)²'),
          values: Object.fromEntries(
            [0, 1, 2, 3, 4].map((k) => [k, dirichletPct(k)]),
          ),
        },
        frames: Object.fromEntries(
          [0, 1, 2, 3, 4].map((k) => [
            k,
            {
              annotation: waveNotes[k],
              scene: {
                nodes: waveNodes(k),
                notation: `k = ${k} · roughness ${dirichletPct(k)}%`,
              },
            },
          ]),
        ),
        discovery: t(
          '頻率 = 相鄰差異的大小，特徵值 λ 正是它的度量：λ 小 = 平滑的低頻，λ 大 = 振盪的高頻。任何圖訊號都能分解成這些波的組合，這就是圖傅立葉轉換。',
          'Frequency = how much neighbors differ, and the eigenvalue λ measures exactly that: small λ is smooth low frequency, large λ is oscillating high frequency. Any graph signal decomposes into these waves — the graph Fourier transform.',
        ),
      },
    },
    {
      id: 'l5-s4',
      category: 'mechanism',
      shortLabel: t('譜卷積四步', 'Spectral convolution in four steps'),
      title: t('拖動時間軸：Bruna 的譜卷積怎麼算', 'Scrub: how Bruna’s spectral convolution computes'),
      body: [
        t(
          '有了頻率，卷積照訊號處理的老配方：轉到頻率域、逐點乘上濾波器、轉回來。拖動看四步。',
          'With frequencies in hand, convolution follows the classic signal-processing recipe: transform to frequency, multiply pointwise by a filter, transform back. Scrub the four steps.',
        ),
      ],
      scene: scene({
        caption: t('譜卷積：訊號在節點域與頻率域之間往返', 'Spectral convolution: the signal travels between node domain and frequency domain'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l5-i4',
        conceptTag: 'spectral-convolution',
        goal: t('把四步拖完', 'Scrub through all four steps'),
        frames: [
          {
            label: t('(a) 節點域訊號', '(a) Node-domain signal'),
            annotation: t('輸入：每個節點一個特徵值 x。目標是學一個「卷積」把它變成新表示。', 'Input: one feature value x per node. The goal is a learned "convolution" turning it into new representations.'),
            scene: {
              panelLabel: '(a)',
              highlightNodeIds: ['A'],
              notation: 'x (on nodes)',
            },
          },
          {
            label: t('(b) 圖傅立葉轉換', '(b) Graph Fourier transform'),
            annotation: t('先做特徵分解 L = UΛUᵀ，再用 Uᵀ 把訊號投影到特徵向量上，每個頻率成分有多強，一目了然。這一步要先算出全部特徵向量。', 'First eigendecompose L = UΛUᵀ, then project the signal onto eigenvectors with Uᵀ — how much of each frequency is present. This step needs every eigenvector computed up front.'),
            scene: {
              panelLabel: '(b)',
              nodes: baseNodes.map((n) => ({
                ...n,
                sublabel: `û_${n.id}`,
                tone: 'muted' as const,
              })),
              notation: 'x̂ = Uᵀx,  L = UΛUᵀ',
            },
          },
          {
            label: t('(c) 乘上濾波器', '(c) Multiply by the filter'),
            annotation: t('每個頻率乘上一個可學習的權重 g_θ(λ)：放大某些頻率、壓掉其他的。這就是「卷積核」在譜域的樣子，每個頻率一個自由參數。', 'Each frequency is scaled by a learnable weight g_θ(λ): amplify some, suppress others. This is the convolution kernel in the spectral domain — one free parameter per frequency.'),
            scene: {
              panelLabel: '(c)',
              nodes: baseNodes.map((n) => ({
                ...n,
                sublabel: `g(λ)·û_${n.id}`,
                tone: 'accent' as const,
              })),
              notation: 'g_θ(Λ) x̂',
            },
          },
          {
            label: t('(d) 轉回節點域', '(d) Back to node domain'),
            annotation: t('用 U 轉回來，得到每個節點的新表示。整條公式：y = U g_θ(Λ) Uᵀ x。理論完整，但每一步都繞不開那組特徵向量 U。', 'Transform back with U for new per-node representations. The full formula: y = U g_θ(Λ) Uᵀ x. The theory is complete — but every step goes through that eigenvector matrix U.'),
            scene: {
              panelLabel: '(d)',
              nodes: baseNodes.map((n) => ({ ...n, sublabel: `y_${n.id}` })),
              highlightNodeIds: ['A', 'B', 'C', 'D'],
              notation: 'y = U g_θ(Λ) Uᵀ x',
            },
          },
        ],
        discovery: t(
          '卷積在圖上有定義了，而且是端到端可學習的函數，上一課缺的東西補上了。但代價藏在 U 裡：特徵分解貴、濾波器不局部、還綁死在這張圖上。',
          'Convolution is now defined on graphs, as an end-to-end learnable function — last lesson’s missing piece. But the cost hides in U: eigendecomposition is expensive, the filter is not local, and it is welded to this one graph.',
        ),
      },
    },
    {
      id: 'l5-s5',
      category: 'mechanism',
      shortLabel: t('ChebNet 多項式', 'ChebNet polynomials'),
      title: t('拉動階數 K：濾波器的半徑', 'Drag order K: the filter’s radius'),
      body: [
        t(
          'ChebNet（2016）的關鍵轉念：濾波器寫成特徵值的 K 次多項式 g(λ) ≈ Σ θ_k λ^k。多項式作用在 L 上，自動變成 K 跳鄰居的加權。拉動 K 看半徑。',
          'ChebNet (2016) had the key idea: write the filter as a degree-K polynomial in the eigenvalue, g(λ) ≈ Σ θ_k λ^k. Applied to L, it automatically becomes a weighting of K-hop neighbors. Drag K and watch the radius.',
        ),
      ],
      code: 'y = Σ_{k=0..K} θ_k · T_k(L̃) x',
      scene: scene({
        caption: t('亮起來的範圍 = K 次多項式濾波器看得到的節點', 'The lit region = what a degree-K polynomial filter can see'),
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l5-i5',
        conceptTag: 'chebnet-locality',
        goal: t('把 K 拉到 2，讓兩跳鄰居進來', 'Drag K to 2 and bring in the 2-hop neighbors'),
        paramLabel: t('多項式階數 K', 'Polynomial order K'),
        min: 0,
        max: 3,
        step: 1,
        initial: 0,
        valuePrefix: 'K = ',
        goalAt: 2,
        frames: Object.fromEntries(
          [0, 1, 2, 3].map((k) => [
            k,
            {
              annotation: hopNotes[k],
              scene: {
                highlightNodeIds: hopSets[k],
                nodes: baseNodes.map((n) => ({
                  ...n,
                  tone: hopSets[k].includes(n.id)
                    ? ('accent' as const)
                    : ('muted' as const),
                })),
                notation: `radius = ${k} hop${k === 1 ? '' : 's'}`,
              },
            },
          ]),
        ),
        discovery: t(
          '多項式把譜濾波器變回了局部操作：K 階 = K 跳，而且完全不用算特徵向量，直接對稀疏的 L 做矩陣乘法。這是譜方法走向實用的關鍵一步。',
          'The polynomial turns the spectral filter back into a local operation: degree K = K hops, with no eigenvectors at all — just sparse multiplications by L. The key step that made spectral methods practical.',
        ),
      },
    },
    {
      id: 'l5-s6',
      category: 'explore',
      shortLabel: t('成本對照', 'Cost comparison'),
      title: t('切換：全特徵分解 vs Chebyshev 近似', 'Flip: full eigendecomposition vs Chebyshev approximation'),
      body: [
        t(
          '同一個譜卷積，兩種算法的成本天差地遠。切換比較，注意哪一個隨圖變大而爆炸。',
          'The same spectral convolution, two algorithms with wildly different costs. Flip and compare — note which one explodes as the graph grows.',
        ),
      ],
      scene: scene({
        caption: t('成本差異不在公式，在算法：稠密的 U vs 稀疏的 L', 'The cost difference is not the formula but the algorithm: dense U vs sparse L'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l5-i6',
        conceptTag: 'spectral-cost',
        goal: t('兩種算法都看過', 'See both algorithms'),
        modes: [
          {
            id: 'full',
            label: t('(a) Bruna 全分解', '(a) Bruna: full decomposition'),
            frame: {
              annotation: t('先算全部特徵向量：O(n³) 時間、O(n²) 記憶體，U 是稠密矩陣，之後每次乘法也是 O(n²)。圖有一百萬節點時，這條路直接結束。', 'Compute all eigenvectors first: O(n³) time, O(n²) memory, U dense, and every later multiply O(n²). At a million nodes, this route simply ends.'),
              scene: {
                panelLabel: '(a)',
                nodes: baseNodes.map((n) => ({ ...n, tone: 'warn' as const })),
                notation: 'U dense: O(n³) + O(n²)',
              },
              metrics: [
                { label: t('前置成本', 'Up-front cost'), value: 'O(n³)', tone: 'warn' },
                { label: t('每次套用', 'Per application'), value: 'O(n²)', tone: 'warn' },
                { label: t('局部性', 'Locality'), value: 'global' },
              ],
            },
          },
          {
            id: 'cheb',
            label: t('(b) ChebNet 多項式', '(b) ChebNet polynomial'),
            frame: {
              annotation: t('不算特徵向量：遞迴地乘上稀疏的 L，K 次。成本 O(K·|E|)，只和邊數成正比，濾波器還自動局部化。', 'No eigenvectors: multiply by the sparse L recursively, K times. Cost O(K·|E|) — proportional to edges only, and the filter localizes automatically.'),
              scene: {
                panelLabel: '(b)',
                highlightNodeIds: ['A', 'B', 'C', 'D'],
                notation: 'sparse L: O(K·|E|)',
              },
              metrics: [
                { label: t('前置成本', 'Up-front cost'), value: 'O(1)', tone: 'success' },
                { label: t('每次套用', 'Per application'), value: 'O(K·|E|)', tone: 'success' },
                { label: t('局部性', 'Locality'), value: 'K hops', tone: 'success' },
              ],
            },
          },
        ],
        discovery: t(
          'ChebNet 把成本從「圖大小的立方」降到「邊數的線性倍」。但它還帶著 K+1 個參數和遞迴多項式的複雜度，下一課會看到，還能再簡化一大步。',
          'ChebNet cut the cost from cubic in graph size to linear in edges. But it still carries K+1 parameters and polynomial-recursion complexity — next lesson shows one more big simplification.',
        ),
      },
    },
    {
      id: 'l5-s7',
      category: 'case',
      shortLabel: t('低通濾波', 'Low-pass filtering'),
      title: t('切換：壓掉高頻，訊號變平滑', 'Flip: suppress high frequencies, smooth the signal'),
      body: [
        t(
          '譜濾波器最直觀的用途：低通，保留平滑成分、壓掉振盪成分。切換看原始訊號與平滑後的對照（示意值）。',
          'The most intuitive spectral filter: low-pass — keep smooth components, suppress oscillating ones. Flip between the raw signal and its smoothed version (illustrative values).',
        ),
      ],
      scene: scene({
        caption: t('原始訊號：A = 10、D = 9，和鄰居差很多', 'Raw signal: A = 10, D = 9, far from their neighbors'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l5-i7',
        conceptTag: 'low-pass',
        goal: t('原始與平滑都看過', 'See raw and smoothed'),
        modes: [
          {
            id: 'raw',
            label: t('(a) 原始訊號', '(a) Raw signal'),
            frame: {
              annotation: t('A = 10 但鄰居只有 2、4、9；D = 9 但鄰居是 10、6、5。高頻成分很強，訊號粗糙。', 'A = 10 with neighbors 2, 4, 9; D = 9 with neighbors 10, 6, 5. Strong high-frequency content — a rough signal.'),
              scene: { panelLabel: '(a)', notation: 'x (rough)' },
            },
          },
          {
            id: 'smoothed',
            label: t('(b) 低通之後', '(b) After low-pass'),
            frame: {
              annotation: t(
                `每個節點被拉向鄰居平均：A 從 10 變 ${smoothed('A').toFixed(1)}，D 從 9 變 ${smoothed('D').toFixed(1)}。這正是「鄰居聚合」的譜域解釋，記住這個畫面。`,
                `Each node is pulled toward its neighbor mean: A goes 10 → ${smoothed('A').toFixed(1)}, D goes 9 → ${smoothed('D').toFixed(1)}. This is the spectral reading of neighbor aggregation — remember this picture.`,
              ),
              scene: {
                panelLabel: '(b)',
                nodes: baseNodes.map((n) => ({
                  ...n,
                  sublabel: `y_${n.id} = ${smoothed(n.id).toFixed(1)}`,
                })),
                notation: 'y = lowpass(x) ≈ neighbor mean',
              },
            },
          },
        ],
        discovery: t(
          '低通濾波在節點域看起來就是鄰居平均。譜理論和訊息傳遞在這裡相遇了，GCN 的簡化正是沿著這條縫切下去。',
          'In the node domain, low-pass filtering looks exactly like neighbor averaging. Spectral theory and message passing meet here — GCN’s simplification cuts precisely along this seam.',
        ),
      },
    },
    {
      id: 'l5-s8',
      category: 'problem',
      shortLabel: t('基底綁死圖', 'Basis welded to the graph'),
      title: t('連一條邊：傅立葉基底還能用嗎？', 'Add an edge: is the Fourier basis still valid?'),
      body: [
        t(
          '特徵向量是這張圖專屬的。連上 A–H，圖變了，原本算好的 U 和在它上面學的濾波器會怎樣？',
          'Eigenvectors belong to this specific graph. Add A–H and the graph changes — what happens to the precomputed U and the filter learned on it?',
        ),
      ],
      scene: scene({
        edges: [...baseEdges, { from: 'A', to: 'H', dashed: true, tone: 'accent' }],
        highlightNodeIds: ['A', 'H'],
        matrix: true,
        caption: t('虛線：新邊 A–H。L 變了，特徵向量全部要重算', 'Dashed: new edge A–H. L changed; every eigenvector must be recomputed'),
      }),
      interaction: {
        kind: 'edge-editing',
        id: 'l5-i8',
        conceptTag: 'basis-not-transferable',
        goal: t('點 A 再點 H，連上新邊', 'Tap A, then H, to add the edge'),
        focusNodeId: 'A',
        highlightHops: 1,
        showMatrix: true,
        goalCondition: { type: 'edge-present', pair: ['A', 'H'] },
        initialAnnotation: t('鄰接矩陣在旁邊。連上 A–H，看矩陣哪一格翻面，然後想想 L = D − A 跟著變了多少。', 'The adjacency matrix sits beside the graph. Add A–H and watch which cell flips — then consider how much L = D − A changed with it.'),
        changedAnnotation: t('一條邊，L 的四個位置跟著變（A、H 的度數與對應的非對角元）。特徵向量是全域量：整組 U 都失效，濾波器無法遷移到新圖。', 'One edge changes L in four places (A’s and H’s degrees plus the off-diagonal pair). Eigenvectors are global: the whole U is invalidated, and the filter cannot transfer to the new graph.'),
        discovery: t(
          '譜方法的僵硬在此：基底綁死單一圖結構。ChebNet 的多項式緩解了成本，但參數仍和這張圖的譜糾纏。問題變成：能不能簡化到只剩鄰居聚合，徹底擺脫譜？',
          'This is spectral rigidity: the basis is welded to one graph structure. ChebNet’s polynomial eased the cost, but its parameters still entangle with this graph’s spectrum. The question becomes: can we simplify down to plain neighbor aggregation and drop the spectrum entirely?',
        ),
      },
    },
    {
      id: 'l5-s9',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：漂亮的理論，昂貴的實作', 'Recap: beautiful theory, expensive practice'),
      body: [
        t('點下面的句子回顧譜卷積的功與過。', 'Tap the lines to recap spectral convolution’s gifts and costs.'),
      ],
      notes: [
        {
          text: t('L = D − A 量測鄰居不一致；它的特徵向量是圖傅立葉基底，特徵值是頻率（步驟 2–3 親手拉過）。', 'L = D − A measures neighbor disagreement; its eigenvectors are the graph Fourier basis and eigenvalues the frequencies (dragged by hand in steps 2–3).'),
          nodeIds: ['A', 'B', 'C', 'D'],
          edgeKeys: ['A->B', 'A->C', 'A->D'],
        },
        {
          text: t('Bruna（2014）用譜定義卷積：端到端函數誕生，但 O(n³) 且不局部。', 'Bruna (2014) defined convolution spectrally: an end-to-end function is born, but O(n³) and non-local.'),
          nodeIds: ['E', 'F', 'G', 'H'],
        },
        {
          text: t('ChebNet（2016）用 K 次多項式換來局部性與 O(K·|E|)；低通濾波看起來就是鄰居平均。', 'ChebNet (2016) traded a degree-K polynomial for locality and O(K·|E|); low-pass filtering looks like neighbor averaging.'),
          nodeIds: ['A'],
        },
      ],
      callout: {
        title: t('下一課：一次簡化改變領域', 'Next: one simplification changes the field'),
        body: t(
          '譜方法太貴了。能不能把它簡化到只剩鄰居聚合？Kipf & Welling（2017）把 ChebNet 砍到一階、只留一個參數，得到 GCN，簡單到讓整個領域爆發。',
          'Spectral methods were too expensive. Could they be simplified down to plain neighbor aggregation? Kipf & Welling (2017) cut ChebNet to first order with a single parameter and got GCN — simple enough to ignite the field.',
        ),
      },
      scene: scene({
        highlightNodeIds: ['A'],
        messages: [{ from: 'B', to: 'A' }, { from: 'C', to: 'A' }, { from: 'D', to: 'A' }],
        caption: t('譜卷積：理論地基打好了，實作等著被簡化', 'Spectral convolution: the theoretical foundation is laid; the implementation awaits simplification'),
      }),
    },
  ],
};
