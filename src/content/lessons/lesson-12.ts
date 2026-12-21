import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 12 — heterogeneous graphs and knowledge graphs:
 * R-GCN (2018, relation-specific weights + basis decomposition),
 * HAN (2019, node- and semantic-level attention over meta-paths),
 * HGT (2020, type-aware attention), and KG link prediction.
 */

const BLUE = '#c7d7f0';   // authors
const ORANGE = '#f3cf9f'; // papers
const GREEN = '#bfe0c8';  // venue
const ROSE = '#f2c4c4';
const GRAY = '#d9d9d9';
const PURPLE = '#d9c7f0';

/* Academic graph: authors A₁ A₂, papers P₁ P₂ P₃, venue V. */
const hetNodes: SceneNode[] = [
  { id: 'A1', x: 110, y: 110, label: 'A₁', sublabel: 'author', fill: BLUE },
  { id: 'A2', x: 110, y: 300, label: 'A₂', sublabel: 'author', fill: BLUE },
  { id: 'P1', x: 320, y: 110, label: 'P₁', sublabel: 'paper', fill: ORANGE },
  { id: 'P2', x: 320, y: 300, label: 'P₂', sublabel: 'paper', fill: ORANGE },
  { id: 'P3', x: 520, y: 300, label: 'P₃', sublabel: 'paper', fill: ORANGE },
  { id: 'V', x: 520, y: 110, label: 'V', sublabel: 'venue', fill: GREEN },
];
const hetEdges: Scene['edges'] = [
  { from: 'A1', to: 'P1', label: 'writes', directed: true },
  { from: 'A2', to: 'P2', label: 'writes', directed: true },
  { from: 'A1', to: 'P2', label: 'writes', directed: true },
  { from: 'P1', to: 'V', label: 'published-in', directed: true },
  { from: 'P2', to: 'V', label: 'published-in', directed: true },
  { from: 'P2', to: 'P1', label: 'cites', directed: true },
  { from: 'P3', to: 'P1', label: 'cites', directed: true },
];
const hetScene = (over: Partial<Scene> = {}): Scene => ({
  nodes: hetNodes,
  edges: hetEdges,
  notation: 'types: {author, paper, venue}',
  ...over,
});

/* Relation-count slider: d = 4, each W_r has 16 parameters. */
const relNodes = (r: number): SceneNode[] => [
  { id: 'c', x: 320, y: 200, label: 'v', sublabel: `R = ${r}`, tone: 'accent' },
  ...Array.from({ length: Math.min(r, 8) }, (_, i) => {
    const ang = (i / Math.min(r, 8)) * Math.PI * 2 - Math.PI / 2;
    return {
      id: `u${i}`,
      x: Math.round(320 + Math.cos(ang) * 200),
      y: Math.round(200 + Math.sin(ang) * 135),
      label: `u${i + 1}`,
      sublabel: `r${i + 1}`,
      fill: [BLUE, ORANGE, GREEN, ROSE, PURPLE, GRAY, BLUE, ORANGE][i],
      radius: 24,
    };
  }),
];
const relEdges = (r: number): Scene['edges'] =>
  Array.from({ length: Math.min(r, 8) }, (_, i) => ({
    from: `u${i}`, to: 'c', label: `W_r${i + 1}`, directed: true,
  }));
const relFrames: Record<number, { params: number; pct: number; note: ReturnType<typeof t> }> = {
  1: { params: 16, pct: 6, note: t('R = 1：一種關係，一個權重矩陣 W（4×4 = 16 個參數）。這就是同質圖的情形。', 'R = 1: one relation, one weight matrix W (4×4 = 16 parameters). The homogeneous case.') },
  2: { params: 32, pct: 13, note: t('R = 2：writes 與 cites 各一個 W，共 32 個參數。還很便宜。', 'R = 2: writes and cites get a W each, 32 parameters total. Still cheap.') },
  4: { params: 64, pct: 25, note: t('R = 4：64 個參數。知識圖譜常有上百種關係，繼續拉，看它爆炸。', 'R = 4: 64 parameters. Knowledge graphs often have hundreds of relations — keep dragging and watch it explode.') },
  8: { params: 128, pct: 50, note: t('R = 8：128 個參數，而且稀有關係的 W 幾乎沒資料可學，容易過擬合。', 'R = 8: 128 parameters, and rare relations have almost no data to train their W — overfitting looms.') },
  16: { params: 256, pct: 100, note: t('R = 16：256 個參數，線性爆炸。真實 KG 的關係數可達上千，必須共享參數。', 'R = 16: 256 parameters, linear explosion. Real KGs can have thousands of relations — parameters must be shared.') },
};

export const lesson12: Lesson = {
  id: 'lesson-12',
  steps: [
    {
      id: 'l12-s1',
      category: 'problem',
      shortLabel: t('節點邊有類型', 'Nodes and edges have types'),
      title: t('探測學術圖：三種節點、三種關係', 'Probe the academic graph: three node types, three relations'),
      body: [
        t(
          '理論上限清楚了，但之前的模型都假設節點和邊同類型。真實學術圖不是這樣：作者、論文、會議是不同節點，寫、發表、引用是不同關係。點不同類型的節點看看。',
          'The ceiling is clear, but every model so far assumed one node and edge type. A real academic graph is not like that: authors, papers, and venues are different nodes; writes, published-in, and cites are different relations. Tap nodes of each type.',
        ),
      ],
      scene: hetScene({
        caption: t('異質圖：節點與邊都有類型', 'Heterogeneous graph: nodes and edges both have types'),
      }),
      metrics: [
        { label: t('節點類型', 'Node types'), value: '3' },
        { label: t('關係類型', 'Relation types'), value: '3' },
      ],
      interaction: {
        kind: 'probe',
        id: 'l12-i1',
        conceptTag: 'heterogeneous-types',
        goal: t('作者、論文、會議各探測至少一個', 'Probe at least one author, paper, and venue'),
        minProbes: 3,
        targetNodeIds: ['A1', 'P1', 'V'],
        initialAnnotation: t('點節點：注意它連出去的邊，關係名稱各不相同。', 'Tap a node: notice its outgoing edges — each relation has a different name.'),
        nodeNotes: {
          A1: t('作者 A₁：寫了 P₁ 和 P₂。他的特徵可能是研究領域、年資，和論文的特徵空間完全不同。', 'Author A₁ wrote P₁ and P₂. His features might be research area and seniority — a completely different feature space from a paper’s.'),
          A2: t('作者 A₂ 只寫了 P₂。A₁ 與 A₂ 沒有直接邊，但共享論文 P₂，之後 meta-path 會用到這一點。', 'Author A₂ wrote only P₂. A₁ and A₂ share no direct edge but share paper P₂ — meta-paths will exploit this later.'),
          P1: t('論文 P₁：被 A₁ 寫、發表在 V、被 P₂ 和 P₃ 引用。三種關係同時指向它，語意各異。', 'Paper P₁: written by A₁, published in V, cited by P₂ and P₃. Three relations point at it, each meaning something different.'),
          P2: t('論文 P₂：兩位作者、發表在 V、引用 P₁。它的鄰居混合了作者、會議、論文三種類型。', 'Paper P₂: two authors, published in V, cites P₁. Its neighborhood mixes authors, a venue, and a paper.'),
          P3: t('論文 P₃ 只引用 P₁。孤單的節點，但在知識圖譜裡這種稀疏節點到處都是。', 'Paper P₃ only cites P₁. A lonely node — and sparse nodes like this are everywhere in knowledge graphs.'),
          V: t('會議 V：P₁、P₂ 都發表在這裡。它的「鄰居」全是論文，聚合方式理應和作者不同。', 'Venue V hosts P₁ and P₂. All its neighbors are papers; aggregating them should differ from how an author aggregates.'),
        },
        discovery: t(
          '這就是異質圖（heterogeneous graph），知識圖譜（KG）是它的代表。核心挑戰：聚合時，關係的語意不能被抹掉，「被引用」和「被寫」是完全不同的訊息。',
          'This is a heterogeneous graph, with knowledge graphs (KGs) as the flagship example. The core challenge: aggregation must not erase relation semantics — "being cited" and "being written" are entirely different messages.',
        ),
      },
    },
    {
      id: 'l12-s2',
      category: 'mechanism',
      shortLabel: t('R-GCN 分關係', 'R-GCN per relation'),
      title: t('切換聚合：關係混在一起 vs 分開算', 'Flip aggregation: relations mixed vs separated'),
      body: [
        t(
          'R-GCN（Schlichtkrull 等人，2018）的轉念很直接：每種關係用自己的權重矩陣 W_r。切換同質聚合與 R-GCN，看 P₁ 收到的訊息差在哪。',
          'R-GCN’s (Schlichtkrull et al., 2018) turn is direct: each relation gets its own weight matrix W_r. Flip between homogeneous aggregation and R-GCN and see how P₁’s incoming messages differ.',
        ),
      ],
      code: 'h_v^(k+1) = σ( Σ_r Σ_{u ∈ N_r(v)} (1/|N_r(v)|) W_r^(k) h_u^(k) + W_0 h_v^(k) )',
      scene: hetScene({
        highlightNodeIds: ['P1'],
        caption: t('R-GCN：每種關係一個變換矩陣', 'R-GCN: one transformation matrix per relation'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l12-i2',
        conceptTag: 'r-gcn',
        goal: t('兩種聚合都看過', 'See both aggregations'),
        modes: [
          {
            id: 'homo',
            label: t('(a) 同質聚合', '(a) Homogeneous'),
            frame: {
              annotation: t('同質聚合：作者 A₁、引用它的 P₂、P₃ 全部用同一個 W 平均進 P₁。「誰寫的」和「誰引的」被攪成一團，語意消失。', 'Homogeneous: author A₁ and citing papers P₂, P₃ are averaged into P₁ through one shared W. "Who wrote it" and "who cited it" blur together; semantics vanish.'),
              scene: {
                panelLabel: '(a)', panelTitle: t('關係混合', 'Relations mixed'),
                highlightNodeIds: ['P1', 'A1', 'P2', 'P3'],
                messages: [
                  { from: 'A1', to: 'P1' }, { from: 'P2', to: 'P1' }, { from: 'P3', to: 'P1' },
                ],
                notation: 'one W for all relations',
              },
            },
          },
          {
            id: 'rgcn',
            label: t('(b) R-GCN', '(b) R-GCN'),
            frame: {
              annotation: t('R-GCN：writes 訊息過 W_writes，cites 訊息過 W_cites，各自變換後再相加。P₁ 能分辨「作者是誰」與「被誰引用」，關係語意保住了。', 'R-GCN: writes messages pass through W_writes, cites messages through W_cites, transformed separately then summed. P₁ can tell "who wrote me" from "who cited me" — relation semantics survive.'),
              scene: {
                panelLabel: '(b)', panelTitle: t('分關係變換', 'Per-relation transforms'),
                highlightNodeIds: ['P1', 'A1', 'P2', 'P3'],
                highlightEdgeKeys: ['A1->P1', 'P2->P1', 'P3->P1'],
                messages: [
                  { from: 'A1', to: 'P1', tone: 'accent' },
                  { from: 'P2', to: 'P1', tone: 'success' },
                  { from: 'P3', to: 'P1', tone: 'success' },
                ],
                notation: 'W_writes·h_A1 + W_cites·(h_P2 + h_P3)',
              },
            },
          },
        ],
        discovery: t(
          'R-GCN 把 GCN 推廣到多關係圖，成為知識圖譜表示學習的基準。但新問題立刻出現：關係越多，W_r 越多，參數會爆炸。下一步你親手拉出來。',
          'R-GCN generalizes GCN to multi-relational graphs and became a KG representation baseline. But a new problem appears immediately: more relations, more W_r matrices — parameters explode. Next, you drag that explosion yourself.',
        ),
      },
    },
    {
      id: 'l12-s3',
      category: 'explore',
      shortLabel: t('參數爆炸', 'Parameter explosion'),
      title: t('拉動關係數 R：參數如何爆炸', 'Drag relation count R: how parameters explode'),
      body: [
        t(
          '假設表示維度 d = 4，每個 W_r 有 16 個參數。拉動關係數量 R，看總參數如何成長。',
          'Suppose embedding dimension d = 4, so each W_r holds 16 parameters. Drag the relation count R and watch total parameters grow.',
        ),
      ],
      scene: {
        nodes: relNodes(1),
        edges: relEdges(1),
        notation: 'params = R · d²',
        caption: t('每種關係一個 W_r：參數隨 R 線性成長', 'One W_r per relation: parameters grow linearly in R'),
      },
      interaction: {
        kind: 'slider-experiment',
        id: 'l12-i3',
        conceptTag: 'parameter-explosion',
        goal: t('把關係數拉到最大，看參數爆炸', 'Drag relations to the maximum and watch parameters explode'),
        paramLabel: t('關係數 R', 'Relations R'),
        min: 1,
        max: 16,
        step: 1,
        initial: 1,
        valuePrefix: 'R = ',
        goalAt: 16,
        meter: {
          label: t('總參數（d = 4）', 'Total parameters (d = 4)'),
          values: { 1: 6, 2: 13, 3: 19, 4: 25, 5: 31, 6: 38, 7: 44, 8: 50, 9: 56, 10: 63, 11: 69, 12: 75, 13: 81, 14: 88, 15: 94, 16: 100 },
        },
        frames: Object.fromEntries(
          Array.from({ length: 16 }, (_, i) => i + 1).map((r) => {
            const known = relFrames[r];
            const params = r * 16;
            return [
              r,
              {
                annotation: known
                  ? known.note
                  : t(
                      `R = ${r}：${r} 個 W_r，共 ${params} 個參數。關係越多，稀有關係越學不動。`,
                      `R = ${r}: ${r} matrices W_r, ${params} parameters. More relations, and rare ones become harder to train.`,
                    ),
                scene: {
                  nodes: relNodes(r),
                  edges: relEdges(r),
                  notation: `params = ${r} × 16 = ${params}`,
                },
                metrics: [{ label: t('總參數', 'Total params'), value: String(params), tone: r >= 8 ? ('warn' as const) : undefined }],
              },
            ];
          }),
        ),
        discovery: t(
          '你把參數爆炸拉出來了：R 種關係就要 R 個矩陣，稀有關係還沒資料可學。R-GCN 的解法是基底分解（basis decomposition），下一步看它如何共享。',
          'You produced the parameter explosion: R relations demand R matrices, and rare relations lack data to train theirs. R-GCN’s answer is basis decomposition — next, see how the sharing works.',
        ),
      },
    },
    {
      id: 'l12-s4',
      category: 'mechanism',
      shortLabel: t('基底分解', 'Basis decomposition'),
      title: t('切換：每個關係獨立 vs 共享基底', 'Flip: independent relations vs shared bases'),
      body: [
        t(
          '基底分解：只學 B 個基底矩陣 V_b，每種關係的 W_r 是它們的加權組合。切換兩種參數化，比較參數帳。',
          'Basis decomposition: learn only B basis matrices V_b; each relation’s W_r is a weighted combination of them. Flip the two parameterizations and compare the parameter bill.',
        ),
      ],
      code: 'W_r = Σ_{b=1..B} a_{rb} · V_b',
      scene: hetScene({
        caption: t('基底分解：關係之間共享參數', 'Basis decomposition: relations share parameters'),
      }),
      metrics: [
        { label: t('R = 16, d = 4', 'R = 16, d = 4'), value: '16 × 16 = 256' },
        { label: t('B = 2 基底', 'B = 2 bases'), value: '2 × 16 + 16 × 2 = 64' },
      ],
      interaction: {
        kind: 'toggle-compare',
        id: 'l12-i4',
        conceptTag: 'basis-decomposition',
        goal: t('兩種參數化都看過', 'See both parameterizations'),
        modes: [
          {
            id: 'full',
            label: t('(a) 各自獨立', '(a) Independent'),
            frame: {
              annotation: t('各自獨立：16 種關係 × 16 參數 = 256。稀有關係的 W 幾乎隨機，常見關係也無法把學到的東西分享給別人。', 'Independent: 16 relations × 16 parameters = 256. Rare relations’ W stays near-random, and common relations cannot share what they learned.'),
              scene: { panelLabel: '(a)', notation: 'params = R·d² = 256' },
            },
          },
          {
            id: 'basis',
            label: t('(b) 基底分解 B = 2', '(b) Basis decomposition, B = 2'),
            frame: {
              annotation: t('共享 2 個基底 V₁、V₂，每種關係只學 2 個組合係數 a_rb：總共 64 個參數，省下 3/4。相似關係會學到相似係數，知識開始流動。', 'Share 2 bases V₁, V₂; each relation learns only 2 mixing coefficients a_rb: 64 parameters total, a 75% saving. Similar relations learn similar coefficients — knowledge starts to flow between them.'),
              scene: {
                panelLabel: '(b)',
                highlightNodeIds: ['A1', 'P1', 'V'],
                highlightEdgeKeys: ['A1->P1', 'P1->V'],
                notation: 'W_r = a_r1·V₁ + a_r2·V₂,  params = 64',
              },
            },
          },
        ],
        discovery: t(
          '基底分解是「共享 vs 專屬」的經典取捨：B 越大越有表達力、越貴；B 越小越省、越受限。同樣的取捨之後在大型模型裡反覆出現（LoRA 也是這個味道）。',
          'Basis decomposition is the classic sharing-versus-specialization trade-off: larger B, more expressive and pricier; smaller B, cheaper and more constrained. The same trade-off recurs throughout large models later (LoRA has this flavor).',
        ),
      },
    },
    {
      id: 'l12-s5',
      category: 'mechanism',
      shortLabel: t('Meta-path', 'Meta-paths'),
      title: t('切換 meta-path：走哪條路，語意就不同', 'Flip meta-paths: the route defines the semantics'),
      body: [
        t(
          'HAN（Wang 等人，2019）換個角度：先定義 meta-path（一條有語意的類型路徑），沿它把異質圖投影成同質鄰居關係。切換兩條 meta-path，看 A₁ 的鄰居如何改變。',
          'HAN (Wang et al., 2019) takes another angle: define a meta-path — a typed route with semantics — and project the heterogeneous graph into homogeneous neighbors along it. Flip two meta-paths and watch A₁’s neighbors change.',
        ),
      ],
      scene: hetScene({
        highlightNodeIds: ['A1'],
        caption: t('Meta-path：類型路徑定義鄰居語意', 'Meta-paths: typed routes define neighbor semantics'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l12-i5',
        conceptTag: 'meta-path',
        goal: t('兩條 meta-path 都看過', 'See both meta-paths'),
        modes: [
          {
            id: 'apa',
            label: t('(a) 作者–論文–作者', '(a) Author–Paper–Author'),
            frame: {
              annotation: t('A–P–A：A₁ 經 P₂ 連到 A₂，「共同作者」鄰居。沿這條路徑聚合，學到的是合作關係。', 'A–P–A: A₁ reaches A₂ through P₂ — a "co-author" neighbor. Aggregating along this path learns collaboration structure.'),
              scene: {
                panelLabel: '(a)', panelTitle: t('共同作者', 'Co-authors'),
                highlightNodeIds: ['A1', 'P2', 'A2'],
                highlightEdgeKeys: ['A1->P2', 'A2->P2'],
                notation: 'A —writes→ P ←writes— A',
              },
            },
          },
          {
            id: 'apvpa',
            label: t('(b) 作者–論文–會議–論文–作者', '(b) Author–Paper–Venue–Paper–Author'),
            frame: {
              annotation: t('A–P–V–P–A：A₁ 經 P₁、V、P₂ 也連到 A₂，但語意變成「在同一會議發表」。同一個鄰居，不同的關係意義。', 'A–P–V–P–A: A₁ also reaches A₂ via P₁, V, P₂ — but the semantics become "published at the same venue". Same neighbor, different meaning.'),
              scene: {
                panelLabel: '(b)', panelTitle: t('同會議作者', 'Same-venue authors'),
                highlightNodeIds: ['A1', 'P1', 'V', 'P2', 'A2'],
                highlightEdgeKeys: ['A1->P1', 'P1->V', 'P2->V', 'A2->P2'],
                notation: 'A → P → V ← P ← A',
              },
            },
          },
        ],
        discovery: t(
          'Meta-path 把「領域知識」寫進架構：選哪些路徑，等於告訴模型哪些語意重要。力量來自人工設計，限制也來自人工設計，沒寫下的路徑，模型永遠看不見。',
          'Meta-paths write domain knowledge into the architecture: choosing paths tells the model which semantics matter. The power comes from hand design, and so does the limit — a path nobody wrote down is invisible to the model.',
        ),
      },
    },
    {
      id: 'l12-s6',
      category: 'mechanism',
      shortLabel: t('HAN 雙層注意力', 'HAN two-level attention'),
      title: t('切換 HAN 注意力：節點層 vs 語意層', 'Flip HAN attention: node level vs semantic level'),
      body: [
        t(
          'HAN 用兩層注意力：節點層決定「這條 meta-path 下，哪個鄰居重要」，語意層決定「哪條 meta-path 重要」。切換兩層看分工。',
          'HAN uses two levels of attention: node-level decides which neighbor matters along a meta-path; semantic-level decides which meta-path matters. Flip between the levels.',
        ),
      ],
      scene: hetScene({
        highlightNodeIds: ['A1', 'A2'],
        caption: t('HAN（2019）：節點層 + 語意層注意力', 'HAN (2019): node-level + semantic-level attention'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l12-i6',
        conceptTag: 'han-attention',
        goal: t('兩層注意力都看過', 'See both attention levels'),
        modes: [
          {
            id: 'node',
            label: t('(a) 節點層注意力', '(a) Node-level attention'),
            frame: {
              annotation: t('節點層：在 A–P–A 路徑下，A₁ 對鄰居 A₂ 給出權重 α。合作越密切的共同作者，權重越高，和 GAT 的注意力同理，但只在同類型鄰居間比較。', 'Node-level: along A–P–A, A₁ assigns weight α to neighbor A₂. Closer collaborators weigh more — like GAT attention, but compared only among same-type neighbors.'),
              scene: {
                panelLabel: '(a)',
                highlightNodeIds: ['A1', 'P2', 'A2'],
                highlightEdgeKeys: ['A1->P2', 'A2->P2'],
                messages: [{ from: 'A2', to: 'P2' }, { from: 'P2', to: 'A1' }],
                notation: 'α_A1,A2 along A–P–A',
              },
            },
          },
          {
            id: 'semantic',
            label: t('(b) 語意層注意力', '(b) Semantic-level attention'),
            frame: {
              annotation: t('語意層：模型比較 A–P–A 與 A–P–V–P–A 兩種鄰居表示，學出權重 β。若任務是預測合作，共同作者路徑的 β 會變大。', 'Semantic-level: the model compares the A–P–A and A–P–V–P–A representations and learns weights β. If the task is predicting collaboration, the co-author path’s β grows.'),
              scene: {
                panelLabel: '(b)',
                highlightNodeIds: ['A1', 'P1', 'V', 'P2', 'A2'],
                notation: 'h_A1 = β_APA·h_APA + β_APVPA·h_APVPA',
              },
            },
          },
        ],
        discovery: t(
          'HAN 的雙層注意力回答了「誰重要」和「哪種語意重要」兩個問題。但 meta-path 仍要人工定義，下一步的 HGT 把類型直接放進注意力，讓模型自己學。',
          'HAN’s two-level attention answers "who matters" and "which semantics matter". But meta-paths still need hand design — next, HGT puts types directly inside attention and lets the model learn.',
        ),
      },
    },
    {
      id: 'l12-s7',
      category: 'mechanism',
      shortLabel: t('HGT 類型感知', 'HGT type-aware'),
      title: t('拖動 HGT 一層：類型如何進入注意力', 'Scrub one HGT layer: how types enter attention'),
      body: [
        t(
          'HGT（Hu 等人，2020）不再需要 meta-path：節點類型與邊類型直接參與注意力與訊息計算。拖動看 P₁ 如何接收三種訊息。',
          'HGT (Hu et al., 2020) drops meta-paths: node types and edge types enter the attention and message computation directly. Scrub to see P₁ receive three kinds of messages.',
        ),
      ],
      scene: hetScene({
        highlightNodeIds: ['P1'],
        caption: t('HGT（2020）：類型感知的注意力與訊息', 'HGT (2020): type-aware attention and messages'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l12-i7',
        conceptTag: 'hgt',
        goal: t('拖到最後：P₁ 完成類型感知更新', 'Scrub to the end: P₁ completes its type-aware update'),
        frames: [
          {
            label: t('(a) 類型嵌入', '(a) Type embeddings'),
            annotation: t('每個節點先依類型投影：作者、論文、會議各用自己的矩陣，把不同特徵空間對齊到同一個空間。', 'Each node is first projected by its type: authors, papers, and venues use separate matrices, aligning different feature spaces into one.'),
            scene: {
              panelLabel: '(a)', panelTitle: t('依類型投影', 'Type-wise projection'),
              highlightNodeIds: ['A1', 'P1', 'V'],
              notation: 'h_v = W_{type(v)} · x_v',
            },
          },
          {
            label: t('(b) 類型感知注意力', '(b) Type-aware attention'),
            annotation: t('注意力分數同時看節點與邊類型：A₁—writes→P₁ 的權重，和 P₂—cites→P₁ 用不同的參數計算。關係語意進了 α 本身。', 'Attention scores depend on node and edge types together: the weight of A₁—writes→P₁ is computed with different parameters than P₂—cites→P₁. Relation semantics enter α itself.'),
            scene: {
              panelLabel: '(b)', panelTitle: t('注意力含類型', 'Attention with types'),
              highlightNodeIds: ['P1', 'A1', 'P2', 'P3'],
              highlightEdgeKeys: ['A1->P1', 'P2->P1', 'P3->P1'],
              notation: 'α ∝ exp( q_{τ(s)} · W_{φ(e)} · k_{τ(t)} )',
            },
          },
          {
            label: t('(c) 類型感知訊息', '(c) Type-aware messages'),
            annotation: t('訊息本身也依邊類型變換：writes 傳來的向量和 cites 傳來的向量，經過不同的訊息矩陣。', 'Messages are also transformed by edge type: the vector arriving via writes and the one via cites pass through different message matrices.'),
            scene: {
              panelLabel: '(c)', panelTitle: t('訊息含類型', 'Messages with types'),
              highlightNodeIds: ['P1'],
              messages: [
                { from: 'A1', to: 'P1', tone: 'accent' },
                { from: 'P2', to: 'P1', tone: 'success' },
                { from: 'P3', to: 'P1', tone: 'success' },
              ],
              notation: 'm = MSG_{φ(e)}(h_s)',
            },
          },
          {
            label: t('(d) 依類型更新', '(d) Type-wise update'),
            annotation: t('最後 P₁ 用「論文類型」的更新函數整合訊息。同一個架構，三種節點各自有合身的參數，不需要人工 meta-path。', 'Finally P₁ integrates messages with the "paper-type" update function. One architecture, tailored parameters per node type — no hand-written meta-paths needed.'),
            scene: {
              panelLabel: '(d)', panelTitle: t('更新', 'Update'),
              highlightNodeIds: ['P1'],
              notation: 'h_P1 ← UPDATE_{paper}(h_P1, Σ α·m)',
            },
          },
        ],
        discovery: t(
          '從 R-GCN 的分關係權重、HAN 的 meta-path，到 HGT 的類型感知注意力：主線是「讓類型參與計算，而不是被聚合抹掉」。異質圖從此有了可擴展的通用架構。',
          'From R-GCN’s per-relation weights, through HAN’s meta-paths, to HGT’s type-aware attention, the storyline is one idea: let types participate in the computation instead of being erased by aggregation. Heterogeneous graphs gained a scalable, general architecture.',
        ),
      },
    },
    {
      id: 'l12-s8',
      category: 'case',
      shortLabel: t('KG 連結預測', 'KG link prediction'),
      title: t('補上一條邊：知識圖譜的連結預測', 'Complete an edge: link prediction on a knowledge graph'),
      body: [
        t(
          '知識圖譜的核心任務是補全缺失的事實：A₂ 會不會在 V 發表？虛線是候選邊。連上它，觀察 A₂ 的兩跳鄰域如何改變。',
          'The core KG task is completing missing facts: will A₂ publish at V? The dashed line is the candidate edge. Add it and watch A₂’s two-hop neighborhood change.',
        ),
      ],
      scene: hetScene({
        edges: [
          ...hetEdges,
          { from: 'A2', to: 'V', dashed: true, tone: 'accent', label: 'publishes-at?', directed: true },
        ],
        highlightNodeIds: ['A2', 'V'],
        caption: t('虛線：候選事實 A₂ —publishes-at→ V', 'Dashed: candidate fact A₂ —publishes-at→ V'),
      }),
      interaction: {
        kind: 'edge-editing',
        id: 'l12-i8',
        conceptTag: 'kg-link-prediction',
        goal: t('點 A₂ 再點 V，補上候選邊', 'Tap A₂, then V, to complete the candidate edge'),
        focusNodeId: 'A2',
        highlightHops: 2,
        goalCondition: { type: 'edge-present', pair: ['A2', 'V'] },
        initialAnnotation: t(
          '證據已經在圖裡：A₂ 的論文 P₂ 發表在 V，共同作者 A₁ 也在 V 發表。模型要學會從這類路徑推斷缺失邊。',
          'The evidence is already in the graph: A₂’s paper P₂ appeared at V, and co-author A₁ publishes at V too. The model must learn to infer missing edges from such paths.',
        ),
        changedAnnotation: t(
          '邊補上了。連結預測就是這樣評分的：對每個候選三元組 (A₂, publishes-at, V) 打分，排在前面的就是預測的事實。',
          'Edge completed. Link prediction scores exactly this: rank candidate triples (A₂, publishes-at, V), and the top-ranked ones are the predicted facts.',
        ),
        discovery: t(
          '藥物–疾病、實體–關係、推薦，KG 連結預測是異質圖最落地的應用。R-GCN 當初正是為它而生：先學節點表示，再用解碼器對三元組打分。',
          'Drug–disease, entity–relation, recommendation — KG link prediction is the most deployed heterogeneous-graph application. R-GCN was born for it: learn node representations first, then score triples with a decoder.',
        ),
      },
    },
    {
      id: 'l12-s9',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：類型不再被抹掉', 'Recap: types are no longer erased'),
      body: [
        t('點下面的句子回顧這一課。', 'Tap the lines to recap this lesson.'),
      ],
      notes: [
        {
          text: t('R-GCN（2018）：每種關係一個 W_r，基底分解共享參數、抑制爆炸。', 'R-GCN (2018): one W_r per relation, with basis decomposition sharing parameters to curb the explosion.'),
          nodeIds: ['A1', 'P1'],
          edgeKeys: ['A1->P1'],
        },
        {
          text: t('HAN（2019）：meta-path 定義語意鄰居，節點層 + 語意層雙注意力。', 'HAN (2019): meta-paths define semantic neighbors; node-level plus semantic-level attention.'),
          nodeIds: ['A1', 'P2', 'A2'],
          edgeKeys: ['A1->P2', 'A2->P2'],
        },
        {
          text: t('HGT（2020）：類型直接進入注意力與訊息，不再需要人工 meta-path。', 'HGT (2020): types enter attention and messages directly — no hand-written meta-paths.'),
          nodeIds: ['P1', 'V'],
          edgeKeys: ['P1->V'],
        },
      ],
      callout: {
        title: t('類型解決了，但圖還被假設是靜態的', 'Types are handled, but the graph is still assumed static'),
        body: t(
          '節點與邊的類型、語意都進了模型。但到目前為止，圖被當成一張不變的快照，現實的圖一直在變：邊不斷出現與消失，節點狀態隨時間演化。下一課，時間圖模型引入記憶與事件流，讓表示記住過去。',
          'Node and edge types and semantics are inside the model now. But so far the graph is treated as a frozen snapshot — real graphs keep changing: edges appear and vanish, node states evolve over time. Next lesson, temporal graph models add memory and event streams so representations remember the past.',
        ),
      },
      scene: hetScene({
        highlightNodeIds: ['P1'],
        messages: [
          { from: 'A1', to: 'P1' }, { from: 'P2', to: 'P1' },
        ],
        caption: t('異質圖：類型與語意參與每一次聚合', 'Heterogeneous graphs: types and semantics join every aggregation'),
      }),
    },
  ],
};
