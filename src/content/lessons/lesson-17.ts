import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 17 — replace local passing with global attention?
 * Graphormer (2021) injects structure into the Transformer via
 * centrality, spatial and edge encodings; GraphGPS (2022) runs an
 * MPNN and global attention in parallel. The price is O(n^2).
 */

/* A long chain with branches: A and H are five hops apart, so local
 * passing needs five layers while attention needs one. */
const pos: Record<string, [number, number]> = {
  A: [80, 200], B: [160, 120], C: [240, 200], D: [320, 120],
  E: [400, 200], F: [480, 120], G: [540, 220], H: [575, 330],
  I: [160, 300], J: [320, 300], K: [470, 320],
};
const ids = Object.keys(pos);
const baseEdges = [
  { from: 'A', to: 'B' }, { from: 'B', to: 'C' }, { from: 'C', to: 'D' },
  { from: 'D', to: 'E' }, { from: 'E', to: 'F' }, { from: 'F', to: 'G' },
  { from: 'G', to: 'H' }, { from: 'A', to: 'I' }, { from: 'I', to: 'J' },
  { from: 'C', to: 'J' }, { from: 'J', to: 'K' }, { from: 'E', to: 'K' },
  { from: 'K', to: 'H' },
];
const nodes = (over: Partial<Record<string, Partial<SceneNode>>> = {}): SceneNode[] =>
  ids.map((id) => ({ id, x: pos[id][0], y: pos[id][1], label: id, ...over[id] }));
const scene = (over: Partial<Scene> = {}): Scene => ({ nodes: nodes(), edges: baseEdges, ...over });
const distFromA: Record<string, number> = { A: 0, B: 1, I: 1, C: 2, J: 2, D: 3, K: 3, E: 3, F: 4, H: 4, G: 5 };

const attentionEdges = ids.filter((id) => id !== 'A')
  .map((id) => ({ from: 'A', to: id, dashed: true, tone: 'accent' as const }));

const sizeNotes: Record<number, ReturnType<typeof t>> = {
  2: t('n = 4：attention 配對 16 個，毫無壓力。小圖上全域 attention 幾乎免費。', 'n = 4: 16 attention pairs, no pressure at all. On small graphs global attention is nearly free.'),
  3: t('n = 8：64 對。n 翻倍，配對變四倍，二次成長已經開始。', 'n = 8: 64 pairs. Double n, quadruple the pairs — quadratic growth has begun.'),
  4: t('n = 16：256 對。分子圖（幾十個原子）還在舒適區，這也是 Graphormer 先在分子上成功的原因。', 'n = 16: 256 pairs. Molecular graphs (dozens of atoms) sit in the comfort zone — why Graphormer succeeded on molecules first.'),
  5: t('n = 32：1,024 對。還行，但曲線的斜率在變陡。', 'n = 32: 1,024 pairs. Still fine, but the curve is steepening.'),
  6: t('n = 64：4,096 對。社交圖動輒百萬節點，離那裡還差四個數量級。', 'n = 64: 4,096 pairs. Social graphs run to millions of nodes — four orders of magnitude away.'),
  7: t('n = 128：16,384 對。n = 10⁶ 時是 10¹² 對，記憶體先投降。全域 attention 的代價就是 O(n²)。', 'n = 128: 16,384 pairs. At n = 10⁶ that is 10¹² pairs and memory surrenders first. Global attention costs O(n²).'),
};

export const lesson17: Lesson = {
  id: 'lesson-17',
  steps: [
    {
      id: 'l17-s1', category: 'problem',
      shortLabel: t('局部 vs 全域', 'Local vs global'),
      title: t('切換：鄰居傳遞 vs 全域 attention', 'Flip: neighbor passing vs global attention'),
      body: [t('上一課預訓練了局部傳遞，但訊息還是一跳一跳走，A 到 H 要四層。切換看看 Transformer 的做法：一層看全部。', 'Last lesson pretrained local passing, but messages still crawl hop by hop — A to H takes four layers. Flip to the Transformer way: one layer sees everything.')],
      scene: scene({ highlightNodeIds: ['A'], caption: t('A 的視野：一層之內，局部傳遞 vs 全域 attention', 'A’s view in one layer: local passing vs global attention') }),
      interaction: {
        kind: 'toggle-compare', id: 'l17-i1', conceptTag: 'global-attention',
        goal: t('兩種視野都看過', 'See both views'),
        modes: [
          { id: 'local', label: t('(a) MPNN 一層', '(a) One MPNN layer'), frame: {
            annotation: t('MPNN 一層：A 只收到 B、I 的訊息。H 的資訊要經過四層、四次聚合稀釋才到得了。', 'One MPNN layer: A hears only B and I. H’s information needs four layers and four rounds of dilution to arrive.'),
            scene: { panelLabel: '(a)', notation: 'N(A) = {B, I} · 1 hop',
              highlightNodeIds: ['A', 'B', 'I'],
              messages: [{ from: 'B', to: 'A' }, { from: 'I', to: 'A' }] },
          } },
          { id: 'global', label: t('(b) Attention 一層', '(b) One attention layer'), frame: {
            annotation: t('Attention 一層：A 直接對每個節點算權重，包括四跳外的 H。距離不再決定能不能溝通，只影響權重大小。', 'One attention layer: A weights every node directly, including H four hops away. Distance no longer decides who can talk, only how much weight they get.'),
            scene: { panelLabel: '(b)', notation: 'Attn(A, ·) over all V · 1 layer',
              highlightNodeIds: ['A', 'H'],
              edges: [...baseEdges, ...attentionEdges] },
          } },
        ],
        discovery: t('轉念：把「沿邊傳遞」換成「全對全加權」。長距離依賴一步到位，over-squashing 的瓶頸邊也不再是必經之路。', 'The reframe: replace “pass along edges” with “weight all pairs”. Long-range dependence in one step, and over-squashing bottleneck edges stop being mandatory routes.'),
      },
    },
    {
      id: 'l17-s2', category: 'explore',
      shortLabel: t('一步到遠方', 'One step to far away'),
      title: t('探測：誰能在一層內影響 A？', 'Probe: who can influence A in one layer?'),
      body: [t('在 attention 的世界裡探測節點：點 A，再點最遠的 H，比較兩種架構下它們的關係。', 'Probe nodes in the attention world: tap A, then distant H, and compare their relation under both architectures.')],
      scene: scene({ edges: [...baseEdges, ...attentionEdges], highlightNodeIds: ['A'],
        caption: t('虛線：A 的 attention 連結，圖上不存在的「邊」，一層直達', 'Dashed: A’s attention links — “edges” the graph does not have, one layer direct') }),
      interaction: {
        kind: 'probe', id: 'l17-i2', conceptTag: 'attention-reach',
        goal: t('探測 A 和最遠的 H', 'Probe A and distant H'),
        minProbes: 2, targetNodeIds: ['A', 'H'],
        initialAnnotation: t('點節點：看它離 A 幾跳，以及 attention 一層能不能直接連上。', 'Tap a node: see its hop distance from A and whether one attention layer connects directly.'),
        nodeNotes: {
          A: t('A 的 attention 對全部節點算權重。問題從「傳不傳得到」變成「權重學得對不對」。', 'A’s attention weights every node. The question shifts from “can it reach” to “are the weights learned well”.'),
          H: t('H 離 A 四跳。MPNN 要四層；attention 一層直達，權重由內容相似度決定，不由距離決定。', 'H is four hops from A. MPNN needs four layers; attention arrives in one, with weight set by content similarity, not distance.'),
          B: t('B 是 A 的鄰居。attention 也連它，但不再有「鄰居優先」的保證，權重要自己學。', 'B is A’s neighbor. Attention connects it too — but with no “neighbors first” guarantee; the weight must be learned.'),
          G: t('G 離 A 五跳，是全圖最遠的節點。attention 照樣一層連上。', 'G is five hops from A, the farthest node. Attention still connects in one layer.'),
          J: t('J 離 A 兩跳。注意：attention 連結不沿圖的邊走，J 的中介角色被跳過了。', 'J is two hops from A. Note attention links do not follow graph edges; J’s intermediary role is bypassed.'),
        },
        discovery: t('全域 attention 把感受野問題一筆勾銷：一層 = 全圖。但它也把圖結構丟掉了，attention 眼裡所有節點只是無序集合。', 'Global attention erases the receptive-field problem: one layer = whole graph. But it also discards graph structure — to attention, nodes are just an unordered set.'),
      },
    },
    {
      id: 'l17-s3', category: 'explore',
      shortLabel: t('O(n²) 的代價', 'The O(n²) price'),
      title: t('拉動圖大小：attention 配對爆炸', 'Drag graph size: attention pairs explode'),
      body: [t('全對全不是免費的。拉動節點數 n（對數刻度），看配對數怎麼長。', 'All-pairs is not free. Drag the node count n (log scale) and watch the pair count grow.')],
      scene: scene({ caption: t('圖越大，attention 要算的配對以 n² 成長', 'The bigger the graph, the more pairs attention computes — as n²') }),
      interaction: {
        kind: 'slider-experiment', id: 'l17-i3', conceptTag: 'quadratic-cost',
        goal: t('把 n 拉到最大，看配對數', 'Drag n to the maximum and read the pair count'),
        paramLabel: t('log₂ n（節點數的對數）', 'log₂ n (log node count)'),
        min: 2, max: 7, step: 1, initial: 2, valuePrefix: 'log₂n = ', goalAt: 7,
        meter: { label: t('attention 配對（相對）', 'Attention pairs (relative)'),
          values: Object.fromEntries([2, 3, 4, 5, 6, 7].map((k) => [k, Math.round((2 ** (2 * k) / 2 ** 14) * 100)])) },
        frames: Object.fromEntries([2, 3, 4, 5, 6, 7].map((k) => {
          const n = 2 ** k;
          return [k, {
            annotation: sizeNotes[k],
            scene: {
              notation: `n = ${n} · pairs = n² = ${(n * n).toLocaleString()}`,
              highlightNodeIds: k >= 6 ? ids : ['A', 'H'],
              nodes: nodes(Object.fromEntries(ids.map((id) => [id, { sublabel: k >= 5 ? '·' : undefined }]))),
            },
            metrics: [{ label: t('attention 配對', 'Attention pairs'), value: (n * n).toLocaleString(), tone: k >= 6 ? 'warn' as const : 'default' as const }],
          }];
        })),
        discovery: t('這就是 Graph Transformer 的天花板：分子、蛋白質這類小圖如魚得水；十億節點的社交圖連配對表都放不下。後來的研究都在繞這個 O(n²)。', 'This is the Graph Transformer ceiling: molecules and proteins are home turf; a billion-node social graph cannot even store the pair table. Later work is all about circumventing this O(n²).'),
      },
    },
    {
      id: 'l17-s4', category: 'mechanism',
      shortLabel: t('結構要餵回去', 'Feeding structure back'),
      title: t('切換：沒有結構編碼 vs 空間編碼', 'Flip: no structure encoding vs spatial encoding'),
      body: [t('Attention 本身不知道誰跟誰相連，把節點任意重排，輸出不變（排列不變，但也結構盲）。Graphormer（2021）把結構寫進 attention 分數裡。', 'Attention alone does not know who connects to whom — permute the nodes and nothing changes (permutation-invariant, but structure-blind). Graphormer (2021) writes structure into the attention scores.')],
      scene: scene({ highlightNodeIds: ['A'], caption: t('同樣的 attention，加上結構偏置前後', 'The same attention, before and after structural bias') }),
      interaction: {
        kind: 'toggle-compare', id: 'l17-i4', conceptTag: 'spatial-encoding',
        goal: t('兩種都看過', 'See both'),
        modes: [
          { id: 'blind', label: t('(a) 無結構編碼', '(a) No encoding'), frame: {
            annotation: t('沒有編碼：B（鄰居）和 H（四跳外）在 A 眼裡地位相同，只看內容。圖的邊完全沒被用上，這只是把節點當詞的普通 Transformer。', 'No encoding: B (neighbor) and H (four hops away) have equal standing to A; only content matters. Edges go unused — just a plain Transformer treating nodes as words.'),
            scene: { panelLabel: '(a)', notation: 'score = q_A · k_v',
              edges: [...baseEdges, ...attentionEdges],
              nodes: nodes(Object.fromEntries(ids.map((id) => [id, { sublabel: id === 'A' ? 'q_A' : 'k' }]))),
              highlightNodeIds: ['A'] },
          } },
          { id: 'spatial', label: t('(b) 空間編碼', '(b) Spatial encoding'), frame: {
            annotation: t('空間編碼：把最短路徑距離做成可學習偏置加進分數。鄰居（距離 1）天然加分，遠的節點要靠內容夠相關才贏得權重。', 'Spatial encoding: shortest-path distance becomes a learnable bias added to the score. Neighbors (distance 1) get a head start; distant nodes must win weight through content relevance.'),
            scene: { panelLabel: '(b)', notation: 'score = q_A · k_v + b_{dist(A,v)}',
              edges: [...baseEdges, ...attentionEdges],
              nodes: nodes(Object.fromEntries(ids.map((id) => [id, { sublabel: `dist ${distFromA[id]}` }]))),
              highlightNodeIds: ['A', 'B', 'I'] },
          } },
        ],
        discovery: t('核心技巧：結構不當作傳遞路徑，而當作 attention 的偏置。圖還在，只是從「道路」變成了「距離感」。', 'The core trick: structure stops being the delivery route and becomes an attention bias. The graph remains — as a sense of distance rather than roads.'),
      },
    },
    {
      id: 'l17-s5', category: 'mechanism',
      shortLabel: t('Graphormer 三編碼', 'Graphormer’s three encodings'),
      title: t('切換三種編碼：結構的三個面向', 'Flip three encodings: three faces of structure'),
      body: [t('Graphormer 用了三種編碼把結構餵進 Transformer。逐一切換，看每種編碼在圖上標記什麼。', 'Graphormer feeds structure into the Transformer through three encodings. Flip through them and see what each marks on the graph.')],
      scene: scene({ caption: t('同一張圖，三種結構標記方式', 'One graph, three ways to annotate structure') }),
      interaction: {
        kind: 'toggle-compare', id: 'l17-i5', conceptTag: 'graphormer-encodings',
        goal: t('三種編碼都看過', 'See all three encodings'),
        modes: [
          { id: 'centrality', label: t('(a) 中心性', '(a) Centrality'), frame: {
            annotation: t('中心性編碼：依度數給每個節點一個可學習向量，加進它的表示。hub 和葉子節點從輸入端就長得不一樣。', 'Centrality encoding: a learnable vector per degree, added to each node’s representation. Hubs and leaves look different from the input onward.'),
            scene: { panelLabel: '(a)', notation: 'h_v += z_{deg(v)}',
              nodes: nodes({ A: { sublabel: 'deg 2' }, C: { sublabel: 'deg 3' }, E: { sublabel: 'deg 3' }, J: { sublabel: 'deg 3' }, K: { sublabel: 'deg 3' }, H: { sublabel: 'deg 2' }, G: { sublabel: 'deg 2' } }),
              highlightNodeIds: ['C', 'E', 'J', 'K'] },
          } },
          { id: 'spatial', label: t('(b) 空間', '(b) Spatial'), frame: {
            annotation: t('空間編碼（上一步）：最短路徑距離變成 attention 偏置，告訴模型誰近誰遠。', 'Spatial encoding (previous step): shortest-path distance becomes an attention bias, telling the model who is near and who is far.'),
            scene: { panelLabel: '(b)', notation: 'bias = b_{dist(u,v)}',
              edges: [...baseEdges, ...attentionEdges], highlightNodeIds: ['A'],
              nodes: nodes(Object.fromEntries(ids.map((id) => [id, { sublabel: `dist ${distFromA[id]}` }]))) },
          } },
          { id: 'edge', label: t('(c) 邊', '(c) Edge'), frame: {
            annotation: t('邊編碼：把最短路徑上經過的邊特徵（鍵型、關係類型）平均起來，也加進 attention 分數。路徑「經過什麼」和「多長」一樣重要。', 'Edge encoding: average the edge features (bond types, relation types) along the shortest path into the attention score. What the path passes through matters as much as its length.'),
            scene: { panelLabel: '(c)', notation: 'bias += mean(edge feats on path)',
              highlightNodeIds: ['A', 'B', 'C', 'D', 'E', 'K', 'H'],
              highlightEdgeKeys: ['A->B', 'B->C', 'C->D', 'D->E', 'E->K', 'K->H'] },
          } },
        ],
        discovery: t('三種編碼回答：節點多重要（中心性）、彼此多遠（空間）、路上經過什麼（邊）。結構資訊被完整翻譯成 Transformer 聽得懂的語言。', 'The three encodings answer: how important is a node (centrality), how far apart (spatial), and what lies on the way (edge). Structure, fully translated into a language Transformers speak.'),
      },
    },
    {
      id: 'l17-s6', category: 'mechanism',
      shortLabel: t('位置編碼', 'Positional encodings'),
      title: t('切換位置編碼：LapPE 與 RWSE', 'Flip positional encodings: LapPE and RWSE'),
      body: [t('另一條路線不改 attention 分數，而是先給每個節點一個「結構座標」當輸入特徵。切換兩種主流座標。', 'Another route leaves attention scores alone and first gives each node “structural coordinates” as input features. Flip between the two mainstream choices.')],
      scene: scene({ caption: t('節點的結構座標：它在圖中的位置，用向量表示', 'Structural coordinates: where a node sits in the graph, as a vector') }),
      interaction: {
        kind: 'toggle-compare', id: 'l17-i6', conceptTag: 'positional-encodings',
        goal: t('兩種位置編碼都看過', 'See both positional encodings'),
        modes: [
          { id: 'lappe', label: t('(a) LapPE', '(a) LapPE'), frame: {
            annotation: t('LapPE：取圖拉普拉斯最小的幾個特徵向量當座標，像把圖攤平在低維空間，結構相近的節點座標相近。符號正負不唯一，實作上要處理。', 'LapPE: the smallest Laplacian eigenvectors as coordinates — flattening the graph into low dimensions where structurally similar nodes land nearby. Sign ambiguity must be handled in practice.'),
            scene: { panelLabel: '(a)', notation: 'PE_v = [u_1(v), u_2(v), …] (Laplacian eigenvectors)',
              nodes: nodes({ A: { sublabel: '[-.4,-.2]' }, B: { sublabel: '[-.3,.1]' }, C: { sublabel: '[-.1,-.1]' }, E: { sublabel: '[.2,-.1]' }, G: { sublabel: '[.4,.2]' }, H: { sublabel: '[.5,-.3]' } }) },
          } },
          { id: 'rwse', label: t('(b) RWSE', '(b) RWSE'), frame: {
            annotation: t('RWSE：記錄隨機遊走在 1、2、3… 步後回到自己的機率。回得越快，局部結構越封閉，一串機率就是節點的結構指紋。', 'RWSE: record the probability that a random walk returns to the node after 1, 2, 3… steps. Faster returns mean more enclosed local structure — the probability sequence is a structural fingerprint.'),
            scene: { panelLabel: '(b)', notation: 'RWSE_v = [p_1, p_2, p_3, …] return probabilities',
              nodes: nodes({ A: { sublabel: '[0,.31,.05]' }, C: { sublabel: '[0,.24,.08]' }, J: { sublabel: '[0,.22,.09]' }, H: { sublabel: '[0,.33,.04]' } }),
              highlightNodeIds: ['A', 'H'] },
          } },
        ],
        discovery: t('位置編碼之於圖，就像 Transformer 裡的位置編碼之於句子：沒有它，模型分不清誰在哪。差別是圖沒有天然順序，座標必須從結構本身算出來。', 'Positional encoding for graphs plays the role it plays for sentences in Transformers: without it, the model cannot tell who sits where. The difference: graphs have no natural order, so coordinates must be computed from structure itself.'),
      },
    },
    {
      id: 'l17-s7', category: 'mechanism',
      shortLabel: t('GraphGPS 混合', 'GraphGPS hybrid'),
      title: t('拖動時間軸：MPNN 與 attention 並行', 'Scrub the timeline: MPNN and attention in parallel'),
      body: [t('GraphGPS（2022）不二選一：每一層同時跑局部 MPNN 和全域 attention，再融合。拖動看一層怎麼運作。', 'GraphGPS (2022) refuses to choose: each layer runs a local MPNN and global attention in parallel, then fuses. Scrub through one layer.')],
      scene: scene({ caption: t('GraphGPS 一層：局部與全域兩條支路，最後融合', 'One GraphGPS layer: local and global branches, then fusion') }),
      interaction: {
        kind: 'timeline-scrub', id: 'l17-i7', conceptTag: 'graphgps',
        goal: t('拖到融合步驟', 'Scrub to the fusion step'),
        frames: [
          { label: t('(a) 輸入 + 位置編碼', '(a) Input + PE'),
            annotation: t('輸入：節點特徵加上位置／結構編碼（LapPE 或 RWSE）。兩條支路吃同一份輸入。', 'Input: node features plus positional/structural encodings (LapPE or RWSE). Both branches eat the same input.'),
            scene: { panelLabel: '(a)', notation: 'x_v + PE_v', highlightNodeIds: ['A'] } },
          { label: t('(b) MPNN 支路', '(b) MPNN branch'),
            annotation: t('局部支路：沿邊傳遞一輪，抓鄰居結構，便宜、精確、對局部模式敏感。', 'Local branch: one round along edges, capturing neighborhood structure — cheap, precise, sensitive to local patterns.'),
            scene: { panelLabel: '(b)', notation: 'h_local = MPNN(x)',
              highlightNodeIds: ['A', 'B', 'I'],
              messages: [{ from: 'B', to: 'A' }, { from: 'I', to: 'A' }] } },
          { label: t('(c) Attention 支路', '(c) Attention branch'),
            annotation: t('全域支路：全對全 attention，抓長距離依賴，貴（O(n²)），但一步到遠方。', 'Global branch: all-pairs attention for long-range dependence — expensive (O(n²)), but one step to anywhere.'),
            scene: { panelLabel: '(c)', notation: 'h_global = Attn(x)',
              edges: [...baseEdges, ...attentionEdges], highlightNodeIds: ['A', 'H'] } },
          { label: t('(d) 融合', '(d) Fuse'),
            annotation: t('兩條支路的輸出相加融合，進下一層。局部精確 + 全域視野，GraphGPS 用這個配方在多個基準上刷新紀錄。', 'Branch outputs are summed and passed on. Local precision plus global view — the recipe GraphGPS used to reset multiple benchmarks.'),
            scene: { panelLabel: '(d)', notation: 'h = h_local + h_global',
              nodes: nodes({ A: { tone: 'accent', sublabel: 'h_A' } }), highlightNodeIds: ['A'] } },
        ],
        discovery: t('混合架構承認了一件事：局部傳遞和全域 attention 各有擅場。與其取代，不如並行，這成為之後 Graph Transformer 的主流形狀。', 'The hybrid admits something: local passing and global attention each have their strengths. Rather than replacing, run both — the shape Graph Transformers mostly took afterward.'),
      },
    },
    {
      id: 'l17-s8', category: 'explore',
      shortLabel: t('捷徑還需要嗎', 'Shortcuts still needed?'),
      title: t('連一條捷徑：attention 還在乎嗎？', 'Add a shortcut: does attention still care?'),
      body: [t('Lesson 3 你連過捷徑邊縮短感受野。現在連上 A–H，想想在全域 attention 下這條邊改變了什麼。', 'In Lesson 3 you added shortcuts to shrink the receptive field. Now connect A–H and consider what this edge changes under global attention.')],
      scene: scene({ edges: [...baseEdges, ...attentionEdges, { from: 'A', to: 'H', dashed: true, tone: 'warn' }],
        highlightNodeIds: ['A', 'H'],
        caption: t('橘色虛線：候選捷徑邊 A–H；藍色虛線：attention 早已連上的路', 'Orange dashed: candidate shortcut A–H; blue dashed: paths attention already has') }),
      interaction: {
        kind: 'edge-editing', id: 'l17-i8', conceptTag: 'shortcut-vs-attention',
        goal: t('點 A 再點 H，連上捷徑邊', 'Tap A, then H, to add the shortcut'),
        focusNodeId: 'A', highlightHops: 1,
        goalCondition: { type: 'edge-present', pair: ['A', 'H'] },
        initialAnnotation: t('attention 早已讓 A 一層直達 H。連上實體捷徑邊後，什麼會變、什麼不會？', 'Attention already lets A reach H in one layer. Once the physical shortcut exists, what changes — and what does not?'),
        changedAnnotation: t('MPNN 支路的感受野改寫了（H 變成 A 的鄰居）；但 attention 支路毫無感覺，它本來就連著。空間編碼裡 A–H 距離從 4 變 1，偏置會跟著變。', 'The MPNN branch’s receptive field is rewritten (H becomes A’s neighbor); the attention branch notices nothing — it was already connected. In spatial encoding the A–H distance drops from 4 to 1, shifting the bias.'),
        discovery: t('捷徑邊對「沿邊傳遞」是救命稻草，對全域 attention 只是距離偏置的一個數字。架構決定了結構以什麼形式起作用。', 'A shortcut is a lifeline for edge-following message passing; for global attention it is just one number in a distance bias. Architecture decides in what form structure acts.'),
      },
    },
    {
      id: 'l17-s9', category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：全域視野，結構當偏置', 'Recap: global view, structure as bias'),
      body: [t('點下面的句子回顧這一課。', 'Tap the lines to recap this lesson.')],
      notes: [
        { text: t('全域 attention 一層看全圖，長距離依賴與 over-squashing 同時緩解。', 'Global attention sees the whole graph in one layer, easing long-range dependence and over-squashing together.'),
          nodeIds: ['A', 'H'] },
        { text: t('代價是 O(n²) 配對；結構必須以編碼（中心性／空間／邊、LapPE／RWSE）餵回去。', 'The price is O(n²) pairs; structure must be fed back as encodings (centrality/spatial/edge, LapPE/RWSE).'),
          nodeIds: ['A', 'B', 'I'], edgeKeys: ['A->B', 'A->I'] },
        { text: t('GraphGPS 並行 MPNN 與 attention：局部精確加全域視野。', 'GraphGPS runs MPNN and attention in parallel: local precision plus global view.'),
          nodeIds: ['A', 'C', 'E'] },
      ],
      callout: {
        title: t('留下的問題', 'The question left behind'),
        body: t('架構升級了，但節點特徵還只是向量，如果節點會「說話」呢？真實圖的節點帶著標題、摘要、商品描述。下一課讓 LLM 讀文字、GNN 傳結構。', 'The architecture leveled up, but node features are still vectors — what if nodes could talk? Real graph nodes carry titles, abstracts, product descriptions. Next lesson: LLMs read the text, GNNs propagate the structure.'),
      },
      scene: scene({ edges: [...baseEdges, ...attentionEdges], highlightNodeIds: ['A', 'H'],
        caption: t('Graph Transformer：全對全 attention，結構以編碼形式在場', 'Graph Transformer: all-pairs attention, structure present as encodings') }),
    },
  ],
};
