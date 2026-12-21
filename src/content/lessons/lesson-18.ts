import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 18 — nodes start talking. Text-attributed graphs (TAGs)
 * carry raw text on nodes; 2023–2024 work splits labor between LLMs
 * (read text) and GNNs (propagate structure): TAPE and SimTeG as
 * LLM-as-enhancer/encoder, GraphGPT and LLaGA aligning graph tokens
 * into an LLM, G-Retriever retrieving subgraphs for QA.
 */

/* Citation graph of papers. X is ambiguous from its own text;
 * its citation neighborhood leans machine learning. */
const papers: Record<string, { x: number; y: number; title: string; topic: string }> = {
  X: { x: 320, y: 205, title: 'Graph Models for Text', topic: '?' },
  M1: { x: 150, y: 95, title: 'Attention Is All You Need', topic: 'ML' },
  M2: { x: 490, y: 95, title: 'Graph Attention Networks', topic: 'ML' },
  M3: { x: 140, y: 320, title: 'Semi-Supervised GCN', topic: 'ML' },
  N1: { x: 500, y: 320, title: 'BERT Pre-training', topic: 'NLP' },
  N2: { x: 320, y: 70, title: 'Word Embeddings', topic: 'NLP' },
  D1: { x: 320, y: 340, title: 'Citation Database', topic: 'DB' },
};
const ids = Object.keys(papers);
const baseEdges = [
  { from: 'X', to: 'M1' }, { from: 'X', to: 'M2' }, { from: 'X', to: 'M3' },
  { from: 'X', to: 'N1' }, { from: 'M1', to: 'N2' }, { from: 'N1', to: 'N2' },
  { from: 'M2', to: 'M3' }, { from: 'X', to: 'D1' },
];
const nodes = (sub: (id: string) => string, over: Partial<Record<string, Partial<SceneNode>>> = {}): SceneNode[] =>
  ids.map((id) => ({
    id, x: papers[id].x, y: papers[id].y,
    label: id, sublabel: sub(id),
    tone: id === 'X' ? 'accent' as const : 'default' as const,
    radius: 30,
    ...over[id],
  }));
const titleNodes = (over: Partial<Record<string, Partial<SceneNode>>> = {}) =>
  nodes((id) => papers[id].title, over);
const scene = (over: Partial<Scene> = {}): Scene => ({
  nodes: titleNodes(), edges: baseEdges, ...over,
});

const alphaNotes: Record<number, ReturnType<typeof t>> = {
  0: t('α = 0：只看結構。X 的鄰居多數是 ML，預測 ML，但完全沒讀 X 自己的文字。', 'α = 0: structure only. Most of X’s neighbors are ML, so predict ML — without ever reading X’s own text.'),
  25: t('α = 0.25：文字開始有聲音，結構仍主導。預測 ML，信心更穩。', 'α = 0.25: text gets a voice, structure still leads. Predict ML, more steadily.'),
  50: t('α = 0.5：文字與結構各半。X 的標題同時提到 graph 與 text，鄰居投票把它推向 ML。', 'α = 0.5: text and structure in balance. X’s title mentions both graph and text; the neighbor vote tips it to ML.'),
  75: t('α = 0.75：文字主導。標題裡的 Text 讓預測開始搖擺向 NLP。', 'α = 0.75: text dominates. The word “Text” in the title starts swinging the prediction toward NLP.'),
  100: t('α = 1：只看文字、無視引用。X 被讀成 NLP 論文，鄰居明明多數是 ML，這個訊號被丟掉了。', 'α = 1: text only, citations ignored. X reads as an NLP paper — the mostly-ML neighborhood signal is thrown away.'),
};
const alphaPred: Record<number, string> = {
  0: 'pred: ML (structure)', 25: 'pred: ML', 50: 'pred: ML', 75: 'pred: ML / NLP?', 100: 'pred: NLP (text only)',
};

export const lesson18: Lesson = {
  id: 'lesson-18',
  steps: [
    {
      id: 'l18-s1', category: 'problem',
      shortLabel: t('節點帶著文字', 'Nodes carry text'),
      title: t('探測：每篇論文節點在說什麼', 'Probe: what each paper node says'),
      body: [t('Text-Attributed Graph（TAG）：節點帶著原始文字（標題、摘要），邊是引用。點 X 和它的鄰居，讀讀它們的文字。', 'A text-attributed graph (TAG): nodes carry raw text (titles, abstracts), edges are citations. Tap X and its neighbors and read what they say.')],
      scene: scene({ highlightNodeIds: ['X'],
        caption: t('引用圖：節點是論文，屬性是標題與摘要的原始文字', 'Citation graph: nodes are papers, attributes are raw title-and-abstract text') }),
      interaction: {
        kind: 'probe', id: 'l18-i1', conceptTag: 'text-attributed-graph',
        goal: t('探測 X 和至少一篇鄰居論文', 'Probe X and at least one neighbor paper'),
        minProbes: 2, targetNodeIds: ['X'],
        initialAnnotation: t('點節點：讀它的標題，想想只靠文字能判斷它的領域嗎。', 'Tap a node: read its title and ask whether text alone reveals its field.'),
        nodeNotes: {
          X: t('X「Graph Models for Text」：標題同時有 graph 和 text，只讀文字分不清是 ML 還是 NLP。這正是需要結構的時候。', 'X, “Graph Models for Text”: the title holds both graph and text; text alone cannot settle ML vs NLP. Exactly when structure is needed.'),
          M1: t('M1 是 Transformer 論文，領域 ML。X 引用它，是一個結構訊號。', 'M1 is the Transformer paper, field ML. X citing it is a structural signal.'),
          M2: t('M2 是 GAT 論文，ML。X 的鄰居裡 ML 佔多數。', 'M2 is the GAT paper, ML. ML papers form the majority of X’s neighborhood.'),
          N1: t('N1 是 BERT，NLP。X 也引用它，文字與結構的訊號在這裡交錯。', 'N1 is BERT, NLP. X cites it too — textual and structural signals intertwine here.'),
          D1: t('D1 是資料庫論文。鄰居不全是同領域，聚合時要學會分辨訊號與噪音。', 'D1 is a database paper. Not every neighbor shares the field; aggregation must separate signal from noise.'),
        },
        discovery: t('過去 GNN 把文字壓成 bag-of-words 向量就丟掉原文。TAG 的問題：文字的語意這麼豐富，誰來讀？2023 年的答案是 LLM。', 'GNNs used to crush text into bag-of-words vectors and discard the original. The TAG puzzle: text semantics are this rich — who reads them? In 2023 the answer became: an LLM.'),
      },
    },
    {
      id: 'l18-s2', category: 'mechanism',
      shortLabel: t('分工管線', 'The division of labor'),
      title: t('切換管線階段：文字→向量→傳播', 'Flip pipeline stages: text → vectors → propagation'),
      body: [t('最主流的分工：LLM（或語言模型）把文字編成向量，GNN 在圖上傳播。切換三個階段看節點標籤怎麼變。', 'The mainstream division: an LLM (or language model) encodes text into vectors; the GNN propagates them over the graph. Flip the three stages and watch node labels change.')],
      scene: scene({ caption: t('同一張圖的三個階段：原文、語意向量、結構傳播後', 'One graph, three stages: raw text, semantic vectors, after propagation') }),
      interaction: {
        kind: 'toggle-compare', id: 'l18-i2', conceptTag: 'llm-encoder-pipeline',
        goal: t('三個階段都看過', 'See all three stages'),
        modes: [
          { id: 'raw', label: t('(a) 原始文字', '(a) Raw text'), frame: {
            annotation: t('階段一：節點帶著標題與摘要。GNN 吃不下變長文字，這是 LLM 的主場。', 'Stage one: nodes carry titles and abstracts. GNNs cannot eat variable-length text — this is the LLM’s home turf.'),
            scene: { panelLabel: '(a)', notation: 't_v = title + abstract', nodes: titleNodes() },
          } },
          { id: 'embed', label: t('(b) LLM 編碼', '(b) LLM encoding'), frame: {
            annotation: t('階段二：語言模型把每篇文字編成語意向量 x_v。「Graph Models for Text」的向量同時靠近 ML 與 NLP 的語意。', 'Stage two: a language model encodes each text into a semantic vector x_v. “Graph Models for Text” lands near both ML and NLP semantics.'),
            scene: { panelLabel: '(b)', notation: 'x_v = LM(t_v)',
              nodes: nodes((id) => (id === 'X' ? 'x_X ≈ ML+NLP' : `x_${id} (${papers[id].topic})`)) },
          } },
          { id: 'propagate', label: t('(c) GNN 傳播', '(c) GNN propagation'), frame: {
            annotation: t('階段三：GNN 沿引用邊傳播向量。X 收到多數 ML 鄰居的語意，模糊的 x_X 被鄰居投票推向 ML。', 'Stage three: the GNN propagates vectors along citations. X receives mostly-ML neighbor semantics; its ambiguous x_X is voted toward ML.'),
            scene: { panelLabel: '(c)', notation: 'h_X = GNN(x_X, {x_u : u ∈ N(X)})',
              highlightNodeIds: ['X', 'M1', 'M2', 'M3'],
              messages: [{ from: 'M1', to: 'X' }, { from: 'M2', to: 'X' }, { from: 'M3', to: 'X' }, { from: 'N1', to: 'X' }],
              nodes: nodes((id) => (id === 'X' ? 'h_X → ML' : `h_${id}`)) },
          } },
        ],
        discovery: t('分工的邊界：LLM 負責「讀懂文字」，GNN 負責「讓鄰居互相校正」。兩邊各做最擅長的事，這是 2023 年後 TAG 的基本形狀。', 'The boundary: the LLM reads text; the GNN lets neighbors correct each other. Each does what it does best — the basic shape of TAG learning after 2023.'),
      },
    },
    {
      id: 'l18-s3', category: 'explore',
      shortLabel: t('單打獨鬥的盲點', 'Blind spots of going solo'),
      title: t('切換：只用 LLM、只用 GNN、合體', 'Flip: LLM only, GNN only, combined'),
      body: [t('為什麼不只用一邊？切換三種做法，看 X 的預測各自漏掉什麼。', 'Why not use just one side? Flip three approaches and see what each misses about X.')],
      scene: scene({ highlightNodeIds: ['X'], caption: t('X 的領域預測：三種做法，三種盲點', 'Predicting X’s field: three approaches, three blind spots') }),
      interaction: {
        kind: 'toggle-compare', id: 'l18-i3', conceptTag: 'llm-vs-gnn',
        goal: t('三種做法都看過', 'See all three approaches'),
        modes: [
          { id: 'llm-only', label: t('(a) 只用 LLM', '(a) LLM only'), frame: {
            annotation: t('只讀 X 的文字：標題有 Text，LLM 傾向 NLP。它不知道 X 引用的多數是 ML 論文，結構訊號完全沒用上。', 'Reading only X’s text: the title says “Text”, so the LLM leans NLP. It never learns X mostly cites ML papers — structural signal unused.'),
            scene: { panelLabel: '(a)', notation: 'pred = LLM(t_X)',
              nodes: titleNodes({ X: { sublabel: 'pred: NLP?', tone: 'warn' } }),
              edges: baseEdges.map((e) => ({ ...e, dashed: true, tone: 'muted' as const })) },
          } },
          { id: 'gnn-only', label: t('(b) 只用 GNN', '(b) GNN only'), frame: {
            annotation: t('只用 GNN + bag-of-words：鄰居投票給 ML，但文字被壓成詞頻，「graph models for text」的語意細節全丟了。', 'GNN with bag-of-words only: neighbors vote ML, but text is crushed to word counts; the semantics of “graph models for text” are lost.'),
            scene: { panelLabel: '(b)', notation: 'x_v = BoW(t_v), pred = GNN(x)',
              highlightNodeIds: ['X', 'M1', 'M2', 'M3'],
              nodes: nodes((id) => (id === 'X' ? 'BoW → ML' : `BoW (${papers[id].topic})`)) },
          } },
          { id: 'combined', label: t('(c) LLM + GNN', '(c) LLM + GNN'), frame: {
            annotation: t('合體：LLM 的語意向量經 GNN 傳播。文字說「可能 NLP」，鄰居說「多半 ML」，合起來預測 ML 且更有依據。', 'Combined: LLM semantic vectors propagated by the GNN. Text says “maybe NLP”, neighbors say “mostly ML”; together they predict ML on firmer ground.'),
            scene: { panelLabel: '(c)', notation: 'pred = GNN(LM(t))',
              highlightNodeIds: ['X', 'M1', 'M2', 'M3'],
              messages: [{ from: 'M1', to: 'X' }, { from: 'M2', to: 'X' }, { from: 'M3', to: 'X' }],
              nodes: nodes((id) => (id === 'X' ? 'pred: ML' : `x_${id}`), { X: { tone: 'success' } }) },
          } },
        ],
        discovery: t('LLM 盲於結構，GNN 盲於語意。TAG 的全部研究，就是在找兩者結合的位置與方式。', 'The LLM is blind to structure; the GNN is blind to semantics. All of TAG research is finding where and how to join them.'),
      },
    },
    {
      id: 'l18-s4', category: 'mechanism',
      shortLabel: t('LLM 的三種角色', 'Three roles for the LLM'),
      title: t('切換角色：增強者、編碼器、預測者', 'Flip roles: enhancer, encoder, predictor'),
      body: [t('文獻把 LLM 在圖任務中的角色分成幾類。切換看代表作：TAPE（2023）、SimTeG（2023）、以及 LLM 直接預測。', 'The literature sorts LLM roles in graph tasks into a few kinds. Flip through representatives: TAPE (2023), SimTeG (2023), and direct LLM prediction.')],
      scene: scene({ caption: t('同一個 LLM，站在管線的不同位置', 'The same LLM, standing at different points in the pipeline') }),
      interaction: {
        kind: 'toggle-compare', id: 'l18-i4', conceptTag: 'llm-roles',
        goal: t('三種角色都看過', 'See all three roles'),
        modes: [
          { id: 'tape', label: t('(a) TAPE 增強', '(a) TAPE enhancer'), frame: {
            annotation: t('TAPE（2023）：先讓 LLM 對每篇論文做零樣本分類並寫下解釋，再用小語言模型把標題、摘要、預測、解釋編成特徵餵給 GNN。解釋本身成了特徵。', 'TAPE (2023): an LLM zero-shot-classifies each paper and writes an explanation; a small LM then encodes title, abstract, prediction and explanation as features for the GNN. The explanation itself becomes a feature.'),
            scene: { panelLabel: '(a)', notation: 'h_TAPE = {h_orig, h_pred, h_expl}',
              nodes: nodes((id) => (id === 'X' ? '“cites GNN work…”' : `expl_${id}`), { X: { tone: 'accent' } }),
              highlightNodeIds: ['X'] },
          } },
          { id: 'simteg', label: t('(b) SimTeG 編碼', '(b) SimTeG encoder'), frame: {
            annotation: t('SimTeG（2023）：先用任務標籤參數高效微調語言模型，再用它產生節點向量，最後任何 GNN 都能接上去。簡單到「令人沮喪」，但非常有效。', 'SimTeG (2023): parameter-efficiently fine-tune the LM on task labels first, generate node vectors with it, then plug in any GNN. “Frustratingly simple”, yet highly effective.'),
            scene: { panelLabel: '(b)', notation: 'stage1: PEFT LM · stage2: GNN on x_v',
              nodes: nodes((id) => `x_${id} (fine-tuned LM)`) },
          } },
          { id: 'predictor', label: t('(c) LLM 預測', '(c) LLM predictor'), frame: {
            annotation: t('LLM 當預測者：把節點文字（甚至鄰居文字）寫進 prompt，直接問答案。零樣本、不用訓練，但看不見完整圖結構，也貴。', 'LLM as predictor: put node text (even neighbor text) into a prompt and ask for the answer. Zero-shot, no training — but blind to full structure, and expensive.'),
            scene: { panelLabel: '(c)', notation: 'pred = LLM(prompt: t_X, neighbors)',
              nodes: titleNodes({ X: { sublabel: '“Which field?” → ML?' } }),
              highlightNodeIds: ['X'] },
          } },
        ],
        discovery: t('增強者（TAPE）與編碼器（SimTeG）讓 LLM 站在 GNN 上游；預測者讓 LLM 取代 GNN。前者保留結構傳播，後者換來零樣本彈性，取捨在成本與結構之間。', 'Enhancers (TAPE) and encoders (SimTeG) place the LLM upstream of the GNN; predictors replace the GNN. The former keep structural propagation, the latter trade it for zero-shot flexibility — cost versus structure.'),
      },
    },
    {
      id: 'l18-s5', category: 'explore',
      shortLabel: t('加一條引用', 'Add a citation'),
      title: t('連上引用：鄰居文字如何改預測', 'Add a citation: how neighbor text shifts prediction'),
      body: [t('假設 X 新引用了一篇 NLP 論文 N2。連上 X–N2，看 GNN 傳播進來的語意怎麼移動 X 的預測。', 'Suppose X newly cites NLP paper N2. Connect X–N2 and watch the propagated semantics move X’s prediction.')],
      scene: scene({ edges: [...baseEdges, { from: 'X', to: 'N2', dashed: true, tone: 'accent' }],
        highlightNodeIds: ['X', 'N2'],
        caption: t('虛線：候選新引用 X–N2，連上後 N2 的文字語意會傳進 X', 'Dashed: candidate citation X–N2; once added, N2’s text semantics flow into X') }),
      interaction: {
        kind: 'edge-editing', id: 'l18-i5', conceptTag: 'citation-effect',
        goal: t('點 X 再點 N2，連上引用', 'Tap X, then N2, to add the citation'),
        focusNodeId: 'X', highlightHops: 1,
        goalCondition: { type: 'edge-present', pair: ['X', 'N2'] },
        initialAnnotation: t('目前 X 的鄰居：三篇 ML、一篇 NLP、一篇 DB。連上 N2（NLP）之後，鄰居投票會怎麼變？', 'X’s neighbors now: three ML, one NLP, one DB. After connecting N2 (NLP), how does the neighbor vote change?'),
        changedAnnotation: t('N2 的語意向量傳進 X：NLP 的票數增加，X 的表示向 NLP 移動一格。引用關係就是語意的傳播管道。', 'N2’s semantic vector flows into X: NLP votes increase and X’s representation shifts a step toward NLP. Citations are conduits for semantics.'),
        discovery: t('在 TAG 裡，邊傳播的不只是結構訊號，而是鄰居文字的語意。加一條邊，就是讓一篇論文的內容開始影響另一篇的表示。', 'In a TAG, edges propagate not just structural signal but the semantics of neighbor text. Adding an edge lets one paper’s content start shaping another’s representation.'),
      },
    },
    {
      id: 'l18-s6', category: 'explore',
      shortLabel: t('文字 vs 結構權重', 'Text vs structure weight'),
      title: t('拉動 α：文字與結構誰說了算', 'Drag α: who decides, text or structure?'),
      body: [t('融合時總要決定權重。拉動 α（文字權重）從 0 到 1，看 X 的預測怎麼翻面。', 'Fusion always needs a weight. Drag α (text weight) from 0 to 1 and watch X’s prediction flip.')],
      scene: scene({ highlightNodeIds: ['X'], caption: t('α：融合時文字語意佔的權重，1−α 是結構傳播', 'α: weight of text semantics in fusion; 1−α is structural propagation') }),
      interaction: {
        kind: 'slider-experiment', id: 'l18-i6', conceptTag: 'text-structure-weight',
        goal: t('把 α 拉到 1，看預測翻面', 'Drag α to 1 and watch the prediction flip'),
        paramLabel: t('文字權重 α（%）', 'Text weight α (%)'),
        min: 0, max: 100, step: 25, initial: 50, valueSuffix: '%', goalAt: 100,
        meter: { label: t('結構權重 1−α', 'Structure weight 1−α'),
          values: { 0: 100, 25: 75, 50: 50, 75: 25, 100: 0 } },
        frames: Object.fromEntries([0, 25, 50, 75, 100].map((a) => [a, {
          annotation: alphaNotes[a],
          scene: {
            notation: `h_X = α·LM(t_X) + (1−α)·AGG(neighbors), α = ${a / 100}`,
            highlightNodeIds: a >= 75 ? ['X'] : ['X', 'M1', 'M2', 'M3'],
            nodes: titleNodes({ X: { sublabel: alphaPred[a], tone: a === 100 ? 'warn' as const : 'accent' as const } }),
          },
        }])),
        discovery: t('沒有萬用的 α：文字可靠時偏文字，鄰居同質性高時偏結構。融合權重本質上是「信任誰」的問題，和 Lesson 3 的聚合選擇一脈相承。', 'No universal α: lean on text when text is reliable, on structure when neighbors are homophilic. The fusion weight is fundamentally “whom to trust” — the same question as Lesson 3’s aggregator choice.'),
      },
    },
    {
      id: 'l18-s7', category: 'mechanism',
      shortLabel: t('兩階段訓練', 'Two-stage training'),
      title: t('拖動時間軸：為什麼分兩段訓練', 'Scrub the timeline: why train in two stages'),
      body: [t('LLM 和 GNN 一起端到端訓練又貴又難。主流做法是分段。拖動看 SimTeG / TAPE 式的兩階段流程。', 'Training LLM and GNN end-to-end is expensive and hard. The mainstream splits it into stages. Scrub the SimTeG / TAPE-style two-stage flow.')],
      scene: scene({ caption: t('兩階段：先把文字編好，再在圖上傳播', 'Two stages: encode the text first, then propagate on the graph') }),
      interaction: {
        kind: 'timeline-scrub', id: 'l18-i7', conceptTag: 'two-stage-training',
        goal: t('拖到 GNN 訓練階段', 'Scrub to the GNN training stage'),
        frames: [
          { label: t('(a) 原始 TAG', '(a) Raw TAG'),
            annotation: t('起點：文字加引用邊，少量節點有領域標籤。', 'Start: text plus citation edges, a few nodes labeled by field.'),
            scene: { panelLabel: '(a)', notation: 'G = (V, E, {t_v})', nodes: titleNodes() } },
          { label: t('(b) 階段一：微調 LM', '(b) Stage 1: tune the LM'),
            annotation: t('階段一隻碰文字：用標籤微調語言模型（SimTeG），或收集 LLM 的預測與解釋再訓練小 LM（TAPE）。圖結構暫時不在場。', 'Stage one touches only text: fine-tune the LM on labels (SimTeG), or collect LLM predictions and explanations to train a small LM (TAPE). Structure waits outside.'),
            scene: { panelLabel: '(b)', notation: 'LM ← fine-tune on {t_v, y_v}',
              edges: baseEdges.map((e) => ({ ...e, dashed: true, tone: 'muted' as const })),
              nodes: titleNodes({ X: { sublabel: 't_X → LM' } }) } },
          { label: t('(c) 凍結特徵', '(c) Freeze features'),
            annotation: t('用訓練好的 LM 把每個節點編成向量後凍結。昂貴的文字理解只做一次，之後 GNN 訓練很便宜。', 'Encode every node with the trained LM, then freeze. Expensive text understanding happens once; GNN training afterward is cheap.'),
            scene: { panelLabel: '(c)', notation: 'x_v = LM(t_v) (frozen)',
              nodes: nodes((id) => `x_${id} ❄`) } },
          { label: t('(d) 階段二：訓練 GNN', '(d) Stage 2: train the GNN'),
            annotation: t('階段二隻碰結構：在凍結向量上訓練 GNN 傳播。換 GNN 架構不用重跑 LLM，模組化是兩階段的最大好處。', 'Stage two touches only structure: train GNN propagation on frozen vectors. Swapping GNN architectures never re-runs the LLM — modularity is the two-stage payoff.'),
            scene: { panelLabel: '(d)', notation: 'GNN ← train on ({x_v}, E)',
              highlightNodeIds: ['X', 'M1', 'M2', 'M3'],
              messages: [{ from: 'M1', to: 'X' }, { from: 'M2', to: 'X' }, { from: 'M3', to: 'X' }],
              nodes: nodes((id) => (id === 'X' ? 'h_X → ML' : `h_${id}`)) } },
        ],
        discovery: t('兩階段是工程與效果的妥協：放棄端到端的最優，換來可負擔的成本與可替換的模組。後來的研究（如聯合訓練）都在試圖把這條縫補起來。', 'Two stages trade end-to-end optimality for affordable cost and swappable modules. Later work (joint training and friends) tries to stitch this seam back up.'),
      },
    },
    {
      id: 'l18-s8', category: 'mechanism',
      shortLabel: t('讓 LLM 看見圖', 'Letting the LLM see the graph'),
      title: t('切換：GraphGPT、LLaGA、G-Retriever', 'Flip: GraphGPT, LLaGA, G-Retriever'),
      body: [t('另一條路線反過來：不把 LLM 塞進 GNN 管線，而是把圖餵進 LLM。切換 2024 年的三個代表作。', 'The reverse route: instead of putting the LLM into the GNN pipeline, feed the graph into the LLM. Flip through three 2024 representatives.')],
      scene: scene({ caption: t('圖進入 LLM 的三種方式：對齊、模板、檢索', 'Three ways graphs enter an LLM: alignment, templates, retrieval') }),
      interaction: {
        kind: 'toggle-compare', id: 'l18-i8', conceptTag: 'graph-into-llm',
        goal: t('三種方式都看過', 'See all three ways'),
        modes: [
          { id: 'graphgpt', label: t('(a) GraphGPT', '(a) GraphGPT'), frame: {
            annotation: t('GraphGPT（2024）：先把 GNN 的圖表示對齊到 LLM 的詞向量空間，再用圖指令微調。圖變成 LLM 能「讀」的 token。', 'GraphGPT (2024): first align GNN graph representations into the LLM’s token-embedding space, then instruction-tune on graph tasks. The graph becomes tokens the LLM can “read”.'),
            scene: { panelLabel: '(a)', notation: 'graph token → LLM instruction tuning',
              nodes: nodes((id) => `[graph token ${id}]`), highlightNodeIds: ['X'] },
          } },
          { id: 'llaga', label: t('(b) LLaGA', '(b) LLaGA'), frame: {
            annotation: t('LLaGA（2024）：不用 GNN，把節點鄰居依結構模板排成序列、投影進 LLM 的 token 空間，讓 LLM 用 attention 自己讀結構。', 'LLaGA (2024): no GNN — arrange node neighborhoods into structure-aware template sequences, project them into the LLM’s token space, and let its attention read the structure.'),
            scene: { panelLabel: '(b)', notation: 'template sequence: [X, M1, M2, M3, N1…]',
              highlightNodeIds: ['X', 'M1', 'M2', 'M3', 'N1'],
              nodes: titleNodes({ X: { sublabel: 'center node' } }) },
          } },
          { id: 'gretriever', label: t('(c) G-Retriever', '(c) G-Retriever'), frame: {
            annotation: t('G-Retriever（2024）：先從大圖檢索出與問題相關的子圖，再把子圖（文字加 GNN 軟提示）交給 LLM 回答，「和你的圖聊天」。', 'G-Retriever (2024): retrieve the question-relevant subgraph from a large graph first, then hand it (text plus a GNN soft prompt) to the LLM — “chat with your graph”.'),
            scene: { panelLabel: '(c)', notation: 'retrieve subgraph → LLM QA',
              highlightNodeIds: ['X', 'M2', 'M3'],
              nodes: titleNodes({ X: { sublabel: 'retrieved' }, M2: { sublabel: 'retrieved' }, M3: { sublabel: 'retrieved' },
                N2: { tone: 'muted' }, D1: { tone: 'muted' } }) },
          } },
        ],
        discovery: t('方向反轉了：從「LLM 幫 GNN 讀文字」到「圖變成 LLM 的輸入」。一旦圖能進 LLM，任務就從分類擴展到問答與推理，通用模型的野心開始浮現。', 'The direction has flipped: from “LLM reads text for the GNN” to “the graph becomes LLM input”. Once graphs enter LLMs, tasks expand from classification to QA and reasoning — the universal-model ambition surfaces.'),
      },
    },
    {
      id: 'l18-s9', category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：文字與結構的分工', 'Recap: dividing text and structure'),
      body: [t('點下面的句子回顧這一課。', 'Tap the lines to recap this lesson.')],
      notes: [
        { text: t('TAG：節點帶原始文字，邊傳播鄰居的語意。LLM 讀文字，GNN 傳結構。', 'TAGs: nodes carry raw text, edges propagate neighbor semantics. LLMs read text, GNNs propagate structure.'),
          nodeIds: ['X', 'M1', 'M2'], edgeKeys: ['X->M1', 'X->M2'] },
        { text: t('TAPE 用解釋當特徵、SimTeG 先微調 LM 再接 GNN：LLM 站在上游增強。', 'TAPE turns explanations into features; SimTeG tunes the LM then adds a GNN: the LLM enhances from upstream.'),
          nodeIds: ['X'] },
        { text: t('GraphGPT、LLaGA、G-Retriever 反過來把圖餵進 LLM，任務擴展到問答。', 'GraphGPT, LLaGA and G-Retriever feed graphs into LLMs instead, expanding tasks to QA.'),
          nodeIds: ['X', 'N1', 'N2'] },
      ],
      callout: {
        title: t('留下的問題', 'The question left behind'),
        body: t('單一任務的結合做到了，下一步的野心是一個模型走天下：跨圖、跨任務、跨領域。下一課面對圖的三重異質性，特徵、結構、任務都不一樣，基礎模型還成立嗎？', 'Single-task fusion works; the next ambition is one model for everything — across graphs, tasks and domains. Next lesson faces the triple heterogeneity of graphs: features, structure and tasks all differ. Can a foundation model still hold?'),
      },
      scene: scene({ highlightNodeIds: ['X'],
        messages: [{ from: 'M1', to: 'X' }, { from: 'M2', to: 'X' }, { from: 'N1', to: 'X' }],
        caption: t('LLM × GNN：文字語意沿引用邊傳播', 'LLM × GNN: textual semantics propagating along citations') }),
    },
  ],
};
