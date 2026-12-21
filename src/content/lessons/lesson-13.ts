import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 13 — temporal graphs. The static-graph assumption breaks:
 * edges are events with timestamps. Learners scrub an event stream,
 * contrast snapshots with continuous time, probe TGN memory, drag a
 * recency decay, add an interaction event, and watch TGAT use time
 * gaps in attention — ending at link prediction over time.
 */

const users: SceneNode[] = [
  { id: 'A', x: 130, y: 90, label: 'A', sublabel: 's_A(t)', tone: 'accent' },
  { id: 'B', x: 130, y: 200, label: 'B', sublabel: 's_B(t)' },
  { id: 'C', x: 130, y: 310, label: 'C', sublabel: 's_C(t)' },
  { id: 'X', x: 500, y: 90, label: 'X', sublabel: 'item' },
  { id: 'Y', x: 500, y: 200, label: 'Y', sublabel: 'item' },
  { id: 'Z', x: 500, y: 310, label: 'Z', sublabel: 'item' },
];

/** The event stream: (user, item, timestamp). Edges are events. */
const events: [string, string, number][] = [
  ['A', 'X', 1],
  ['B', 'X', 2],
  ['A', 'Y', 3],
  ['C', 'Y', 4],
  ['B', 'Z', 5],
  ['A', 'X', 6],
];

const eventEdges = (upTo: number) =>
  events
    .filter(([, , time]) => time <= upTo)
    .map(([from, to, time]) => ({
      from,
      to,
      label: `t=${time}`,
      directed: true,
      tone: time === upTo ? ('accent' as const) : ('muted' as const),
    }));

const scene = (over: Partial<Scene> = {}): Scene => ({
  nodes: users,
  edges: eventEdges(6),
  ...over,
});

const withSub = (subs: Record<string, string>): SceneNode[] =>
  users.map((n) => (subs[n.id] ? { ...n, sublabel: subs[n.id] } : n));

/* Recency decay w = exp(-Δt / τ), τ = 2 — computed for the slider. */
const decayW = (dt: number) => Math.exp(-dt / 2);

export const lesson13: Lesson = {
  id: 'lesson-13',
  steps: [
    {
      id: 'l13-s1',
      category: 'problem',
      shortLabel: t('圖一直在變', 'The graph keeps changing'),
      title: t('拖動時間：邊是一件一件發生的事', 'Scrub time: edges happen one event at a time'),
      body: [
        t(
          '上一課解決了節點與邊的類型，但圖仍被假設是靜態的。現實裡 A 在 t=1 買了 X、t=3 買了 Y、t=6 又回來買 X。拖動時間軸，看邊如何出現，注意同一對節點可以互動很多次。',
          'Last lesson handled node and edge types, but the graph was still assumed static. In reality A bought X at t=1, Y at t=3, and X again at t=6. Scrub time and watch edges appear — note the same pair can interact repeatedly.',
        ),
      ],
      scene: scene({
        edges: [],
        caption: t('事件流：每條邊都帶時間戳 (u, v, t)，同一對節點可重複互動', 'Event stream: every edge carries a timestamp (u, v, t); pairs can interact repeatedly'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l13-i1',
        conceptTag: 'event-stream',
        goal: t('把時間拖到 t=6，看完整條事件流', 'Scrub to t=6 to see the full event stream'),
        frames: [
          {
            label: t('t = 0', 't = 0'),
            annotation: t('還沒有任何互動。靜態 GNN 看到的就是這一張空圖，它不知道接下來會發生什麼。', 'No interactions yet. A static GNN sees this empty graph — it knows nothing about what comes next.'),
            scene: { edges: [], notation: 'G(t=0) = (V, ∅)' },
          },
          ...events.map(([from, to, time], i) => ({
            label: t(`t = ${time}`, `t = ${time}`),
            annotation:
              time === 6
                ? t('t=6：A 又買了 X。靜態圖只會留下一條 A–X 邊，把「買過兩次、最近剛買」全部抹掉。', 't=6: A buys X again. A static graph keeps a single A–X edge, erasing "bought twice, most recently just now".')
                : t(
                    `t=${time}：${from} 與 ${to} 互動。事件流記下順序與時刻，不只是「有沒有邊」。`,
                    `t=${time}: ${from} interacts with ${to}. The stream records order and moment, not just "edge or not".`,
                  ),
            scene: {
              edges: eventEdges(time),
              highlightNodeIds: [from, to],
              messages: [{ from, to }],
              notation: `event ${i + 1}: (${from}, ${to}, t=${time})`,
            },
          })),
        ],
        discovery: t(
          '時間圖的基本單位不是邊，而是事件 (u, v, t)。順序、間隔、重複次數都是訊號，靜態鄰接矩陣把它們全壓成了一個 1。',
          'The unit of a temporal graph is not an edge but an event (u, v, t). Order, gaps, and repetitions are all signal — a static adjacency matrix crushes them into a single 1.',
        ),
      },
    },
    {
      id: 'l13-s2',
      category: 'mechanism',
      shortLabel: t('快照 vs 事件流', 'Snapshots vs stream'),
      title: t('切換表示法：切快照，還是保留事件流？', 'Flip the representation: snapshots, or the raw stream?'),
      body: [
        t(
          '兩條路線：把時間切成一張張靜態快照（discrete-time），或直接吃連續事件流（continuous-time）。切換看看各自丟掉什麼。',
          'Two routes: slice time into static snapshots (discrete-time), or consume the continuous event stream directly. Flip and see what each discards.',
        ),
      ],
      scene: scene({
        caption: t('同一段歷史，兩種表示：快照序列 vs 連續事件流', 'The same history, two representations: snapshot sequence vs continuous event stream'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l13-i2',
        conceptTag: 'discrete-vs-continuous',
        goal: t('兩種表示都看過', 'See both representations'),
        modes: [
          {
            id: 'snapshot',
            label: t('(a) 快照', '(a) Snapshots'),
            frame: {
              annotation: t('切成快照 G₁, G₂, …：每張快照內部又變回靜態圖。t=1 與 t=2 的先後、A 買 X 的間隔，在快照裡都消失了；切太細又大多是空圖。', 'Sliced into snapshots G₁, G₂, …: inside each slice the graph is static again. The order of t=1 vs t=2 and the gap between A’s X purchases vanish; slice finer and most snapshots are near-empty.'),
              scene: {
                panelLabel: '(a)',
                panelTitle: t('離散快照', 'Discrete snapshots'),
                view: 'table',
                table: {
                  columns: [t('快照', 'Snapshot'), t('邊集合', 'Edges')],
                  rows: [
                    ['G₁ (t≤2)', 'A–X, B–X'],
                    ['G₂ (t≤4)', 'A–X, B–X, A–Y, C–Y'],
                    ['G₃ (t≤6)', 'A–X, B–X, A–Y, C–Y, B–Z'],
                  ],
                },
                notation: 'G₁ → G₂ → G₃ (order inside a slice is lost)',
              },
            },
          },
          {
            id: 'stream',
            label: t('(b) 事件流', '(b) Event stream'),
            frame: {
              annotation: t('保留事件流：每個事件有精確時刻，模型可以在任意 t 查詢「此刻的表示」。TGN 與 TGAT 走的都是這條路。', 'Keep the stream: each event has an exact moment, and the model can query "the representation right now" at any t. TGN and TGAT both take this route.'),
              scene: {
                panelLabel: '(b)',
                panelTitle: t('連續事件流', 'Continuous event stream'),
                view: 'graph',
                edges: eventEdges(6),
                notation: '(A,X,1) (B,X,2) (A,Y,3) (C,Y,4) (B,Z,5) (A,X,6)',
              },
            },
          },
        ],
        discovery: t(
          '快照簡單、能重用靜態 GNN，但時間解析度被切片決定。連續事件流保留全部時間資訊，代價是模型必須自己學會「記住過去」，這正是下一步的記憶模組。',
          'Snapshots are simple and reuse static GNNs, but slice width caps the time resolution. The continuous stream keeps all timing information; the price is the model must learn to remember the past — exactly the memory module next.',
        ),
      },
    },
    {
      id: 'l13-s3',
      category: 'mechanism',
      shortLabel: t('TGN 記憶', 'TGN memory'),
      title: t('探測記憶：每個節點記住了什麼？', 'Probe the memory: what does each node remember?'),
      body: [
        t(
          'TGN（Rossi et al., 2020）給每個節點一個記憶向量 s_v(t)：事件發生時，訊息函數把這次互動寫成訊息，GRU 再把訊息併入記憶。點節點看它記住了什麼。',
          'TGN (Rossi et al., 2020) gives every node a memory vector s_v(t): when an event fires, a message function encodes the interaction and a GRU folds it into memory. Tap nodes to see what they remember.',
        ),
      ],
      scene: scene({
        caption: t('TGN：事件 → 訊息 → GRU 更新記憶 s_v(t)', 'TGN: event → message → GRU updates memory s_v(t)'),
        notation: 's_v(t) ← GRU(s_v(t⁻), msg)',
      }),
      metrics: [
        { label: t('記憶更新時機', 'Memory updates'), value: 'only at events' },
        { label: t('查詢表示', 'Embedding query'), value: 'any t' },
      ],
      interaction: {
        kind: 'probe',
        id: 'l13-i3',
        conceptTag: 'tgn-memory',
        goal: t('探測 A 與 X，互動過兩次的那一對', 'Probe A and X, the pair that interacted twice'),
        minProbes: 2,
        targetNodeIds: ['A', 'X'],
        initialAnnotation: t('點一個節點：看它的記憶 s_v 在 t=6 之後裝了什麼。', 'Tap a node: see what its memory s_v holds after t=6.'),
        nodeNotes: {
          A: t('s_A 記住：買過 X 兩次（最近 t=6）、Y 一次（t=3）。訊息函數把「對象、時刻、邊特徵」編進訊息，GRU 決定舊記憶保留多少。', 's_A remembers: X twice (latest t=6), Y once (t=3). The message function encodes partner, moment, and edge features; the GRU decides how much old memory survives.'),
          X: t('s_X 記住：被 A 買過兩次、被 B 買過一次（t=2）。記憶是雙向的，事件同時更新兩端節點。', 's_X remembers: bought by A twice and by B once (t=2). Memory is two-sided — an event updates both endpoints.'),
          B: t('s_B 記住：X（t=2，已經有點舊）與 Z（t=5）。沒有新事件時記憶不變，舊不舊要靠查詢時用 Δt 判斷。', 's_B remembers: X (t=2, getting stale) and Z (t=5). Memory stays put between events; staleness is judged at query time via Δt.'),
          C: t('s_C 只記住一次互動（Y, t=4）。記憶向量長度固定，互動再多也壓進同一個 s_C，太久以前的事會被 GRU 逐漸沖淡。', 's_C holds a single interaction (Y, t=4). The memory vector has fixed size — however many events, they compress into one s_C, and the GRU gradually washes out the distant past.'),
          Y: t('s_Y 記住：A（t=3）與 C（t=4）。查詢 Y 的表示時，模型把 s_Y 與鄰居的記憶聚合起來。', 's_Y remembers: A (t=3) and C (t=4). To embed Y, the model aggregates s_Y with its neighbors’ memories.'),
          Z: t('s_Z 只被 B 在 t=5 碰過一次。冷門節點的記憶很薄，這是時間圖的長尾問題。', 's_Z was touched once, by B at t=5. Rare nodes have thin memories — the long-tail problem of temporal graphs.'),
        },
        discovery: t(
          '記憶讓節點表示成為時間的函數 s_v(t)：不用重跑整張圖，事件來了就更新兩端。查詢時再把記憶與鄰居聚合，得到此刻的 embedding。',
          'Memory makes representations a function of time, s_v(t): no re-running the whole graph — an event updates its two endpoints. At query time, memory aggregates with neighbors into the embedding for this moment.',
        ),
      },
    },
    {
      id: 'l13-s4',
      category: 'explore',
      shortLabel: t('新近衰減', 'Recency decay'),
      title: t('拉動時間間隔：舊互動還剩多少份量？', 'Drag the time gap: how much does an old interaction still weigh?'),
      body: [
        t(
          'A 上次買 X 是 t=6。拉動「現在距上次互動多久」Δt，看這段記憶在查詢時的權重 w = exp(−Δt/τ) 如何衰減。',
          'A last bought X at t=6. Drag Δt, the time since that interaction, and watch its query-time weight w = exp(−Δt/τ) decay.',
        ),
      ],
      scene: scene({
        edges: [{ from: 'A', to: 'X', label: 'w = 1.00', directed: true, tone: 'accent' }],
        highlightNodeIds: ['A', 'X'],
        caption: t('時間編碼讓模型感知「多久以前」：間隔越長，權重越低', 'Time encoding lets the model feel "how long ago": longer gap, lower weight'),
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l13-i4',
        conceptTag: 'recency-decay',
        goal: t('把 Δt 拉到權重衰減到一半以下', 'Drag Δt until the weight decays below half'),
        paramLabel: t('距上次互動 Δt', 'Time since last event Δt'),
        min: 0,
        max: 6,
        step: 1,
        initial: 0,
        valuePrefix: 'Δt = ',
        goalAt: 2,
        meter: {
          label: t('記憶權重 w (%)', 'Memory weight w (%)'),
          values: Object.fromEntries(
            [0, 1, 2, 3, 4, 5, 6].map((dt) => [dt, Math.round(decayW(dt) * 100)]),
          ),
        },
        frames: Object.fromEntries(
          [0, 1, 2, 3, 4, 5, 6].map((dt) => [
            dt,
            {
              annotation:
                dt === 0
                  ? t('Δt=0：剛互動完，w=1.00，這段記憶全額計入 A 的表示。', 'Δt=0: just interacted, w=1.00 — this memory counts at full strength in A’s representation.')
                  : dt === 2
                    ? t('Δt=2：w≈0.37，已經衰減過半。τ 控制衰減速度，是學出來的，不是人定的。', 'Δt=2: w≈0.37, already below half. τ sets the decay rate and is learned, not hand-set.')
                    : t(
                        `Δt=${dt}：w = exp(−${dt}/2) ≈ ${decayW(dt).toFixed(2)}。記憶還在，但查詢時它的聲音越來越小。`,
                        `Δt=${dt}: w = exp(−${dt}/2) ≈ ${decayW(dt).toFixed(2)}. The memory persists, but its voice at query time keeps shrinking.`,
                      ),
              scene: {
                edges: [
                  {
                    from: 'A',
                    to: 'X',
                    label: `w = ${decayW(dt).toFixed(2)}`,
                    directed: true,
                    tone: dt <= 1 ? ('accent' as const) : dt <= 3 ? ('default' as const) : ('muted' as const),
                    dashed: dt >= 4,
                  },
                ],
                nodes: withSub({ X: `w=${decayW(dt).toFixed(2)}` }),
                notation: `w = exp(-Δt/τ), Δt=${dt}, τ=2`,
              },
            },
          ]),
        ),
        discovery: t(
          '你剛才拉出的是「新近性」：同樣的互動，發生得越久遠，對現在的表示影響越小。TGAT 把 Δt 編碼進注意力，TGN 在查詢時用時間編碼修正記憶，下一課之前，先看事件如何即時改寫預測。',
          'You just dragged out recency: the older an interaction, the less it shapes the present representation. TGAT encodes Δt into attention; TGN time-encodes memory at query time. Before that, watch an event rewrite a prediction live.',
        ),
      },
    },
    {
      id: 'l13-s5',
      category: 'explore',
      shortLabel: t('事件即時更新', 'Live event update'),
      title: t('親手觸發事件：讓 A 現在買 Z', 'Fire an event yourself: make A buy Z now'),
      body: [
        t(
          '虛線是候選事件 A–Z。連上它，在 TGN 裡這不只是多一條邊，而是立刻觸發訊息函數與 GRU，改寫 s_A 與 s_Z。',
          'The dashed line is a candidate event A–Z. Connect it — in TGN this is not just one more edge; it immediately fires the message function and GRU, rewriting s_A and s_Z.',
        ),
      ],
      scene: scene({
        edges: [...eventEdges(6), { from: 'A', to: 'Z', label: 't=7?', dashed: true, tone: 'accent', directed: true }],
        highlightNodeIds: ['A', 'Z'],
        caption: t('虛線：候選事件 (A, Z, t=7)，觸發後記憶即時更新', 'Dashed: candidate event (A, Z, t=7); firing it updates memory instantly'),
      }),
      interaction: {
        kind: 'edge-editing',
        id: 'l13-i5',
        conceptTag: 'event-triggered-update',
        goal: t('點 A 再點 Z，觸發這個事件', 'Tap A, then Z, to fire the event'),
        focusNodeId: 'A',
        highlightHops: 1,
        goalCondition: { type: 'edge-present', pair: ['A', 'Z'] },
        initialAnnotation: t('A 的鄰居是 X 與 Y。觸發 A–Z 之後，s_A 會多記住一件事，s_Z 也不再只記得 B。', 'A’s neighbors are X and Y. Fire A–Z and s_A gains a new memory; s_Z no longer remembers only B.'),
        changedAnnotation: t('事件觸發：msg = f(s_A, s_Z, t=7)，GRU 把它併入兩端記憶。下一次查詢 A 或 Z，表示已經不同，不用重訓、不用重跑全圖。', 'Event fired: msg = f(s_A, s_Z, t=7), and the GRU folds it into both memories. The next query of A or Z already sees a different representation — no retraining, no full-graph rerun.'),
        discovery: t(
          '這就是連續時間模型的招牌：表示隨事件即時演化。靜態 GNN 要等下一張快照；TGN 在事件發生的那一刻就更新了。',
          'That is the continuous-time signature: representations evolve the moment an event fires. A static GNN waits for the next snapshot; TGN updated at the instant of the event.',
        ),
      },
    },
    {
      id: 'l13-s6',
      category: 'mechanism',
      shortLabel: t('同對不同時', 'Same pair, different times'),
      title: t('切換模型：同一對節點，兩個時刻的預測', 'Flip models: one pair, predictions at two moments'),
      body: [
        t(
          '問「A 下一步會不會買 Z？」靜態模型只能給一個分數；時間模型在 t=2 與 t=6 給出不同答案。切換比較。',
          'Ask "will A buy Z next?" A static model gives one score; a temporal model answers differently at t=2 and t=6. Flip to compare.',
        ),
      ],
      scene: scene({
        highlightNodeIds: ['A', 'Z'],
        caption: t('連結預測隨時間變化：分數是 (節點對, 時刻) 的函數', 'Link prediction over time: the score is a function of (pair, moment)'),
      }),
      metrics: [{ label: t('查詢', 'Query'), value: 'P(A–Z | t)' }],
      interaction: {
        kind: 'toggle-compare',
        id: 'l13-i6',
        conceptTag: 'temporal-link-prediction',
        goal: t('三種看法都看過', 'See all three views'),
        modes: [
          {
            id: 'static',
            label: t('(a) 靜態', '(a) Static'),
            frame: {
              annotation: t('靜態 embedding：A 與 Z 各一個向量，分數永遠是同一個（示意 0.52）。它不知道「現在是什麼時候」。', 'Static embeddings: one vector each for A and Z, so the score is forever the same (illustrative 0.52). It does not know what time it is.'),
              scene: {
                panelLabel: '(a)',
                nodes: withSub({ A: 'h_A', Z: 'score 0.52' }),
                edges: [...eventEdges(6), { from: 'A', to: 'Z', label: '0.52', dashed: true }],
                notation: 'score = σ(h_A · h_Z) = 0.52, always',
              },
            },
          },
          {
            id: 'early',
            label: t('(b) t=2 時', '(b) At t=2'),
            frame: {
              annotation: t('t=2 時：A 只買過 X，B 剛買 X、還沒碰 Z。A–Z 沒有任何時間證據，分數低（示意 0.18）。', 'At t=2: A has only bought X; B just bought X and has not touched Z. No temporal evidence links A–Z, so the score is low (illustrative 0.18).'),
              scene: {
                panelLabel: '(b)',
                nodes: withSub({ A: 's_A(2)', Z: 'score 0.18' }),
                edges: [...eventEdges(2), { from: 'A', to: 'Z', label: '0.18', dashed: true, tone: 'muted' }],
                notation: 'score(A,Z,t=2) = 0.18',
              },
            },
          },
          {
            id: 'late',
            label: t('(c) t=6 時', '(c) At t=6'),
            frame: {
              annotation: t('t=6 時：B（與 A 口味相近，都買 X）已在 t=5 買了 Z，A 又剛回購 X、活躍中。時間證據累積，分數升到示意 0.71。', 'At t=6: B (similar taste to A — both bought X) bought Z at t=5, and A just repurchased X and is active. Temporal evidence accumulates; the score rises to an illustrative 0.71.'),
              scene: {
                panelLabel: '(c)',
                nodes: withSub({ A: 's_A(6)', Z: 'score 0.71' }),
                edges: [...eventEdges(6), { from: 'A', to: 'Z', label: '0.71', dashed: true, tone: 'accent' }],
                highlightEdgeKeys: ['B->Z', 'A->X'],
                notation: 'score(A,Z,t=6) = 0.71',
              },
            },
          },
        ],
        discovery: t(
          '時間連結預測問的不是「這條邊存不存在」，而是「在時刻 t，這條邊接下來會不會發生」。同一個節點對，不同時刻、不同答案。',
          'Temporal link prediction does not ask "does this edge exist" but "at time t, will this edge happen next". Same pair, different moments, different answers.',
        ),
      },
    },
    {
      id: 'l13-s7',
      category: 'mechanism',
      shortLabel: t('TGAT 時間注意力', 'TGAT time attention'),
      title: t('切換注意力：讓「多久以前」參與加權', 'Flip attention: let "how long ago" join the weighting'),
      body: [
        t(
          'TGAT（Xu et al., 2020）走另一條路：不存記憶，查詢時對歷史鄰居做注意力，並把時間間隔 Δt 編碼進去。切換看權重怎麼變。',
          'TGAT (Xu et al., 2020) takes another route: no stored memory — at query time it attends over historical neighbors with the time gap Δt encoded in. Flip to see the weights change.',
        ),
      ],
      scene: scene({
        highlightNodeIds: ['A', 'X', 'Y'],
        caption: t('TGAT：注意力權重同時看內容與時間間隔 Φ(Δt)', 'TGAT: attention weights read both content and the time gap Φ(Δt)'),
        notation: 'α ∝ exp( q·k + Φ(Δt) )',
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l13-i7',
        conceptTag: 'tgat-time-encoding',
        goal: t('兩種注意力都看過', 'See both attention variants'),
        modes: [
          {
            id: 'no-time',
            label: t('(a) 不看時間', '(a) Time-blind'),
            frame: {
              annotation: t('只看內容：X（t=6 剛買）與 Y（t=3 買的）權重差不多，模型分不清哪個是「最近的口味」。', 'Content only: X (bought at t=6) and Y (bought at t=3) get similar weights — the model cannot tell which reflects recent taste.'),
              scene: {
                panelLabel: '(a)',
                edges: [
                  { from: 'A', to: 'X', label: 'α=0.52', directed: true },
                  { from: 'A', to: 'Y', label: 'α=0.48', directed: true },
                ],
                notation: 'α = softmax(q·k) — Δt invisible',
              },
            },
          },
          {
            id: 'time-encoded',
            label: t('(b) 時間編碼', '(b) Time-encoded'),
            frame: {
              annotation: t('加入 Φ(Δt)：X 的 Δt=0、Y 的 Δt=3，權重立刻拉開（示意 0.78 vs 0.22）。Φ 是可學習的時間編碼，能表達週期性而不只是衰減。', 'Add Φ(Δt): X has Δt=0, Y has Δt=3, and the weights separate at once (illustrative 0.78 vs 0.22). Φ is a learned time encoding — it can express periodicity, not just decay.'),
              scene: {
                panelLabel: '(b)',
                edges: [
                  { from: 'A', to: 'X', label: 'α=0.78', directed: true, tone: 'accent' },
                  { from: 'A', to: 'Y', label: 'α=0.22', directed: true, tone: 'muted' },
                ],
                messages: [{ from: 'X', to: 'A', tone: 'accent' }],
                notation: 'α = softmax(q·k + Φ(Δt))',
              },
            },
          },
        ],
        discovery: t(
          'TGN 把過去壓進記憶，TGAT 查詢時回頭看歷史鄰居，兩種「記住過去」的方式。共同點：Δt 必須進入模型，否則時間只是裝飾。',
          'TGN compresses the past into memory; TGAT looks back at historical neighbors at query time — two ways to remember. The common point: Δt must enter the model, or time is just decoration.',
        ),
      },
    },
    {
      id: 'l13-s8',
      category: 'case',
      shortLabel: t('預測下一步', 'Predict the next event'),
      title: t('拖動流程：一次完整的時間連結預測', 'Scrub the pipeline: one full temporal link prediction'),
      body: [
        t(
          '把零件組起來：歷史事件 → 記憶與時間編碼 → 對候選對打分 → 事件真的發生、記憶再更新。拖完它。',
          'Assemble the parts: history → memory and time encoding → score candidate pairs → the event happens and memory updates again. Scrub through it.',
        ),
      ],
      scene: scene({
        caption: t('時間連結預測：用 t 之前的歷史，預測 t 之後的事件', 'Temporal link prediction: use history before t to predict events after t'),
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l13-i8',
        conceptTag: 'temporal-prediction-pipeline',
        goal: t('拖到最後：事件發生、記憶更新', 'Scrub to the end: event fires, memory updates'),
        frames: [
          {
            label: t('(a) 歷史', '(a) History'),
            annotation: t('t=6 為止的事件流是全部證據。訓練時只准看查詢時刻之前的事件，偷看未來就是資料洩漏。', 'The stream up to t=6 is all the evidence. Training may only use events before the query moment — peeking at the future is data leakage.'),
            scene: { panelLabel: '(a)', edges: eventEdges(6), notation: 'history: events with t ≤ 6' },
          },
          {
            label: t('(b) 查詢表示', '(b) Query embeddings'),
            annotation: t('在 t=7 查詢 B 與 Y：把 s_B、s_Y 用 Δt 修正後與鄰居記憶聚合，得到此刻的 embedding。', 'Query B and Y at t=7: adjust s_B and s_Y by Δt, aggregate with neighbor memories, and get embeddings for this moment.'),
            scene: {
              panelLabel: '(b)',
              highlightNodeIds: ['B', 'Y'],
              nodes: withSub({ B: 'h_B(7)', Y: 'h_Y(7)' }),
              messages: [{ from: 'X', to: 'B' }, { from: 'Z', to: 'B' }, { from: 'A', to: 'Y' }, { from: 'C', to: 'Y' }],
              notation: 'h_v(t) = AGG(s_v, {s_u}, Φ(Δt))',
            },
          },
          {
            label: t('(c) 候選打分', '(c) Score candidates'),
            annotation: t('B–Y（示意 0.81）遠高於 B–X 回購（0.24）：B 與買過 Y 的 A、C 口味重疊，且 Y 最近活躍。負樣本就是這樣被拿來對比訓練的。', 'B–Y (illustrative 0.81) far exceeds a B–X repurchase (0.24): B’s taste overlaps A and C, who bought Y, and Y is recently active. Negative samples are contrasted exactly like this in training.'),
            scene: {
              panelLabel: '(c)',
              highlightNodeIds: ['B', 'Y'],
              edges: [
                ...eventEdges(6),
                { from: 'B', to: 'Y', label: '0.81', dashed: true, tone: 'accent', directed: true },
                { from: 'B', to: 'X', label: '0.24', dashed: true, tone: 'muted', directed: true },
              ],
              notation: 'score(B,Y,7)=0.81 > score(B,X,7)=0.24',
            },
          },
          {
            label: t('(d) 事件發生', '(d) Event fires'),
            annotation: t('t=7：B 真的買了 Y。事件立刻寫回 s_B 與 s_Y，成為下一輪預測的歷史。預測與記憶就這樣咬合著往前走。', 't=7: B really buys Y. The event writes back into s_B and s_Y at once, becoming history for the next prediction. Prediction and memory mesh forward like gears.'),
            scene: {
              panelLabel: '(d)',
              highlightNodeIds: ['B', 'Y'],
              edges: [...eventEdges(6), { from: 'B', to: 'Y', label: 't=7', directed: true, tone: 'accent' }],
              messages: [{ from: 'B', to: 'Y', tone: 'accent' }],
              notation: '(B, Y, 7) → update s_B, s_Y',
            },
          },
        ],
        discovery: t(
          '時間圖的學習迴圈：用過去預測下一步，事件發生後立刻變成新的過去。評估也要按時間切分，隨機切分會讓未來洩漏進訓練。',
          'The temporal learning loop: predict the next step from the past; once it happens it becomes new past. Evaluation must split by time too — random splits leak the future into training.',
        ),
      },
    },
    {
      id: 'l13-s9',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：表示成為時間的函數', 'Recap: representations became a function of time'),
      body: [
        t('點下面的句子回顧，這一課你親手拖過時間、觸發過事件。', 'Tap the lines to recap — in this lesson you dragged time and fired events yourself.'),
      ],
      notes: [
        {
          text: t('邊 → 事件 (u, v, t)：順序、間隔、重複都是訊號，快照會把它們壓掉。', 'Edges became events (u, v, t): order, gaps, and repeats are signal that snapshots crush away.'),
          nodeIds: ['A', 'X'],
          edgeKeys: ['A->X'],
        },
        {
          text: t('TGN 記憶 s_v(t)：訊息函數 + GRU，事件一發生就更新兩端。', 'TGN memory s_v(t): message function + GRU, updating both endpoints the moment an event fires.'),
          nodeIds: ['A', 'B', 'C'],
        },
        {
          text: t('TGAT 時間編碼 Φ(Δt)：注意力同時看內容與「多久以前」。', 'TGAT time encoding Φ(Δt): attention reads content and "how long ago" together.'),
          nodeIds: ['X', 'Y', 'Z'],
        },
        {
          text: t('連結預測變成 P(邊 | 時刻)：同對節點，不同時刻不同分數。', 'Link prediction became P(edge | moment): same pair, different scores at different times.'),
          nodeIds: ['A', 'Z'],
        },
      ],
      callout: {
        title: t('下一個被忽略的維度', 'The next ignored dimension'),
        body: t(
          '時間進來了，還有一個維度被忽略：節點在空間中的位置。分子裡的原子有座標，旋轉整個分子性質不變，模型要如何「知道」這件事？下一課：幾何與等變 GNN。',
          'Time is in. One dimension is still ignored: where nodes sit in space. Atoms in a molecule have coordinates, and rotating the whole molecule changes no property — how does a model "know" that? Next lesson: geometric and equivariant GNNs.',
        ),
      },
      scene: scene({
        highlightNodeIds: ['A'],
        messages: [{ from: 'X', to: 'A' }, { from: 'Y', to: 'A' }],
        caption: t('時間圖：h_v(t) 隨事件演化，查詢任意時刻', 'Temporal graphs: h_v(t) evolves with events, queryable at any moment'),
        notation: 'h_v = h_v(t)',
      }),
    },
  ],
};
