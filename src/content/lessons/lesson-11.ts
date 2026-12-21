import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 11 — GIN and the expressivity ceiling (Xu et al., 2019):
 * the 1-WL color-refinement test, why sum + MLP is injective while
 * mean / max lose multiset information, and where even WL goes blind
 * (regular graphs, cycle counting).
 */

const BLUE = '#c7d7f0';
const ORANGE = '#f3cf9f';
const GREEN = '#bfe0c8';
const ROSE = '#f2c4c4';
const GRAY = '#d9d9d9';
const PURPLE = '#d9c7f0';

/* WL playground: A–B–C–D chain with a leaf E on C.
 * Degrees: A=1, B=2, C=3, D=1, E=1. */
const wlPos: Record<string, [number, number]> = {
  A: [100, 200], B: [230, 200], C: [370, 200], D: [510, 200], E: [370, 330],
};
const wlEdges: Scene['edges'] = [
  { from: 'A', to: 'B' }, { from: 'B', to: 'C' },
  { from: 'C', to: 'D' }, { from: 'C', to: 'E' },
];
const wlNodes = (fills: Record<string, string>, subs: Record<string, string>): SceneNode[] =>
  Object.keys(wlPos).map((id) => ({
    id, x: wlPos[id][0], y: wlPos[id][1], label: id,
    sublabel: subs[id], fill: fills[id],
  }));

/* Two neighborhoods: X sees multiset {1, 1}, Y sees {1}. */
const pairNodes: SceneNode[] = [
  { id: 'X', x: 170, y: 210, label: 'X', sublabel: 'h_X = ?', tone: 'accent' },
  { id: 'x1', x: 80, y: 100, label: 'u₁', sublabel: 'h = 1', fill: BLUE },
  { id: 'x2', x: 260, y: 100, label: 'u₂', sublabel: 'h = 1', fill: BLUE },
  { id: 'Y', x: 470, y: 210, label: 'Y', sublabel: 'h_Y = ?', tone: 'accent' },
  { id: 'y1', x: 470, y: 100, label: 'u₃', sublabel: 'h = 1', fill: GREEN },
];
const pairEdges: Scene['edges'] = [
  { from: 'X', to: 'x1' }, { from: 'X', to: 'x2' }, { from: 'Y', to: 'y1' },
];
const pairWith = (x: string, y: string): SceneNode[] =>
  pairNodes.map((n) =>
    n.id === 'X' ? { ...n, sublabel: x } : n.id === 'Y' ? { ...n, sublabel: y } : n,
  );

/* Epsilon slider: center v (h = 1), neighbors sum to 2. */
const epsNodes = (total: string): SceneNode[] => [
  { id: 'v', x: 320, y: 210, label: 'v', sublabel: total, tone: 'accent' },
  { id: 'p', x: 170, y: 110, label: 'u₁', sublabel: 'h = 1', fill: BLUE },
  { id: 'q', x: 470, y: 110, label: 'u₂', sublabel: 'h = 1', fill: BLUE },
  { id: 'r', x: 320, y: 340, label: 'u₃', sublabel: 'h = 0', fill: GRAY },
];
const epsEdges: Scene['edges'] = [
  { from: 'v', to: 'p' }, { from: 'v', to: 'q' }, { from: 'v', to: 'r' },
];
/* h_v = (1 + ε)·1 + (1 + 1 + 0) = 3 + ε */
const epsFrames: Record<number, { total: string; selfPct: number; note: ReturnType<typeof t> }> = {
  0: { total: 'h = 3.0', selfPct: 33, note: t('ε = 0：自己和每個鄰居同權重，h_v = 1 + 2 = 3。', 'ε = 0: you weigh the same as each neighbor, h_v = 1 + 2 = 3.') },
  0.5: { total: 'h = 3.5', selfPct: 43, note: t('ε = 0.5：自己的權重變成 1.5，h_v = 1.5 + 2 = 3.5。', 'ε = 0.5: your weight becomes 1.5, h_v = 1.5 + 2 = 3.5.') },
  1: { total: 'h = 4.0', selfPct: 50, note: t('ε = 1：自己佔一半，h_v = 2 + 2 = 4。繼續拉，看自己完全主導會怎樣。', 'ε = 1: you are half the total, h_v = 2 + 2 = 4. Keep dragging to see self-dominance.') },
  1.5: { total: 'h = 4.5', selfPct: 56, note: t('ε = 1.5：h_v = 2.5 + 2 = 4.5，鄰居的聲音越來越小。', 'ε = 1.5: h_v = 2.5 + 2 = 4.5; the neighbors’ voice fades.') },
  2: { total: 'h = 5.0', selfPct: 60, note: t('ε = 2：自己權重 3，h_v = 3 + 2 = 5。ε 讓模型自己決定「我」和「鄰居」的相對重要性。', 'ε = 2: your weight is 3, h_v = 3 + 2 = 5. ε lets the model decide how much "me" counts versus "them".') },
};

/* Regular graphs WL cannot separate: C6 cycle vs two triangles. */
const regNodes: SceneNode[] = [
  { id: 'a1', x: 180, y: 80, label: 'a₁', fill: BLUE },
  { id: 'a2', x: 275, y: 140, label: 'a₂', fill: BLUE },
  { id: 'a3', x: 275, y: 265, label: 'a₃', fill: BLUE },
  { id: 'a4', x: 180, y: 325, label: 'a₄', fill: BLUE },
  { id: 'a5', x: 85, y: 265, label: 'a₅', fill: BLUE },
  { id: 'a6', x: 85, y: 140, label: 'a₆', fill: BLUE },
  { id: 'b1', x: 430, y: 80, label: 'b₁', fill: ORANGE },
  { id: 'b2', x: 525, y: 140, label: 'b₂', fill: ORANGE },
  { id: 'b3', x: 478, y: 225, label: 'b₃', fill: ORANGE },
  { id: 'b4', x: 430, y: 300, label: 'b₄', fill: ORANGE },
  { id: 'b5', x: 540, y: 330, label: 'b₅', fill: ORANGE },
  { id: 'b6', x: 565, y: 235, label: 'b₆', fill: ORANGE },
];
const regEdges: Scene['edges'] = [
  { from: 'a1', to: 'a2' }, { from: 'a2', to: 'a3' }, { from: 'a3', to: 'a4' },
  { from: 'a4', to: 'a5' }, { from: 'a5', to: 'a6' }, { from: 'a6', to: 'a1' },
  { from: 'b1', to: 'b2' }, { from: 'b2', to: 'b3' }, { from: 'b3', to: 'b1' },
  { from: 'b4', to: 'b5' }, { from: 'b5', to: 'b6' }, { from: 'b6', to: 'b4' },
];

export const lesson11: Lesson = {
  id: 'lesson-11',
  steps: [
    {
      id: 'l11-s1',
      category: 'problem',
      shortLabel: t('上限問題', 'The ceiling question'),
      title: t('拖動 WL 輪次：顏色如何一輪輪分裂', 'Scrub WL rounds: how colors split round by round'),
      body: [
        t(
          '任務清單變長了，但訊息傳遞的理論上限在哪？Xu 等人（2019）借用圖同構測試的 Weisfeiler–Lehman（WL）顏色精煉：每輪依「鄰居顏色的多重集」重新上色。拖動看它運作。',
          'The task list grew — but where is message passing’s theoretical ceiling? Xu et al. (2019) borrowed the Weisfeiler–Lehman (WL) color refinement from graph-isomorphism testing: each round, recolor by the multiset of neighbor colors. Scrub it.',
        ),
      ],
      scene: {
        nodes: wlNodes({ A: GRAY, B: GRAY, C: GRAY, D: GRAY, E: GRAY },
          { A: 'c₀', B: 'c₀', C: 'c₀', D: 'c₀', E: 'c₀' }),
        edges: wlEdges,
        notation: 'c_v^(k+1) = HASH(c_v^(k), {{c_u^(k)}})',
        caption: t('1-WL 顏色精煉：顏色 = 結構指紋', '1-WL color refinement: color as structural fingerprint'),
      },
      interaction: {
        kind: 'timeline-scrub',
        id: 'l11-i1',
        conceptTag: 'wl-refinement',
        goal: t('拖到顏色穩定、不再分裂', 'Scrub until colors stabilize and stop splitting'),
        frames: [
          {
            label: t('第 0 輪', 'Round 0'),
            annotation: t('起點：所有節點同色 c₀，還沒看過任何結構。', 'Start: every node is color c₀ — no structure seen yet.'),
            scene: { panelLabel: '(a)', notation: 'all c₀' },
          },
          {
            label: t('第 1 輪', 'Round 1'),
            annotation: t('依鄰居數量分裂：葉子 A、D、E（度 1）同色，B（度 2）一色，C（度 3）一色。顏色編碼了度數。', 'Split by neighbor count: leaves A, D, E (degree 1) share a color, B (degree 2) another, C (degree 3) another. Color now encodes degree.'),
            scene: {
              panelLabel: '(b)',
              nodes: wlNodes(
                { A: BLUE, B: ORANGE, C: ROSE, D: BLUE, E: BLUE },
                { A: 'deg 1', B: 'deg 2', C: 'deg 3', D: 'deg 1', E: 'deg 1' },
              ),
              notation: 'colors by degree',
            },
          },
          {
            label: t('第 2 輪', 'Round 2'),
            annotation: t('看鄰居的多重集：A 的鄰居是 {deg2}，D、E 的鄰居是 {deg3}，A 從葉子群分裂出來。B 看 {1,3}，C 看 {2,1,1}，各自獨一無二。', 'Look at neighbor multisets: A sees {deg2} while D, E see {deg3} — A splits from the leaves. B sees {1,3}, C sees {2,1,1}; each is now unique.'),
            scene: {
              panelLabel: '(c)',
              nodes: wlNodes(
                { A: GREEN, B: ORANGE, C: ROSE, D: BLUE, E: BLUE },
                { A: 'N={2}', B: 'N={1,3}', C: 'N={2,1,1}', D: 'N={3}', E: 'N={3}' },
              ),
              notation: 'colors by neighbor multiset',
            },
          },
          {
            label: t('第 3 輪', 'Round 3'),
            annotation: t('D 和 E 依然同色，它們在結構上真的對稱，永遠分不開。顏色穩定了：這就是 WL 給這張圖的完整指紋。', 'D and E stay the same color — they are genuinely symmetric and can never split. Colors have stabilized: this is WL’s complete fingerprint of the graph.'),
            scene: {
              panelLabel: '(d)',
              nodes: wlNodes(
                { A: GREEN, B: PURPLE, C: ROSE, D: BLUE, E: BLUE },
                { A: 'c_A', B: 'c_B', C: 'c_C', D: 'c_DE', E: 'c_DE' },
              ),
              highlightNodeIds: ['D', 'E'],
              notation: 'stable: 4 colors',
            },
          },
        ],
        discovery: t(
          'WL 每輪做的事，和訊息傳遞一模一樣：聚合鄰居、更新自己。差別只在 WL 用完美的雜湊（不丟任何資訊），GNN 用可學習的函數。於是問題變成：GNN 的聚合能不能像雜湊一樣不丟資訊？',
          'Each WL round does exactly what message passing does: aggregate neighbors, update yourself. The only difference: WL uses a perfect hash (loses nothing), a GNN uses a learnable function. So the question becomes: can a GNN’s aggregation lose nothing, like the hash?',
        ),
      },
    },
    {
      id: 'l11-s2',
      category: 'explore',
      shortLabel: t('mean 丟資訊', 'Mean loses information'),
      title: t('切換聚合：{1,1} 和 {1} 誰分得出來？', 'Flip the aggregator: who separates {1, 1} from {1}?'),
      body: [
        t(
          'X 的鄰居多重集是 {1, 1}，Y 的是 {1}，結構不同。切換聚合方式，看 X、Y 的新表示是否不同。',
          'X’s neighbor multiset is {1, 1}; Y’s is {1} — different structures. Flip the aggregator and see whether X and Y end up with different representations.',
        ),
      ],
      scene: {
        nodes: pairNodes,
        edges: pairEdges,
        notation: 'N(X) = {1, 1},  N(Y) = {1}',
        caption: t('兩個不同的鄰居多重集', 'Two different neighbor multisets'),
      },
      interaction: {
        kind: 'toggle-compare',
        id: 'l11-i2',
        conceptTag: 'injective-aggregation',
        goal: t('三種聚合都試過', 'Try all three aggregators'),
        modes: [
          {
            id: 'mean',
            label: t('(a) mean', '(a) Mean'),
            frame: {
              annotation: t('mean：X = (1+1)/2 = 1，Y = 1。分不出來，mean 丟掉了「有幾個鄰居」。GCN 用的正規化平均有同樣的盲點。', 'Mean: X = (1+1)/2 = 1, Y = 1. Indistinguishable — mean discards how many neighbors there were. GCN’s normalized mean has the same blind spot.'),
              scene: { panelLabel: '(a)', nodes: pairWith('h_X = 1', 'h_Y = 1'), notation: 'mean{1,1} = mean{1} = 1' },
            },
          },
          {
            id: 'max',
            label: t('(b) max', '(b) Max'),
            frame: {
              annotation: t('max：X = 1，Y = 1。最大值只看最突出者，多一個鄰居完全無感。', 'Max: X = 1, Y = 1. Max sees only the standout; an extra neighbor changes nothing.'),
              scene: { panelLabel: '(b)', nodes: pairWith('h_X = 1', 'h_Y = 1'), notation: 'max{1,1} = max{1} = 1' },
            },
          },
          {
            id: 'sum',
            label: t('(c) sum', '(c) Sum'),
            frame: {
              annotation: t('sum：X = 2，Y = 1。分開了！加總保留了多重集的完整資訊，這正是上一課 sum readout 分得出圖大小的同一原因。', 'Sum: X = 2, Y = 1. Separated! Sum preserves the full multiset information — the same reason sum readout could tell graph sizes apart last lesson.'),
              scene: { panelLabel: '(c)', nodes: pairWith('h_X = 2', 'h_Y = 1'), highlightNodeIds: ['X', 'Y'], notation: 'sum{1,1} = 2 ≠ sum{1} = 1' },
            },
          },
        ],
        discovery: t(
          '關鍵詞是單射（injective）：不同輸入必須給出不同輸出。mean 和 max 不是單射，sum（配上適當的編碼）可以是。表達能力的差距，就藏在聚合函數裡。',
          'The keyword is injective: different inputs must give different outputs. Mean and max are not injective; sum (with suitable encoding) can be. The expressivity gap hides inside the aggregator.',
        ),
      },
    },
    {
      id: 'l11-s3',
      category: 'mechanism',
      shortLabel: t('GIN 公式', 'The GIN formula'),
      title: t('切換 GCN / GIN：同一對鄰域，兩種命運', 'Flip GCN / GIN: same neighborhoods, two fates'),
      body: [
        t(
          'Xu 等人（2019）的 GIN 把發現做成架構：加總鄰居、加上 (1+ε) 倍的自己、再過一個 MLP。切換 GCN 與 GIN，看 X、Y 的命運。',
          'Xu et al.’s (2019) GIN turns the finding into an architecture: sum the neighbors, add (1+ε) times yourself, pass through an MLP. Flip between GCN and GIN and watch X and Y.',
        ),
      ],
      code: 'h_v^(k) = MLP^(k)( (1 + ε^(k)) · h_v^(k-1) + Σ_{u ∈ N(v)} h_u^(k-1) )',
      scene: {
        nodes: pairNodes,
        edges: pairEdges,
        notation: 'GIN: sum + MLP',
        caption: t('GIN：單射聚合達到 WL 上限', 'GIN: injective aggregation reaches the WL ceiling'),
      },
      interaction: {
        kind: 'toggle-compare',
        id: 'l11-i3',
        conceptTag: 'gin-vs-gcn',
        goal: t('GCN 與 GIN 都看過', 'See both GCN and GIN'),
        modes: [
          {
            id: 'gcn',
            label: t('(a) GCN', '(a) GCN'),
            frame: {
              annotation: t('GCN 正規化平均：X 和 Y 都得到 1。結構明明不同，表示卻相同，後面的層再也補不回來。', 'GCN’s normalized mean: X and Y both get 1. Different structures, identical representations — no later layer can recover the difference.'),
              scene: { panelLabel: '(a)', nodes: pairWith('h_X = 1', 'h_Y = 1'), notation: 'GCN: h_X = h_Y' },
            },
          },
          {
            id: 'gin',
            label: t('(b) GIN', '(b) GIN'),
            frame: {
              annotation: t('GIN 加總後過 MLP：X 得到 MLP(2)，Y 得到 MLP(1)。MLP 能學會把不同總和映到不同輸出，單射達成，和 WL 雜湊一樣不丟資訊。', 'GIN sums, then applies an MLP: X gets MLP(2), Y gets MLP(1). The MLP can learn to map different sums to different outputs — injectivity achieved, losing nothing, like the WL hash.'),
              scene: { panelLabel: '(b)', nodes: pairWith('h_X = MLP(2)', 'h_Y = MLP(1)'), highlightNodeIds: ['X', 'Y'], notation: 'GIN: h_X ≠ h_Y' },
            },
          },
        ],
        discovery: t(
          '定理：GIN 的分辨能力恰好等於 1-WL，標準訊息傳遞的理論上限。不是「大概」，是證明出來的天花板。GIN 因此成為圖分類的強力基準。',
          'The theorem: GIN’s distinguishing power equals 1-WL exactly — the theoretical ceiling of standard message passing. Not approximately; a proven ceiling. GIN became a strong baseline for graph classification because of it.',
        ),
      },
    },
    {
      id: 'l11-s4',
      category: 'explore',
      shortLabel: t('ε 自我權重', 'ε self-weight'),
      title: t('拉動 ε：自己在更新中佔多少？', 'Drag ε: how much do you count in your own update?'),
      body: [
        t(
          'GIN 公式裡的 ε 控制自己的權重。v 的 h = 1，鄰居總和是 2。拉動 ε，看 h_v 如何變化。',
          'The ε in GIN’s formula controls your own weight. v has h = 1; neighbors sum to 2. Drag ε and watch h_v change.',
        ),
      ],
      scene: {
        nodes: epsNodes('h = 3.0'),
        edges: epsEdges,
        notation: 'h_v = (1 + ε)·1 + 2',
        caption: t('ε：自己 vs 鄰居的相對權重', 'ε: your weight versus your neighbors’'),
      },
      interaction: {
        kind: 'slider-experiment',
        id: 'l11-i4',
        conceptTag: 'gin-epsilon',
        goal: t('把 ε 拉到最大，看自己主導更新', 'Drag ε to its maximum and watch yourself dominate'),
        paramLabel: t('自我權重 ε', 'Self-weight ε'),
        min: 0,
        max: 2,
        step: 0.5,
        initial: 0,
        valuePrefix: 'ε = ',
        goalAt: 2,
        meter: {
          label: t('自己佔 h_v 的比例', 'Your share of h_v'),
          values: Object.fromEntries(
            Object.entries(epsFrames).map(([k, v]) => [k, v.selfPct]),
          ),
        },
        frames: Object.fromEntries(
          Object.entries(epsFrames).map(([k, v]) => [
            k,
            {
              annotation: v.note,
              scene: { nodes: epsNodes(v.total), notation: `h_v = (1 + ${k})·1 + 2` },
            },
          ]),
        ),
        discovery: t(
          'ε 可以是固定常數，也可以學。它的存在保證「自己」和「鄰居」不會混為一談，這是單射證明裡的一個關鍵零件：中心節點必須能被區分出來。',
          'ε can be fixed or learned. Its presence guarantees "self" and "neighbors" never blur together — a key part of the injectivity proof: the center node must remain distinguishable.',
        ),
      },
    },
    {
      id: 'l11-s5',
      category: 'mechanism',
      shortLabel: t('Sum + MLP', 'Sum + MLP'),
      title: t('拖動時間軸：單射是怎麼拼出來的', 'Scrub the timeline: how injectivity is assembled'),
      body: [
        t(
          '為什麼「sum + MLP」能是單射，而「mean + MLP」不行？拖動看資訊在哪一步丟失、又在哪一步被保住。',
          'Why can "sum + MLP" be injective while "mean + MLP" cannot? Scrub to see where information is lost, and where it is preserved.',
        ),
      ],
      scene: {
        nodes: pairNodes,
        edges: pairEdges,
        notation: '{{h_u : u ∈ N(v)}}',
        caption: t('多重集 → 加總 → MLP：資訊的保存鏈', 'Multiset → sum → MLP: the chain of preservation'),
      },
      interaction: {
        kind: 'timeline-scrub',
        id: 'l11-i5',
        conceptTag: 'injective-chain',
        goal: t('拖到最後：看 MLP 如何保住差異', 'Scrub to the end: see how the MLP preserves the difference'),
        frames: [
          {
            label: t('(a) 多重集', '(a) Multisets'),
            annotation: t('起點：X 的多重集 {1, 1} 與 Y 的 {1} 是兩個不同的輸入。目標：輸出也必須不同。', 'Start: X’s multiset {1, 1} and Y’s {1} are two different inputs. Goal: outputs must differ too.'),
            scene: { panelLabel: '(a)', notation: '{1, 1} ≠ {1}' },
          },
          {
            label: t('(b) 加總', '(b) Sum'),
            annotation: t('加總後：2 ≠ 1，差異還在。（mean 在這一步就把兩者都變成 1，之後任何函數都救不回來。）', 'After summing: 2 ≠ 1, the difference survives. (Mean turns both into 1 at this step; no later function can undo that.)'),
            scene: { panelLabel: '(b)', nodes: pairWith('Σ = 2', 'Σ = 1'), notation: 'sum: 2 ≠ 1' },
          },
          {
            label: t('(c) MLP', '(c) MLP'),
            annotation: t('MLP 是通用函數逼近器：只要輸入不同，它就能學會給出不同輸出。sum 保住差異，MLP 負責把它編碼成好用的表示。', 'An MLP is a universal function approximator: given different inputs, it can learn different outputs. Sum preserves the difference; the MLP encodes it into a useful representation.'),
            scene: {
              panelLabel: '(c)', nodes: pairWith('MLP(2)', 'MLP(1)'),
              highlightNodeIds: ['X', 'Y'], notation: 'MLP(2) ≠ MLP(1)',
            },
          },
        ],
        discovery: t(
          '單射是一條鏈：聚合先保住差異，MLP 再編碼。鏈上任何一環丟了資訊（mean、max），後面再強的函數都補不回來。這是設計 GNN 時最實用的一課。',
          'Injectivity is a chain: aggregation preserves differences first, the MLP encodes them after. If any link discards information (mean, max), no later function, however powerful, can restore it. The most practical lesson in GNN design.',
        ),
      },
    },
    {
      id: 'l11-s6',
      category: 'explore',
      shortLabel: t('WL 的盲點', 'WL’s blind spot'),
      title: t('探測正則圖：WL 分不出的兩張圖', 'Probe regular graphs: two graphs WL cannot separate'),
      body: [
        t(
          '左邊是 6-環，右邊是兩個三角形，明顯不同的圖，但每個節點度數都是 2。點左右各一個節點，想想 WL 會看到什麼。',
          'Left: a 6-cycle. Right: two triangles — clearly different graphs, yet every node has degree 2. Tap a node on each side and consider what WL sees.',
        ),
      ],
      scene: {
        nodes: regNodes,
        edges: regEdges,
        panelLabel: '(a)',
        panelTitle: t('C₆ vs 兩個三角形', 'C₆ vs two triangles'),
        notation: 'every node: deg = 2',
        caption: t('正則圖：所有節點度數相同', 'Regular graphs: every node has the same degree'),
      },
      interaction: {
        kind: 'probe',
        id: 'l11-i6',
        conceptTag: 'wl-blind-spot',
        goal: t('左右兩張圖各探測至少一個節點', 'Probe at least one node in each graph'),
        minProbes: 2,
        targetNodeIds: ['a1', 'b1'],
        initialAnnotation: t('點節點：它的鄰居長什麼樣？兩張圖的每個節點，鄰居都一樣嗎？', 'Tap a node: what do its neighbors look like? Is every node’s neighborhood the same in both graphs?'),
        nodeNotes: {
          a1: t('a₁ 的鄰居 a₂、a₆ 度數都是 2。下一輪，它的鄰居顏色多重集是 {c, c}。', 'a₁’s neighbors a₂, a₆ both have degree 2. Next round, its neighbor-color multiset is {c, c}.'),
          b1: t('b₁ 的鄰居 b₂、b₃ 度數也都是 2，鄰居多重集同樣是 {c, c}，和 a₁ 完全一樣。', 'b₁’s neighbors b₂, b₃ also have degree 2; its multiset is likewise {c, c} — identical to a₁’s.'),
          a3: t('a₃ 和所有 a 節點一樣：度 2、鄰居度 2。WL 眼中，整張 C₆ 只有一種節點。', 'a₃ is like every a-node: degree 2, neighbors degree 2. To WL, all of C₆ is one kind of node.'),
          b5: t('b₅ 也一樣。兩個三角形在 WL 眼中和 C₆ 沒有任何區別，顏色直方圖完全相同。', 'b₅ too. To WL, the two triangles are indistinguishable from C₆ — identical color histograms.'),
        },
        discovery: t(
          '這就是上限的另一面：1-WL 分不出的圖，GIN 也分不出。C₆ 與兩個三角形在每輪都給出相同顏色，正則圖是訊息傳遞的盲點。',
          'The other face of the ceiling: whatever 1-WL cannot separate, GIN cannot either. C₆ and two triangles yield identical colors every round — regular graphs are message passing’s blind spot.',
        ),
      },
    },
    {
      id: 'l11-s7',
      category: 'explore',
      shortLabel: t('打破正則', 'Breaking regularity'),
      title: t('連一條弦：讓顏色開始分裂', 'Add a chord: make the colors start splitting'),
      body: [
        t(
          '在 C₆ 裡連上 a₁–a₄（虛線）。正則性一破，度數不再全同，觀察 a₁ 的兩跳鄰域。',
          'Connect a₁–a₄ inside C₆ (dashed). Once regularity breaks, degrees differ — watch a₁’s two-hop neighborhood.',
        ),
      ],
      scene: {
        nodes: regNodes.slice(0, 6),
        edges: [
          ...regEdges.slice(0, 6),
          { from: 'a1', to: 'a4', dashed: true, tone: 'accent', label: 'chord?' },
        ],
        highlightNodeIds: ['a1', 'a4'],
        notation: 'C₆ + chord',
        caption: t('虛線：候選弦 a₁–a₄，打破正則性', 'Dashed: candidate chord a₁–a₄, breaking regularity'),
      },
      interaction: {
        kind: 'edge-editing',
        id: 'l11-i7',
        conceptTag: 'breaking-regularity',
        goal: t('點 a₁ 再點 a₄，連上這條弦', 'Tap a₁, then a₄, to add the chord'),
        focusNodeId: 'a1',
        highlightHops: 2,
        goalCondition: { type: 'edge-present', pair: ['a1', 'a4'] },
        initialAnnotation: t(
          '現在每個節點度數都是 2，WL 只能給一種顏色。連上弦之後，誰的度數先變？',
          'Right now every degree is 2 and WL can only assign one color. Once the chord exists, whose degree changes first?',
        ),
        changedAnnotation: t(
          'a₁、a₄ 度數變 3，其餘仍是 2，第一輪顏色就分裂了，之後一輪輪傳播。結構差異一旦進入度數，WL 就抓得住。',
          'a₁ and a₄ now have degree 3, the rest still 2 — colors split in round one and propagate from there. Once a structural difference reaches the degrees, WL can grip it.',
        ),
        discovery: t(
          '盲點的本質：WL（和 GNN）只看得到「鄰居多重集的迭代」。差異若不反映在這個迭代裡，像正則圖的環結構，就永遠看不見。',
          'The essence of the blind spot: WL (and GNNs) see only the iteration of neighbor multisets. A difference that never shows up in that iteration — like cycle structure in regular graphs — stays invisible forever.',
        ),
      },
    },
    {
      id: 'l11-s8',
      category: 'case',
      shortLabel: t('數環的極限', 'Counting cycles'),
      title: t('切換視角：顏色相同，環卻不同', 'Flip the view: same colors, different cycles'),
      body: [
        t(
          '化學上環的數量與大小至關重要。切換「WL 看到的」與「實際的環」，看上限如何咬人。',
          'In chemistry, the number and size of cycles matter enormously. Flip between what WL sees and the actual cycles to feel where the ceiling bites.',
        ),
      ],
      scene: {
        nodes: regNodes,
        edges: regEdges,
        notation: 'histogram: {c: 6} = {c: 6}',
        caption: t('相同顏色直方圖，不同的環結構', 'Identical color histograms, different cycle structure'),
      },
      metrics: [
        { label: t('左圖的環', 'Left cycles'), value: '1 × C₆' },
        { label: t('右圖的環', 'Right cycles'), value: '2 × C₃' },
      ],
      interaction: {
        kind: 'toggle-compare',
        id: 'l11-i8',
        conceptTag: 'cycle-counting',
        goal: t('兩種視角都看過', 'See both views'),
        modes: [
          {
            id: 'wl',
            label: t('(a) WL / GIN 看到的', '(a) What WL / GIN sees'),
            frame: {
              annotation: t('兩邊都是 6 個同色節點，直方圖 {c: 6} 完全相同。Readout（不論 sum 或 mean）給出同一個 h_G。', 'Both sides: 6 same-colored nodes, histogram {c: 6}, identical. Readout — sum or mean — yields the same h_G.'),
              scene: { panelLabel: '(a)', notation: 'h_G(left) = h_G(right)' },
            },
          },
          {
            id: 'cycles',
            label: t('(b) 實際的環', '(b) The actual cycles'),
            frame: {
              annotation: t('左邊是一個 6-環，右邊是兩個 3-環。數環、數三角形這類子結構計數，標準訊息傳遞做不到，需要更高階的 WL 或子圖特徵。', 'Left is one 6-cycle; right is two 3-cycles. Counting cycles or triangles — substructure counting — is beyond standard message passing; it needs higher-order WL or subgraph features.'),
              scene: {
                panelLabel: '(b)',
                highlightNodeIds: ['b1', 'b2', 'b3'],
                highlightEdgeKeys: ['b1->b2', 'b2->b3', 'b3->b1'],
                notation: 'cycles: 1×C₆ vs 2×C₃',
              },
            },
          },
        ],
        discovery: t(
          '上限不是缺陷清單，而是地圖：它告訴我們哪些任務訊息傳遞天生做不到，必須加零件（子圖、位置編碼、高階方法）。知道天花板在哪，才能決定往哪突破。',
          'The ceiling is not a defect list but a map: it tells us which tasks message passing inherently cannot do, and where extra parts are needed (subgraphs, positional encodings, higher-order methods). Knowing where the ceiling is tells you where to break through.',
        ),
      },
    },
    {
      id: 'l11-s9',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：天花板已經量出來了', 'Recap: the ceiling has been measured'),
      body: [
        t('點下面的句子回顧這一課。', 'Tap the lines to recap this lesson.'),
      ],
      notes: [
        {
          text: t('1-WL 顏色精煉 = 完美雜湊版的訊息傳遞；它的分辨力是標準 GNN 的上限。', '1-WL color refinement is message passing with a perfect hash; its distinguishing power caps standard GNNs.'),
          nodeIds: ['a1', 'a2', 'a3'],
          edgeKeys: ['a1->a2', 'a2->a3'],
        },
        {
          text: t('mean / max 不是單射，丟掉多重集資訊；sum + MLP 是單射，GIN 因此達到 WL 上限。', 'Mean / max are not injective and discard multiset information; sum + MLP is injective, so GIN reaches the WL ceiling.'),
          nodeIds: ['b1', 'b2', 'b3'],
        },
        {
          text: t('正則圖與數環是盲點：差異不進入鄰居多重集迭代，就永遠看不見。', 'Regular graphs and cycle counting are blind spots: differences that never enter the neighbor-multiset iteration stay invisible.'),
          nodeIds: ['a4', 'a5', 'a6'],
        },
      ],
      callout: {
        title: t('上限清楚了，下一個假設呢？', 'The ceiling is clear — what about the next assumption?'),
        body: t(
          '理論上限清楚了，但真實圖還有一個假設沒被打破：到目前為止，所有節點和邊都被當成同一種類型。可是「作者—寫—論文」和「論文—引用—論文」根本是不同關係。下一課，R-GCN、HAN、HGT 讓節點與邊開始有類型與語意。',
          'The theoretical ceiling is clear, yet one assumption remains unbroken: so far, all nodes and edges are treated as the same type. But "author–writes–paper" and "paper–cites–paper" are fundamentally different relations. Next lesson, R-GCN, HAN, and HGT give nodes and edges types and semantics.',
        ),
      },
      scene: {
        nodes: regNodes,
        edges: regEdges,
        notation: 'GIN = 1-WL',
        caption: t('GIN 達到 1-WL 上限，也繼承了它的盲點', 'GIN reaches the 1-WL ceiling — and inherits its blind spots'),
      },
    },
  ],
};
