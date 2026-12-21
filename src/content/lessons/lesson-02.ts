import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 2 — the language of graphs, learned by operating the figure:
 * probe nodes for degree/N(v), edit edges while the adjacency matrix
 * flips live, flip task levels, drag label propagation and hop radius.
 */

const baseNodes: SceneNode[] = [
  { id: 'A', x: 180, y: 110, label: 'A', sublabel: 'ML' },
  { id: 'B', x: 330, y: 80, label: 'B', sublabel: 'ML' },
  { id: 'C', x: 480, y: 125, label: 'C', sublabel: '?', tone: 'accent' },
  { id: 'D', x: 195, y: 290, label: 'D', sublabel: 'DB', tone: 'warn' },
  { id: 'E', x: 365, y: 245, label: 'E', sublabel: '?', tone: 'accent' },
  { id: 'F', x: 505, y: 305, label: 'F', sublabel: 'DB', tone: 'warn' },
];

const baseEdges = [
  { from: 'A', to: 'B' },
  { from: 'B', to: 'C' },
  { from: 'A', to: 'D' },
  { from: 'D', to: 'E' },
  { from: 'B', to: 'E' },
  { from: 'E', to: 'F' },
  { from: 'C', to: 'F' },
];

const scene = (over: Partial<Scene> = {}): Scene => ({
  nodes: baseNodes,
  edges: baseEdges,
  ...over,
});

const hopSets: Record<number, string[]> = {
  0: ['A'],
  1: ['A', 'B', 'D'],
  2: ['A', 'B', 'D', 'C', 'E'],
  3: ['A', 'B', 'D', 'C', 'E', 'F'],
};

export const lesson02: Lesson = {
  id: 'lesson-02',
  steps: [
    {
      id: 'l2-s1',
      category: 'mechanism',
      shortLabel: t('節點、邊、特徵', 'Nodes, edges, features'),
      title: t('一張圖的三個零件，點點看', 'The three parts of a graph — tap around'),
      body: [
        t(
          '論文引用圖（先簡化成無向邊）：節點是論文，邊是引用，每個節點帶著特徵。點節點看它的鄰居與標籤。',
          'A citation graph (edges simplified to undirected): nodes are papers, edges are citations, each node carries features. Tap nodes to see neighbors and labels.',
        ),
      ],
      scene: scene({
        caption: t('引用圖：節點帶特徵（ML / DB），C 與 E 未知', 'Citation graph: nodes carry features (ML / DB); C and E unknown'),
      }),
      metrics: [
        { label: t('節點 |V|', 'Nodes |V|'), value: '6' },
        { label: t('邊 |E|', 'Edges |E|'), value: '7' },
        { label: t('已標籤', 'Labeled'), value: '4 / 6' },
      ],
      interaction: {
        kind: 'probe',
        id: 'l2-i1',
        conceptTag: 'graph-parts',
        goal: t('探測至少三個節點，包括一個未知標籤的', 'Probe at least three nodes, including one with an unknown label'),
        minProbes: 3,
        initialAnnotation: t(
          '形式上：一張圖 = 節點集合 V + 邊集合 E + 特徵矩陣 X（每列是一個節點的特徵向量）。點節點看看。',
          'Formally: a graph = node set V + edge set E + feature matrix X (one feature vector per row). Tap a node.',
        ),
        nodeNotes: {
          A: t('A：主題 ML。鄰居 B（ML）、D（DB），跨領域引用。', 'A: topic ML. Neighbors B (ML) and D (DB) — a cross-field citation.'),
          B: t('B：主題 ML，連著 A、C、E，是圖的樞紐之一。', 'B: topic ML, connected to A, C, E — one of the graph’s hubs.'),
          C: t('C：標籤未知。鄰居 B 是 ML、F 是 DB，訊號互相拉扯，這正是要預測的節點。', 'C: label unknown. Neighbor B is ML, F is DB — conflicting signals. This is a node to predict.'),
          D: t('D：主題 DB，連著 A、E。', 'D: topic DB, connected to A and E.'),
          E: t('E：標籤未知，鄰居 D、F 都是 DB，B 是 ML，多數訊號指向 DB。', 'E: label unknown; neighbors D and F are DB, B is ML — majority signal says DB.'),
          F: t('F：主題 DB，連著 C、E。', 'F: topic DB, connected to C and E.'),
        },
        discovery: t(
          '之後所有模型，輸入都是 V、E、X 的變形。先學會讀這張圖：誰連著誰、誰有標籤、誰未知。',
          'Every later model takes some variation of V, E, X as input. First learn to read this graph: who connects to whom, who is labeled, who is not.',
        ),
      },
    },
    {
      id: 'l2-s2',
      category: 'explore',
      shortLabel: t('鄰接矩陣', 'Adjacency matrix'),
      title: t('連邊或拆邊，看鄰接矩陣翻轉', 'Add or remove an edge; watch the adjacency matrix flip'),
      body: [
        t(
          '右邊是鄰接矩陣 A：A[i][j] = 1 表示 i 與 j 相連。動手改一條邊，盯著矩陣看。',
          'On the right is the adjacency matrix A: A[i][j] = 1 means i and j are connected. Change an edge and watch the matrix.',
        ),
      ],
      notes: [
        {
          text: t('邊 C–F 對應矩陣裡的兩個 1：A[C][F] 與 A[F][C]，無向圖的矩陣對稱。', 'Edge C–F corresponds to two 1s in the matrix, A[C][F] and A[F][C] — undirected means symmetric.'),
          nodeIds: ['C', 'F'],
          edgeKeys: ['C->F'],
        },
      ],
      scene: scene({
        matrix: true,
        matrixHighlight: ['C', 'F'],
        caption: t('鄰接矩陣 A 與圖是同一份資訊的兩種寫法', 'The adjacency matrix A and the graph are the same information, written two ways'),
      }),
      interaction: {
        kind: 'edge-editing',
        id: 'l2-i2',
        conceptTag: 'adjacency-matrix',
        goal: t('任意連上或拿掉一條邊，看矩陣哪一格翻轉', 'Add or remove any edge and see which matrix cells flip'),
        showMatrix: true,
        goalCondition: { type: 'any-change' },
        initialAnnotation: t(
          '點兩個節點連邊，或點一條邊拆掉它。注意：改一條邊，矩陣同時翻轉對稱的兩格。',
          'Tap two nodes to add an edge, or tap an edge to remove it. Notice: one edge change flips two symmetric cells at once.',
        ),
        changedAnnotation: t(
          '看到了嗎：圖上多（或少）一條邊，矩陣就多（或少）兩個 1。實務上 A 幾乎全是 0（稀疏），用 edge list / CSR 儲存，絕不建 dense 矩陣。',
          'See it? One edge more (or less) on the graph means two more (or fewer) 1s in the matrix. In practice A is almost all zeros (sparse), stored as edge lists / CSR — never dense.',
        ),
        discovery: t(
          '鄰接矩陣把「結構」變成可以做矩陣運算的數字，這是譜卷積（Lesson 5）與 GCN（Lesson 6）的起點。',
          'The adjacency matrix turns structure into numbers you can do matrix algebra with — the starting point of spectral convolution (Lesson 5) and GCN (Lesson 6).',
        ),
      },
    },
    {
      id: 'l2-s3',
      category: 'explore',
      shortLabel: t('度數與鄰居', 'Degree and neighbors'),
      title: t('探測尋寶：度數最高的節點是誰？', 'Probe hunt: which nodes have the highest degree?'),
      body: [
        t(
          '度數 deg(v) = 連出的邊數 = 鄰接矩陣該列的總和。點節點探測，把度數最高的找出來。',
          'Degree deg(v) = number of incident edges = the row sum in A. Probe nodes and find the highest-degree ones.',
        ),
      ],
      scene: scene({
        caption: t('度數分布是圖的指紋：真實圖常有少數超高程度的 hub', 'The degree distribution is a fingerprint: real graphs often have a few extreme hubs'),
      }),
      interaction: {
        kind: 'probe',
        id: 'l2-i3',
        conceptTag: 'degree',
        goal: t('探測到兩個度數最高的節點（deg = 3）', 'Probe both highest-degree nodes (deg = 3)'),
        minProbes: 2,
        targetNodeIds: ['B', 'E'],
        initialAnnotation: t(
          '每個節點的讀數會顯示 N(v) 與 deg(v)。hub 節點的鄰居特別多，從圖中央找起。',
          'Each probe shows N(v) and deg(v). Hubs have unusually many neighbors — start near the center.',
        ),
        nodeNotes: {
          A: t('deg(A) = 2。還不是最高的。', 'deg(A) = 2. Not the highest yet.'),
          B: t('deg(B) = 3，最高之一。B 連著 A、C、E。', 'deg(B) = 3 — tied for highest. B connects to A, C, E.'),
          C: t('deg(C) = 2。', 'deg(C) = 2.'),
          D: t('deg(D) = 2。', 'deg(D) = 2.'),
          E: t('deg(E) = 3，最高之一。E 連著 B、D、F。', 'deg(E) = 3 — tied for highest. E connects to B, D, F.'),
          F: t('deg(F) = 2。', 'deg(F) = 2.'),
        },
        discovery: t(
          'B 與 E 是這張圖的 hub。真實圖的度數分布通常是長尾的：少數 hub 連著全世界，多數節點只有幾條邊，這會影響之後的聚合與採樣設計。',
          'B and E are this graph’s hubs. Real degree distributions are long-tailed: a few hubs connect to everything, most nodes have a handful of edges — this shapes later aggregation and sampling designs.',
        ),
      },
    },
    {
      id: 'l2-s4',
      category: 'mechanism',
      shortLabel: t('邊的變化形', 'Variations of edges'),
      title: t('邊還可以有方向、權重與類型', 'Edges can have direction, weight, and type'),
      body: [
        t(
          '切換三種變化形，演化故事的第四章，就是這些假設逐一被打破的過程。',
          'Flip through three variations — Chapter 4 of the evolution story is exactly these assumptions breaking, one by one.',
        ),
      ],
      scene: scene({
        caption: t('先記住變化形存在，之後逐一處理', 'Note that these variations exist; we handle them one by one later'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l2-i4',
        conceptTag: 'edge-variations',
        goal: t('三種變化形都看過', 'Look at all three variations'),
        modes: [
          {
            id: 'directed',
            label: t('方向', 'Direction'),
            frame: {
              annotation: t('引用有方向：新論文引用舊論文。箭頭指向被引用者，鄰居分成「我引用的」與「引用我的」。', 'Citations have direction: new papers cite old ones. Arrows point to the cited paper; neighbors split into "I cite" vs "cites me".'),
              scene: {
                panelLabel: '(a)',
                panelTitle: t('有向邊', 'Directed edges'),
                edges: baseEdges.map((e) => ({ ...e, directed: true })),
                notation: 'A ≠ Aᵀ',
              },
            },
          },
          {
            id: 'weighted',
            label: t('權重', 'Weight'),
            frame: {
              annotation: t('合作次數、相似度都可以是權重：邊不只是有或沒有，還有強弱。矩陣裡的 1 變成任意數值。', 'Collaboration counts and similarities can be weights: edges have strength, not just existence. The 1s in A become arbitrary values.'),
              scene: {
                panelLabel: '(b)',
                panelTitle: t('加權邊', 'Weighted edges'),
                edges: baseEdges.map((e, i) => ({ ...e, label: ['3', '1', '2', '5', '2', '4', '1'][i] })),
                notation: 'A[i][j] ∈ R',
              },
            },
          },
          {
            id: 'typed',
            label: t('類型', 'Type'),
            frame: {
              annotation: t('「作者—寫—論文」與「論文—引用—論文」是不同類型的邊，節點也可以不同類型，這是異質圖（Lesson 12）。', '"Author–writes–paper" and "paper–cites–paper" are different edge types, and nodes can differ in type too — heterogeneous graphs (Lesson 12).'),
              scene: {
                panelLabel: '(c)',
                panelTitle: t('異質邊', 'Typed edges'),
                edges: baseEdges.map((e, i) =>
                  i % 2 === 0 ? { ...e, tone: 'accent' as const } : { ...e, dashed: true, tone: 'warn' as const },
                ),
                notation: 'relation r ∈ R',
              },
            },
          },
        ],
        discovery: t(
          '方向、權重、類型，每打破一個「簡單圖」假設，就誕生一族模型。先有地圖，之後走起來不迷路。',
          'Direction, weight, type — each broken "simple graph" assumption spawns a family of models. Having the map first keeps the journey oriented.',
        ),
      },
    },
    {
      id: 'l2-s5',
      category: 'mechanism',
      shortLabel: t('三種任務', 'Three task families'),
      title: t('答案住在哪個層級？切換確認', 'At what level does the answer live? Flip to check'),
      body: [
        t(
          '判斷訣竅：答案是關於一個節點、一對節點，還是一整張圖？',
          'The trick: is the answer about one node, a pair of nodes, or a whole graph?',
        ),
      ],
      scene: scene({
        caption: t('同一張引用圖，三種問法', 'One citation graph, three ways to ask'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l2-i5',
        conceptTag: 'task-families',
        goal: t('三種任務都看過', 'Look at all three tasks'),
        modes: [
          {
            id: 'node',
            label: t('節點', 'Node'),
            frame: {
              annotation: t('C 的主題是什麼？，節點任務，答案住在一個節點上。', 'What is C’s topic? — a node task; the answer lives on one node.'),
              scene: { panelLabel: '(a)', highlightNodeIds: ['C'], notation: 'ŷ_C = ?' },
            },
          },
          {
            id: 'edge',
            label: t('邊', 'Edge'),
            frame: {
              annotation: t('B 會不會引用 F？，邊任務（連結預測），答案住在一對節點之間。', 'Will B cite F? — an edge task (link prediction); the answer lives between a pair.'),
              scene: {
                panelLabel: '(b)',
                edges: [...baseEdges, { from: 'B', to: 'F', dashed: true, tone: 'accent' }],
                highlightNodeIds: ['B', 'F'],
                notation: 'P(B–F) = ?',
              },
            },
          },
          {
            id: 'graph',
            label: t('圖', 'Graph'),
            frame: {
              annotation: t('這整個研究社群屬於哪個領域？，圖任務，答案住在整張圖上（分子毒性也是這類）。', 'Which field does this whole research community belong to? — a graph task; the answer lives on the entire graph (molecule toxicity is this kind).'),
              scene: { panelLabel: '(c)', highlightNodeIds: ['A', 'B', 'C', 'D', 'E', 'F'], notation: 'ŷ_G = ?' },
            },
          },
        ],
        discovery: t(
          '之後每一課的模型，都可以先問一句：它在解哪個層級的任務？答案決定了最後怎麼讀出結果。',
          'For every later model, ask first: which level of task does it solve? The answer decides how results are read out.',
        ),
      },
    },
    {
      id: 'l2-s6',
      category: 'mechanism',
      shortLabel: t('半監督學習', 'Semi-supervised learning'),
      title: t('標籤很少，結構來補：拉動標籤傳播', 'Few labels, structure fills in: drag label propagation'),
      body: [
        t(
          '只有 4 個節點有標籤。拉滑桿，讓標籤訊號沿著邊傳播到 C 與 E。',
          'Only 4 nodes are labeled. Drag the slider and let label signal propagate along edges to C and E.',
        ),
      ],
      scene: scene({
        caption: t('半監督設定：少數標籤 + 圖結構 = GCN 最初的舞台', 'Semi-supervised setup: few labels + graph structure = GCN’s original stage'),
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l2-i6',
        conceptTag: 'semi-supervised',
        goal: t('把傳播拉到 C 與 E 都有了傾向', 'Drag propagation until both C and E lean somewhere'),
        paramLabel: t('傳播輪數', 'Propagation rounds'),
        min: 0,
        max: 3,
        step: 1,
        initial: 0,
        valuePrefix: 'round ',
        goalAt: 2,
        frames: {
          0: {
            annotation: t('起點：A、B 是 ML，D、F 是 DB，C、E 未知。', 'Start: A, B are ML; D, F are DB; C, E unknown.'),
            scene: { highlightNodeIds: ['C', 'E'] },
          },
          1: {
            annotation: t('第一輪：標籤沿邊流向鄰居。E 收到 D、F 的 DB 與 B 的 ML，DB 佔多數。', 'Round 1: labels flow to neighbors. E receives DB from D, F and ML from B — DB leads.'),
            scene: {
              messages: [
                { from: 'D', to: 'E' }, { from: 'F', to: 'E' }, { from: 'B', to: 'E' },
                { from: 'B', to: 'C' }, { from: 'F', to: 'C', tone: 'warn' },
              ],
              nodes: baseNodes.map((n) =>
                n.id === 'E' ? { ...n, sublabel: 'DB?', tone: 'warn' as const } : n,
              ),
            },
          },
          2: {
            annotation: t('第二輪：E 傾向 DB；C 同時收到 B 的 ML 與 F 的 DB，勢均力敵，需要特徵一起判斷。', 'Round 2: E leans DB; C receives ML from B and DB from F in equal measure — features must break the tie.'),
            scene: {
              messages: [{ from: 'B', to: 'C' }, { from: 'F', to: 'C', tone: 'warn' }],
              nodes: baseNodes.map((n) =>
                n.id === 'E'
                  ? { ...n, sublabel: 'DB', tone: 'warn' as const }
                  : n.id === 'C'
                    ? { ...n, sublabel: 'ML/DB' }
                    : n,
              ),
              highlightNodeIds: ['C'],
            },
          },
          3: {
            annotation: t('再傳下去，訊號開始互相稀釋，傳幾輪、怎麼聚合，就是 GNN 設計的核心問題。', 'Propagate further and signals start diluting each other — how many rounds, and how to aggregate, is the core GNN design question.'),
            scene: {
              nodes: baseNodes.map((n) =>
                n.id === 'E'
                  ? { ...n, sublabel: 'DB', tone: 'warn' as const }
                  : n.id === 'C'
                    ? { ...n, sublabel: 'ML/DB' }
                    : n,
              ),
            },
          },
        },
        discovery: t(
          '這就是半監督節點分類：標籤沿結構傳播。GCN（Lesson 6）把這個直覺做成了可學習的神經網路。',
          'That is semi-supervised node classification: labels propagate along structure. GCN (Lesson 6) turns this intuition into a learnable neural network.',
        ),
      },
    },
    {
      id: 'l2-s7',
      category: 'mechanism',
      shortLabel: t('直推與歸納', 'Transductive vs inductive'),
      title: t('新節點出現時，模型還能用嗎？', 'A new node appears — does the model still work?'),
      body: [
        t(
          '切換兩種設定，看新論文 G 出現時發生什麼事。',
          'Flip between the two settings and see what happens when a new paper G appears.',
        ),
      ],
      scene: scene({
        caption: t('直推 vs 歸納：決定架構選擇的關鍵區別', 'Transductive vs inductive: a distinction that decides architectures'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l2-i7',
        conceptTag: 'transductive-inductive',
        goal: t('兩種設定都看過', 'See both settings'),
        modes: [
          {
            id: 'transductive',
            label: t('(a) 直推', '(a) Transductive'),
            frame: {
              annotation: t(
                '訓練與推論在同一張圖：C、E 在訓練時就存在，只是標籤被藏起來。新節點 G 出現？模型沒見過它，要重新訓練。',
                'Training and inference share one graph: C and E exist during training with labels hidden. New node G appears? The model has never seen it — retrain.',
              ),
              scene: {
                panelLabel: '(a)',
                panelTitle: t('直推：同一張圖', 'Transductive: one graph'),
                highlightNodeIds: ['C', 'E'],
                notation: 'train graph = test graph',
              },
            },
          },
          {
            id: 'inductive',
            label: t('(b) 歸納', '(b) Inductive'),
            frame: {
              annotation: t(
                '模型學的是通用函數「聚合鄰居的方法」：新節點 G 一連上來，套用同一個函數就能算出它的表示，不必重訓。',
                'The model learns a general function — how to aggregate neighbors. New node G connects, and the same function computes its representation. No retraining.',
              ),
              scene: {
                panelLabel: '(b)',
                panelTitle: t('歸納：新節點也行', 'Inductive: new nodes welcome'),
                nodes: [...baseNodes, { id: 'G', x: 320, y: 355, label: 'G', sublabel: 'new', tone: 'success' }],
                edges: [...baseEdges, { from: 'G', to: 'E', dashed: true, tone: 'accent' }, { from: 'G', to: 'D', dashed: true, tone: 'accent' }],
                highlightNodeIds: ['G', 'E', 'D'],
                notation: 'f(neighbors) generalizes',
              },
            },
          },
        ],
        discovery: t(
          'GCN 的原始設定是直推的；GraphSAGE（Lesson 7）的賣點正是歸納。這個區別會決定架構選擇，先記住。',
          'GCN’s original setup is transductive; GraphSAGE (Lesson 7) sells itself on being inductive. This distinction decides architectures — keep it in mind.',
        ),
      },
    },
    {
      id: 'l2-s8',
      category: 'explore',
      shortLabel: t('k-hop 鄰居', 'k-hop neighbors'),
      title: t('拉動半徑：A 的視野一圈圈擴大', 'Drag the radius: A’s view expands ring by ring'),
      body: [
        t(
          '距離 A 恰好 k 條邊的節點叫 k-hop 鄰居。拉滑桿擴大半徑，看亮起來的範圍。',
          'Nodes exactly k edges from A are its k-hop neighbors. Drag to widen the radius and watch the lit region grow.',
        ),
      ],
      scene: scene({
        caption: t('k-hop 鄰居：之後「層數 = 感受野」的地基', 'k-hop neighborhoods: the foundation of "layers = receptive field"'),
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l2-i8',
        conceptTag: 'k-hop',
        goal: t('把半徑拉到整張圖都亮起來', 'Drag the radius until the whole graph lights up'),
        paramLabel: t('半徑 k', 'Radius k'),
        min: 0,
        max: 3,
        step: 1,
        initial: 0,
        valuePrefix: 'k = ',
        goalAt: 3,
        frames: {
          0: {
            annotation: t('k = 0：只有 A 自己。', 'k = 0: just A itself.'),
            scene: { highlightNodeIds: hopSets[0], notation: 'N₀(A) = {A}' },
          },
          1: {
            annotation: t('k = 1：1-hop 鄰居 B、D 亮起來。', 'k = 1: 1-hop neighbors B and D light up.'),
            scene: { highlightNodeIds: hopSets[1], highlightEdgeKeys: ['A->B', 'A->D'], notation: 'N₁(A) = {B, D}' },
          },
          2: {
            annotation: t('k = 2：再往外一圈，C、E 加入，它們是 A 的 2-hop 鄰居。', 'k = 2: one more ring — C and E join as A’s 2-hop neighbors.'),
            scene: { highlightNodeIds: hopSets[2], notation: '|N≤2(A)| = 5' },
          },
          3: {
            annotation: t('k = 3：F 也亮了，整張圖都在 A 的視野裡。這張圖的直徑就是 3。', 'k = 3: F lights up too — the whole graph is in A’s view. This graph’s diameter is 3.'),
            scene: { highlightNodeIds: hopSets[3], notation: '|N≤3(A)| = 6 = |V|' },
          },
        },
        discovery: t(
          '記住這個畫面：下一課的訊息傳遞，每一層就把視野擴大一圈。兩層 GNN 看見的正是 2-hop 鄰居。',
          'Remember this picture: in next lesson’s message passing, each layer widens the view by one ring. A two-layer GNN sees exactly the 2-hop neighborhood.',
        ),
      },
    },
    {
      id: 'l2-s9',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：你已經會讀一張圖了', 'Recap: you can now read a graph'),
      body: [
        t(
          '點下面的句子，圖上對應的位置會亮起來。',
          'Tap each line and the matching part of the figure lights up.',
        ),
      ],
      notes: [
        {
          text: t('圖 = V + E + X；鄰接矩陣 A 把邊寫成數字，改一條邊翻轉對稱兩格。', 'Graph = V + E + X; adjacency matrix A writes edges as numbers — one edge flips two symmetric cells.'),
          nodeIds: ['C', 'F'],
          edgeKeys: ['C->F'],
        },
        {
          text: t('deg(v) 與 N(v) 是讀圖的基本功；hub 節點（B、E）度數最高。', 'deg(v) and N(v) are basic graph literacy; hubs B and E have the highest degree.'),
          nodeIds: ['B', 'E'],
        },
        {
          text: t('少數標籤靠結構傳播（半監督）；直推與歸納決定架構選擇。', 'Few labels propagate through structure (semi-supervised); transductive vs inductive decides architectures.'),
          nodeIds: ['C', 'E'],
        },
        {
          text: t('k-hop 鄰居 = 半徑 k 的視野，下一課變成感受野。', 'k-hop neighbors = the view within radius k; next lesson it becomes the receptive field.'),
          nodeIds: ['A', 'B', 'D'],
          edgeKeys: ['A->B', 'A->D'],
        },
      ],
      callout: {
        title: t('下一課', 'Next lesson'),
        body: t(
          '全課程的心臟：訊息傳遞。資訊如何在這張圖上流動、聚合、更新，之後二十年的演化，都是在改這台引擎的零件。',
          'The heart of the course: message passing. How information flows, aggregates, and updates on this graph — twenty years of evolution are variations on this engine’s parts.',
        ),
      },
      scene: scene({
        matrix: true,
        caption: t('圖與鄰接矩陣：同一份資訊，兩種寫法', 'Graph and adjacency matrix: same information, two notations'),
      }),
    },
  ],
};
