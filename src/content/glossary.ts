import { t, type GlossaryTerm } from './schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'homophily',
    term: t('同質性 Homophily', 'Homophily'),
    definition: t(
      '相連的節點傾向擁有相似標籤或屬性的假設。GNN 的鄰居聚合大多建立在這個假設上；不成立時稱為 heterophily。',
      'The assumption that connected nodes tend to share labels or attributes. Neighbor aggregation mostly rests on it; when it fails, that is heterophily.',
    ),
    lessonId: 'lesson-01',
  },
  {
    id: 'permutation-invariance',
    term: t('排列不變性 Permutation Invariance', 'Permutation Invariance'),
    definition: t(
      '節點編號的順序改變時，模型輸出不應改變。圖沒有天然順序，所以聚合函數必須對鄰居順序不敏感。',
      'Reordering node ids must not change the output. Graphs have no natural order, so aggregation must be insensitive to neighbor order.',
    ),
    lessonId: 'lesson-01',
  },
  {
    id: 'adjacency-matrix',
    term: t('鄰接矩陣 Adjacency Matrix', 'Adjacency Matrix'),
    definition: t(
      '用矩陣 A 表示邊：A[i][j] ≠ 0 表示節點 i 與 j 相連。大圖上幾乎全是 0，因此實務上以稀疏格式儲存。',
      'Matrix A encoding edges: A[i][j] ≠ 0 means i and j are connected. Nearly all zeros on large graphs, so it is stored sparsely.',
    ),
    lessonId: 'lesson-02',
  },
  {
    id: 'receptive-field',
    term: t('感受野 Receptive Field', 'Receptive Field'),
    definition: t(
      '一個節點的表示能「看見」的範圍。k 層訊息傳遞後，節點能接收 k-hop 內所有鄰居的資訊。',
      'How far a node representation can "see". After k message-passing layers, a node receives information from its k-hop neighborhood.',
    ),
    lessonId: 'lesson-03',
  },
  {
    id: 'message-passing',
    term: t('訊息傳遞 Message Passing', 'Message Passing'),
    definition: t(
      'GNN 的共同骨架：每個節點把鄰居的訊息聚合起來，再更新自己的表示，重複多層。',
      'The shared GNN skeleton: each node aggregates messages from neighbors and updates its representation, layer after layer.',
    ),
    lessonId: 'lesson-03',
  },
  {
    id: 'inductive-learning',
    term: t('歸納學習 Inductive Learning', 'Inductive Learning'),
    definition: t(
      '模型學到的是「如何聚合鄰居」的函數，因此能套用到訓練時沒看過的節點甚至新圖。GraphSAGE 是代表。',
      'The model learns a function for aggregating neighbors, so it applies to unseen nodes or graphs. GraphSAGE is the classic example.',
    ),
    lessonId: 'lesson-07',
  },
  {
    id: 'transductive-learning',
    term: t('直推學習 Transductive Learning', 'Transductive Learning'),
    definition: t(
      '訓練與推論在同一張圖上，測試節點在訓練時已存在（只是標籤未知）。GCN 的原始設定屬於這一類。',
      'Training and inference share one graph; test nodes exist during training with hidden labels. GCN’s original setting.',
    ),
    lessonId: 'lesson-06',
  },
  {
    id: 'over-smoothing',
    term: t('過度平滑 Over-smoothing', 'Over-smoothing'),
    definition: t(
      '層數太多時，反覆平均鄰居使所有節點表示趨於相同，失去鑑別度。',
      'With too many layers, repeated neighbor averaging makes all node representations converge and lose discriminative power.',
    ),
    lessonId: 'lesson-15',
  },
  {
    id: 'over-squashing',
    term: t('過度擠壓 Over-squashing', 'Over-squashing'),
    definition: t(
      '指數成長的遠方鄰居資訊必須擠過固定大小的向量與狹窄的圖瓶頸，導致長距離訊號遺失。',
      'Exponentially many distant neighbors must squeeze through fixed-size vectors and narrow graph bottlenecks, losing long-range signal.',
    ),
    lessonId: 'lesson-15',
  },
  {
    id: 'wl-test',
    term: t('Weisfeiler–Lehman 測試', 'Weisfeiler–Lehman Test'),
    definition: t(
      '經典的圖同構啟發式演算法，以顏色細分（color refinement）反覆更新節點標籤；標準訊息傳遞的表達能力上限與 1-WL 相同。',
      'A classic graph-isomorphism heuristic using color refinement; standard message passing is at most as expressive as 1-WL.',
    ),
    lessonId: 'lesson-11',
  },
  {
    id: 'heterogeneous-graph',
    term: t('異質圖 Heterogeneous Graph', 'Heterogeneous Graph'),
    definition: t(
      '節點或邊有多種類型的圖，例如作者、論文、會議與「寫」「引用」等不同關係。',
      'A graph with multiple node or edge types — authors, papers, venues, and relations like "writes" and "cites".',
    ),
    lessonId: 'lesson-12',
  },
  {
    id: 'equivariance',
    term: t('等變性 Equivariance', 'Equivariance'),
    definition: t(
      '輸入經過變換（例如旋轉分子）時，輸出以對應方式變換。幾何 GNN 用它把物理對稱性寫進架構。',
      'When the input transforms (e.g. a rotated molecule), the output transforms correspondingly. Geometric GNNs bake physical symmetry into the architecture this way.',
    ),
    lessonId: 'lesson-14',
  },
  {
    id: 'graph-transformer',
    term: t('Graph Transformer', 'Graph Transformer'),
    definition: t(
      '以全域 self-attention 取代或補充局部訊息傳遞，並用結構／位置編碼把圖的拓撲餵給模型。',
      'Replaces or augments local message passing with global self-attention, feeding topology in via structural/positional encodings.',
    ),
    lessonId: 'lesson-17',
  },
  {
    id: 'graph-foundation-model',
    term: t('圖基礎模型 Graph Foundation Model', 'Graph Foundation Model'),
    definition: t(
      '在大量圖資料上預訓練、希望能跨圖、跨任務、跨領域遷移的模型；圖的三重異質性是主要困難。',
      'A model pretrained on many graphs, aiming to transfer across graphs, tasks, and domains; the triple heterogeneity of graphs is the core difficulty.',
    ),
    lessonId: 'lesson-19',
  },
  {
    id: 'graphrag',
    term: t('GraphRAG', 'GraphRAG'),
    definition: t(
      '先從文件建立知識圖譜，再以圖結構檢索上下文供 LLM 回答問題的 RAG 方法。',
      'A RAG approach that builds a knowledge graph from documents and retrieves graph-structured context for an LLM.',
    ),
    lessonId: 'lesson-20',
  },
];
