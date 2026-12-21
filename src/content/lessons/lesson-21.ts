import { t, type Lesson, type SceneNode } from '../schema';

/**
 * Lesson 21 — 2026: trends and open problems (course finale).
 * Trends are framed as directions visible by late 2026; anything about
 * the next decade is marked as an open question, not a fact. No 2026
 * benchmark claims are made. Ends on the catalog bridge: the course
 * ends, the evolution continues, now it is your turn.
 */

const n = (
  id: string, x: number, y: number, label: string,
  sublabel?: string, tone?: SceneNode['tone'],
): SceneNode => ({ id, x, y, label, sublabel, tone });

/* Era chain for the full-course timeline. */
const eraNodes: SceneNode[] = [
  n('E1', 85, 200, '1997', 'recursive GNN'),
  n('E2', 175, 110, '2013–16', 'embeddings'),
  n('E3', 265, 290, '2016–18', 'GCN · GAT'),
  n('E4', 355, 110, '2018–21', 'assumptions fall'),
  n('E5', 445, 290, '2019–22', 'scale'),
  n('E6', 530, 110, '2023–25', 'LLM × graph'),
  n('E7', 575, 290, '2026', 'you are here', 'accent'),
];
const eraEdges = [
  { from: 'E1', to: 'E2', directed: true }, { from: 'E2', to: 'E3', directed: true },
  { from: 'E3', to: 'E4', directed: true }, { from: 'E4', to: 'E5', directed: true },
  { from: 'E5', to: 'E6', directed: true }, { from: 'E6', to: 'E7', directed: true },
];
const eraFrames = [
  { upto: ['E1'], label: t('1997 萌芽', '1997 Origins'), ann: t('1997：遞迴 GNN 把「鄰居的狀態定義我的狀態」寫成方程式。引擎的種子，但訓練困難、規模小。', '1997: recursive GNNs wrote “my state is defined by my neighbors’ states” as equations. The seed of the engine — hard to train, tiny in scale.') },
  { upto: ['E1', 'E2'], label: t('2013–16 淺層嵌入', '2013–16 Embeddings'), ann: t('隨機遊走嵌入（DeepWalk、node2vec 一系）先把圖壓成向量。好用，但新節點、節點特徵都進不來。', 'Random-walk embeddings (the DeepWalk / node2vec line) flattened graphs into vectors first. Useful, but new nodes and node features could not get in.') },
  { upto: ['E1', 'E2', 'E3'], label: t('2016–18 爆發', '2016–18 Breakthrough'), ann: t('GCN、GraphSAGE、GAT 把訊息傳遞做成可訓練的層，你在 Lesson 3 親手操作的那台引擎。', 'GCN, GraphSAGE, and GAT turned message passing into trainable layers — the engine you operated by hand in Lesson 3.') },
  { upto: ['E1', 'E2', 'E3', 'E4'], label: t('2018–21 假設被打破', '2018–21 Assumptions fall'), ann: t('同質性、靜態圖、單一關係……假設逐一被打破：異質、動態、異質邊的模型長出來，表達力理論（WL）也劃出邊界。', 'Homophily, static graphs, single relation types — assumptions fell one by one: heterophily, dynamic, and heterogeneous models grew, and expressivity theory (WL) drew the boundary.') },
  { upto: ['E1', 'E2', 'E3', 'E4', 'E5'], label: t('2019–22 瓶頸與擴展', '2019–22 Bottlenecks and scale'), ann: t('over-smoothing、over-squashing、鄰居爆炸：你拉過的滑桿都是這段歷史。採樣、rewiring、graph transformer 各自拆牆。', 'Over-smoothing, over-squashing, neighbor explosion: the sliders you dragged are this history. Sampling, rewiring, and graph transformers each dismantled a wall.') },
  { upto: ['E1', 'E2', 'E3', 'E4', 'E5', 'E6'], label: t('2023–25 基礎模型時代', '2023–25 Foundation era'), ann: t('節點開始說話（text-attributed graphs），然後是通用模型的野心（OFA、GraphAny、AnyGraph）與圖作為記憶/資料層（GraphRAG、relational FM）。', 'Nodes started talking (text-attributed graphs), then came the universal-model ambition (OFA, GraphAny, AnyGraph) and the graph as memory/data layer (GraphRAG, relational FM).') },
  { upto: ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7'], label: t('2026 現在', '2026 Now'), ann: t('2026：幾條路線並行，沒有一條宣布勝利。這一課的其餘部分，是攤開看它們與未解問題。', '2026: several routes run in parallel; none has declared victory. The rest of this lesson lays them and the open problems out side by side.') },
];

/* Open-problem map. */
const problemNodes: SceneNode[] = [
  n('CORE', 320, 200, 'GNN', '2026', 'accent'),
  n('TR', 120, 90, 'transfer', 'cross-domain?'),
  n('HE', 520, 90, 'heterogeneity', 'feature/struct/task'),
  n('SC', 120, 320, 'scale', 'global attention O(n²)'),
  n('EV', 520, 320, 'evaluation', 'what counts as proof?'),
  n('TM', 320, 60, 'time', 'streaming graphs'),
];
const problemEdges = [
  { from: 'TR', to: 'CORE' }, { from: 'HE', to: 'CORE' }, { from: 'SC', to: 'CORE' },
  { from: 'EV', to: 'CORE' }, { from: 'TM', to: 'CORE' },
];

const scaleScene = (level: number) => {
  const pairs: [string, string][] = [
    ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'],
    ['A', 'C'], ['B', 'D'], ['A', 'E'], ['C', 'E'],
  ];
  const counts = [2, 4, 6, 8, 8];
  return {
    nodes: [
      n('A', 170, 110, 'v1', level >= 2 ? 'global attn' : 'local'),
      n('B', 470, 110, 'v2'),
      n('C', 470, 300, 'v3'),
      n('D', 170, 300, 'v4'),
      n('E', 320, 200, 'hub', level >= 3 ? 'bottleneck?' : '', level >= 3 ? 'warn' : 'muted'),
    ],
    edges: pairs.slice(0, counts[level]).map(([from, to], i) => ({
      from, to, dashed: i >= 4, tone: (i >= 4 ? 'accent' : 'default') as SceneNode['tone'],
    })),
    notation: level === 0 ? 'message passing: O(|E|)' : `attention edges ≈ ${counts[level]} (illustrative)`,
  };
};
const scaleNotes = [
  t('純訊息傳遞：只沿既有邊傳，成本隨邊數線性成長。便宜，但遠距資訊要多跳、會被壓縮（over-squashing）。', 'Pure message passing: only existing edges, cost linear in edges. Cheap, but long-range information needs many hops and gets squeezed (over-squashing).'),
  t('加一點全域注意力：節點開始能直接看遠方。表達力上升，邊數也開始漲。', 'Add some global attention: nodes start seeing far away directly. Expressivity rises; so does the edge count.'),
  t('注意力變密：每對節點都可能對話，成本朝 O(n²) 走。百萬節點的圖先在這裡倒下。', 'Attention densifies: every pair may talk, cost heads toward O(n²). Million-node graphs fall here first.'),
  t('hub 節點成了瓶頸與噪音源：全域連通不等於全域理解。繼續拉。', 'The hub becomes bottleneck and noise source: global connectivity is not global understanding. Keep dragging.'),
  t('全連通的極限：表達力拉滿、成本爆炸、結構先驗消失。2026 年的實務答案多半是混合式（局部 MP + 稀疏全域），但「最佳混合」仍是開放問題。', 'The fully-connected limit: maximal expressivity, exploding cost, structural prior gone. The practical 2026 answer is usually hybrid (local MP + sparse global), but the best hybrid is still an open question.'),
];

export const lesson21: Lesson = {
  id: 'lesson-21',
  steps: [
    {
      id: 'l21-s1', category: 'recap',
      shortLabel: t('整條演化線', 'The whole line'),
      title: t('拖動時間軸：1997 → 2026 一次走完', 'Scrub the timeline: 1997 → 2026 in one pass'),
      body: [t('最後一課先回頭。拖動時間軸，把整門課的演化線走一遍，每一站你都親手操作過。', 'The final lesson starts by looking back. Scrub the timeline through the whole course — you have operated every stop yourself.')],
      scene: { nodes: eraNodes, edges: eraEdges, caption: t('GNN 演化線：1997 年的遞迴方程式到 2026 年的並行路線', 'The GNN line: from 1997 recursive equations to parallel routes in 2026') },
      interaction: {
        kind: 'timeline-scrub', id: 'l21-i1', conceptTag: 'evolution-recap',
        goal: t('拖到 2026，走到今天', 'Scrub to 2026, arriving at today'),
        frames: eraFrames.map((f) => ({
          label: f.label, annotation: f.ann,
          scene: { highlightNodeIds: f.upto, notation: f.label.en },
        })),
        discovery: t('注意形狀：每一次爆發都來自「上一代卡在哪」被說清楚。演化不是模型名單，是問題的接力。', 'Notice the shape: every breakthrough came from naming exactly where the previous generation was stuck. Evolution is not a list of models; it is a relay of problems.'),
      },
    },
    {
      id: 'l21-s2', category: 'explore',
      shortLabel: t('四個趨勢鏡頭', 'Four trend lenses'),
      title: t('切換鏡頭：2026 年的四條進行式', 'Flip the lens: four works in progress in 2026'),
      body: [t('同一張圖，四種看未來的角度。切換鏡頭，這些是截至 2026 年底可見的方向，不是預言。', 'One graph, four ways of looking at what is next. Flip the lenses — these are directions visible by late 2026, not prophecies.')],
      scene: { nodes: problemNodes, edges: problemEdges, caption: t('2026 趨勢鏡頭：基礎模型、關係學習、即時、科學', '2026 trend lenses: foundation models, relational, real-time, scientific') },
      interaction: {
        kind: 'toggle-compare', id: 'l21-i2', conceptTag: 'trends-2026',
        goal: t('四個鏡頭都看過', 'Look through all four lenses'),
        modes: [
          { id: 'foundation', label: t('(a) 基礎模型', '(a) Foundation models'), frame: { annotation: t('Graph foundation models 繼續追通用性：文字對齊、prompt、MoE、fully-inductive 各走一路。開放問題：跨領域遷移到底能走多遠？', 'Graph foundation models keep chasing universality: text alignment, prompts, MoE, fully-inductive inference each take a route. Open question: how far can cross-domain transfer actually go?'), scene: { panelLabel: '(a)', highlightNodeIds: ['CORE', 'TR', 'HE'], notation: 'one model, many graphs?' } } },
          { id: 'relational', label: t('(b) 關係學習', '(b) Relational learning'), frame: { annotation: t('Relational FM 在資料庫裡先落地（RDL、RelBench、KumoRFM），GraphRAG 讓圖成為 LLM 記憶。開放問題：圖作為資料層能走多深進 agent 系統？', 'Relational FMs landed first inside databases (RDL, RelBench, KumoRFM); GraphRAG made graphs LLM memory. Open question: how deeply does the graph-as-data-layer go into agent systems?'), scene: { panelLabel: '(b)', highlightNodeIds: ['CORE', 'HE'], notation: 'graph = memory + data layer' } } },
          { id: 'temporal', label: t('(c) 即時時間圖', '(c) Real-time temporal'), frame: { annotation: t('串流圖要求增量更新：邊不斷到達，模型要在延遲預算內更新表示，還不能忘記過去。開放問題：即時與準確的取捨有沒有理論邊界？', 'Streaming graphs demand incremental updates: edges keep arriving, representations must refresh within a latency budget without forgetting the past. Open question: is there a theoretical boundary to the real-time vs accuracy trade-off?'), scene: { panelLabel: '(c)', highlightNodeIds: ['CORE', 'TM'], notation: 'edges arrive; update in place' } } },
          { id: 'scientific', label: t('(d) 科學模擬', '(d) Scientific simulation'), frame: { annotation: t('網格與物理系統天生是圖：天氣（GraphCast 一系，2023）、材料、流體模擬用 GNN 當代理模型。開放問題：代理模型的誤差累積與物理約束如何保證？', 'Meshes and physical systems are graphs by nature: weather (the GraphCast line, 2023), materials, and fluid simulation use GNNs as surrogate models. Open question: how to bound error accumulation and enforce physical constraints?'), scene: { panelLabel: '(d)', highlightNodeIds: ['CORE', 'SC'], notation: 'mesh = graph; simulate faster' } } },
        ],
        discovery: t('四個鏡頭指向同一個轉變：GNN 從「一個模型架構」變成「一種看資料的方式」，模型、記憶、資料層、模擬器。', 'All four lenses point at one shift: GNNs are turning from “a model architecture” into “a way of seeing data” — model, memory, data layer, simulator.'),
      },
    },
    {
      id: 'l21-s3', category: 'problem',
      shortLabel: t('未解問題地圖', 'Open-problem map'),
      title: t('探測未解問題：哪幾面牆還在？', 'Probe the open problems: which walls still stand?'),
      body: [t('點地圖上的問題節點。這是 2026 年底仍未被解決、且被綜述與基準反覆點名的幾項。', 'Tap the problem nodes. These are the items still unresolved in late 2026, named repeatedly by surveys and benchmarks.')],
      scene: { nodes: problemNodes, edges: problemEdges, highlightNodeIds: ['CORE'], caption: t('未解問題地圖：遷移、異質性、規模、評估、時間', 'Open-problem map: transfer, heterogeneity, scale, evaluation, time') },
      interaction: {
        kind: 'probe', id: 'l21-i3', conceptTag: 'open-problems',
        goal: t('探測至少四個未解問題', 'Probe at least four open problems'),
        minProbes: 4, targetNodeIds: ['TR', 'HE', 'SC', 'EV'],
        initialAnnotation: t('從 transfer 開始，繞地圖一圈。', 'Start at transfer and walk around the map.'),
        nodeNotes: {
          TR: t('跨領域遷移：同領域可行、跨領域掉訊號甚至負遷移（Lesson 19 你拉過的曲線）。什麼知識能在圖之間遷移，尚無完整理論。', 'Cross-domain transfer: within-domain works, cross-domain loses signal or goes negative (the curve you dragged in Lesson 19). What knowledge can move between graphs still lacks a complete theory.'),
          HE: t('三重異質性：特徵、結構、任務同時不同。文字對齊繞過一部分，schema 繞過一部分，沒有一條路全通。', 'Triple heterogeneity: features, structure, and tasks all differ at once. Text alignment bypasses part, schemas bypass part; no route goes all the way through.'),
          SC: t('全域注意力的規模：O(n²) 成本與百萬級圖正面衝突。稀疏化、混合架構是進行式，不是定論。', 'Scaling global attention: O(n²) cost collides head-on with million-node graphs. Sparsification and hybrid architectures are works in progress, not settled answers.'),
          EV: t('評估：基準飽和、資料洩漏、時間切分不嚴謹，讓「進步」難以驗證。RelBench 式的时间紀律正在擴散，但遠未普及。', 'Evaluation: saturated benchmarks, data leakage, and sloppy temporal splits make “progress” hard to verify. RelBench-style temporal discipline is spreading but far from universal.'),
          TM: t('時間與串流：圖在變，模型要即時跟上又不遺忘。增量學習與災難性遺忘在圖上仍是開放問題。', 'Time and streaming: the graph changes; the model must keep up in real time without forgetting. Incremental learning and catastrophic forgetting on graphs remain open.'),
        },
        discovery: t('這些牆的共同點：它們都不是「再大一點的模型」能自動解決的，需要新的表示、新的評估，或新的問題定義。這正是研究機會所在。', 'What these walls share: none is automatically solved by “a bigger model” — they need new representations, new evaluation, or new problem definitions. That is exactly where research opportunity lives.'),
      },
    },
    {
      id: 'l21-s4', category: 'explore',
      shortLabel: t('規模 vs 表達力', 'Scale vs expressivity'),
      title: t('拉動全域注意力：表達力與成本的拉鋸', 'Drag global attention: expressivity vs cost'),
      body: [t('把圖一步步推向全連通注意力（邊數與量表為示意）。感受 Lesson 17 的 graph transformer 在大圖上撞到的牆。', 'Push the graph step by step toward fully-connected attention (edge counts and meter are illustrative). Feel the wall graph transformers from Lesson 17 hit on large graphs.')],
      scene: { ...scaleScene(0), caption: t('規模–表達力取捨示意：局部 MP ↔ 全域注意力', 'Scale–expressivity trade-off, illustrative: local MP ↔ global attention') },
      interaction: {
        kind: 'slider-experiment', id: 'l21-i4', conceptTag: 'scale-expressivity',
        goal: t('把注意力拉到全連通極限', 'Drag attention to the fully-connected limit'),
        paramLabel: t('全域注意力密度', 'Global attention density'), min: 0, max: 4, step: 1, initial: 0,
        valuePrefix: 'level = ', goalAt: 4,
        meter: { label: t('計算成本（示意）', 'Compute cost (illustrative)'), values: { 0: 12, 1: 28, 2: 52, 3: 80, 4: 100 } },
        frames: Object.fromEntries([0, 1, 2, 3, 4].map((lv) => [lv, { annotation: scaleNotes[lv], scene: scaleScene(lv) }])),
        discovery: t('你拉出的拉鋸是 2026 年架構設計的日常：局部訊息傳遞便宜但短視，全域注意力看得遠但貴。混合式是共識，配方未定。', 'The tug-of-war you dragged is everyday architecture design in 2026: local message passing is cheap but short-sighted; global attention sees far but costs. Hybrid is the consensus; the recipe is not settled.'),
      },
    },
    {
      id: 'l21-s5', category: 'mechanism',
      shortLabel: t('圖坐在哪一層', 'Which layer is the graph?'),
      title: t('切換定位：模型、記憶、還是資料層？', 'Flip the positioning: model, memory, or data layer?'),
      body: [t('綜合最後三課：圖在 AI 系統裡坐的位置正在移動。切換三種定位，看 GNN 的角色如何改變。', 'Synthesizing the last three lessons: the graph’s seat inside AI systems is moving. Flip three positionings and watch the GNN’s role change.')],
      scene: { nodes: problemNodes, edges: problemEdges, caption: t('圖的三種定位：模型 / 記憶 / 資料層', 'Three seats for the graph: model / memory / data layer') },
      interaction: {
        kind: 'toggle-compare', id: 'l21-i5', conceptTag: 'graph-positioning',
        goal: t('三種定位都看過', 'See all three positionings'),
        modes: [
          { id: 'model', label: t('(a) 圖是模型', '(a) Graph as model'), frame: { annotation: t('經典定位：GNN 是分類器/預測器，圖是輸入。Lesson 1–18 的大部分在這裡。', 'The classic seat: the GNN is the classifier/predictor and the graph is input. Most of Lessons 1–18 live here.'), scene: { panelLabel: '(a)', highlightNodeIds: ['CORE'], notation: 'GNN(G) → y' } } },
          { id: 'memory', label: t('(b) 圖是記憶', '(b) Graph as memory'), frame: { annotation: t('GraphRAG 的定位：圖是 LLM 的外部記憶索引，GNN 甚至可能不在場，重要的是結構化檢索。', 'GraphRAG’s seat: the graph is the LLM’s external memory index; a GNN may not even be present — structured retrieval is what matters.'), scene: { panelLabel: '(b)', highlightNodeIds: ['CORE', 'HE'], notation: 'LLM + graph memory' } } },
          { id: 'data', label: t('(c) 圖是資料層', '(c) Graph as data layer'), frame: { annotation: t('Relational FM 與 agent 系統的定位：資料庫與知識本身以圖組織，模型長在它上面，查詢即預測。', 'The relational-FM and agent-system seat: databases and knowledge are organized as graphs, models grow on top, and a query is a prediction.'), scene: { panelLabel: '(c)', highlightNodeIds: ['CORE', 'TM', 'EV'], notation: 'query(DB graph) → prediction' } } },
        ],
        discovery: t('開放問題（不是事實）：三種定位會合流成一種系統，還是長期並存？2026 年底，兩種答案都有人在下注。', 'An open question, not a fact: will the three seats merge into one kind of system, or coexist long-term? In late 2026, people are betting on both answers.'),
      },
    },
    {
      id: 'l21-s6', category: 'explore',
      shortLabel: t('你的研究邊', 'Your research edge'),
      title: t('連一條邊：把未解問題接上你的方法', 'Add an edge: connect an open problem to a method'),
      body: [t('地圖上 transfer 與 evaluation 之間缺一條邊：沒有可信的跨領域評估，遷移的宣稱就無法驗證。連上它，這就是研究題目的形狀。', 'The map is missing an edge between transfer and evaluation: without trustworthy cross-domain evaluation, transfer claims cannot be verified. Connect it — this is the shape of a research problem.')],
      scene: {
        nodes: problemNodes,
        edges: [...problemEdges, { from: 'TR', to: 'EV', dashed: true, tone: 'accent' }],
        highlightNodeIds: ['TR', 'EV'],
        caption: t('虛線：transfer 與 evaluation 之間缺失的連結', 'Dashed: the missing link between transfer and evaluation'),
      },
      interaction: {
        kind: 'edge-editing', id: 'l21-i6', conceptTag: 'research-agenda',
        goal: t('點 transfer 再點 evaluation，連上這條邊', 'Tap transfer, then evaluation, to add the edge'),
        focusNodeId: 'TR', highlightHops: 1,
        goalCondition: { type: 'edge-present', pair: ['TR', 'EV'] },
        initialAnnotation: t('兩個未解問題彼此孤立時，只是清單。連起來之後呢？', 'Two isolated open problems are just a list. What changes once they are connected?'),
        changedAnnotation: t('連起來就成了題目：「設計能驗證跨領域遷移的評估協議」。演化史上的每一步，都是有人先把兩面牆連起來看。', 'Connected, they become a problem statement: “design an evaluation protocol that can verify cross-domain transfer.” Every step in this history began with someone connecting two walls.'),
        discovery: t('這門課的方法論就是這個動作：上一代卡在哪 → 轉念 → 模型 → 留下問題。你剛才親手做了一次。', 'This course’s methodology is exactly that move: where the previous generation got stuck → the turn → the model → the problem left behind. You just did it yourself.'),
      },
    },
    {
      id: 'l21-s7', category: 'explore',
      shortLabel: t('下一個十年？', 'The next decade?'),
      title: t('拖動情境：三個開放的未來（不是預測）', 'Scrub scenarios: three open futures (not predictions)'),
      body: [t('以下是情境，不是預言。每個情境都標成開放問題，拖動看它們各自需要什麼成真。', 'What follows are scenarios, not prophecies. Each is marked as an open question — scrub and see what each would require to come true.')],
      scene: { nodes: eraNodes, edges: eraEdges, caption: t('下一個十年的三個情境（開放問題）', 'Three scenarios for the next decade (open questions)') },
      interaction: {
        kind: 'timeline-scrub', id: 'l21-i7', conceptTag: 'future-scenarios',
        goal: t('拖完三個情境', 'Scrub through all three scenarios'),
        frames: [
          { label: t('情境 A：通用圖模型', 'Scenario A: universal graph model'), annotation: t('開放問題：若跨領域遷移被攻克，一個預訓練圖模型服務多數任務。前提是特徵/結構對齊出現新表示，目前還沒有。', 'Open question: if cross-domain transfer is cracked, one pretrained graph model serves most tasks. It requires a new representation for feature/structure alignment — which does not exist yet.'), scene: { panelLabel: '(a)', highlightNodeIds: ['E7'], notation: 'scenario, not forecast' } },
          { label: t('情境 B：圖即基礎設施', 'Scenario B: graph as infrastructure'), annotation: t('開放問題：若圖主要作為記憶與資料層，GNN 隱入系統內部，勝負在索引、評估與即時更新的工程與理論。', 'Open question: if graphs mainly serve as memory and data layer, GNNs sink inside systems and the contest moves to indexing, evaluation, and real-time update theory and engineering.'), scene: { panelLabel: '(b)', highlightNodeIds: ['E6', 'E7'], notation: 'scenario, not forecast' } },
          { label: t('情境 C：科學代理', 'Scenario C: scientific surrogates'), annotation: t('開放問題：若物理約束與誤差保證成熟，GNN 代理模擬成為科學計算的預設層。前提是可靠性理論跟上速度。', 'Open question: if physical constraints and error guarantees mature, GNN surrogate simulation becomes a default layer of scientific computing. It requires reliability theory to catch up with speed.'), scene: { panelLabel: '(c)', highlightNodeIds: ['E5', 'E7'], notation: 'scenario, not forecast' } },
        ],
        discovery: t('三個情境不互斥，比例未知。把推測標成開放問題，是這門課對未來的態度，也是做研究的基本紀律。', 'The scenarios are not mutually exclusive; their proportions are unknown. Marking speculation as open questions is this course’s stance toward the future — and basic research discipline.'),
      },
    },
    {
      id: 'l21-s8', category: 'recap',
      shortLabel: t('五個問題', 'The five questions'),
      title: t('探測五個問題：帶走的檢查表', 'Probe the five questions: the checklist you take away'),
      body: [t('整門課反覆用的五個問題，現在濃縮在一張圖上。點每個節點，最後走一遍。', 'The five questions used throughout the course, condensed into one graph. Tap each node for a final pass.')],
      scene: {
        nodes: [
          n('Q0', 320, 200, 'any graph model', 'ask first', 'accent'),
          n('Q1', 120, 85, 'from where?', 'information source'),
          n('Q2', 520, 85, 'how far?', 'receptive field'),
          n('Q3', 120, 320, 'aggregated how?', 'mean/sum/attn'),
          n('Q4', 520, 320, 'what is preserved?', 'invariance'),
          n('Q5', 320, 55, 'how does it scale?', 'cost'),
        ],
        edges: [
          { from: 'Q1', to: 'Q0' }, { from: 'Q2', to: 'Q0' }, { from: 'Q3', to: 'Q0' },
          { from: 'Q4', to: 'Q0' }, { from: 'Q5', to: 'Q0' },
        ],
        caption: t('五個問題：檢視任何圖模型的檢查表', 'Five questions: a checklist for any graph model'),
      },
      interaction: {
        kind: 'probe', id: 'l21-i8', conceptTag: 'five-questions',
        goal: t('探測五個問題中的至少四個', 'Probe at least four of the five questions'),
        minProbes: 4, targetNodeIds: ['Q1', 'Q2', 'Q5'],
        initialAnnotation: t('下次讀到任何新的圖模型，先點這五個問題。', 'Next time you meet a new graph model, tap these five questions first.'),
        nodeNotes: {
          Q1: t('資訊從哪來？鄰居、prompt、歷史範例、社群摘要，來源決定了模型能知道什麼。', 'Where does information come from? Neighbors, prompts, historical examples, community summaries — the source bounds what the model can know.'),
          Q2: t('傳多遠？層數、跳數、注意力範圍，感受野與成本、over-smoothing、over-squashing 一起決定。', 'How far does it travel? Layers, hops, attention span — receptive field is decided together with cost, over-smoothing, and over-squashing.'),
          Q3: t('如何聚合？mean 信任多數、max 信任極端、attention 學權重，聚合就是訊號取捨。', 'How is it aggregated? Mean trusts the majority, max the extreme, attention learns weights — aggregation is signal selection.'),
          Q4: t('保持什麼？排列不變、時間一致性、物理約束，不變性是模型對世界的承諾。', 'What is preserved? Permutation invariance, temporal consistency, physical constraints — invariances are the model’s promises about the world.'),
          Q5: t('如何擴展？邊數、鄰居爆炸、O(n²) 注意力、索引成本，規模問題從不缺席，只是換形式。', 'How does it scale? Edge counts, neighbor explosion, O(n²) attention, indexing cost — the scale problem never leaves, it only changes shape.'),
        },
        discovery: t('五個問題都沒有最終答案，每一代模型都是它們的一組暫時取捨。你現在能讀出任何新模型的取捨了。', 'None of the five questions has a final answer — every generation is a temporary trade-off among them. You can now read the trade-offs in any new model.'),
      },
    },
    {
      id: 'l21-s9', category: 'recap',
      shortLabel: t('課程結束，演化繼續', 'Course ends, evolution continues'),
      title: t('回顧：整條線在你手裡', 'Recap: the whole line is in your hands'),
      body: [t('點句子回顧全課程。從 1997 年的遞迴方程式，到你剛才連上的那條研究邊。', 'Tap the lines to recap the whole course — from the 1997 recursive equations to the research edge you just connected.')],
      notes: [
        { text: t('引擎：傳訊息 → 聚合 → 更新（Lesson 3）。之後二十年都在改它的零件與邊界。', 'The engine: send → aggregate → update (Lesson 3). Twenty years of modifying its parts and boundaries followed.'), nodeIds: ['E3'] },
        { text: t('方法：上一代卡在哪 → 轉念 → 模型 → 留下問題。每面牆都生出下一代。', 'The method: where the previous generation stuck → the turn → the model → the problem left behind. Every wall birthed the next generation.'), nodeIds: ['E4', 'E5'] },
        { text: t('現在：通用模型的野心、圖作為記憶與資料層、即時與科學模擬，並行進行式。', 'Now: the universal-model ambition, the graph as memory and data layer, real-time and scientific simulation — parallel works in progress.'), nodeIds: ['E6', 'E7'] },
        { text: t('未解：跨領域遷移、三重異質性、全域注意力規模、可信評估。', 'Unresolved: cross-domain transfer, triple heterogeneity, global-attention scale, trustworthy evaluation.'), nodeIds: ['E7'] },
      ],
      callout: {
        title: t('換你參與', 'Your turn to join'),
        body: t('課程到此結束，但演化還在繼續，這次換你參與。下次遇到一面牆，先把它說清楚：那通常就是下一篇論文的起點。', 'The course ends here — but the evolution continues, and now it is your turn to join it. Next time you meet a wall, name it precisely: that is usually where the next paper begins.'),
      },
      scene: { nodes: eraNodes, edges: eraEdges, highlightNodeIds: ['E1', 'E7'], caption: t('1997 → 2026 → 你：演化線的下一段', '1997 → 2026 → you: the next segment of the line'), notation: 'G = (V, E), next = ?' },
    },
  ],
};
