import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 4 — two pre-GCN routes: recursive fixed-point GNNs
 * (Scarselli 2009, GGNN 2016) and shallow embeddings from random
 * walks (DeepWalk 2014, node2vec 2016). Each route is missing
 * something the other has.
 */

const baseNodes: SceneNode[] = [
  { id: 'A', x: 320, y: 200, label: 'A', sublabel: 'x_A', tone: 'accent' },
  { id: 'B', x: 185, y: 110, label: 'B', sublabel: 'x_B' },
  { id: 'C', x: 455, y: 110, label: 'C', sublabel: 'x_C' },
  { id: 'D', x: 320, y: 330, label: 'D', sublabel: 'x_D' },
  { id: 'E', x: 85, y: 260, label: 'E', tone: 'muted' },
  { id: 'F', x: 555, y: 260, label: 'F', tone: 'muted' },
  { id: 'G', x: 140, y: 345, label: 'G', tone: 'muted' },
  { id: 'H', x: 500, y: 345, label: 'H', tone: 'muted' },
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

const withSubs = (subs: Record<string, string>): SceneNode[] =>
  baseNodes.map((n) => ({ ...n, sublabel: subs[n.id] ?? n.sublabel }));

/* Fixed-point iteration: h values contract toward a limit.
 * Illustrative toy values, each round closing most of the gap. */
const fpRounds: Record<string, number>[] = [
  { A: 0.0, B: 0.0, C: 0.0, D: 0.0 },
  { A: 0.6, B: 0.45, C: 0.5, D: 0.35 },
  { A: 0.84, B: 0.72, C: 0.78, D: 0.62 },
  { A: 0.93, B: 0.86, C: 0.9, D: 0.79 },
  { A: 0.97, B: 0.93, C: 0.95, D: 0.88 },
];
const fpNodes = (r: number): SceneNode[] =>
  baseNodes.map((n) =>
    fpRounds[r][n.id] !== undefined
      ? { ...n, sublabel: `h = ${fpRounds[r][n.id].toFixed(2)}` }
      : { ...n, sublabel: undefined },
  );

/* Random-walk paths for the node2vec q slider. Index 0 = tiny q
 * (DFS-like, dives outward), index 4 = large q (BFS-like, stays
 * near the start). Paths are walks on baseEdges starting at A. */
const walkPaths: string[][] = [
  ['A', 'B', 'E', 'G', 'D', 'H', 'F'],
  ['A', 'B', 'G', 'D', 'A', 'C', 'F'],
  ['A', 'B', 'A', 'D', 'G', 'B', 'E'],
  ['A', 'B', 'A', 'C', 'A', 'D', 'A'],
  ['A', 'C', 'A', 'B', 'A', 'D', 'A'],
];
const qLabels = ['0.25', '0.5', '1', '2', '4'];
const walkScene = (idx: number): Partial<Scene> => {
  const path = walkPaths[idx];
  const order: Record<string, string> = {};
  path.forEach((id, i) => {
    order[id] = order[id] ? `${order[id]},${i}` : `${i}`;
  });
  return {
    nodes: baseNodes.map((n) => ({
      ...n,
      sublabel: order[n.id] ? `step ${order[n.id]}` : undefined,
      tone: path.includes(n.id) ? ('accent' as const) : ('muted' as const),
    })),
    highlightNodeIds: [...new Set(path)],
    highlightEdgeKeys: path.slice(1).map((id, i) => `${path[i]}->${id}`),
    notation: `q = ${qLabels[idx]}`,
  };
};
const walkNotes = [
  t('q = 0.25（很小）：走法討厭回頭，一路往外鑽 A→B→E→G→D→H→F，像 DFS，探索的是全域結構與社群角色。', 'q = 0.25 (tiny): the walk hates backtracking and dives outward A→B→E→G→D→H→F — DFS-like, exploring global structure and community roles.'),
  t('q = 0.5：還是偏向往外，但偶爾回訪 A。走訪範圍開始收縮。', 'q = 0.5: still outward-leaning, but revisits A once. The visited range starts shrinking.'),
  t('q = 1：不偏不倚的均勻隨機走法，這就是 DeepWalk 的走法。', 'q = 1: the unbiased uniform walk — exactly DeepWalk’s walk.'),
  t('q = 2：走法偏愛留在起點附近，A 被反覆回訪，像 BFS，探索的是局部鄰域。', 'q = 2: the walk prefers staying near the start, revisiting A again and again — BFS-like, exploring the local neighborhood.'),
  t('q = 4（很大）：幾乎只在 A 的一跳鄰居之間來回。上下文幾乎全是「同社群」的節點。', 'q = 4 (large): it bounces almost only among A’s 1-hop neighbors. The context is nearly all same-community nodes.'),
];

export const lesson04: Lesson = {
  id: 'lesson-04',
  steps: [
    {
      id: 'l4-s1',
      category: 'problem',
      shortLabel: t('固定點迭代', 'Fixed-point iteration'),
      title: t('拖動時間軸：2009 年的 GNN 一直迭代到不變', 'Scrub: the 2009 GNN iterates until nothing changes'),
      body: [
        t(
          '上一課的骨架是今天的答案。回到源頭：Scarselli 等人（2009）讓每個節點反覆用鄰居更新自己，直到狀態不再變化，固定點。拖動看 h 收斂。',
          'Last lesson’s skeleton is today’s answer. Rewind: Scarselli et al. (2009) let each node repeatedly update from neighbors until its state stops changing — a fixed point. Scrub and watch h converge.',
        ),
      ],
      scene: scene({
        caption: t('遞迴 GNN：同一組權重反覆套用，直到 h 不再變化', 'Recursive GNN: the same weights applied again and again until h stops changing'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l4-i1',
        conceptTag: 'fixed-point',
        goal: t('把迭代拖到 h 幾乎不再變化', 'Scrub the iteration until h barely changes'),
        frames: fpRounds.map((_, r) => ({
          label: t(`第 ${r} 輪`, `Round ${r}`),
          annotation: [
            t('起點：所有 h = 0。每個節點用同一個函數 f(自己的特徵, 鄰居的 h) 更新。', 'Start: every h = 0. Each node updates with the same function f(own features, neighbors’ h).'),
            t('第 1 輪：h 跳到 0.35–0.60。鄰居的資訊開始流入。', 'Round 1: h jumps to 0.35–0.60. Neighbor information starts flowing in.'),
            t('第 2 輪：變化量明顯變小，這是收斂的跡象，前提是 f 必須是收縮映射。', 'Round 2: the changes shrink noticeably — a sign of convergence, provided f is a contraction mapping.'),
            t('第 3 輪：h 幾乎定型。為了保證收斂，f 的表達能力被收縮條件綁住了。', 'Round 3: h is nearly settled. To guarantee convergence, the contraction condition handcuffs what f can express.'),
            t('第 4 輪：到達固定點 h*。但要迭代幾輪事先不知道，訓練還得穿過整個迭代過程反向傳播。', 'Round 4: the fixed point h* is reached. But nobody knows the round count in advance, and training must backpropagate through the whole iteration.'),
          ][r],
          scene: {
            panelLabel: `(${String.fromCharCode(97 + r)})`,
            nodes: fpNodes(r),
            highlightNodeIds: ['A', 'B', 'C', 'D'],
            messages:
              r === 0
                ? []
                : [
                    { from: 'B', to: 'A' }, { from: 'C', to: 'A' }, { from: 'D', to: 'A' },
                  ],
            notation: r === 4 ? 'h* = f(x, h*_N)' : `h^(${r + 1}) = f(x, h^(${r})_N)`,
          },
        })),
        discovery: t(
          '固定點想法很優雅：表示是「與鄰居自洽」的狀態。但收縮條件限制表達力、迭代輪數不定、訓練困難，這條路卡住了。',
          'The fixed-point idea is elegant: a representation self-consistent with its neighbors. But the contraction constraint limits expressivity, the round count is unknown, and training is hard — this route stalled.',
        ),
      },
    },
    {
      id: 'l4-s2',
      category: 'mechanism',
      shortLabel: t('遞迴 vs 展開', 'Recursive vs unrolled'),
      title: t('切換：GGNN 把遞迴「展開」成固定步數', 'Flip: GGNN unrolls the recursion into fixed steps'),
      body: [
        t(
          '2016 年的 GGNN 換了個想法：不要迭代到收斂，固定跑 T 步，每步用 GRU 閘門更新。切換兩種世界觀。',
          'GGNN (2016) flipped the idea: do not iterate to convergence — run a fixed T steps, updating with a GRU gate each step. Flip between the two worldviews.',
        ),
      ],
      scene: scene({
        caption: t('同一張圖，兩種時間觀：迭代到固定點 vs 固定步數展開', 'Same graph, two notions of time: iterate to a fixed point vs unroll fixed steps'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l4-i2',
        conceptTag: 'ggnn-unrolling',
        goal: t('兩種都看過', 'See both'),
        modes: [
          {
            id: 'recursive',
            label: t('(a) 遞迴到固定點', '(a) Recurse to fixed point'),
            frame: {
              annotation: t('Scarselli 式：同一組權重無限重用，直到 h 不再變。步數由收斂決定，不由你決定；函數還必須是收縮的。', 'Scarselli-style: the same weights reused indefinitely until h stops changing. Convergence decides the step count, not you; the function must also be a contraction.'),
              scene: {
                panelLabel: '(a)',
                nodes: withSubs({ A: 'h*', B: 'h*', C: 'h*', D: 'h*' }),
                notation: 'h* = f(x, h*_N)  (iterate ∞)',
              },
            },
          },
          {
            id: 'unrolled',
            label: t('(b) GGNN 展開 T 步', '(b) GGNN unrolls T steps'),
            frame: {
              annotation: t('GGNN：固定 T 步（例如 T = 3），每步 h ← GRU(h, 鄰居訊息)。就像 RNN 沿時間展開，用 BPTT 訓練；閘門決定記住多少、忘掉多少。', 'GGNN: a fixed T steps (say T = 3), each h ← GRU(h, neighbor messages). Like an RNN unrolled in time, trained with BPTT; the gates decide what to remember and forget.'),
              scene: {
                panelLabel: '(b)',
                nodes: withSubs({ A: 'h^(3)', B: 'h^(3)', C: 'h^(3)', D: 'h^(3)' }),
                highlightNodeIds: ['A', 'B', 'C', 'D'],
                messages: [
                  { from: 'B', to: 'A' }, { from: 'C', to: 'A' }, { from: 'D', to: 'A' },
                ],
                notation: 'h^(t+1) = GRU(h^(t), Σ m_N),  t = 0..T-1',
              },
            },
          },
        ],
        discovery: t(
          '展開之後，步數可控、不用收縮條件、閘門更 expressive，這其實就是「疊 T 層訊息傳遞」的雛形。GGNN 在程式分析等任務上活了下來，但一般圖學習還在等更簡單的東西。',
          'Unrolling makes the step count controllable, drops the contraction requirement, and gates add expressivity — this is really the prototype of stacking T message-passing layers. GGNN survived in program analysis, but general graph learning still waited for something simpler.',
        ),
      },
    },
    {
      id: 'l4-s3',
      category: 'mechanism',
      shortLabel: t('隨機走法', 'Random walks'),
      title: t('拖動時間軸：DeepWalk 把圖走成一句「話」', 'Scrub: DeepWalk walks the graph into a "sentence"'),
      body: [
        t(
          '另一條路完全不碰遞迴。DeepWalk（2014）借用 word2vec 的成功：在圖上隨機走，走過的節點序列當作句子。拖動看走法一步步長出來。',
          'The other route skips recursion entirely. DeepWalk (2014) borrowed word2vec’s success: walk randomly on the graph and treat the visited node sequence as a sentence. Scrub and watch the walk grow.',
        ),
      ],
      scene: scene({
        caption: t('隨機走法：每一步從鄰居中隨機挑一個', 'Random walk: each step picks a random neighbor'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l4-i3',
        conceptTag: 'random-walk',
        goal: t('把走法拖到最後一步', 'Scrub the walk to its final step'),
        frames: walkPaths[0].map((id, i) => {
          const path = walkPaths[0].slice(0, i + 1);
          return {
            label: t(`第 ${i} 步`, `Step ${i}`),
            annotation:
              i === 0
                ? t('從 A 出發。下一步？A 的鄰居 B、C、D 各有機會。', 'Start at A. Next? Neighbors B, C, D each have a chance.')
                : t(
                    `走到 ${id}（序列：${path.join(' → ')}）。每一步只看當前節點的鄰居，不記得來路。`,
                    `Arrive at ${id} (sequence: ${path.join(' → ')}). Each step sees only the current node’s neighbors, with no memory of the path.`,
                  ),
            scene: {
              nodes: baseNodes.map((n) => ({
                ...n,
                sublabel: path.includes(n.id)
                  ? `step ${path.indexOf(n.id)}`
                  : undefined,
                tone:
                  n.id === id
                    ? ('accent' as const)
                    : path.includes(n.id)
                      ? ('default' as const)
                      : ('muted' as const),
              })),
              highlightNodeIds: path,
              highlightEdgeKeys: path
                .slice(1)
                .map((n, j) => `${path[j]}->${n}`),
              notation: path.join(' → '),
            },
          };
        }),
        discovery: t(
          '走很多次、從每個節點出發，就得到一大堆「句子」。節點在句子裡的共現關係，編碼了圖的結構，下一步把它變成向量。',
          'Walk many times from every node and you get a pile of "sentences". Node co-occurrence inside those sentences encodes the graph structure — next, turn it into vectors.',
        ),
      },
    },
    {
      id: 'l4-s4',
      category: 'mechanism',
      shortLabel: t('SkipGram 視窗', 'SkipGram window'),
      title: t('切換視窗大小：誰算 G 的「上下文」？', 'Flip the window: who counts as G’s context?'),
      body: [
        t(
          '把走法攤平成句子，用 SkipGram 訓練：給定中心節點，預測視窗內的上下文。切換視窗大小，看 G 要預測誰。',
          'Flatten the walk into a sentence and train SkipGram: given a center node, predict the context inside a window. Flip the window size and see who G must predict.',
        ),
      ],
      scene: {
        nodes: walkPaths[0].concat('C').map((id, i) => ({
          id,
          x: 70 + i * 72,
          y: 200,
          label: id,
          sublabel: id === 'G' ? 'center' : undefined,
          tone: id === 'G' ? ('accent' as const) : ('default' as const),
        })),
        edges: walkPaths[0].concat('C').slice(1).map((id, i) => ({
          from: walkPaths[0].concat('C')[i],
          to: id,
        })),
        caption: t('走法序列 A B E G D H F C：節點是「詞」，視窗定義上下文', 'Walk sequence A B E G D H F C: nodes are "words", the window defines context'),
        notation: 'A B E [G] D H F C',
      },
      interaction: {
        kind: 'toggle-compare',
        id: 'l4-i4',
        conceptTag: 'skipgram-window',
        goal: t('兩種視窗都看過', 'See both windows'),
        modes: [
          {
            id: 'w1',
            label: t('(a) 視窗 = 1', '(a) Window = 1'),
            frame: {
              annotation: t('視窗 1：G 只需預測直接鄰居 E 和 D。嵌入主要編碼一跳鄰近關係。', 'Window 1: G only predicts its immediate neighbors E and D. Embeddings mostly encode 1-hop proximity.'),
              scene: {
                panelLabel: '(a)',
                highlightNodeIds: ['G', 'E', 'D'],
                highlightEdgeKeys: ['E->G', 'G->D'],
                notation: 'predict {E, D} from G',
              },
            },
          },
          {
            id: 'w3',
            label: t('(b) 視窗 = 3', '(b) Window = 3'),
            frame: {
              annotation: t('視窗 3：G 要預測 A、B、E、D、H、F，幾乎整句。共現範圍變大，嵌入開始編碼社群層級的相似性。', 'Window 3: G must predict A, B, E, D, H, F — nearly the whole sentence. Wider co-occurrence makes embeddings encode community-level similarity.'),
              scene: {
                panelLabel: '(b)',
                highlightNodeIds: ['A', 'B', 'E', 'G', 'D', 'H', 'F'],
                notation: 'predict {A,B,E,D,H,F} from G',
              },
            },
          },
        ],
        discovery: t(
          '訓練目標只有一個：常在同一視窗出現的節點，向量要接近。沒有標籤、沒有特徵，純粹從走法共現學出嵌入。這就是「淺層嵌入」：一張查表，每個節點一個自由向量。',
          'One training goal: nodes that co-occur in a window get close vectors. No labels, no features — embeddings learned purely from walk co-occurrence. This is a shallow embedding: a lookup table, one free vector per node.',
        ),
      },
    },
    {
      id: 'l4-s5',
      category: 'explore',
      shortLabel: t('嵌入空間', 'Embedding space'),
      title: t('探測嵌入空間：誰和誰靠得近？', 'Probe the embedding space: who sits near whom?'),
      body: [
        t(
          '訓練完，每個節點是一個向量（示意位置）。點節點看它的最近鄰，注意沒有任何標籤告訴模型誰該靠近誰。',
          'After training, each node is a vector (positions illustrative). Tap nodes to see their nearest neighbors — note no label ever told the model who belongs near whom.',
        ),
      ],
      scene: {
        nodes: [
          { id: 'A', x: 150, y: 125, label: 'A', sublabel: 'z_A', fill: '#7aa2d6' },
          { id: 'B', x: 205, y: 175, label: 'B', sublabel: 'z_B', fill: '#7aa2d6' },
          { id: 'E', x: 125, y: 205, label: 'E', sublabel: 'z_E', fill: '#7aa2d6' },
          { id: 'G', x: 305, y: 285, label: 'G', sublabel: 'z_G', fill: '#b8b0a4' },
          { id: 'D', x: 360, y: 215, label: 'D', sublabel: 'z_D', fill: '#b8b0a4' },
          { id: 'C', x: 465, y: 120, label: 'C', sublabel: 'z_C', fill: '#e0a26a' },
          { id: 'F', x: 525, y: 180, label: 'F', sublabel: 'z_F', fill: '#e0a26a' },
          { id: 'H', x: 450, y: 205, label: 'H', sublabel: 'z_H', fill: '#e0a26a' },
        ],
        edges: [
          { from: 'A', to: 'B', dashed: true }, { from: 'B', to: 'E', dashed: true },
          { from: 'C', to: 'F', dashed: true }, { from: 'F', to: 'H', dashed: true },
          { from: 'G', to: 'D', dashed: true },
        ],
        caption: t('嵌入空間（示意）：走法常共現的節點自動聚在一起', 'Embedding space (illustrative): nodes that co-occur in walks cluster on their own'),
        notation: 'z_v ∈ R^d',
      },
      interaction: {
        kind: 'probe',
        id: 'l4-i5',
        conceptTag: 'embedding-neighbors',
        goal: t('探測至少三個節點，比較兩個社群', 'Probe at least three nodes across both communities'),
        minProbes: 3,
        initialAnnotation: t('點一個節點：看它在嵌入空間裡的鄰居是誰。', 'Tap a node: see who its neighbors are in embedding space.'),
        nodeNotes: {
          A: t('A 的最近鄰是 B、E，正是走法裡常和 A 共現的左側社群。', 'A’s nearest neighbors are B and E — the left community that co-occurs with A in walks.'),
          B: t('B 靠近 A、E。B 在原圖裡也連到 G，但共現強度讓它留在左側社群。', 'B sits near A and E. B also links to G in the graph, but co-occurrence keeps it in the left community.'),
          E: t('E 在左側社群邊緣，它在原圖裡只連 B、G，走法經過的次數較少。', 'E is at the left community’s edge — it only links to B and G, so walks pass through less often.'),
          G: t('G 和 D 在兩個社群之間：它們是橋樑節點，走法從兩邊都經過。', 'G and D sit between the communities: bridge nodes that walks cross from both sides.'),
          D: t('D 靠近 G、偏向中間，它同時連到兩邊的社群。', 'D sits near G, toward the middle — it connects to both communities.'),
          C: t('C 的最近鄰是 F、H，右側社群，和 A 遙遙相對。', 'C’s nearest neighbors are F and H, the right community, far from A.'),
          F: t('F 靠近 C、H。左、右社群在嵌入空間裡自然分開了。', 'F sits near C and H. The left and right communities separated naturally in embedding space.'),
          H: t('H 在右側社群，靠近 F、C。', 'H is in the right community, near F and C.'),
        },
        discovery: t(
          '社群結構自己浮現了：嵌入把「走法共現」變成「幾何接近」。之後接一個分類器或算距離，就能做節點分類與連結預測，但嵌入本身是凍結的。',
          'Community structure emerged on its own: embeddings turn walk co-occurrence into geometric closeness. Bolt on a classifier or measure distances for node classification and link prediction — but the embeddings themselves stay frozen.',
        ),
      },
    },
    {
      id: 'l4-s6',
      category: 'explore',
      shortLabel: t('node2vec 的 p/q', 'node2vec p/q'),
      title: t('拉動 q：走法變成 BFS 還是 DFS？', 'Drag q: does the walk become BFS or DFS?'),
      body: [
        t(
          'node2vec（2016）給走法加了偏置：p 控制回頭的意願，q 控制往外鑽還是留在附近。拉動 q，看走法性格怎麼變。',
          'node2vec (2016) biased the walk: p controls backtracking, q controls diving outward vs staying local. Drag q and watch the walk’s character change.',
        ),
      ],
      scene: scene({
        ...walkScene(2),
        caption: t('從 A 出發的走法（step 標號）：q 決定它探索的範圍', 'A walk from A (step labels): q decides how far it explores'),
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l4-i6',
        conceptTag: 'node2vec-bias',
        goal: t('把 q 拉到最大，看走法縮回 A 的鄰域', 'Drag q to the max and watch the walk shrink into A’s neighborhood'),
        paramLabel: t('q 檔位（0.25 → 4）', 'q setting (0.25 → 4)'),
        min: 0,
        max: 4,
        step: 1,
        initial: 2,
        valuePrefix: '檔位 ',
        goalAt: 4,
        meter: {
          label: t('局部性（BFS 傾向）', 'Locality (BFS tendency)'),
          values: { 0: 10, 1: 30, 2: 50, 3: 75, 4: 95 },
        },
        frames: Object.fromEntries(
          [0, 1, 2, 3, 4].map((i) => [
            i,
            { annotation: walkNotes[i], scene: walkScene(i) },
          ]),
        ),
        discovery: t(
          '一個參數，兩種相似性：q 大（BFS）學同社群的同質性，q 小（DFS）學結構角色的等價性（例如不同社群裡的橋樑節點）。這是 node2vec 比 DeepWalk 多出來的控制鈕。',
          'One knob, two notions of similarity: large q (BFS) learns same-community homophily; small q (DFS) learns structural-role equivalence (e.g. bridge nodes in different communities). That control is what node2vec added over DeepWalk.',
        ),
      },
    },
    {
      id: 'l4-s7',
      category: 'problem',
      shortLabel: t('淺層的極限', 'Shallow limits'),
      title: t('切換：查表式嵌入缺了什麼？', 'Flip: what is a lookup-table embedding missing?'),
      body: [
        t(
          '嵌入再漂亮，也只是一張查表：每個節點一個背下來的向量。切換三個情境，看它在哪裡失效。',
          'However pretty, the embedding is just a lookup table: one memorized vector per node. Flip through three situations and see where it breaks.',
        ),
      ],
      scene: scene({
        nodes: [
          ...baseNodes.map((n) => ({ ...n, sublabel: `z_${n.id}` })),
          { id: 'Z', x: 560, y: 70, label: 'Z', sublabel: 'z_Z = ?', tone: 'warn' as const },
        ],
        edges: [...baseEdges, { from: 'C', to: 'Z', dashed: true, tone: 'warn' as const }],
        caption: t('新節點 Z（虛線邊）：查表裡沒有它', 'New node Z (dashed edge): it is not in the lookup table'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l4-i7',
        conceptTag: 'shallow-limits',
        goal: t('三個情境都看過', 'See all three situations'),
        modes: [
          {
            id: 'new-node',
            label: t('(a) 新節點', '(a) New node'),
            frame: {
              annotation: t('Z 剛加入、連到 C。查表裡沒有 z_Z，必須重新跑走法、重新訓練，整個嵌入才能更新。', 'Z just arrived, linked to C. There is no z_Z in the table — walks and training must rerun before any embedding updates.'),
              scene: {
                panelLabel: '(a)',
                highlightNodeIds: ['Z', 'C'],
                notation: 'z_Z = ? (not in table)',
              },
            },
          },
          {
            id: 'no-features',
            label: t('(b) 沒有特徵', '(b) No features'),
            frame: {
              annotation: t('節點的文字、屬性 x_v 完全沒被用上：兩個結構相同但內容不同的節點，嵌入分不出來。', 'Node text and attributes x_v are never used: two structurally identical nodes with different content get indistinguishable embeddings.'),
              scene: {
                panelLabel: '(b)',
                nodes: baseNodes.map((n) => ({ ...n, sublabel: 'x_v ignored' })),
                highlightNodeIds: ['B', 'C'],
                notation: 'z_v = table[v],  x_v unused',
              },
            },
          },
          {
            id: 'no-end-to-end',
            label: t('(c) 不能端到端', '(c) Not end-to-end'),
            frame: {
              annotation: t('下游任務（例如分類）的誤差，無法回頭修正嵌入：嵌入先凍結，分類器再遷就它。兩階段，互不溝通。', 'Downstream errors (say, classification) cannot flow back to fix the embeddings: embeddings freeze first, the classifier adapts to them. Two stages, no communication.'),
              scene: {
                panelLabel: '(c)',
                highlightNodeIds: ['A'],
                notation: 'embed (frozen) → classify',
              },
            },
          },
        ],
        discovery: t(
          '三個缺口指向同一個渴望：一個能吃特徵、能端到端訓練、對新節點也有辦法的函數，而不是一張背下來的表。遞迴路線有函數但難訓練；淺層路線好訓練但沒有函數。',
          'All three gaps point to the same desire: a function that consumes features, trains end-to-end, and handles new nodes — not a memorized table. The recursive route had a function but trained poorly; the shallow route trained easily but had no function.',
        ),
      },
    },
    {
      id: 'l4-s8',
      category: 'case',
      shortLabel: t('圖變了，嵌入沒變', 'Graph changed, embedding did not'),
      title: t('連一條邊：嵌入會自己更新嗎？', 'Add an edge: do the embeddings update themselves?'),
      body: [
        t(
          '連上 A–H 這條捷徑邊，觀察節點的 z 標籤，圖結構變了，查表裡的向量有反應嗎？',
          'Add the shortcut A–H and watch the z labels — the structure changed; do the table vectors react?',
        ),
      ],
      scene: scene({
        nodes: baseNodes.map((n) => ({ ...n, sublabel: `z_${n.id}` })),
        edges: [...baseEdges, { from: 'A', to: 'H', dashed: true, tone: 'accent' }],
        highlightNodeIds: ['A', 'H'],
        caption: t('虛線：新邊 A–H。z 是查表值，不隨圖即時變化', 'Dashed: new edge A–H. z values are table entries; they do not react to the graph'),
      }),
      interaction: {
        kind: 'edge-editing',
        id: 'l4-i8',
        conceptTag: 'stale-embedding',
        goal: t('點 A 再點 H，連上新邊', 'Tap A, then H, to add the edge'),
        focusNodeId: 'A',
        highlightHops: 1,
        goalCondition: { type: 'edge-present', pair: ['A', 'H'] },
        initialAnnotation: t('A 和 H 原本相距兩跳。連上 A–H 之後，z_A 和 z_H 會變靠近嗎？', 'A and H are two hops apart. Once A–H exists, will z_A and z_H move closer?'),
        changedAnnotation: t('邊連上了，但所有 z 紋風不動，它們是訓練時背下來的常數。要反映新結構，只能整套重跑走法與訓練。', 'The edge exists now, but every z is unmoved — they are constants memorized at training time. Reflecting the new structure means rerunning walks and training from scratch.'),
        discovery: t(
          '這正是「函數 vs 查表」的差別：函數吃進新圖就吐出新表示；查表對圖的變化無感。下一課的譜卷積，正是想造出這個函數，把 CNN 的卷積搬到圖上。',
          'This is the function-vs-table difference: a function eats a new graph and outputs new representations; a table is blind to graph changes. Next lesson’s spectral convolution tries to build that function — by transplanting CNN convolution onto graphs.',
        ),
      },
    },
    {
      id: 'l4-s9',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：兩條路，各缺一塊', 'Recap: two routes, each missing a piece'),
      body: [
        t('點下面的句子回顧這兩條路線，然後看它們共同指向哪裡。', 'Tap the lines to recap both routes, then see where they jointly point.'),
      ],
      notes: [
        {
          text: t('遞迴路線（Scarselli 2009 → GGNN 2016）：有函數、吃特徵，但固定點難訓練，展開後才變成層的雛形。', 'Recursive route (Scarselli 2009 → GGNN 2016): a real function that eats features, but fixed points train poorly; unrolling turned it into a prototype of layers.'),
          nodeIds: ['A', 'B', 'C', 'D'],
          edgeKeys: ['A->B', 'A->C', 'A->D'],
        },
        {
          text: t('淺層路線（DeepWalk 2014 → node2vec 2016）：走法共現學嵌入，簡單有效，但只是查表，新節點、特徵、端到端全缺席。', 'Shallow route (DeepWalk 2014 → node2vec 2016): walk co-occurrence embeddings, simple and effective, but just a table — new nodes, features, and end-to-end learning all absent.'),
          nodeIds: ['E', 'F', 'G', 'H'],
        },
        {
          text: t('兩條路都證明了：圖結構可以變成向量。缺的是同時擁有函數與可訓練性。', 'Both routes proved graph structure can become vectors. What is missing is having a function and trainability at once.'),
          nodeIds: ['A'],
        },
      ],
      callout: {
        title: t('下一課：把 CNN 搬到圖上', 'Next: transplanting the CNN onto graphs'),
        body: t(
          '淺層嵌入不能端到端學習；另一條路想把 CNN 的卷積直接搬到圖上。如果「卷積」能在圖上定義，它天生就是函數：吃特徵、端到端、權重共享。問題是，沒有格子的圖，卷積到底是什麼意思？',
          'Shallow embeddings cannot learn end-to-end; another route tried to transplant CNN convolution onto graphs. If convolution can be defined on a graph, it is a function by birth: eats features, trains end-to-end, shares weights. The question is — on a graph with no grid, what does convolution even mean?',
        ),
      },
      scene: scene({
        highlightNodeIds: ['A'],
        messages: [{ from: 'B', to: 'A' }, { from: 'C', to: 'A' }, { from: 'D', to: 'A' }],
        caption: t('兩條早期路線，共同指向一個能端到端學習的函數', 'Two early routes, jointly pointing at an end-to-end learnable function'),
      }),
    },
  ],
};
