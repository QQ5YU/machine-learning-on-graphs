import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 1 — manipulation-first: every step is operated on the figure
 * (probe / toggle / edit edges / slider), prose is a caption, not a
 * lecture. Concepts kept from v1: homophily, why old tools fail,
 * permutation invariance, neighborhoods, heterophily, task families,
 * embeddings, when a GNN fits.
 */

const baseNodes: SceneNode[] = [
  { id: 'A', x: 320, y: 200, label: 'A', sublabel: '?', tone: 'accent' },
  { id: 'B', x: 150, y: 105, label: 'B', sublabel: 'music' },
  { id: 'C', x: 490, y: 105, label: 'C', sublabel: 'music' },
  { id: 'D', x: 130, y: 300, label: 'D', sublabel: 'sport', tone: 'warn' },
  { id: 'E', x: 510, y: 300, label: 'E', sublabel: 'music' },
  { id: 'F', x: 320, y: 70, label: 'F', sublabel: 'sport', tone: 'warn' },
];

const baseEdges = [
  { from: 'A', to: 'B' },
  { from: 'A', to: 'C' },
  { from: 'A', to: 'D' },
  { from: 'A', to: 'E' },
  { from: 'B', to: 'F' },
  { from: 'C', to: 'F' },
  { from: 'D', to: 'E' },
];

const scene = (over: Partial<Scene> = {}): Scene => ({
  nodes: baseNodes,
  edges: baseEdges,
  ...over,
});

/** Embedding slider frames: nodes drift from scattered to clustered. */
const embedStart: Record<string, [number, number]> = {
  A: [320, 200], B: [150, 105], C: [490, 105],
  D: [130, 300], E: [510, 300], F: [320, 70],
};
const embedEnd: Record<string, [number, number]> = {
  A: [205, 150], B: [150, 105], C: [255, 105],
  D: [430, 285], E: [180, 215], F: [485, 225],
};
const embedVec: Record<string, string> = {
  A: '[0.8, 0.2]', B: '[0.9, 0.1]', C: '[0.7, 0.3]',
  D: '[0.1, 0.9]', E: '[0.8, 0.1]', F: '[0.2, 0.8]',
};
const embedFrame = (k: number) => ({
  nodes: baseNodes.map((n) => {
    const [x0, y0] = embedStart[n.id];
    const [x1, y1] = embedEnd[n.id];
    const f = k / 4;
    return {
      ...n,
      x: Math.round(x0 + (x1 - x0) * f),
      y: Math.round(y0 + (y1 - y0) * f),
      sublabel: k === 4 ? embedVec[n.id] : n.sublabel,
    };
  }),
  highlightNodeIds: k >= 3 ? ['B', 'C'] : undefined,
});

export const lesson01: Lesson = {
  id: 'lesson-01',
  steps: [
    {
      id: 'l1-s1',
      category: 'problem',
      shortLabel: t('朋友圈的線索', 'Clues from friends'),
      title: t('先猜猜看：A 喜歡什麼？點他的朋友看看', 'Guess first: what does A like? Tap A’s friends'),
      body: [
        t(
          '節點是人，邊是朋友關係。A 的興趣未知，先在心裡猜一個，再點圖上的節點探測線索。',
          'Nodes are people, edges are friendships. A’s interest is unknown — guess silently first, then tap nodes to probe for clues.',
        ),
      ],
      scene: scene({
        highlightNodeIds: ['A'],
        caption: t('社交圖 G = (V, E)：A 未知，鄰居的標籤是線索', 'Social graph G = (V, E): A is unknown; neighbor labels are the clue'),
      }),
      interaction: {
        kind: 'probe',
        id: 'l1-i1',
        conceptTag: 'homophily',
        goal: t('探測 A 和至少兩位朋友，看看線索指向哪裡', 'Probe A and at least two friends; see where the clues point'),
        minProbes: 3,
        targetNodeIds: ['A'],
        initialAnnotation: t(
          '點任何節點：它的鄰居會亮起來，訊息沿著邊流向它。先從 A 開始。',
          'Tap any node: its neighbors light up and messages flow in along the edges. Start with A.',
        ),
        nodeNotes: {
          A: t('A 的鄰居是 B、C、D、E，其中三位喜歡音樂，一位喜歡運動。線索指向音樂。', 'A’s neighbors are B, C, D, E — three like music, one likes sport. The clues point to music.'),
          B: t('B 喜歡音樂，連著 A 和 F。注意 F 不是 A 的鄰居，隔了一跳。', 'B likes music and connects to A and F. Note F is not A’s neighbor — it is one hop further.'),
          C: t('C 喜歡音樂，連著 A 和 F。', 'C likes music and connects to A and F.'),
          D: t('D 喜歡運動，是 A 鄰居裡的少數派。', 'D likes sport — the minority among A’s neighbors.'),
          E: t('E 喜歡音樂，連著 A 和 D。', 'E likes music and connects to A and D.'),
          F: t('F 喜歡運動，但只連到 B、C，離 A 兩跳，訊號弱得多。', 'F likes sport but connects only to B and C — two hops from A, a much weaker signal.'),
        },
        discovery: t(
          '多數鄰居指向音樂。這種「相連的節點傾向相似」叫做同質性（homophily），是大多數 GNN 的地基，你剛才做的鄰居投票，就是 GNN 要學的推理。',
          'The majority of neighbors point to music. This tendency of connected nodes to be similar is homophily, the foundation under most GNNs — the neighbor vote you just did is the reasoning a GNN learns.',
        ),
      },
    },
    {
      id: 'l1-s2',
      category: 'problem',
      shortLabel: t('表格 vs 圖', 'Table vs graph'),
      title: t('同一份資料，表格看不見關係', 'Same data: a table cannot see relations'),
      body: [
        t(
          '切換看看：同一批人，寫成表格和畫成圖，資訊差在哪裡？',
          'Flip between the two views: the same people as a table and as a graph — what information differs?',
        ),
      ],
      notes: [
        {
          text: t('圖上 A 有 4 個鄰居，F 只有 2 個，沒有固定形狀，不像影像的格子。', 'On the graph A has 4 neighbors and F only 2 — no fixed shape, unlike an image grid.'),
          nodeIds: ['A', 'F'],
        },
      ],
      scene: scene({
        caption: t('關係本身就是資料的一部分', 'Relations are part of the data'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l1-i2',
        conceptTag: 'relational-signal',
        goal: t('在表格和圖之間切換，比較兩種看法', 'Switch between table and graph and compare the two views'),
        modes: [
          {
            id: 'graph',
            label: t('(a) 圖', '(a) Graph'),
            frame: {
              annotation: t(
                '圖保留了「誰連著誰」：A 被三位音樂派包圍，這正是預測 A 的線索。',
                'The graph keeps who-connects-to-whom: A is surrounded by three music fans — exactly the clue for predicting A.',
              ),
              scene: {
                panelLabel: '(a)',
                panelTitle: t('圖：關係可見', 'Graph: relations visible'),
                highlightNodeIds: ['A', 'B', 'C', 'E'],
                highlightEdgeKeys: ['A->B', 'A->C', 'A->E'],
              },
            },
          },
          {
            id: 'table',
            label: t('(b) 表格', '(b) Table'),
            frame: {
              annotation: t(
                '表格裡每一列彼此獨立：「A 的朋友大多喜歡音樂」這句話，在表格中無處安放，關係被丟掉了。',
                'In a table each row is independent: "most of A’s friends like music" has nowhere to live — the relations are gone.',
              ),
              scene: {
                panelLabel: '(b)',
                panelTitle: t('表格：關係消失', 'Table: relations gone'),
                view: 'table',
                notation: 'X ∈ R^{6×d}',
                table: {
                  columns: [t('節點', 'Node'), t('興趣', 'Interest')],
                  rows: [
                    ['A', '?'], ['B', 'music'], ['C', 'music'],
                    ['D', 'sport'], ['E', 'music'], ['F', 'sport'],
                  ],
                },
              },
            },
          },
        ],
        discovery: t(
          'CNN 需要規則格子、RNN 需要順序，圖兩者都不是。當關係攜帶預測訊號，就需要專門處理圖的神經網路。',
          'CNNs need a regular grid, RNNs need an order; a graph is neither. When relations carry predictive signal, you need a neural network built for graphs.',
        ),
      },
    },
    {
      id: 'l1-s3',
      category: 'mechanism',
      shortLabel: t('打亂編號', 'Shuffle the ids'),
      title: t('把節點編號打亂，圖還是同一張圖', 'Shuffle the node ids — same graph'),
      body: [
        t(
          '切換編號方式，盯著 A 的鄰居集合看：它變了嗎？',
          'Switch the numbering and watch A’s neighbor set: does it change?',
        ),
      ],
      scene: scene({
        highlightNodeIds: ['A', 'B', 'C', 'D', 'E'],
        caption: t('鄰居集合 N(A) 是一個集合，不是一個序列', 'The neighborhood N(A) is a set, not a sequence'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l1-i3',
        conceptTag: 'permutation-invariance',
        goal: t('把三種編號都看過一遍', 'Look at all three numberings'),
        modes: [
          {
            id: 'orig',
            label: t('編號 1', 'Numbering 1'),
            frame: {
              annotation: t('原始編號。N(A) = {B, C, D, E}。', 'Original ids. N(A) = {B, C, D, E}.'),
              scene: { notation: 'order: A B C D E F' },
            },
          },
          {
            id: 'shuffle1',
            label: t('編號 2', 'Numbering 2'),
            frame: {
              annotation: t(
                '節點在儲存中的順序換了，圖沒變，N(A) 還是同一個集合。',
                'The storage order changed; the graph did not. N(A) is still the same set.',
              ),
              scene: {
                notation: 'order: F D A E B C',
                nodes: baseNodes.map((n, i) => ({ ...n, sublabel: ['#3', '#5', '#6', '#2', '#4', '#1'][i] })),
              },
            },
          },
          {
            id: 'shuffle2',
            label: t('編號 3', 'Numbering 3'),
            frame: {
              annotation: t(
                '再換一次，依然同一張圖。6 個節點有 720 種編號，模型不能依賴其中任何一種。',
                'Again — still the same graph. Six nodes have 720 numberings; the model must not depend on any of them.',
              ),
              scene: {
                notation: 'order: E C F B D A',
                nodes: baseNodes.map((n, i) => ({ ...n, sublabel: ['#6', '#4', '#2', '#5', '#1', '#3'][i] })),
              },
            },
          },
        ],
        discovery: t(
          '這就是排列不變性：聚合鄰居只能用對順序不敏感的運算（平均、加總、最大值）。鄰居是集合，不是 list，像 API 若接受 set，結果就不該依賴迭代順序。',
          'That is permutation invariance: neighbors may only be aggregated with order-insensitive operations (mean, sum, max). A neighborhood is a set, not a list — like an API taking a set, the result must not depend on iteration order.',
        ),
      },
    },
    {
      id: 'l1-s4',
      category: 'explore',
      shortLabel: t('連一條邊', 'Add an edge'),
      title: t('親手連邊：讓 F 成為 A 的朋友', 'Add an edge yourself: make F A’s friend'),
      body: [
        t(
          'F 現在離 A 兩跳。把他們連起來，看看 A 的鄰居訊號怎麼變。',
          'F is currently two hops from A. Connect them and watch A’s neighbor signal change.',
        ),
      ],
      scene: scene({
        edges: [...baseEdges, { from: 'A', to: 'F', dashed: true, tone: 'accent' }],
        highlightNodeIds: ['A', 'F'],
        caption: t('虛線：還不存在的邊 A–F', 'Dashed: the not-yet-existing edge A–F'),
      }),
      interaction: {
        kind: 'edge-editing',
        id: 'l1-i4',
        conceptTag: 'neighborhood',
        goal: t('點 A 再點 F，連上這條邊', 'Tap A, then F, to add the edge'),
        focusNodeId: 'A',
        goalCondition: { type: 'edge-present', pair: ['A', 'F'] },
        initialAnnotation: t(
          '現在 N(A) = {B, C, D, E}，音樂派 3 比 1。連上 A–F 之後呢？',
          'Right now N(A) = {B, C, D, E}, music leads 3 to 1. What happens once A–F exists?',
        ),
        changedAnnotation: t(
          '邊一連上，F 就從 2-hop 變成 1-hop 鄰居，運動派變成 2 位，結構改變，推理跟著改變。',
          'The moment the edge exists, F moves from 2-hop to 1-hop neighbor and sport grows to 2 — change the structure, and the reasoning changes with it.',
        ),
        discovery: t(
          '一條邊就改寫了鄰居集合。這是圖學習的核心：邊不是裝飾，它決定資訊能流向哪裡。之後每一課談「聚合鄰居」，指的都是這個集合。',
          'One edge rewrote the neighborhood. That is the core of graph learning: edges are not decoration, they decide where information can flow. Every later "aggregate the neighbors" refers to this set.',
        ),
      },
    },
    {
      id: 'l1-s5',
      category: 'mechanism',
      shortLabel: t('同質與異質', 'Homophily vs heterophily'),
      title: t('同質性不是定律：鄰居也會騙你', 'Homophily is not a law: neighbors can mislead'),
      body: [
        t(
          '同一張圖，換個故事：切換看看聚合鄰居什麼時候幫忙、什麼時候幫倒忙。',
          'Same graph, different story: flip and see when aggregating neighbors helps and when it backfires.',
        ),
      ],
      scene: scene({
        caption: t('聚合鄰居 = 借用鄰居的訊號，借得對不對看圖的性質', 'Aggregating neighbors = borrowing their signal; whether that helps depends on the graph'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l1-i5',
        conceptTag: 'heterophily',
        goal: t('兩種故事都看過', 'See both stories'),
        modes: [
          {
            id: 'homo',
            label: t('(a) 社交圖', '(a) Social graph'),
            frame: {
              annotation: t(
                '朋友興趣相近（同質性）：鄰居的多數訊號可信，聚合幫了大忙。',
                'Friends share interests (homophily): the neighbors’ majority signal is trustworthy, aggregation helps a lot.',
              ),
              scene: {
                panelLabel: '(a)',
                panelTitle: t('同質性', 'Homophily'),
                highlightNodeIds: ['A', 'B', 'C', 'E'],
              },
            },
          },
          {
            id: 'hetero',
            label: t('(b) 詐騙圖', '(b) Fraud graph'),
            frame: {
              annotation: t(
                '若 A 是詐騙帳號、鄰居全是正常用戶（異質性）：聚合會把 A 洗白成正常用戶。',
                'If A is a fraud account surrounded by normal users (heterophily), aggregation whitewashes A into looking normal.',
              ),
              scene: {
                panelLabel: '(b)',
                panelTitle: t('異質性', 'Heterophily'),
                nodes: baseNodes.map((n) =>
                  n.id === 'A'
                    ? { ...n, sublabel: 'fraud?', tone: 'warn' as const }
                    : { ...n, sublabel: 'user', tone: 'default' as const },
                ),
                highlightNodeIds: ['A'],
              },
            },
          },
        ],
        discovery: t(
          '使用者—商品圖更是天生異質：邊永遠連接不同類型。記住這個張力，第四章與 Lesson 15 會回來處理它。',
          'User–item graphs are heterophilic by construction: edges always join different types. Remember this tension — Chapter 4 and Lesson 15 return to it.',
        ),
      },
    },
    {
      id: 'l1-s6',
      category: 'mechanism',
      shortLabel: t('三種任務', 'Three task families'),
      title: t('圖上要預測什麼？切換三種任務', 'What do we predict? Flip through three tasks'),
      body: [
        t(
          '同一個引擎，三種讀出方式。切換看看答案分別住在哪個層級。',
          'One engine, three readouts. Flip and see at which level each answer lives.',
        ),
      ],
      scene: scene({
        caption: t('三種任務共用節點表示，差別只在怎麼讀出答案', 'All three tasks share node representations; only the readout differs'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l1-i6',
        conceptTag: 'task-families',
        goal: t('三種任務都看過一遍', 'Look at all three task families'),
        modes: [
          {
            id: 'node',
            label: t('節點任務', 'Node task'),
            frame: {
              annotation: t('預測單一節點的標籤：A 喜歡音樂還是運動？（論文主題、是否詐騙）', 'Predict one node’s label: does A like music or sport? (paper topic, fraud or not)'),
              scene: { panelLabel: '(a)', panelTitle: t('節點層級', 'Node level'), highlightNodeIds: ['A'], notation: 'ŷ_A = ?' },
            },
          },
          {
            id: 'edge',
            label: t('邊任務', 'Edge task'),
            frame: {
              annotation: t('預測一對節點之間會不會出現邊：B 和 E 會成為朋友嗎？（好友推薦、藥物交互作用）', 'Predict whether an edge will appear between a pair: will B and E become friends? (friend recommendation, drug interactions)'),
              scene: {
                panelLabel: '(b)',
                panelTitle: t('邊層級（連結預測）', 'Edge level (link prediction)'),
                edges: [...baseEdges, { from: 'B', to: 'E', dashed: true, tone: 'accent' }],
                highlightNodeIds: ['B', 'E'],
                notation: 'P(B–E) = ?',
              },
            },
          },
          {
            id: 'graph',
            label: t('圖任務', 'Graph task'),
            frame: {
              annotation: t('預測整張圖的性質：這個分子有沒有毒？整張圖讀出一個答案。', 'Predict a whole graph’s property: is this molecule toxic? One answer read out from the entire graph.'),
              scene: {
                panelLabel: '(c)',
                panelTitle: t('圖層級', 'Graph level'),
                highlightNodeIds: ['A', 'B', 'C', 'D', 'E', 'F'],
                notation: 'ŷ_G = ?',
              },
            },
          },
        ],
        discovery: t(
          '三種任務共用同一個引擎，節點表示。這是 GNN 設計上很優雅的一點：學好表示，分類、推薦、分子預測都只是讀出方式不同。',
          'All three share one engine — node representations. That is an elegant part of the GNN design: learn good representations, and classification, recommendation, and molecule prediction are just different readouts.',
        ),
      },
    },
    {
      id: 'l1-s7',
      category: 'mechanism',
      shortLabel: t('表示學習', 'Representation learning'),
      title: t('拉動訓練步數：節點在向量空間分群', 'Drag the training steps: nodes cluster in vector space'),
      body: [
        t(
          'GNN 的產出是每個節點一個向量。拉滑桿模擬訓練，看誰和誰靠近。',
          'A GNN outputs one vector per node. Drag to simulate training and watch who moves close to whom.',
        ),
      ],
      scene: scene({
        caption: t('訓練讓結構相近的節點在向量空間靠近（示意）', 'Training pulls structurally close nodes together in vector space (schematic)'),
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l1-i7',
        conceptTag: 'embedding',
        goal: t('把訓練拉到最後，看分群成形', 'Drag training to the end and watch the clusters form'),
        paramLabel: t('訓練步數', 'Training steps'),
        min: 0,
        max: 4,
        step: 1,
        initial: 0,
        valuePrefix: 'step ',
        goalAt: 4,
        frames: {
          0: { annotation: t('還沒訓練：節點位置只是社交圖的排版，沒有意義。', 'Before training: positions are just the social-graph layout, meaningless.'), scene: embedFrame(0) },
          1: { annotation: t('訓練開始：相連、共享鄰居的節點被慢慢拉近。', 'Training starts: connected nodes and nodes sharing neighbors are slowly pulled together.'), scene: embedFrame(1) },
          2: { annotation: t('音樂派（B、C、E）和運動派（D、F）開始分開。', 'Music fans (B, C, E) and sport fans (D, F) start to separate.'), scene: embedFrame(2) },
          3: { annotation: t('注意亮起來的 B 與 C：不直接相連，卻共享鄰居 A、F，結構等價，位置靠近。', 'Notice the highlighted B and C: not directly connected, but they share neighbors A and F — structurally equivalent, so they land close.'), scene: embedFrame(3) },
          4: { annotation: t('分群成形，A 落在音樂派裡，embedding 自己說出了第一步的預測。', 'Clusters formed, and A lands with the music fans — the embedding itself states your step-1 prediction.'), scene: embedFrame(4) },
        },
        discovery: t(
          'Embedding 捕捉的不只是「直接相連」，還有「角色相似」。之後分類、推薦都只是向量運算，這就是表示學習的目標。',
          'Embeddings capture not just "directly connected" but "similar role". Classification and recommendation then become vector arithmetic — that is the goal of representation learning.',
        ),
      },
    },
    {
      id: 'l1-s8',
      category: 'explore',
      shortLabel: t('情境探索', 'Scenario exploration'),
      title: t('哪種資料值得建圖？切換三個情境', 'Which data deserves a graph? Flip three scenarios'),
      body: [
        t(
          '判斷標準不是「能不能畫成圖」，而是「關係本身是否攜帶預測訊號」。',
          'The test is not "can it be drawn as a graph" but "do the relations themselves carry predictive signal?"',
        ),
      ],
      scene: scene({
        caption: t('關係是否攜帶訊號，決定圖建模是否值得', 'Whether relations carry signal decides if graph modeling pays off'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l1-i8',
        conceptTag: 'when-to-use-gnn',
        goal: t('三個情境都看過', 'Look at all three scenarios'),
        modes: [
          {
            id: 'molecule',
            label: t('分子', 'Molecule'),
            frame: {
              annotation: t(
                '原子是節點、化學鍵是邊：同樣的原子換個鍵結方式就是不同分子，結構本身就是答案的一部分。GNN 的主場。',
                'Atoms as nodes, bonds as edges: the same atoms bonded differently make a different molecule — structure is part of the answer. GNN home turf.',
              ),
              scene: {
                panelTitle: t('分子性質預測', 'Molecular property prediction'),
                nodes: [
                  { id: 'O', x: 320, y: 140, label: 'O', tone: 'warn' },
                  { id: 'C1', x: 200, y: 250, label: 'C' },
                  { id: 'C2', x: 440, y: 250, label: 'C' },
                  { id: 'H1', x: 110, y: 150, label: 'H', tone: 'muted', radius: 20 },
                  { id: 'H2', x: 530, y: 150, label: 'H', tone: 'muted', radius: 20 },
                ],
                edges: [
                  { from: 'O', to: 'C1' }, { from: 'O', to: 'C2' },
                  { from: 'C1', to: 'H1' }, { from: 'C2', to: 'H2' },
                  { from: 'C1', to: 'C2', dashed: true, tone: 'accent' },
                ],
                notation: 'ŷ_G = ?',
              },
            },
          },
          {
            id: 'survey',
            label: t('問卷', 'Survey'),
            frame: {
              annotation: t(
                '受訪者彼此無關，硬連邊只會注入噪音。這是表格資料，梯度提升樹或 MLP 更合適。',
                'Respondents are unrelated; inventing edges only adds noise. This is tabular data — gradient-boosted trees or an MLP fit better.',
              ),
              scene: {
                panelTitle: t('問卷收入預測', 'Survey income prediction'),
                view: 'table',
                notation: 'X ∈ R^{n×d}',
                table: {
                  columns: [t('受訪者', 'Respondent'), t('年齡', 'Age'), t('收入', 'Income')],
                  rows: [['#1', '34', '?'], ['#2', '51', '?'], ['#3', '27', '?']],
                },
              },
            },
          },
          {
            id: 'image',
            label: t('影像', 'Image'),
            frame: {
              annotation: t(
                '像素是規則格子：鄰居數量固定、空間關係明確，正是 CNN 的主場。把像素當圖節點會丟掉格子的強歸納偏置。',
                'Pixels form a regular grid: fixed neighbor counts, explicit spatial relations — CNN home turf. Treating pixels as graph nodes throws away the grid’s strong inductive bias.',
              ),
              scene: {
                panelTitle: t('影像分類', 'Image classification'),
                nodes: [0, 1, 2].flatMap((r) =>
                  [0, 1, 2].map((c) => ({
                    id: `p${r}${c}`,
                    x: 220 + c * 100,
                    y: 90 + r * 100,
                    label: '',
                    radius: 16,
                    tone: (r === 1 && c === 1 ? 'accent' : 'default') as 'accent' | 'default',
                  })),
                ),
                edges: [
                  { from: 'p00', to: 'p01' }, { from: 'p01', to: 'p02' },
                  { from: 'p10', to: 'p11' }, { from: 'p11', to: 'p12' },
                  { from: 'p20', to: 'p21' }, { from: 'p21', to: 'p22' },
                  { from: 'p00', to: 'p10' }, { from: 'p10', to: 'p20' },
                  { from: 'p01', to: 'p11' }, { from: 'p11', to: 'p21' },
                  { from: 'p02', to: 'p12' }, { from: 'p12', to: 'p22' },
                ],
                notation: '3×3 grid',
              },
            },
          },
        ],
        discovery: t(
          'GNN 的前提是關係攜帶訊號。分子是、社交圖是、引用圖是；獨立樣本與規則格子不是，那是其他架構的主場。',
          'GNNs presuppose that relations carry signal. Molecules, social graphs, and citation graphs qualify; independent samples and regular grids belong to other architectures.',
        ),
      },
    },
    {
      id: 'l1-s9',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：問題已經清楚了', 'Recap: the problem is now clear'),
      body: [
        t(
          '點下面的句子，圖上對應的位置會亮起來，這三件事就是這一課的全部。',
          'Tap each line below and the matching part of the figure lights up — these three things are the whole lesson.',
        ),
      ],
      notes: [
        {
          text: t('圖沒有固定形狀也沒有順序，模型必須排列不變。', 'Graphs have no fixed shape or order; models must be permutation-invariant.'),
          nodeIds: ['A', 'B', 'C', 'D', 'E', 'F'],
        },
        {
          text: t('鄰居聚合靠同質性假設，而它有時不成立（詐騙、二分圖）。', 'Neighbor aggregation rests on homophily, which sometimes fails (fraud, bipartite graphs).'),
          nodeIds: ['A'],
          edgeKeys: ['A->B', 'A->C', 'A->D', 'A->E'],
        },
        {
          text: t('產出是讓結構相近者靠近的向量（embedding）。', 'The output is vectors that place structurally close nodes near each other (embeddings).'),
          nodeIds: ['B', 'C', 'E'],
        },
      ],
      callout: {
        title: t('貫穿全課程的五個問題', 'Five questions for the whole course'),
        body: t(
          '資訊從哪來？傳多遠？鄰居如何聚合？什麼性質必須保持？如何擴展與泛化？每一代模型，都是對這五問的不同回答。下一課學會把圖寫下來：節點、邊、特徵與鄰接矩陣。',
          'Where does information come from? How far does it travel? How are neighbors aggregated? What must be preserved? How does it scale and generalize? Every generation answers these five questions differently. Next lesson: how to write a graph down — nodes, edges, features, adjacency matrix.',
        ),
      },
      scene: scene({
        highlightNodeIds: ['A', 'B', 'C', 'E'],
        caption: t('同質性成立時，鄰居訊號指向 A 的標籤', 'Under homophily, neighbor signal points to A’s label'),
      }),
    },
  ],
};
