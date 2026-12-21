import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 15 — why GNNs cannot go deep or reach far. Three pathologies
 * of local aggregation, each produced by hand: over-smoothing measured
 * by Dirichlet energy (deeper than Lesson 3's color demo),
 * over-squashing at a bottleneck edge, and heterophily where
 * neighbors carry the opposite label. Remedies are operated too:
 * shortcut rewiring, ego-neighbor separation, residual / APPNP
 * teleport. Diffusion and energy are computed, not asserted.
 */

/* Two communities joined by a single bridge edge C–D. */
const comm: SceneNode[] = [
  { id: 'A', x: 110, y: 105, label: 'A', tone: 'accent' },
  { id: 'B', x: 110, y: 295, label: 'B' },
  { id: 'C', x: 245, y: 200, label: 'C' },
  { id: 'D', x: 395, y: 200, label: 'D' },
  { id: 'E', x: 530, y: 105, label: 'E' },
  { id: 'F', x: 530, y: 295, label: 'F' },
];
const commEdges = [
  { from: 'A', to: 'B' },
  { from: 'A', to: 'C' },
  { from: 'B', to: 'C' },
  { from: 'C', to: 'D' },
  { from: 'D', to: 'E' },
  { from: 'D', to: 'F' },
  { from: 'E', to: 'F' },
];

const scene = (over: Partial<Scene> = {}): Scene => ({
  nodes: comm,
  edges: commEdges,
  ...over,
});

/* Diffusion with optional teleport α back to the initial features
 * (α = 0: plain stacking; α > 0: APPNP-style residual). Node values
 * are class scores: left community +1 (blue), right −1 (orange). */
const startVal: Record<string, number> = { A: 1, B: 1, C: 1, D: -1, E: -1, F: -1 };
const adj: Record<string, string[]> = {};
for (const n of comm) adj[n.id] = [];
for (const e of commEdges) {
  adj[e.from].push(e.to);
  adj[e.to].push(e.from);
}
function diffuse(k: number, alpha = 0): Record<string, number> {
  let cur = { ...startVal };
  for (let s = 0; s < k; s++) {
    const nxt: Record<string, number> = {};
    for (const n of comm) {
      const nbs = adj[n.id];
      const mean = nbs.reduce((sum, id) => sum + cur[id], 0) / nbs.length;
      const mixed = 0.2 * cur[n.id] + 0.8 * mean;
      nxt[n.id] = (1 - alpha) * mixed + alpha * startVal[n.id];
    }
    cur = nxt;
  }
  return cur;
}
/** Dirichlet energy Σ_(u,v) (h_u − h_v)², as % of the initial energy. */
function energyPct(k: number, alpha = 0): number {
  const vals = diffuse(k, alpha);
  const energy = commEdges.reduce((sum, e) => sum + (vals[e.from] - vals[e.to]) ** 2, 0);
  const initial = commEdges.reduce(
    (sum, e) => sum + (startVal[e.from] - startVal[e.to]) ** 2,
    0,
  );
  return Math.round((energy / initial) * 100);
}
const BLUE: [number, number, number] = [66, 110, 180];
const ORANGE: [number, number, number] = [220, 120, 60];
const colored = (vals: Record<string, number>): SceneNode[] =>
  comm.map((n) => {
    const w = (vals[n.id] + 1) / 2; // 1 = blue, 0 = orange
    const rgb = BLUE.map((b, i) => Math.round(b * w + ORANGE[i] * (1 - w)));
    return {
      ...n,
      tone: 'default' as const,
      fill: `rgb(${rgb.join(',')})`,
      sublabel: vals[n.id].toFixed(2),
    };
  });

export const lesson15: Lesson = {
  id: 'lesson-15',
  steps: [
    {
      id: 'l15-s1',
      category: 'problem',
      shortLabel: t('能量量測平滑', 'Measuring smoothing'),
      title: t('拉動層數，用 Dirichlet 能量量測 over-smoothing', 'Drag depth and measure over-smoothing with Dirichlet energy'),
      body: [
        t(
          'Lesson 3 你看過顏色趨同；這一課把它量化。Dirichlet 能量 Σ(h_u−h_v)² 量測相鄰節點有多不同，拉動層數 K，看能量如何被每一層磨掉（Li et al., 2018；Oono & Suzuki, 2020）。',
          'In Lesson 3 you saw colors converge; here we quantify it. Dirichlet energy Σ(h_u−h_v)² measures how different neighbors are — drag depth K and watch each layer grind it down (Li et al., 2018; Oono & Suzuki, 2020).',
        ),
      ],
      scene: scene({
        nodes: colored(diffuse(0)),
        caption: t('兩個社群（藍 / 橙）由橋邊 C–D 連接；數值是類別分數', 'Two communities (blue / orange) joined by bridge C–D; values are class scores'),
        notation: 'E(h) = Σ_(u,v)∈E ‖h_u − h_v‖²',
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l15-i1',
        conceptTag: 'dirichlet-energy',
        goal: t('把層數拉到能量剩不到 10%', 'Drag depth until under 10% of the energy remains'),
        paramLabel: t('層數 K', 'Layers K'),
        min: 0,
        max: 8,
        step: 1,
        initial: 0,
        valuePrefix: 'K = ',
        goalAt: 6,
        meter: {
          label: t('Dirichlet 能量（%）', 'Dirichlet energy (%)'),
          values: Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => [k, energyPct(k)])),
        },
        frames: Object.fromEntries(
          [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => [
            k,
            {
              annotation:
                k === 0
                  ? t('K=0：能量 100%，全部集中在橋邊 C–D 的落差（+1 vs −1）。社群內部完全一致。', 'K=0: energy 100%, concentrated entirely in the drop across bridge C–D (+1 vs −1). Inside each community, perfect agreement.')
                  : k === 2
                    ? t(`K=2：能量剩 ${energyPct(k)}%。注意 C 與 D 先變灰，橋邊兩端最先被對方污染。`, `K=2: ${energyPct(k)}% of the energy remains. Note C and D gray first — the bridge endpoints are contaminated earliest.`)
                    : k >= 6
                      ? t(`K=${k}：能量只剩 ${energyPct(k)}%，所有節點趨近同一個值。理論上這是必然：每層聚合都在降能量，極限是常數向量。`, `K=${k}: only ${energyPct(k)}% remains and every node nears one value. Theory says this is inevitable: each aggregation layer lowers the energy, and the limit is a constant vector.`)
                      : t(
                          `K=${k}：能量剩 ${energyPct(k)}%。每一層都是一次低通濾波，把高頻的類別邊界磨平。`,
                          `K=${k}: ${energyPct(k)}% remains. Every layer is a low-pass filter, sanding down the high-frequency class boundary.`,
                        ),
              scene: {
                nodes: colored(diffuse(k)),
                notation: `K=${k} · E(h)/E(h⁽⁰⁾) = ${energyPct(k)}%`,
              },
              metrics: [{ label: t('Dirichlet 能量', 'Dirichlet energy'), value: `${energyPct(k)}%` }],
            },
          ]),
        ),
        discovery: t(
          '你量到的是 over-smoothing 的定理面：聚合 = 降 Dirichlet 能量，疊得越深、表示越接近常數，分類邊界隨之消失。這不是訓練技巧問題，是架構的數學性質。',
          'You measured the theorem side of over-smoothing: aggregation lowers Dirichlet energy, so deeper means closer to constant, and the class boundary dissolves. This is not a training trick issue — it is a mathematical property of the architecture.',
        ),
      },
    },
    {
      id: 'l15-s2',
      category: 'explore',
      shortLabel: t('遠處影響衰減', 'Distant influence decays'),
      title: t('探測鏈上節點：遠方的聲音有多小？', 'Probe the chain: how faint is a distant voice?'),
      body: [
        t(
          '疊不深的另一面是傳不遠。鏈上每個節點標了它對 P0 的影響力（Jacobian ∂h_P0/∂x_v 的示意大小）。點節點，從近到遠感受衰減。',
          'The flip side of "cannot go deep" is "cannot reach far". Each chain node is labeled with its influence on P0 (illustrative Jacobian size ∂h_P0/∂x_v). Tap nodes and feel the decay from near to far.',
        ),
      ],
      scene: {
        nodes: [0, 1, 2, 3, 4, 5].map((i) => ({
          id: `P${i}`,
          x: 80 + i * 96,
          y: 200,
          label: `P${i}`,
          sublabel: `∂=${(0.5 ** i).toFixed(2)}`,
          tone: i === 0 ? ('accent' as const) : ('default' as const),
        })),
        edges: [0, 1, 2, 3, 4].map((i) => ({ from: `P${i}`, to: `P${i + 1}` })),
        caption: t('影響力隨距離衰減：每多一跳，訊號被平均稀釋一次', 'Influence decays with distance: each extra hop dilutes the signal by averaging once more'),
        notation: 'sensitivity ∂h_P0/∂x_v ~ (1/2)^dist',
      },
      interaction: {
        kind: 'probe',
        id: 'l15-i2',
        conceptTag: 'sensitivity-decay',
        goal: t('探測 P0 與最遠的 P5，比較影響力', 'Probe P0 and the farthest node P5 to compare influence'),
        minProbes: 3,
        targetNodeIds: ['P0', 'P5'],
        initialAnnotation: t('點節點：看它的特徵對 P0 的表示有多大影響。', 'Tap a node: see how much its features influence P0’s representation.'),
        nodeNotes: {
          P0: t('P0 對自己的影響是 1.00，self-loop 與殘差讓自己永遠最大聲。', 'P0’s influence on itself is 1.00 — self-loops and residuals keep your own voice loudest.'),
          P1: t('P1 距離 1 跳，影響約 0.50：一層聚合就把它平均進來，份量可觀。', 'P1 is 1 hop away with influence ≈0.50: one aggregation layer averages it in with real weight.'),
          P2: t('P2 距離 2 跳，影響約 0.25。訊息經過 P1 時被再平均一次。', 'P2 is 2 hops away, influence ≈0.25. Its message gets averaged again while passing through P1.'),
          P3: t('P3 距離 3 跳，影響約 0.13。想讓它被聽見，得疊至少 3 層，但疊深又觸發上一步的平滑。', 'P3 is 3 hops away, influence ≈0.13. Hearing it needs at least 3 layers — but depth triggers the smoothing you just measured.'),
          P4: t('P4 距離 4 跳，影響約 0.06，幾乎被沿途的平均淹沒。', 'P4 is 4 hops away, influence ≈0.06 — nearly drowned by averaging along the way.'),
          P5: t('P5 距離 5 跳，影響約 0.03。長距離依賴在局部聚合下先天微弱：這是 over-squashing 的前兆，下一步看瓶頸如何讓它更糟。', 'P5 is 5 hops away, influence ≈0.03. Long-range dependence is inherently faint under local aggregation: the prelude to over-squashing, and next you see how a bottleneck makes it worse.'),
        },
        discovery: t(
          '影響力隨距離指數衰減，這是 Alon & Yahav（2021）用 Jacobian 量測 over-squashing 的方式。疊深能擴大感受野，卻同時平滑表示並稀釋遠方訊號，兩頭為難。',
          'Influence decays exponentially with distance — the Jacobian yardstick Alon & Yahav (2021) used to measure over-squashing. Depth widens the receptive field but smooths representations and dilutes distant signals: squeezed from both ends.',
        ),
      },
    },
    {
      id: 'l15-s3',
      category: 'explore',
      shortLabel: t('瓶頸與捷徑', 'Bottleneck and shortcut'),
      title: t('連一條捷徑：疏通 over-squashing 的瓶頸', 'Add a shortcut: relieve the over-squashing bottleneck'),
      body: [
        t(
          '兩個社群只靠橋邊 C–D 相連：右邊三個節點的訊息全要擠過這一條邊、壓進固定寬度的向量。連上虛線捷徑 A–F，親手疏通它。',
          'The two communities connect only through bridge C–D: all messages from the right three nodes squeeze through this one edge into a fixed-width vector. Connect the dashed shortcut A–F and relieve it yourself.',
        ),
      ],
      scene: scene({
        nodes: colored(diffuse(0)),
        edges: [
          ...commEdges.map((e) => (e.from === 'C' ? { ...e, label: 'bottleneck', tone: 'warn' as const } : e)),
          { from: 'A', to: 'F', label: 'shortcut?', dashed: true, tone: 'accent' },
        ],
        highlightNodeIds: ['C', 'D'],
        caption: t('瓶頸邊 C–D：跨社群訊息全部擠過一條邊', 'Bottleneck edge C–D: all cross-community messages squeeze through one edge'),
        notation: 'all cross messages → h_C, h_D (fixed width d)',
      }),
      interaction: {
        kind: 'edge-editing',
        id: 'l15-i3',
        conceptTag: 'over-squashing-rewiring',
        goal: t('點 A 再點 F，連上捷徑邊', 'Tap A, then F, to add the shortcut'),
        focusNodeId: 'A',
        highlightHops: 2,
        goalCondition: { type: 'edge-present', pair: ['A', 'F'] },
        initialAnnotation: t('A 兩跳內只有左社群。右社群的訊息要經 F→D→C→A 擠過橋邊，到 A 時早被壓扁。連上 A–F 試試。', 'Within two hops, A sees only the left community. Right-side messages must travel F→D→C→A through the bridge, arriving crushed. Try connecting A–F.'),
        changedAnnotation: t('捷徑連上：F 直接進入 A 的一跳鄰居，跨社群多了一條通道，橋邊的負載被分流。這類改圖操作叫 rewiring。', 'Shortcut added: F enters A’s 1-hop neighborhood directly, cross-community traffic gains a second channel, and the bridge load is shared. Editing the graph like this is called rewiring.'),
        discovery: t(
          'Over-squashing 的根源是圖拓撲：指數成長的感受野擠進固定寬度，又被瓶頸邊卡住。Rewiring（加捷徑邊、曲率修復）直接改拓撲，是對症的解法之一。',
          'Over-squashing is rooted in topology: an exponentially growing receptive field squeezed into fixed width, throttled by bottleneck edges. Rewiring — adding shortcuts, repairing curvature — edits the topology itself, a treatment aimed at the cause.',
        ),
      },
    },
    {
      id: 'l15-s4',
      category: 'mechanism',
      shortLabel: t('感受野爆炸', 'Receptive-field explosion'),
      title: t('拖動跳數：感受野爆炸，寬度卻固定', 'Scrub hops: the field explodes, the width does not'),
      body: [
        t(
          '為什麼擠壓不可避免？拖動跳數，看 A 的感受野節點數如何成長，而表示寬度 d 始終不變。',
          'Why is the squeeze unavoidable? Scrub the hop count and watch A’s receptive field grow while the representation width d stays fixed.',
        ),
      ],
      scene: scene({
        nodes: colored(diffuse(0)),
        highlightNodeIds: ['A'],
        caption: t('感受野指數成長 vs 固定寬度向量：擠壓的算術', 'Exponential receptive field vs fixed-width vector: the arithmetic of squashing'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l15-i4',
        conceptTag: 'receptive-field-explosion',
        goal: t('拖到第 3 跳，看完整張圖擠進一個向量', 'Scrub to hop 3, where the whole graph squeezes into one vector'),
        frames: [
          {
            label: t('0 跳', '0 hops'),
            annotation: t('A 只裝自己：1 個節點的資訊，寬度 d 綽綽有餘。', 'A holds only itself: one node’s information, width d to spare.'),
            scene: { highlightNodeIds: ['A'], notation: 'field = 1 node → d dims' },
            metrics: [{ label: t('感受野', 'Receptive field'), value: '1 node' }],
          },
          {
            label: t('1 跳', '1 hop'),
            annotation: t('1 跳：B、C 進來，3 個節點。還很寬裕。', '1 hop: B and C enter — 3 nodes. Still comfortable.'),
            scene: {
              highlightNodeIds: ['A', 'B', 'C'],
              messages: [{ from: 'B', to: 'A' }, { from: 'C', to: 'A' }],
              notation: 'field = 3 nodes → d dims',
            },
            metrics: [{ label: t('感受野', 'Receptive field'), value: '3 nodes' }],
          },
          {
            label: t('2 跳', '2 hops'),
            annotation: t('2 跳：經 C 跨過橋邊，D 進來，但 D 的訊息要先被壓進 C 的向量，才能傳給 A。瓶頸在這裡咬人。', '2 hops: D enters via C across the bridge — but D’s message must first compress into C’s vector before reaching A. The bottleneck bites here.'),
            scene: {
              highlightNodeIds: ['A', 'B', 'C', 'D'],
              messages: [{ from: 'D', to: 'C', tone: 'warn' }, { from: 'C', to: 'A' }],
              notation: 'field = 4 nodes → d dims (via bottleneck)',
            },
            metrics: [{ label: t('感受野', 'Receptive field'), value: '4 nodes' }],
          },
          {
            label: t('3 跳', '3 hops'),
            annotation: t('3 跳：整張圖 6 個節點全擠進 A 的一個 d 維向量。在真實圖上這是 1→4→16→64 的指數成長壓進固定寬度，遠方訊息必然互相覆寫。', '3 hops: all 6 nodes squeeze into A’s single d-dimensional vector. On real graphs this is 1→4→16→64 exponential growth into fixed width — distant messages inevitably overwrite each other.'),
            scene: {
              highlightNodeIds: ['A', 'B', 'C', 'D', 'E', 'F'],
              messages: [{ from: 'E', to: 'D', tone: 'warn' }, { from: 'F', to: 'D', tone: 'warn' }],
              notation: 'field = 6 nodes → d dims (fixed!)',
            },
            metrics: [{ label: t('感受野', 'Receptive field'), value: '6 nodes → d dims' }],
          },
        ],
        discovery: t(
          '擠壓的算術：感受野隨跳數指數成長，表示寬度卻固定。加寬 d 只是延後問題；改拓撲（rewiring）、加捷徑、或換全域注意力（Lesson 17）才是結構性的回答。',
          'The arithmetic of squashing: the receptive field grows exponentially with hops while width stays fixed. Widening d only postpones it; changing topology (rewiring), adding shortcuts, or switching to global attention (Lesson 17) are the structural answers.',
        ),
      },
    },
    {
      id: 'l15-s5',
      category: 'problem',
      shortLabel: t('異配圖', 'Heterophily'),
      title: t('切換圖的性格：鄰居同類，還是異類？', 'Flip the graph’s character: same-class or opposite-class neighbors?'),
      body: [
        t(
          '聚合默默假設 homophily：鄰居多半同類。但詐騙者連向受害者、論文引用不同領域，heterophily 圖上鄰居恰恰異類。切換比較聚合的下場。',
          'Aggregation quietly assumes homophily: neighbors mostly share your class. But fraudsters link to victims and papers cite other fields — in heterophilic graphs neighbors are precisely the opposite class. Flip and compare what aggregation does.',
        ),
      ],
      scene: scene({
        caption: t('Homophily vs heterophily：聚合的隱含假設', 'Homophily vs heterophily: aggregation’s hidden assumption'),
        notation: 'homophily ratio h = P(y_u = y_v | (u,v)∈E)',
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l15-i5',
        conceptTag: 'heterophily',
        goal: t('兩種圖都看過', 'See both graph types'),
        modes: [
          {
            id: 'homophily',
            label: t('(a) 同配圖', '(a) Homophilic'),
            frame: {
              annotation: t('鄰居同類（h≈1）：聚合像投票，A 的藍色被鄰居強化。GCN 在這種圖上如魚得水，引文網路大多如此。', 'Neighbors share the class (h≈1): aggregation acts like voting and A’s blue is reinforced. GCN thrives here — citation networks mostly look like this.'),
              scene: {
                panelLabel: '(a)',
                nodes: colored({ A: 1, B: 1, C: 0.8, D: -0.8, E: -1, F: -1 }),
                highlightNodeIds: ['A'],
                messages: [{ from: 'B', to: 'A' }, { from: 'C', to: 'A' }],
                notation: 'h ≈ 1 · aggregation = denoising',
              },
            },
          },
          {
            id: 'heterophily',
            label: t('(b) 異配圖', '(b) Heterophilic'),
            frame: {
              annotation: t('鄰居異類（h≈0）：藍橙交錯，聚合把 A 往橙色拉，越聚合越像對方類別。Pei et al.（2020）指出標準 GNN 在這類圖上系統性失效。', 'Neighbors are the opposite class (h≈0): blue and orange interleave, and aggregation drags A toward orange — the more it aggregates, the more it resembles the other class. Pei et al. (2020) showed standard GNNs fail systematically on such graphs.'),
              scene: {
                panelLabel: '(b)',
                nodes: colored({ A: 1, B: -1, C: -0.6, D: 0.6, E: 1, F: -1 }),
                highlightNodeIds: ['A'],
                messages: [{ from: 'B', to: 'A', tone: 'warn' }, { from: 'C', to: 'A', tone: 'warn' }],
                notation: 'h ≈ 0 · aggregation = contamination',
              },
            },
          },
        ],
        discovery: t(
          '聚合不是中性的操作：它把「鄰居相似」寫進了架構。Homophily 成立時是去噪，heterophily 時是污染，下一步看如何拆掉這個假設。',
          'Aggregation is not neutral: it bakes "neighbors are similar" into the architecture. Under homophily that is denoising; under heterophily, contamination. Next: how to dismantle the assumption.',
        ),
      },
    },
    {
      id: 'l15-s6',
      category: 'mechanism',
      shortLabel: t('自我與鄰居分離', 'Ego-neighbor separation'),
      title: t('切換更新方式：混在一起，還是分開保留？', 'Flip the update: mix together, or keep separate?'),
      body: [
        t(
          'H2GCN（Zhu et al., 2020）的轉念：自己的特徵與鄰居聚合不要先混再學，分開拼接，讓模型自己決定怎麼用。切換比較。',
          'H2GCN’s turn (Zhu et al., 2020): do not mix ego features with the neighbor aggregate before learning — concatenate them separately and let the model decide how to use each. Flip to compare.',
        ),
      ],
      scene: scene({
        nodes: colored({ A: 1, B: -1, C: -0.6, D: 0.6, E: 1, F: -1 }),
        highlightNodeIds: ['A'],
        caption: t('異配圖上 A（藍）的鄰居是橙色：更新方式決定 A 還認不認得自己', 'On a heterophilic graph A (blue) has orange neighbors: the update decides whether A still recognizes itself'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l15-i6',
        conceptTag: 'ego-neighbor-separation',
        goal: t('兩種更新都看過', 'See both updates'),
        modes: [
          {
            id: 'mix',
            label: t('(a) 混合聚合', '(a) Mix'),
            frame: {
              annotation: t('把自己與鄰居平均：A 的 +1 被兩個橙色鄰居稀釋成接近 0。分類器看到灰色，藍橙都不是，身分被聚合洗掉。', 'Average self with neighbors: A’s +1 is diluted by two orange neighbors toward 0. The classifier sees gray, neither blue nor orange — identity washed out by aggregation.'),
              scene: {
                panelLabel: '(a)',
                nodes: colored({ A: -0.1, B: -1, C: -0.6, D: 0.6, E: 1, F: -1 }),
                notation: 'h_A = mean({x_A} ∪ N(A)) ≈ 0',
              },
            },
          },
          {
            id: 'separate',
            label: t('(b) 分離拼接', '(b) Separate'),
            frame: {
              annotation: t('拼接 [x_A ‖ agg(N(A))]：自己的 +1 完整保留，鄰居的橙色也完整保留。模型可以學到「鄰居異類」本身就是訊號，異配從干擾變成特徵。', 'Concatenate [x_A ‖ agg(N(A))]: A’s own +1 survives intact, and so does the neighbors’ orange. The model can learn that "neighbors differ" is itself the signal — heterophily turns from interference into a feature.'),
              scene: {
                panelLabel: '(b)',
                nodes: comm.map((n) =>
                  n.id === 'A'
                    ? { ...n, sublabel: '[+1 ‖ -0.8]', tone: 'accent' as const }
                    : { ...n, sublabel: n.id === 'B' || n.id === 'C' ? 'orange' : undefined },
                ),
                notation: 'h_A = [x_A ‖ agg(N(A))] = [+1 ‖ -0.8]',
              },
            },
          },
        ],
        discovery: t(
          '分離自我與鄰居，模型就不必預設鄰居相似：同配時學著相加、異配時學著對比。Geom-GCN、H2GCN 都沿這條思路，假設拆掉，架構自己學關係。',
          'Separating ego from neighbors frees the model from presuming similarity: add under homophily, contrast under heterophily. Geom-GCN and H2GCN follow this line — remove the assumption and let the architecture learn the relationship.',
        ),
      },
    },
    {
      id: 'l15-s7',
      category: 'mechanism',
      shortLabel: t('殘差對抗平滑', 'Residuals vs smoothing'),
      title: t('切換殘差：深層之後還認得自己嗎？', 'Flip the residual: after many layers, still recognizable?'),
      body: [
        t(
          '回到 over-smoothing 的解法：每層把初始特徵混回來（residual / APPNP 的 teleport）。同樣疊 8 層，切換有無殘差看結果。',
          'Back to the over-smoothing remedy: mix the initial features back in at every layer (residual / APPNP teleport). Same 8 layers — flip the residual and compare.',
        ),
      ],
      scene: scene({
        nodes: colored(diffuse(8)),
        caption: t('K=8 層之後：有無殘差，判若兩圖', 'After K=8 layers: with and without residuals, two different graphs'),
        notation: 'h⁽ᵏ⁺¹⁾ = (1−α)·AGG(h⁽ᵏ⁾) + α·h⁽⁰⁾',
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l15-i7',
        conceptTag: 'residual-appnp',
        goal: t('兩種都看過', 'See both'),
        modes: [
          {
            id: 'plain',
            label: t('(a) 無殘差 K=8', '(a) No residual, K=8'),
            frame: {
              annotation: t(`純疊 8 層：能量剩 ${energyPct(8)}%，全圖一色。感受野是全圖了，但每個節點都一樣，看得遠，卻什麼都分不清。`, `Eight plain layers: ${energyPct(8)}% energy remains and the graph is one color. The field covers everything, yet every node is identical — seeing far, distinguishing nothing.`),
              scene: {
                panelLabel: '(a)',
                nodes: colored(diffuse(8)),
                notation: `K=8, α=0 · E = ${energyPct(8)}%`,
              },
            },
          },
          {
            id: 'residual',
            label: t('(b) 殘差 α=0.2，K=8', '(b) Residual α=0.2, K=8'),
            frame: {
              annotation: t(`每層混回 20% 初始特徵：同樣 8 層，能量保住 ${energyPct(8, 0.2)}%，藍橙邊界還在。APPNP（Klicpera et al., 2019）把傳播與預測解耦，傳多遠都不怕洗掉身分。`, `Mixing 20% of the initial features back each layer: same 8 layers, yet ${energyPct(8, 0.2)}% of the energy survives and the blue-orange boundary holds. APPNP (Klicpera et al., 2019) decouples propagation from prediction, so identity survives any propagation depth.`),
              scene: {
                panelLabel: '(b)',
                nodes: colored(diffuse(8, 0.2)),
                notation: `K=8, α=0.2 · E = ${energyPct(8, 0.2)}%`,
              },
            },
          },
        ],
        discovery: t(
          '殘差是「記住自己」的機制：每層都錨回初始特徵，能量就不會被磨到零。深層傳播從此可行，前提是身分有錨點。',
          'The residual is a "remember yourself" mechanism: anchoring to initial features each layer keeps energy from grinding to zero. Deep propagation becomes viable — provided identity has an anchor.',
        ),
      },
    },
    {
      id: 'l15-s8',
      category: 'explore',
      shortLabel: t('調 teleport', 'Tune the teleport'),
      title: t('拉動 α：傳多遠與記多牢的平衡', 'Drag α: the balance between reaching far and remembering'),
      body: [
        t(
          'α 太小洗掉身分，太大又傳不遠。在 K=8 下拉動 teleport 機率 α，找能量與傳播的平衡點。',
          'Too small an α washes out identity; too large and nothing propagates. At K=8, drag the teleport probability α and find the balance between energy and reach.',
        ),
      ],
      scene: scene({
        nodes: colored(diffuse(8, 0)),
        caption: t('APPNP：α 控制每一步「回家」的機率', 'APPNP: α controls the probability of "going home" at each step'),
        notation: 'h⁽ᵏ⁺¹⁾ = (1−α)·AGG(h⁽ᵏ⁾) + α·h⁽⁰⁾, K=8',
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l15-i8',
        conceptTag: 'appnp-teleport',
        goal: t('把 α 拉到能量保住三分之一以上', 'Drag α until over a third of the energy survives'),
        paramLabel: t('Teleport α (%)', 'Teleport α (%)'),
        min: 0,
        max: 50,
        step: 10,
        initial: 0,
        valueSuffix: '%',
        goalAt: 30,
        meter: {
          label: t('K=8 後能量（%）', 'Energy after K=8 (%)'),
          values: Object.fromEntries(
            [0, 10, 20, 30, 40, 50].map((a) => [a, energyPct(8, a / 100)]),
          ),
        },
        frames: Object.fromEntries(
          [0, 10, 20, 30, 40, 50].map((a) => [
            a,
            {
              annotation:
                a === 0
                  ? t(`α=0%：純傳播，能量剩 ${energyPct(8, 0)}%。身分被洗掉。`, `α=0%: pure propagation, ${energyPct(8, 0)}% energy remains. Identity washed out.`)
                  : a === 50
                    ? t(`α=50%：能量保住 ${energyPct(8, 0.5)}%，但每步一半機率回家，遠方訊息幾乎進不來，傳播名存實亡。`, `α=50%: ${energyPct(8, 0.5)}% energy survives, but half of every step goes home and distant messages barely enter — propagation in name only.`)
                    : t(
                        `α=${a}%：K=8 後能量保住 ${energyPct(8, a / 100)}%。邊界還在，遠方訊息也進得來。`,
                        `α=${a}%: ${energyPct(8, a / 100)}% of the energy survives K=8. The boundary holds and distant messages still get in.`,
                      ),
              scene: {
                nodes: colored(diffuse(8, a / 100)),
                notation: `α=${(a / 100).toFixed(1)}, K=8 · E = ${energyPct(8, a / 100)}%`,
              },
              metrics: [{ label: t('Dirichlet 能量', 'Dirichlet energy'), value: `${energyPct(8, a / 100)}%` }],
            },
          ]),
        ),
        discovery: t(
          '你調的是傳播與身分的交換率。α 在 0.1–0.3 一帶通常是甜蜜點：傳得夠遠、記得夠牢。三大病灶各有對症解法，但沒有一個是免費的。',
          'You tuned the exchange rate between propagation and identity. α around 0.1–0.3 is usually the sweet spot: far enough reach, firm enough memory. Each pathology has a targeted remedy — none of them free.',
        ),
      },
    },
    {
      id: 'l15-s9',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：局部聚合的三個假設', 'Recap: the three assumptions of local aggregation'),
      body: [
        t('點下面的句子回顧，三大病灶你都親手製造、也親手緩解過。', 'Tap the lines to recap — you produced all three pathologies and relieved them yourself.'),
      ],
      notes: [
        {
          text: t('Over-smoothing：聚合降 Dirichlet 能量，疊深趨近常數；殘差 / APPNP 錨回身分。', 'Over-smoothing: aggregation lowers Dirichlet energy and depth tends to constant; residuals / APPNP anchor identity.'),
          nodeIds: ['C', 'D'],
          edgeKeys: ['C->D'],
        },
        {
          text: t('Over-squashing：指數感受野擠進固定寬度、卡在瓶頸邊；rewiring 改拓撲。', 'Over-squashing: exponential fields squeeze into fixed width at bottleneck edges; rewiring edits topology.'),
          nodeIds: ['A', 'F'],
        },
        {
          text: t('Heterophily：鄰居異類時聚合是污染；自我—鄰居分離讓模型自己學關係。', 'Heterophily: when neighbors differ, aggregation contaminates; ego-neighbor separation lets the model learn the relationship.'),
          nodeIds: ['A', 'B'],
        },
      ],
      callout: {
        title: t('架構的病灶清楚了', 'The pathologies are clear'),
        body: t(
          '疊不深、傳不遠、鄰居未必同類，局部聚合的假設被逐一拆開。另一邊，資料規模與標籤稀缺也在逼近：圖大到放不進記憶體、標籤少到訓不動時怎麼辦？下一課：大圖訓練與自監督預訓練。',
          'Cannot go deep, cannot reach far, neighbors need not match — local aggregation’s assumptions are dismantled one by one. Meanwhile data scale and label scarcity are closing in: what when the graph outgrows memory and labels are too few to train on? Next lesson: large-graph training and self-supervised pretraining.',
        ),
      },
      scene: scene({
        nodes: colored(diffuse(8, 0.2)),
        highlightNodeIds: ['A'],
        caption: t('深傳播 + 身分錨點：病灶的解法各有代價', 'Deep propagation with an identity anchor: every remedy has its price'),
        notation: 'smooth · squash · heterophily',
      }),
    },
  ],
};
