import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 19 — Graph Foundation Models (2024–2025).
 * Story: single-task fusion worked (Lesson 18); the next ambition is one
 * model for many graphs. The obstacle is triple heterogeneity — features,
 * structure, and tasks all change at once. OFA (ICLR 2024), GraphAny
 * (2024, ICLR 2025), AnyGraph (2024) and graph prompt tuning (GPF,
 * NeurIPS 2023) are presented as attempts, not as a solved problem.
 */

const n = (
  id: string, x: number, y: number, label: string,
  sublabel?: string, tone?: SceneNode['tone'], fill?: string,
): SceneNode => ({ id, x, y, label, sublabel, tone, fill });

/* Three domains, one would-be universal model M in the middle. */
const citationNodes: SceneNode[] = [
  n('M', 320, 200, 'M', 'one model', 'accent'),
  n('P1', 130, 110, 'paper', 'x ∈ R^1433'),
  n('P2', 130, 300, 'paper', 'bag-of-words'),
  n('P3', 510, 110, 'paper', 'cites →', 'muted'),
  n('P4', 510, 300, 'paper', 'topic?', 'muted'),
];
const citationEdges = [
  { from: 'P1', to: 'P3', directed: true }, { from: 'P2', to: 'P1', directed: true },
  { from: 'P4', to: 'P3', directed: true }, { from: 'M', to: 'P1', dashed: true, tone: 'accent' as const },
];
const moleculeNodes: SceneNode[] = [
  n('M', 320, 200, 'M', 'one model', 'accent'),
  n('C1', 150, 120, 'C', 'atom type'),
  n('C2', 250, 290, 'C', 'charge'),
  n('O1', 460, 120, 'O', 'bond order'),
  n('N1', 480, 300, 'N', 'soluble?', 'muted'),
];
const moleculeEdges = [
  { from: 'C1', to: 'C2' }, { from: 'C1', to: 'O1' }, { from: 'C2', to: 'N1' },
  { from: 'M', to: 'C1', dashed: true, tone: 'accent' as const },
];
const socialNodes: SceneNode[] = [
  n('M', 320, 200, 'M', 'one model', 'accent'),
  n('U1', 120, 100, 'user', 'profile text'),
  n('U2', 140, 310, 'user', 'no features?'),
  n('U3', 500, 95, 'user', 'hub', 'warn'),
  n('U4', 520, 305, 'user', 'fraud?', 'muted'),
];
const socialEdges = [
  { from: 'U1', to: 'U3' }, { from: 'U2', to: 'U3' }, { from: 'U3', to: 'U4' },
  { from: 'U1', to: 'U2' }, { from: 'M', to: 'U1', dashed: true, tone: 'accent' as const },
];

const heteroNodes: SceneNode[] = [
  n('M', 320, 200, 'M', 'foundation?', 'accent'),
  n('F', 130, 100, 'feature', 'x: dim? meaning?'),
  n('S', 510, 100, 'structure', 'motifs? hubs?'),
  n('T', 320, 330, 'task', 'node / link / graph'),
];
const heteroEdges = [
  { from: 'F', to: 'M' }, { from: 'S', to: 'M' }, { from: 'T', to: 'M' },
];

const promptNodes: SceneNode[] = [
  n('PR', 110, 200, 'prompt', 'task in words', 'accent'),
  n('NOI', 320, 200, 'NOI', 'node of interest', 'success'),
  n('A', 320, 80, 'paper', '“about GNNs”'),
  n('B', 320, 330, 'paper', '“about proteins”'),
  n('Y1', 530, 110, 'class', 'ML', 'muted'),
  n('Y2', 530, 300, 'class', 'biology', 'muted'),
];
const promptEdges = [
  { from: 'PR', to: 'NOI', directed: true }, { from: 'A', to: 'NOI' },
  { from: 'B', to: 'NOI' }, { from: 'NOI', to: 'Y1', dashed: true },
  { from: 'NOI', to: 'Y2', dashed: true },
];

const transferScene = (dist: number): Partial<Scene> => {
  const fills = ['#7fb069', '#a7c957', '#e9c46a', '#f4a261', '#e76f51'];
  const names = ['same graph', 'same domain', 'near domain', 'far domain', 'unseen domain'];
  return {
    nodes: [
      n('SRC', 130, 200, 'source', 'pretrained here', 'accent'),
      n('DST', 510, 200, 'target', names[dist], 'default', fills[dist]),
      n('M', 320, 90, 'M', 'frozen weights', 'muted'),
      n('D1', 250, 320, 'Δfeature', dist >= 1 ? 'changed' : 'same', dist >= 1 ? 'warn' : 'muted'),
      n('D2', 390, 320, 'Δstructure', dist >= 3 ? 'changed' : 'similar', dist >= 3 ? 'warn' : 'muted'),
    ],
    edges: [
      { from: 'SRC', to: 'M' }, { from: 'M', to: 'DST', directed: true },
      { from: 'D1', to: 'DST', dashed: true }, { from: 'D2', to: 'DST', dashed: true },
    ],
    notation: `transfer distance = ${dist} (illustrative)`,
  };
};
const transferNotes = [
  t('距離 0：同一個圖、同一種特徵。預訓練幾乎直接可用，這是舊世界。', 'Distance 0: same graph, same features. Pretraining transfers almost directly — the old world.'),
  t('距離 1：同領域、新圖（另一批論文）。特徵格式還在，遷移通常還撐得住。', 'Distance 1: same domain, new graph (another set of papers). Feature format survives; transfer usually holds.'),
  t('距離 2：近領域（論文 → 專利）。詞彙與結構都漂移，訊號開始變弱。繼續拉。', 'Distance 2: near domain (papers → patents). Vocabulary and structure both drift; the signal weakens. Keep dragging.'),
  t('距離 3：遠領域（論文 → 分子）。特徵意義全換，結構 motif 也不同，模型還剩什麼可用？', 'Distance 3: far domain (papers → molecules). Feature meanings are replaced and motifs differ — what is left for the model to use?'),
  t('距離 4：從未見過的領域。這正是 foundation model 的承諾，也是尚未兌現的部分：跨領域遷移仍未解決。', 'Distance 4: a domain never seen. This is exactly the foundation-model promise — and the unfulfilled part: cross-domain transfer remains unresolved.'),
];

export const lesson19: Lesson = {
  id: 'lesson-19',
  steps: [
    {
      id: 'l19-s1', category: 'problem',
      shortLabel: t('一個模型走天下？', 'One model for all?'),
      title: t('切換領域：同一個模型，三種圖', 'Flip the domain: one model, three graphs'),
      body: [t('上一課把 LLM 與 GNN 接在單一任務上。下一步的野心：像語言模型一樣，預訓練一次、到處可用。切換三種圖，看同一個模型 M 撞上什麼。', 'Last lesson fused LLM and GNN for a single task. The next ambition: pretrain once, use everywhere, like a language model. Flip through three graphs and watch the same model M collide with each.')],
      scene: { nodes: citationNodes, edges: citationEdges, caption: t('同一個模型 M 面對引用、分子、社交三種圖', 'One model M facing citation, molecule, and social graphs') },
      metrics: [{ label: t('野心', 'Ambition'), value: 'pretrain once' }],
      interaction: {
        kind: 'toggle-compare', id: 'l19-i1', conceptTag: 'triple-heterogeneity',
        goal: t('三種圖都切換看過', 'Visit all three graphs'),
        modes: [
          { id: 'citation', label: t('(a) 引用圖', '(a) Citation'), frame: { annotation: t('論文節點帶著上千維的詞袋特徵，邊是引用，任務多半是分主題。M 在這裡很自在。', 'Paper nodes carry thousand-dimensional bag-of-words features, edges are citations, the task is usually topic classification. M is at home here.'), scene: { panelLabel: '(a)', panelTitle: t('引用圖', 'Citation graph'), nodes: citationNodes, edges: citationEdges, notation: 'x_v ∈ R^1433' } } },
          { id: 'molecule', label: t('(b) 分子圖', '(b) Molecule'), frame: { annotation: t('換成分子：節點是原子，特徵是原子種類與電荷，邊是化學鍵，任務是預測整張圖的性質。M 的輸入層先就對不上。', 'Now a molecule: nodes are atoms, features are atom type and charge, edges are bonds, and the task predicts a whole-graph property. M’s input layer does not even line up.'), scene: { panelLabel: '(b)', panelTitle: t('分子圖', 'Molecule graph'), nodes: moleculeNodes, edges: moleculeEdges, notation: 'x_v = atom type' } } },
          { id: 'social', label: t('(c) 社交圖', '(c) Social'), frame: { annotation: t('社交圖更極端：hub 節點連著所有人，有些節點幾乎沒有特徵，任務可能是抓詐騙。結構的「常識」也全換了。', 'Social graphs are more extreme: hubs connect to everyone, some nodes have almost no features, and the task may be fraud detection. Even structural common sense changes.'), scene: { panelLabel: '(c)', panelTitle: t('社交圖', 'Social graph'), nodes: socialNodes, edges: socialEdges, notation: 'x_v ≈ ∅ ?' } } },
        ],
        discovery: t('文字有共同的 token 空間，圖沒有：特徵、結構、任務三者同時換掉。這就是三重異質性（triple heterogeneity），Graph Foundation Model 的核心障礙。', 'Text shares one token space; graphs do not: features, structure, and task all change at once. This triple heterogeneity is the core obstacle for graph foundation models.'),
      },
    },
    {
      id: 'l19-s2', category: 'problem',
      shortLabel: t('三重異質性', 'Triple heterogeneity'),
      title: t('探測三道牆：特徵、結構、任務', 'Probe the three walls: feature, structure, task'),
      body: [t('點圖上的三個節點，看每一道牆具體卡在哪裡。', 'Tap the three nodes to see where each wall actually blocks the model.')],
      scene: { nodes: heteroNodes, edges: heteroEdges, highlightNodeIds: ['M'], caption: t('三重異質性：特徵、結構、任務同時不同', 'Triple heterogeneity: features, structure, and tasks all differ'), notation: 'G = (V, E, X), task = ?' },
      interaction: {
        kind: 'probe', id: 'l19-i2', conceptTag: 'triple-heterogeneity',
        goal: t('探測 feature、structure、task 三個節點', 'Probe the feature, structure, and task nodes'),
        minProbes: 3, targetNodeIds: ['F', 'S', 'T'],
        initialAnnotation: t('點三個外圍節點：每一面牆都是一種「換了世界」的方式。', 'Tap the three outer nodes: each wall is a different way the world changes.'),
        nodeNotes: {
          F: t('特徵異質：維度不同（1433 維詞袋 vs 原子種類），意義更不同。同一欄數字，在兩個領域毫無關係。', 'Feature heterogeneity: dimensions differ (1433-dim bag-of-words vs atom type), and meanings differ more. The same column of numbers is unrelated across domains.'),
          S: t('結構異質：分子的環是化學穩定，社交圖的三角形是朋友的朋友。motif 相同、語意相反，homophily 程度也天差地遠。', 'Structure heterogeneity: a ring in a molecule means chemical stability; a triangle in a social graph means friend-of-friend. Same motif, opposite semantics — and homophily levels differ wildly.'),
          T: t('任務異質：節點分類要局部資訊，圖分類要全域摘要，連結預測要成對關係。一種輸出頭服務不了全部。', 'Task heterogeneity: node classification wants local information, graph classification a global summary, link prediction pairwise relations. One output head cannot serve all.'),
          M: t('M 想站在中間一次學會全部，但它連「輸入長什麼樣」都還沒被定義清楚。', 'M wants to stand in the middle and learn everything at once — yet even what its input looks like is not yet defined.'),
        },
        discovery: t('2025 年的 GFM 綜述把這三者列為核心挑戰：任何號稱通用的圖模型，都要先回答自己跨過了哪幾道牆。', 'A 2025 survey of graph foundation models names these three as the core challenges: any would-be universal graph model must first say which walls it crosses.'),
      },
    },
    {
      id: 'l19-s3', category: 'mechanism',
      shortLabel: t('預訓練策略', 'Pretraining strategies'),
      title: t('切換預訓練：先學什麼，才遷移得出去？', 'Flip pretraining: learn what first, so it transfers?'),
      body: [t('沒有標籤時，模型能從圖本身學什麼？三種主流答案，切換比較它們學到的東西與盲點。', 'Without labels, what can a model learn from the graph itself? Three mainstream answers — flip and compare what each learns and what each misses.')],
      scene: { nodes: heteroNodes, edges: heteroEdges, caption: t('預訓練策略：對比、遮罩、文字對齊', 'Pretraining: contrastive, masked, text-aligned') },
      interaction: {
        kind: 'toggle-compare', id: 'l19-i3', conceptTag: 'pretraining',
        goal: t('三種預訓練都看過', 'See all three pretraining strategies'),
        modes: [
          { id: 'contrastive', label: t('(a) 對比 contrastive', '(a) Contrastive'), frame: { annotation: t('把同一張圖的兩個增廣版本拉近、不同圖推遠（如 GraphCL 一系）。學到的是「什麼讓兩張圖相似」，但相似的定義由增廣方式決定，跨領域時未必成立。', 'Pull two augmented views of one graph together, push different graphs apart (the GraphCL line). It learns what makes graphs similar — but the augmentation defines similarity, which may not hold across domains.'), scene: { panelLabel: '(a)', highlightNodeIds: ['S'], notation: 'sim(G, augment(G)) ↑' } } },
          { id: 'masked', label: t('(b) 遮罩 masked', '(b) Masked'), frame: { annotation: t('遮住部分節點特徵或邊，要模型還原（如 GraphMAE 一系）。學到局部結構與特徵的共現，但特徵空間一換，還原的對象就不存在了。', 'Mask some node features or edges and reconstruct them (the GraphMAE line). It learns local structure–feature co-occurrence — but when the feature space changes, the thing to reconstruct no longer exists.'), scene: { panelLabel: '(b)', highlightNodeIds: ['F'], notation: 'reconstruct x_v from N(v)' } } },
          { id: 'text', label: t('(c) 文字對齊 text-aligned', '(c) Text-aligned'), frame: { annotation: t('把節點與任務都寫成文字，用語言模型編碼到同一個空間（OFA 的路線）。借用文字的共同空間繞過特徵異質，代價是沒有文字描述的圖就進不來。', 'Describe nodes and tasks in words and encode them with a language model into one space (the OFA route). It borrows text’s shared space to bypass feature heterogeneity — at the cost of excluding graphs without text descriptions.'), scene: { panelLabel: '(c)', highlightNodeIds: ['F', 'T'], notation: 'x_v = LM(text_v)' } } },
        ],
        discovery: t('三種策略各跨一道牆、漏掉其他牆。預訓練不是免費的通用性，而是先押注「什麼知識能遷移」。', 'Each strategy crosses one wall and leaks at the others. Pretraining is not free generality; it is a bet on which knowledge transfers.'),
      },
    },
    {
      id: 'l19-s4', category: 'mechanism',
      shortLabel: t('Prompt 節點', 'The prompt node'),
      title: t('探測 prompt：把任務寫進圖裡', 'Probe the prompt: writing the task into the graph'),
      body: [t('OFA（ICLR 2024）的轉念：任務不要放在模型外面，把它做成節點接進圖。點 prompt 與 NOI 看訊息怎麼流。', 'OFA’s turn (ICLR 2024): do not keep the task outside the model — make it a node wired into the graph. Tap the prompt and the NOI to see how messages flow.')],
      scene: { nodes: promptNodes, edges: promptEdges, caption: t('OFA：prompt 節點 + node-of-interest 把任務寫進圖', 'OFA: a prompt node plus node-of-interest writes the task into the graph'), notation: 'task → prompt node' },
      interaction: {
        kind: 'probe', id: 'l19-i4', conceptTag: 'graph-prompting',
        goal: t('探測 prompt 與 NOI 兩個節點', 'Probe the prompt and NOI nodes'),
        minProbes: 2, targetNodeIds: ['PR', 'NOI'],
        initialAnnotation: t('點 prompt 節點，再點 NOI：任務描述如何變成訊息？', 'Tap the prompt node, then the NOI: how does a task description become a message?'),
        nodeNotes: {
          PR: t('prompt 節點帶著任務的文字描述（與範例），被接進輸入圖。換任務 = 換 prompt，模型權重不動，這是圖上的 in-context learning。', 'The prompt node carries the task description (and examples) in text, wired into the input graph. Change the task, change the prompt; weights stay frozen — in-context learning on graphs.'),
          NOI: t('NOI（node-of-interest）是「正在被問的那個節點」的統一表示：節點分類、連結預測、圖分類都被改寫成對 NOI 的分類。任務異質被格式統一吸收。', 'The NOI (node-of-interest) is a unified stand-in for “the node being asked about”: node, link, and graph classification are all rewritten as classifying the NOI. Task heterogeneity is absorbed by format unification.'),
          A: t('鄰居論文的文字（“about GNNs”）經語言模型編碼，與 prompt 在同一空間相遇。', 'The neighbor paper’s text (“about GNNs”) is encoded by the language model and meets the prompt in one shared space.'),
          Y1: t('類別也被寫成文字節點，模型在 prompt 的引導下把 NOI 對齊到其中一個。', 'Classes are text nodes too; guided by the prompt, the model aligns the NOI with one of them.'),
        },
        discovery: t('Graph prompt tuning（GPF，NeurIPS 2023）更早走了一步：凍結預訓練 GNN，只學一小段加在特徵上的 prompt 向量。共同思想：適應發生在輸入端，不在權重裡。', 'Graph prompt tuning (GPF, NeurIPS 2023) took an earlier step: freeze the pretrained GNN and learn only a small prompt vector added to features. The shared idea: adaptation happens at the input, not in the weights.'),
      },
    },
    {
      id: 'l19-s5', category: 'explore',
      shortLabel: t('遷移距離', 'Transfer distance'),
      title: t('拉動遷移距離：離家越遠，訊號越弱', 'Drag transfer distance: further from home, weaker signal'),
      body: [t('把目標圖一步步推離預訓練的領域。圖上的顏色與量表是示意（illustrative），用來感受趨勢，不是某篇論文的數字。', 'Push the target graph step by step away from the pretraining domain. Colors and meter are illustrative — a feel for the trend, not numbers from any paper.')],
      scene: { ...transferScene(0), nodes: transferScene(0).nodes!, edges: transferScene(0).edges!, caption: t('遷移距離示意：同圖 → 同領域 → 跨領域（示意圖）', 'Transfer distance, illustrative: same graph → same domain → cross-domain') },
      interaction: {
        kind: 'slider-experiment', id: 'l19-i5', conceptTag: 'cross-domain-transfer',
        goal: t('把距離拉到從未見過的領域', 'Drag the distance to a never-seen domain'),
        paramLabel: t('遷移距離', 'Transfer distance'), min: 0, max: 4, step: 1, initial: 0,
        valuePrefix: 'd = ', goalAt: 4,
        meter: { label: t('可用訊號（示意）', 'Usable signal (illustrative)'), values: { 0: 100, 1: 82, 2: 58, 3: 34, 4: 18 } },
        frames: Object.fromEntries([0, 1, 2, 3, 4].map((d) => [d, { annotation: transferNotes[d], scene: transferScene(d) }])),
        discovery: t('你拉出的衰減就是現況的形狀：同領域遷移可行，跨領域仍大幅掉訊號，有時甚至負遷移。誠實地說，跨領域通用圖模型尚未被解決。', 'The decay you dragged out is the shape of the present: within-domain transfer works, cross-domain still loses much signal and can even go negative. Honestly stated, a cross-domain universal graph model is not yet solved.'),
      },
    },
    {
      id: 'l19-s6', category: 'mechanism',
      shortLabel: t('一模型多任務', 'One model, many tasks'),
      title: t('拖動時間軸：同一個模型輪流做三種任務', 'Scrub: one model taking three tasks in turn'),
      body: [t('權重不換，只換 prompt。拖動看同一個模型依序回答節點、連結、圖三個層級的問題。', 'Weights unchanged; only the prompt changes. Scrub as one model answers node-, link-, and graph-level questions in turn.')],
      scene: { nodes: promptNodes, edges: promptEdges, caption: t('一模型多任務：換 prompt，不換權重', 'One model, many tasks: swap the prompt, keep the weights') },
      interaction: {
        kind: 'timeline-scrub', id: 'l19-i6', conceptTag: 'task-unification',
        goal: t('拖到最後一種任務', 'Scrub to the final task type'),
        frames: [
          { label: t('(a) 節點任務', '(a) Node task'), annotation: t('prompt 問：「這篇論文屬於哪個主題？」NOI 是目標論文，訊息從鄰居與 prompt 流入。', 'The prompt asks: “Which topic is this paper?” The NOI is the target paper; messages flow in from neighbors and prompt.'), scene: { panelLabel: '(a)', highlightNodeIds: ['PR', 'NOI', 'A'], messages: [{ from: 'PR', to: 'NOI' }, { from: 'A', to: 'NOI' }], notation: 'predict y_NOI' } },
          { label: t('(b) 連結任務', '(b) Link task'), annotation: t('prompt 改問：「這兩篇論文會互相引用嗎？」NOI 代表這一對節點，格式不變、問題變了。', 'The prompt now asks: “Will these two papers cite each other?” The NOI stands for the pair — same format, new question.'), scene: { panelLabel: '(b)', highlightNodeIds: ['PR', 'NOI', 'A', 'B'], highlightEdgeKeys: ['A->NOI', 'B->NOI'], notation: 'predict edge(A, B)?' } },
          { label: t('(c) 圖任務', '(c) Graph task'), annotation: t('prompt 再問：「整張圖（這個分子）可溶嗎？」NOI 代表全圖。同一台引擎，三種粒度。', 'Then: “Is this whole graph (molecule) soluble?” The NOI stands for the entire graph. One engine, three granularities.'), scene: { panelLabel: '(c)', highlightNodeIds: ['PR', 'NOI', 'A', 'B', 'Y1', 'Y2'], notation: 'predict y_G' } },
        ],
        discovery: t('任務統一靠的是格式工程（NOI + prompt），不是模型突然理解了一切。格式能統一，語意能不能遷移是另一回事，回到上一步的衰減曲線。', 'Task unification is format engineering (NOI + prompt), not sudden understanding. Formats can be unified; whether semantics transfer is another matter — recall the decay curve you just dragged.'),
      },
    },
    {
      id: 'l19-s7', category: 'explore',
      shortLabel: t('新領域接入', 'Plugging in a new domain'),
      title: t('連上新領域：它進得來嗎？', 'Connect the new domain: can it plug in?'),
      body: [t('右邊是一張從未見過的圖（感測器網路）。連上 M 與它的虛線邊，看看「接入」實際上需要什麼。', 'On the right is a never-seen graph (a sensor network). Connect the dashed edge from M and see what “plugging in” actually requires.')],
      scene: {
        nodes: [
          n('M', 150, 200, 'M', 'foundation model', 'accent'),
          n('P1', 150, 80, 'paper', 'pretrained', 'muted'),
          n('P2', 150, 330, 'molecule', 'pretrained', 'muted'),
          n('S1', 470, 110, 'sensor', 'time series'),
          n('S2', 560, 230, 'sensor', 'no text'),
          n('S3', 450, 320, 'sensor', 'drift?', 'warn'),
        ],
        edges: [
          { from: 'P1', to: 'M' }, { from: 'P2', to: 'M' },
          { from: 'S1', to: 'S2' }, { from: 'S2', to: 'S3' }, { from: 'S1', to: 'S3' },
          { from: 'M', to: 'S1', dashed: true, tone: 'accent' },
        ],
        caption: t('虛線：把新領域（感測器圖）接上預訓練模型', 'Dashed: plugging a new domain (sensor graph) into the pretrained model'),
      },
      interaction: {
        kind: 'edge-editing', id: 'l19-i7', conceptTag: 'new-domain',
        goal: t('點 M 再點 sensor，連上新領域', 'Tap M, then the sensor, to connect the new domain'),
        focusNodeId: 'M', highlightHops: 1,
        goalCondition: { type: 'edge-present', pair: ['M', 'S1'] },
        initialAnnotation: t('感測器圖沒有文字描述、特徵是時間序列、結構隨時間漂移。連上它，模型要先回答：輸入怎麼編碼？', 'The sensor graph has no text descriptions, its features are time series, and its structure drifts over time. Connect it, and the model must first answer: how is this input even encoded?'),
        changedAnnotation: t('邊連上了，但問題才開始：沒有文字就用不了文字對齊，特徵維度對不上，時間漂移讓結構假設失效。「接入」不等於「能用」。', 'The edge exists, but the problems start now: no text means no text alignment, feature dimensions clash, and temporal drift breaks structural assumptions. Plugged in is not the same as usable.'),
        discovery: t('這就是為什麼 GFM 至今多半是「領域內通用」或「文字圖通用」。新領域接入的編碼問題，是開放問題清單上靠前的一項（Lesson 21 會再遇到）。', 'This is why graph foundation models so far are mostly “universal within a domain” or “universal over text graphs”. Encoding a new domain remains high on the open-problem list (Lesson 21 revisits it).'),
      },
    },
    {
      id: 'l19-s8', category: 'case',
      shortLabel: t('三條路線', 'Three routes'),
      title: t('切換三條路線：OFA、GraphAny、AnyGraph', 'Flip three routes: OFA, GraphAny, AnyGraph'),
      body: [t('2024 年前後，三種不同的回答同時出現。切換比較它們各自押注哪一道牆。', 'Around 2024, three different answers appeared at once. Flip and compare which wall each one bets on.')],
      scene: { nodes: heteroNodes, edges: heteroEdges, caption: t('三條 GFM 路線，各押注一道牆', 'Three GFM routes, each betting on a different wall') },
      interaction: {
        kind: 'toggle-compare', id: 'l19-i8', conceptTag: 'gfm-routes',
        goal: t('三條路線都看過', 'See all three routes'),
        modes: [
          { id: 'ofa', label: t('(a) OFA 2024', '(a) OFA 2024'), frame: { annotation: t('OFA（ICLR 2024）：文字統一一切，節點、邊、任務都寫成文字，prompt 節點做 in-context learning。押注：世界可以被描述成文字。', 'OFA (ICLR 2024): text unifies everything — nodes, edges, and tasks are written in words, and prompt nodes enable in-context learning. The bet: the world can be described in text.'), scene: { panelLabel: '(a)', highlightNodeIds: ['F', 'T'], notation: 'text-attributed graphs' } } },
          { id: 'graphany', label: t('(b) GraphAny 2024', '(b) GraphAny 2024'), frame: { annotation: t('GraphAny（2024，ICLR 2025）：不學特徵，學「如何組合多個 LinearGNN 的預測」。推論是解析解，所以新特徵/標籤空間直接可用。押注：可遷移的是結構統計，不是特徵語意。', 'GraphAny (2024, ICLR 2025): instead of learning features, learn how to combine predictions from several LinearGNNs. Inference is an analytical solution, so new feature and label spaces work directly. The bet: what transfers is structural statistics, not feature semantics.'), scene: { panelLabel: '(b)', highlightNodeIds: ['S'], notation: 'fully-inductive inference' } } },
          { id: 'anygraph', label: t('(c) AnyGraph 2024', '(c) AnyGraph 2024'), frame: { annotation: t('AnyGraph（2024）：Graph Mixture-of-Experts，多個專家各管一種結構/特徵型態，路由機制挑專家。押注：與其一個模型學全部，不如一組專家分工。', 'AnyGraph (2024): a graph mixture-of-experts — specialists each handle a structural/feature regime, and a router picks. The bet: rather than one model learning everything, a team of experts divides the labor.'), scene: { panelLabel: '(c)', highlightNodeIds: ['M', 'F', 'S'], notation: 'graph MoE + routing' } } },
        ],
        discovery: t('三條路線沒有一條在所有基準上勝出，2025 年綜述的結論也是如此。通用圖模型是進行式，不是完成式。', 'No single route wins across all benchmarks — the 2025 survey concludes the same. The universal graph model is a work in progress, not a finished product.'),
      },
    },
    {
      id: 'l19-s9', category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：野心與牆都在圖上', 'Recap: the ambition and the walls, on the graph'),
      body: [t('點句子回顧這一課，你切換過三種圖、探測過三道牆、親手拉出遷移衰減。', 'Tap the lines to recap — you flipped three graphs, probed three walls, and dragged out the transfer decay yourself.')],
      notes: [
        { text: t('三重異質性（特徵/結構/任務）是圖沒有共同 token 空間的後果。', 'Triple heterogeneity (feature/structure/task) is what “no shared token space” means for graphs.'), nodeIds: ['F', 'S', 'T'] },
        { text: t('Prompt 與 NOI 把任務寫進圖：適應在輸入端，權重不動。', 'Prompts and the NOI write the task into the graph: adaptation at the input, weights untouched.'), nodeIds: ['M'] },
        { text: t('跨領域遷移仍未解決；同領域與文字圖是目前的邊界。', 'Cross-domain transfer is still unresolved; same-domain and text graphs mark the current boundary.'), nodeIds: ['F', 'S'] },
      ],
      callout: {
        title: t('誠實的現況', 'An honest status report'),
        body: t('研究在追通用模型，產業卻先把圖變成了 LLM 的記憶與資料層，GraphRAG 把知識做成圖來檢索，relational foundation models 直接長在資料庫的關係上。下一課看這條「繞過異質性」的路線。', 'Research chases universal models, but industry first turned graphs into the memory and data layer for LLMs — GraphRAG makes knowledge a graph for retrieval, and relational foundation models grow directly on database relations. Next lesson follows this route around heterogeneity.'),
      },
      scene: { nodes: heteroNodes, edges: heteroEdges, highlightNodeIds: ['M'], caption: t('Graph Foundation Models：野心、三道牆、未竟之路', 'Graph foundation models: the ambition, the three walls, the unfinished road') },
    },
  ],
};
