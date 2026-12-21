import { t, type Lesson, type SceneNode } from '../schema';

/**
 * Lesson 20 — GraphRAG and Relational Foundation Models (2024–2026).
 * Story: while research chases a universal graph model, industry turns
 * graphs into LLM memory (Microsoft GraphRAG, 2024: entity graph +
 * community summaries, local/global search) and into a data layer
 * (RDL / RelBench 2024; KumoRFM 2025: rows as nodes, foreign keys as
 * edges, in-context prediction).
 */

const n = (
  id: string, x: number, y: number, label: string,
  sublabel?: string, tone?: SceneNode['tone'],
): SceneNode => ({ id, x, y, label, sublabel, tone });

/* Entity graph for retrieval steps. */
const entityNodes: SceneNode[] = [
  n('Q', 90, 200, 'query', '“who funded X?”', 'accent'),
  n('A', 240, 110, 'X', 'startup'),
  n('B', 400, 110, 'Fund F', 'investor'),
  n('C', 400, 300, 'Person P', 'partner at F'),
  n('D', 240, 300, 'City', 'Taipei', 'muted'),
  n('ANS', 545, 200, 'answer', 'via P → F', 'success'),
];
const entityEdges = [
  { from: 'Q', to: 'A', dashed: true, tone: 'accent' as const },
  { from: 'B', to: 'A', label: 'funded', directed: true },
  { from: 'C', to: 'B', label: 'partner', directed: true },
  { from: 'A', to: 'D', label: 'based in' },
  { from: 'C', to: 'ANS', dashed: true },
];
const chunkNodes: SceneNode[] = [
  n('Q', 90, 200, 'query', '“who funded X?”', 'accent'),
  n('K1', 300, 80, 'chunk 1', '“X launched…”', 'muted'),
  n('K2', 300, 200, 'chunk 2', '“F announced…”', 'muted'),
  n('K3', 300, 320, 'chunk 3', '“P joined F…”', 'muted'),
  n('ANS', 545, 200, 'answer', 'pieces, unlinked', 'warn'),
];
const chunkEdges = [
  { from: 'Q', to: 'K1', dashed: true }, { from: 'Q', to: 'K2', dashed: true },
  { from: 'Q', to: 'K3', dashed: true }, { from: 'K2', to: 'ANS', dashed: true },
];

/* Relational graph: rows as nodes, FK as edges. */
const relNodes: SceneNode[] = [
  n('CU', 140, 200, 'customer', 'row #42', 'accent'),
  n('O1', 320, 95, 'order', '2026-11 · $80'),
  n('O2', 320, 200, 'order', '2026-12 · $20'),
  n('O3', 320, 310, 'order', '2025-03 · $5', 'muted'),
  n('PR', 510, 110, 'product', 'keyboard'),
  n('RV', 510, 300, 'review', '★5 “great”', 'muted'),
];
const relEdges = [
  { from: 'O1', to: 'CU', label: 'FK', directed: true },
  { from: 'O2', to: 'CU', label: 'FK', directed: true },
  { from: 'O3', to: 'CU', label: 'FK', directed: true },
  { from: 'O1', to: 'PR', label: 'FK', directed: true },
  { from: 'RV', to: 'PR', label: 'FK', directed: true },
  { from: 'RV', to: 'CU', label: 'FK', directed: true },
];

const hopNodes = (hops: number): SceneNode[] => {
  const lit = (_id: string, need: number, base?: SceneNode['tone']): SceneNode['tone'] =>
    hops >= need ? 'accent' : base ?? 'muted';
  return [
    n('Q', 90, 200, 'query', 'entity X', 'accent'),
    n('A', 230, 200, 'X', '1 hop', lit('A', 1)),
    n('B', 370, 110, 'Fund F', '2 hops', lit('B', 2)),
    n('C', 370, 300, 'Person P', '2 hops', lit('C', 2)),
    n('E', 520, 80, 'LP fund', '3 hops', lit('E', 3)),
    n('F', 520, 200, 'rival Y', '3 hops', lit('F', 3)),
    n('G', 520, 320, 'school', '3 hops', lit('G', 3)),
  ];
};
const hopEdges = [
  { from: 'Q', to: 'A', dashed: true }, { from: 'A', to: 'B' }, { from: 'A', to: 'C' },
  { from: 'B', to: 'E' }, { from: 'B', to: 'F' }, { from: 'C', to: 'G' }, { from: 'C', to: 'F' },
];
const hopNotes = [
  t('0 跳：只有查詢本身，沒有任何證據進 context。', '0 hops: only the query itself; no evidence enters the context.'),
  t('1 跳：拿到 X 的直接鄰居，證據還薄。', '1 hop: X’s direct neighbors arrive; evidence is still thin.'),
  t('2 跳：Fund F 與 Person P 進來了，多跳問題的答案通常在這裡成形。', '2 hops: Fund F and Person P arrive — multi-hop answers usually take shape here.'),
  t('3 跳：鄰居的鄰居全湧入，context 成本陡升，相關性卻被稀釋。繼續拉看代價。', '3 hops: neighbors of neighbors flood in; context cost jumps while relevance dilutes. Keep dragging to see the price.'),
  t('4 跳：幾乎整張圖都進了 context，等於沒有檢索。跳數就是成本旋鈕。', '4 hops: nearly the whole graph is in context — that is no retrieval at all. Hop count is the cost knob.'),
];

export const lesson20: Lesson = {
  id: 'lesson-20',
  steps: [
    {
      id: 'l20-s1', category: 'problem',
      shortLabel: t('Chunk vs 圖', 'Chunks vs graph'),
      title: t('切換檢索方式：相似片段 vs 關係路徑', 'Flip retrieval: similar chunks vs relation paths'),
      body: [t('上一課的通用模型還在路上，產業先把圖變成 LLM 的記憶。切換兩種檢索，看同一個問題拿到什麼證據。', 'While the universal model is still en route, industry turned graphs into LLM memory. Flip between two retrieval styles and see what evidence the same question gets.')],
      scene: { nodes: chunkNodes, edges: chunkEdges, caption: t('Vector RAG 撈片段；圖檢索走關係路徑', 'Vector RAG fetches chunks; graph retrieval walks relation paths') },
      interaction: {
        kind: 'toggle-compare', id: 'l20-i1', conceptTag: 'graph-vs-vector-rag',
        goal: t('兩種檢索都看過', 'See both retrieval styles'),
        modes: [
          { id: 'vector', label: t('(a) Vector RAG', '(a) Vector RAG'), frame: { annotation: t('向量相似度撈回三段文字：每段都「像」問題，但片段之間沒有連結，誰投資誰，要靠 LLM 自己在 context 裡拼。', 'Vector similarity returns three text chunks: each resembles the question, but nothing links them — who funded whom must be stitched together by the LLM inside the context.'), scene: { panelLabel: '(a)', panelTitle: t('片段檢索', 'Chunk retrieval'), nodes: chunkNodes, edges: chunkEdges, notation: 'top-k by cos(q, chunk)' } } },
          { id: 'graph', label: t('(b) 圖檢索', '(b) Graph retrieval'), frame: { annotation: t('先把文件抽成實體–關係圖，查詢沿邊走：X ← Fund F ← Person P。證據是一條可追溯的路徑，不是三段孤立文字。', 'Documents are first extracted into an entity–relation graph; the query walks edges: X ← Fund F ← Person P. Evidence is a traceable path, not three isolated passages.'), scene: { panelLabel: '(b)', panelTitle: t('圖檢索', 'Graph retrieval'), nodes: entityNodes, edges: entityEdges, highlightNodeIds: ['A', 'B', 'C'], highlightEdgeKeys: ['B->A', 'C->B'], notation: 'path: P → F → X' } } },
        ],
        discovery: t('差別不在「撈多少」，在證據的形狀：片段是集合，路徑是結構。多跳問題與全域問題（「這批文件的主題是什麼？」）正是片段檢索的盲區。', 'The difference is not how much is fetched but the shape of evidence: chunks are a set, a path is structure. Multi-hop and global questions (“What are the themes of this corpus?”) are exactly chunk retrieval’s blind spot.'),
      },
    },
    {
      id: 'l20-s2', category: 'explore',
      shortLabel: t('多跳路徑', 'The multi-hop path'),
      title: t('探測檢索路徑：答案藏在兩跳之外', 'Probe the retrieval path: the answer hides two hops out'),
      body: [t('點 X、Fund F、Person P，沿著關係走一遍多跳回答的證據鏈。', 'Tap X, Fund F, and Person P to walk the evidence chain of a multi-hop answer.')],
      scene: { nodes: entityNodes, edges: entityEdges, caption: t('多跳回答：沿實體–關係路徑收集證據', 'Multi-hop answering: collecting evidence along entity–relation paths'), notation: 'Q → X → F → P' },
      interaction: {
        kind: 'probe', id: 'l20-i2', conceptTag: 'multi-hop-retrieval',
        goal: t('探測 X、Fund F、Person P 三個實體', 'Probe X, Fund F, and Person P'),
        minProbes: 3, targetNodeIds: ['A', 'B', 'C'],
        initialAnnotation: t('從查詢命中的實體 X 開始，沿邊往外探測。', 'Start from X, the entity the query matched, and probe outward along edges.'),
        nodeNotes: {
          A: t('X 被查詢直接命中（local search 的起點）。但「誰投資 X」不在 X 的描述裡，在它的入邊上。', 'X is matched directly by the query (the start of local search). But “who funded X” is not in X’s description — it is on its incoming edge.'),
          B: t('沿 funded 邊走到 Fund F：一跳之外，答案的一半在這裡。片段檢索要靠運氣同時撈到這段。', 'Follow the funded edge to Fund F: one hop out sits half the answer. Chunk retrieval needs luck to fetch that passage too.'),
          C: t('再沿 partner 邊走到 Person P：完整證據鏈 P → F → X 成形，回答可以附上這條路徑當出處。', 'One more edge to Person P completes the evidence chain P → F → X; the answer can cite this path as its source.'),
          D: t('City 是干擾鄰居：圖檢索也要決定走哪條邊，路徑選擇就是新的排序問題。', 'City is a distractor neighbor: graph retrieval must also choose which edges to walk — path selection is the new ranking problem.'),
        },
        discovery: t('圖檢索把「相關性」從向量距離換成路徑存在性。代價是：圖的品質（抽取是否正確、邊是否齊全）直接決定答案品質。', 'Graph retrieval trades vector distance for path existence as the notion of relevance. The price: graph quality — extraction accuracy, edge completeness — directly caps answer quality.'),
      },
    },
    {
      id: 'l20-s3', category: 'mechanism',
      shortLabel: t('GraphRAG 索引', 'GraphRAG indexing'),
      title: t('拖動時間軸：GraphRAG 如何先建圖再回答', 'Scrub: how GraphRAG builds the graph before answering'),
      body: [t('Microsoft GraphRAG（2024）的關鍵是索引期就把工作做完。拖動四個階段，看查詢來臨前發生了什麼。', 'The key to Microsoft’s GraphRAG (2024) is doing the work at indexing time. Scrub the four stages to see what happens before any query arrives.')],
      scene: { nodes: entityNodes, edges: entityEdges, caption: t('GraphRAG 索引：抽取 → 社群 → 摘要 → 全域搜尋', 'GraphRAG indexing: extract → communities → summaries → global search') },
      metrics: [{ label: t('代表作', 'Landmark'), value: 'GraphRAG (2024)' }],
      interaction: {
        kind: 'timeline-scrub', id: 'l20-i3', conceptTag: 'graphrag-indexing',
        goal: t('拖到全域搜尋階段', 'Scrub to the global-search stage'),
        frames: [
          { label: t('(a) 抽取實體', '(a) Extract entities'), annotation: t('LLM 讀文件片段，抽出實體與關係，建成知識圖。圖不是人工建模的，是抽取 prompt 的產物，品質取決於它。', 'An LLM reads text chunks and extracts entities and relationships into a knowledge graph. The graph is not hand-modeled; it is the product of an extraction prompt, and quality depends on it.'), scene: { panelLabel: '(a)', panelTitle: t('抽取', 'Extraction'), highlightNodeIds: ['A', 'B', 'C', 'D'], notation: 'text → (entity, relation, entity)' } },
          { label: t('(b) 社群偵測', '(b) Communities'), annotation: t('用 Leiden 演算法把圖切成階層式社群：密集相連的實體成一群，像把文件庫先分好主題。', 'The Leiden algorithm partitions the graph into hierarchical communities: densely connected entities form a group, as if pre-sorting the corpus into themes.'), scene: { panelLabel: '(b)', panelTitle: t('社群', 'Communities'), highlightNodeIds: ['A', 'B', 'C'], highlightEdgeKeys: ['B->A', 'C->B'], notation: 'Leiden clustering' } },
          { label: t('(c) 社群摘要', '(c) Community summaries'), annotation: t('每個社群預先寫一份摘要報告（community report）。這是索引期付的成本，查詢時直接讀摘要，不必重讀原文。', 'Each community gets a pre-written summary report. This cost is paid at indexing time; queries read summaries instead of re-reading source text.'), scene: { panelLabel: '(c)', panelTitle: t('摘要', 'Summaries'), highlightNodeIds: ['B', 'C'], notation: 'community → report' } },
          { label: t('(d) 全域搜尋', '(d) Global search'), annotation: t('全域問題（「整批文件的主要風險？」）用 map-reduce 掃過所有社群摘要再彙整，片段檢索回答不了的問題，摘要層可以。', 'Global questions (“What are the main risks across all documents?”) map-reduce over all community summaries — questions chunk retrieval cannot answer, the summary layer can.'), scene: { panelLabel: '(d)', panelTitle: t('全域搜尋', 'Global search'), highlightNodeIds: ['Q', 'ANS'], messages: [{ from: 'C', to: 'ANS' }], notation: 'map-reduce over reports' } },
        ],
        discovery: t('GraphRAG 的論文標題就是路線圖：《From Local to Global》（2024）。local search 回答特定實體，global search 回答整批資料，圖在這裡是 LLM 的記憶索引，不是分類器。', 'GraphRAG’s paper title is the roadmap: “From Local to Global” (2024). Local search answers about specific entities, global search about the whole corpus — here the graph is the LLM’s memory index, not a classifier.'),
      },
    },
    {
      id: 'l20-s4', category: 'explore',
      shortLabel: t('缺失的邊', 'The missing edge'),
      title: t('補一條關係：讓答案路徑通起來', 'Add one relation: complete the answer path'),
      body: [t('抽取漏了一條邊：Person P 與 Fund F 的關係沒被抽到，路徑斷在中間。連上虛線邊，看證據鏈如何接通。', 'Extraction missed one edge: the Person P–Fund F relation was never extracted, and the path breaks midway. Connect the dashed edge and watch the evidence chain close.')],
      scene: {
        nodes: entityNodes,
        edges: [
          { from: 'Q', to: 'A', dashed: true, tone: 'accent' },
          { from: 'B', to: 'A', label: 'funded', directed: true },
          { from: 'A', to: 'D', label: 'based in' },
          { from: 'C', to: 'B', dashed: true, tone: 'accent' },
          { from: 'C', to: 'ANS', dashed: true },
        ],
        highlightNodeIds: ['C', 'B'],
        caption: t('虛線：抽取漏掉的 partner 關係', 'Dashed: the partner relation extraction missed'),
      },
      interaction: {
        kind: 'edge-editing', id: 'l20-i4', conceptTag: 'extraction-quality',
        goal: t('點 Person P 再點 Fund F，補上關係', 'Tap Person P, then Fund F, to add the relation'),
        focusNodeId: 'C', highlightHops: 2,
        goalCondition: { type: 'edge-present', pair: ['C', 'B'] },
        initialAnnotation: t('路徑 P → F → X 斷在第一步：P 是孤島。補上這條邊會發生什麼？', 'The path P → F → X breaks at step one: P is an island. What happens when the edge exists?'),
        changedAnnotation: t('證據鏈接通了，答案從「查不到」變成可追溯。但注意：這條邊是真的存在於文件、只是抽取漏掉，圖的缺口就是答案的缺口。', 'The evidence chain closes; the answer goes from unreachable to traceable. Note the edge truly existed in the documents — extraction just missed it. Gaps in the graph are gaps in answers.'),
        discovery: t('GraphRAG 把瓶頸從檢索搬到索引：抽取品質、社群切分、摘要忠實度。索引成本（大量 LLM 呼叫）也是它最常被質疑的地方。', 'GraphRAG moves the bottleneck from retrieval to indexing: extraction quality, community partitioning, summary faithfulness. Indexing cost — many LLM calls — is also its most questioned aspect.'),
      },
    },
    {
      id: 'l20-s5', category: 'mechanism',
      shortLabel: t('表格變圖', 'Tables become a graph'),
      title: t('切換視角：資料庫表格 ↔ 關係圖', 'Flip the view: database tables ↔ relation graph'),
      body: [t('第二條路線不處理文件，處理資料庫。切換看同一份資料：表格裡的外鍵，換個視角就是邊。', 'The second route handles databases, not documents. Flip views of the same data: foreign keys in tables are edges in disguise.')],
      scene: { nodes: relNodes, edges: relEdges, caption: t('Relational Deep Learning：列是節點，外鍵是邊', 'Relational deep learning: rows are nodes, foreign keys are edges'), notation: 'row → node, FK → edge' },
      interaction: {
        kind: 'toggle-compare', id: 'l20-i5', conceptTag: 'relational-graph',
        goal: t('表格與圖兩種視角都看過', 'See both the table and graph views'),
        modes: [
          { id: 'table', label: t('(a) 表格', '(a) Tables'), frame: { annotation: t('傳統做法：把多張表 join、聚合、手工做特徵，壓成一張寬表餵給梯度提升樹。關係資訊在壓平時大量遺失，工時卻很高。', 'The traditional route: join and aggregate many tables, hand-engineer features, flatten into one wide table for gradient boosting. Relational information is lost in flattening, at high labor cost.'), scene: { panelLabel: '(a)', view: 'table', table: { columns: [t('表', 'Table'), t('列（範例）', 'Row (example)'), t('外鍵', 'Foreign key')], rows: [['customers', '#42 · Taipei', '—'], ['orders', '#901 · $80', 'customer_id=42'], ['orders', '#955 · $20', 'customer_id=42'], ['reviews', '★5 “great”', 'customer_id=42, product_id=7']] }, notation: 'join + aggregate + flatten' } } },
          { id: 'graph', label: t('(b) 關係圖', '(b) Relation graph'), frame: { annotation: t('RDL（Relational Deep Learning，2024）的轉念：不要壓平。每一列是一個節點、每個外鍵是一條邊，整個資料庫就是一張異質時間圖，直接在上面跑 GNN。', 'RDL’s turn (Relational Deep Learning, 2024): do not flatten. Each row is a node, each foreign key an edge; the whole database is one heterogeneous temporal graph — run a GNN directly on it.'), scene: { panelLabel: '(b)', view: 'graph', nodes: relNodes, edges: relEdges, highlightNodeIds: ['CU'], notation: 'DB = temporal heterogeneous graph' } } },
        ],
        discovery: t('RelBench（NeurIPS 2024）把這件事變成可量測的基準：7 個資料庫、30 個預測任務、時間切分。圖在這裡不是外加的結構，資料本來就是圖。', 'RelBench (NeurIPS 2024) made this measurable: 7 databases, 30 prediction tasks, temporal splits. Here the graph is not added structure — the data was a graph all along.'),
      },
    },
    {
      id: 'l20-s6', category: 'explore',
      shortLabel: t('跳數與成本', 'Hops vs cost'),
      title: t('拉動檢索跳數：證據與 context 成本', 'Drag retrieval hops: evidence vs context cost'),
      body: [t('不論 GraphRAG 還是關係圖，往外走幾跳是同一個旋鈕。拉動它，看證據與成本如何一起長大。', 'GraphRAG or relational graph, how many hops out is the same knob. Drag it and watch evidence and cost grow together.')],
      scene: { nodes: hopNodes(0), edges: hopEdges, caption: t('檢索半徑：跳數越大，context 越貴', 'Retrieval radius: more hops, pricier context') },
      interaction: {
        kind: 'slider-experiment', id: 'l20-i6', conceptTag: 'retrieval-cost',
        goal: t('把跳數拉到幾乎整張圖進 context', 'Drag hops until nearly the whole graph is in context'),
        paramLabel: t('檢索跳數', 'Retrieval hops'), min: 0, max: 4, step: 1, initial: 0,
        valuePrefix: 'hops = ', goalAt: 3,
        meter: { label: t('Context 成本（示意）', 'Context cost (illustrative)'), values: { 0: 4, 1: 18, 2: 42, 3: 78, 4: 100 } },
        frames: Object.fromEntries([0, 1, 2, 3, 4].map((h) => [h, {
          annotation: hopNotes[h],
          scene: { nodes: hopNodes(Math.min(h, 3)), edges: hopEdges, notation: `|context| grows with hops = ${h}` },
        }])),
        discovery: t('鄰居數量隨跳數指數成長（還記得 Lesson 5 的鄰居爆炸嗎？）。檢索的藝術是停在證據夠用、成本未爆的那一跳，社群摘要正是為了不必逐跳走完整張圖。', 'Neighborhoods grow exponentially with hops (remember neighbor explosion from Lesson 5?). The art of retrieval is stopping where evidence suffices before cost explodes — community summaries exist precisely to avoid walking the whole graph hop by hop.'),
      },
    },
    {
      id: 'l20-s7', category: 'mechanism',
      shortLabel: t('Local vs Global', 'Local vs global'),
      title: t('切換搜尋模式：問實體還是問全域？', 'Flip search mode: asking about an entity or the whole corpus?'),
      body: [t('同一份 GraphRAG 索引，兩種讀法。切換看問題形狀如何決定讀哪一層。', 'One GraphRAG index, two ways to read it. Flip and see how the question’s shape decides which layer gets read.')],
      scene: { nodes: entityNodes, edges: entityEdges, caption: t('Local search 讀鄰居；global search 讀社群摘要', 'Local search reads neighbors; global search reads community summaries') },
      interaction: {
        kind: 'toggle-compare', id: 'l20-i7', conceptTag: 'local-global-search',
        goal: t('兩種搜尋都看過', 'See both search modes'),
        modes: [
          { id: 'local', label: t('(a) Local search', '(a) Local search'), frame: { annotation: t('「誰投資 X？」命中實體後展開鄰居、關係與原文片段。成本接近一般 RAG，適合指向性問題。', '“Who funded X?” matches an entity, then expands neighbors, relations, and source chunks. Cost is close to ordinary RAG; suited to pointed questions.'), scene: { panelLabel: '(a)', highlightNodeIds: ['Q', 'A', 'B', 'C'], highlightEdgeKeys: ['B->A', 'C->B'], notation: 'entity → neighborhood' } } },
          { id: 'global', label: t('(b) Global search', '(b) Global search'), frame: { annotation: t('「這批文件的主要主題？」沒有單一實體可命中，改讀所有社群摘要做 map-reduce。貴，但回答得了全域問題。', '“What are the main themes?” matches no single entity, so it reads all community summaries with map-reduce. Expensive, but it can answer corpus-wide questions.'), scene: { panelLabel: '(b)', highlightNodeIds: ['A', 'B', 'C', 'D', 'ANS'], notation: 'summaries → map-reduce' } } },
        ],
        discovery: t('問題的粒度決定索引的粒度。這也是為什麼「圖檢索 vs 向量檢索」不是二選一：指向性問題向量就夠，全域與多跳問題才需要圖。', 'Question granularity dictates index granularity. That is why graph vs vector retrieval is not either/or: pointed questions need only vectors; global and multi-hop questions are where graphs earn their cost.'),
      },
    },
    {
      id: 'l20-s8', category: 'case',
      shortLabel: t('Relational FM', 'Relational FM'),
      title: t('探測 in-context 預測：不訓練，直接問', 'Probe in-context prediction: ask without training'),
      body: [t('KumoRFM（2025）把 Lesson 19 的野心搬進資料庫：預訓練好的 relational foundation model，給歷史範例就能預測。點顧客與範例節點。', 'KumoRFM (2025) moves Lesson 19’s ambition into the database: a pretrained relational foundation model that predicts from historical examples. Tap the customer and the example nodes.')],
      scene: {
        nodes: [
          n('CU', 150, 200, 'customer', 'will churn?', 'accent'),
          n('O1', 340, 100, 'order', 'recent · $80'),
          n('O2', 340, 310, 'order', 'old · $5', 'muted'),
          n('EX1', 530, 100, 'past customer', 'label: churned', 'success'),
          n('EX2', 530, 310, 'past customer', 'label: stayed', 'success'),
        ],
        edges: [
          { from: 'O1', to: 'CU', label: 'FK', directed: true },
          { from: 'O2', to: 'CU', label: 'FK', directed: true },
          { from: 'EX1', to: 'CU', dashed: true },
          { from: 'EX2', to: 'CU', dashed: true },
        ],
        caption: t('KumoRFM：歷史標籤當 context，單次前向預測', 'KumoRFM: historical labels as context, one forward pass'),
        notation: 'predict(y | DB, examples)',
      },
      interaction: {
        kind: 'probe', id: 'l20-i8', conceptTag: 'relational-foundation-model',
        goal: t('探測顧客與至少一個歷史範例', 'Probe the customer and at least one historical example'),
        minProbes: 2, targetNodeIds: ['CU'],
        initialAnnotation: t('點中間的顧客，再點右邊帶標籤的歷史範例。', 'Tap the customer in the middle, then a labeled historical example on the right.'),
        nodeNotes: {
          CU: t('目標顧客的子圖（訂單、評論、時間）被 relational graph transformer 編碼。任務用宣告式查詢指定，不必為每個任務重訓模型。', 'The target customer’s subgraph (orders, reviews, timestamps) is encoded by a relational graph transformer. The task is declared as a query; no per-task retraining.'),
          EX1: t('歷史範例帶著已知標籤（已流失），作為 in-context 證據與目標一起進模型，就像 LLM 的 few-shot，但範例是資料庫裡的子圖。', 'Historical examples carry known labels (churned) and enter the model as in-context evidence — like LLM few-shot, except the examples are subgraphs from the database.'),
          EX2: t('正反範例一起給，模型在 context 裡學「這個資料庫的流失長什麼樣」，而不是在權重裡背。', 'Positive and negative examples together let the model learn in context what churn looks like in this database, instead of memorizing it in weights.'),
          O1: t('時間一致性是硬規則：只能用預測時點之前的列，否則就是偷看未來（RelBench 的時間切分在防這件事）。', 'Temporal consistency is a hard rule: only rows before the prediction time may be used, or it is peeking at the future (RelBench’s temporal splits guard exactly this).'),
        },
        discovery: t('為什麼 relational FM 比通用 GFM 先落地？因為資料庫的 schema 提供了共同語言：表、欄、外鍵、時間，異質性被資料模型先吸收了一大半。', 'Why did relational foundation models land before universal GFMs? Because database schemas provide a shared language — tables, columns, foreign keys, time — so the data model absorbs much of the heterogeneity upfront.'),
      },
    },
    {
      id: 'l20-s9', category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：圖成了記憶與資料層', 'Recap: the graph became memory and data layer'),
      body: [t('點句子回顧，這一課你走過檢索路徑、補過缺失的邊、把表格翻成圖。', 'Tap the lines to recap — you walked a retrieval path, repaired a missing edge, and flipped tables into a graph.')],
      notes: [
        { text: t('GraphRAG（2024）：索引期建圖 + 社群摘要，local/global 兩種讀法。', 'GraphRAG (2024): graph plus community summaries at indexing time; local and global readings.'), nodeIds: ['CU', 'O1', 'O2'] },
        { text: t('RDL / RelBench（2024）：列是節點、外鍵是邊，資料本來就是圖。', 'RDL / RelBench (2024): rows are nodes, foreign keys are edges — the data was a graph all along.'), nodeIds: ['CU', 'O3'] },
        { text: t('KumoRFM（2025）：schema 提供共同語言，in-context 預測先在資料庫落地。', 'KumoRFM (2025): schema provides the shared language, so in-context prediction lands in databases first.'), nodeIds: ['CU', 'PR', 'RV'] },
      ],
      callout: {
        title: t('走到今天', 'Arriving at today'),
        body: t('回頭看整條演化線：哪些問題解決了，哪些只是換了形式？最後一課把 1997 到 2026 攤開，一起看趨勢與未解問題，以及哪裡輪到你。', 'Looking back along the whole evolutionary line: which problems were solved, and which merely changed shape? The final lesson lays out 1997 to 2026 — trends, open problems, and where it becomes your turn.'),
      },
      scene: { nodes: relNodes, edges: relEdges, highlightNodeIds: ['CU'], caption: t('圖作為記憶（GraphRAG）與資料層（relational FM）', 'The graph as memory (GraphRAG) and data layer (relational FM)') },
    },
  ],
};
