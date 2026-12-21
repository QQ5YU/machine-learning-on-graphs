import { t, type Lesson, type Scene, type SceneNode } from '../schema';

/**
 * Lesson 14 — geometric & equivariant GNNs. Nodes gain coordinates;
 * physics demands symmetry: scalar properties are invariant under
 * rotation, vector outputs are equivariant. Learners rotate a
 * molecule by hand (coordinates actually computed), probe pair
 * distances (SchNet), drag a cutoff radius, contrast distance-only
 * with direction-aware messages (EGNN), scrub an equivariant
 * coordinate update, and meet many-body messages (MACE).
 */

/** Atom offsets from the molecular center (320, 200), stage units.
 *  Scale: 100 units ≈ 1 Å, so O–H ≈ 1.5 Å, O–C ≈ 1.3 Å, ∠H–O–H ≈ 106°. */
const atoms: { id: string; label: string; dx: number; dy: number; radius: number; tone?: SceneNode['tone'] }[] = [
  { id: 'O', label: 'O', dx: 0, dy: 0, radius: 30, tone: 'accent' },
  { id: 'H1', label: 'H', dx: -120, dy: -90, radius: 20 },
  { id: 'H2', label: 'H', dx: 120, dy: -90, radius: 20 },
  { id: 'C', label: 'C', dx: 0, dy: 130, radius: 26 },
  { id: 'N', label: 'N', dx: -135, dy: 55, radius: 24 },
];

const CX = 320;
const CY = 200;

const rotated = (deg: number, subs: Record<string, string> = {}): SceneNode[] => {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return atoms.map((a) => ({
    id: a.id,
    x: Math.round(CX + a.dx * cos - a.dy * sin),
    y: Math.round(CY + a.dx * sin + a.dy * cos),
    label: a.label,
    sublabel: subs[a.id],
    radius: a.radius,
    tone: a.tone,
  }));
};

/** Pairwise distances in Å (toy scale), for SchNet / cutoff steps. */
const pairs: { from: string; to: string; d: number }[] = [
  { from: 'O', to: 'H1', d: 1.5 },
  { from: 'O', to: 'H2', d: 1.5 },
  { from: 'O', to: 'C', d: 1.3 },
  { from: 'O', to: 'N', d: 1.5 },
  { from: 'H1', to: 'H2', d: 2.4 },
  { from: 'H1', to: 'N', d: 1.5 },
  { from: 'C', to: 'N', d: 1.5 },
  { from: 'H2', to: 'C', d: 2.5 },
  { from: 'H1', to: 'C', d: 2.5 },
  { from: 'H2', to: 'N', d: 3.2 },
];

const bonds = [
  { from: 'O', to: 'H1' },
  { from: 'O', to: 'H2' },
  { from: 'O', to: 'C' },
  { from: 'C', to: 'N' },
];

const scene = (over: Partial<Scene> = {}): Scene => ({
  nodes: rotated(0),
  edges: bonds,
  ...over,
});

const angles = [0, 30, 60, 90, 120, 150, 180];

export const lesson14: Lesson = {
  id: 'lesson-14',
  steps: [
    {
      id: 'l14-s1',
      category: 'problem',
      shortLabel: t('旋轉分子', 'Rotate the molecule'),
      title: t('拉動旋轉角：性質跟著轉嗎？', 'Drag the rotation: do the properties rotate too?'),
      body: [
        t(
          '時間進來了，但節點在空間中的位置還被忽略。分子裡的原子有座標 x_i。親手把整個分子旋轉，看能量 E 這類純量性質變不變。',
          'Time is in, but where nodes sit in space is still ignored. Atoms carry coordinates x_i. Rotate the whole molecule yourself and watch whether a scalar property like energy E changes.',
        ),
      ],
      scene: scene({
        caption: t('分子圖：節點帶座標 x_i，邊是鍵；旋轉整個分子', 'Molecular graph: nodes carry coordinates x_i, edges are bonds; rotate the whole molecule'),
        notation: 'x_i ∈ R³ (shown in 2D)',
      }),
      metrics: [{ label: t('能量 E（示意）', 'Energy E (illustrative)'), value: '-76.4' }],
      interaction: {
        kind: 'slider-experiment',
        id: 'l14-i1',
        conceptTag: 'rotation-invariance',
        goal: t('把分子旋轉到 90° 以上，盯著能量', 'Rotate the molecule past 90° and watch the energy'),
        paramLabel: t('旋轉角 θ', 'Rotation angle θ'),
        min: 0,
        max: 180,
        step: 30,
        initial: 0,
        valueSuffix: '°',
        goalAt: 90,
        meter: {
          label: t('能量變化 (%)', 'Energy change (%)'),
          values: Object.fromEntries(angles.map((a) => [a, 0])),
        },
        frames: Object.fromEntries(
          angles.map((a) => [
            a,
            {
              annotation:
                a === 0
                  ? t('θ=0°：原始朝向，能量 E = −76.4（示意值）。開始旋轉。', 'θ=0°: original orientation, energy E = −76.4 (illustrative). Start rotating.')
                  : a === 90
                    ? t('θ=90°：每個原子的座標都變了，鍵長與鍵角一個沒變，能量還是 −76.4。', 'θ=90°: every atom’s coordinates changed, yet no bond length or angle did — energy is still −76.4.')
                    : t(
                        `θ=${a}°：座標全變了，E 還是 −76.4。物理不關心分子朝哪個方向。`,
                        `θ=${a}°: all coordinates changed, E is still −76.4. Physics does not care which way the molecule faces.`,
                      ),
              scene: {
                nodes: rotated(a, { O: `E=-76.4` }),
                notation: `rotate ${a}° · E = -76.4 (unchanged)`,
              },
              metrics: [
                { label: t('能量 E（示意）', 'Energy E (illustrative)'), value: '-76.4' },
                { label: t('鍵長變化', 'Bond-length change'), value: '0' },
              ],
            },
          ]),
        ),
        discovery: t(
          '你剛才驗證了不變性（invariance）：旋轉輸入，純量輸出不變。一般 GNN 把座標當普通特徵餵進去，旋轉後輸出就漂移，它必須從資料裡「學」對稱性，而幾何 GNN 把對稱性直接建進架構。',
          'You just verified invariance: rotate the input, the scalar output stays. A plain GNN fed coordinates as ordinary features drifts under rotation — it must learn symmetry from data, while geometric GNNs build symmetry into the architecture.',
        ),
      },
    },
    {
      id: 'l14-s2',
      category: 'mechanism',
      shortLabel: t('不變 vs 等變', 'Invariant vs equivariant'),
      title: t('切換輸出類型：純量不動，向量跟著轉', 'Flip the output type: scalars stay, vectors rotate along'),
      body: [
        t(
          '能量是純量，旋轉後不變；力是向量，旋轉後必須跟著轉同樣的角度，這叫等變性（equivariance）。切換比較。',
          'Energy is a scalar: unchanged by rotation. Force is a vector: it must rotate by the same angle — that is equivariance. Flip to compare.',
        ),
      ],
      scene: scene({
        caption: t('SE(3) 對稱：平移 + 旋轉下，純量不變、向量等變', 'SE(3) symmetry: under translation + rotation, scalars are invariant, vectors equivariant'),
        notation: 'f(Rx) = f(x)  ·  F(Rx) = R·F(x)',
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l14-i2',
        conceptTag: 'invariance-vs-equivariance',
        goal: t('兩種輸出都看過', 'See both output types'),
        modes: [
          {
            id: 'scalar',
            label: t('(a) 純量：能量', '(a) Scalar: energy'),
            frame: {
              annotation: t('旋轉 90° 後 E 仍是 −76.4。不變的輸出只需要看距離這類旋轉不變的量，這正是 SchNet 的路線。', 'After a 90° rotation E is still −76.4. Invariant outputs only need rotation-invariant inputs like distances — exactly SchNet’s route.'),
              scene: {
                panelLabel: '(a)',
                nodes: rotated(90, { O: 'E=-76.4' }),
                notation: 'E(Rx) = E(x) = -76.4',
              },
            },
          },
          {
            id: 'vector',
            label: t('(b) 向量：力', '(b) Vector: force'),
            frame: {
              annotation: t('同樣旋轉 90°：作用在 H 上的力 F 也必須旋轉 90°，方向跟著分子走。只用距離的模型給不出方向，需要 EGNN 這類等變更新。', 'Same 90° rotation: the force F on H must also rotate 90°, its direction following the molecule. A distance-only model cannot produce a direction — that needs equivariant updates like EGNN’s.'),
              scene: {
                panelLabel: '(b)',
                nodes: rotated(90, { H1: 'F ↻90°', H2: 'F ↻90°', O: 'F ↻90°' }),
                messages: [
                  { from: 'O', to: 'H1', tone: 'accent' },
                  { from: 'O', to: 'H2', tone: 'accent' },
                ],
                notation: 'F(Rx) = R·F(x)',
              },
            },
          },
        ],
        discovery: t(
          '一句話分清：不變 = 輸出不動（能量、分類）；等變 = 輸出跟著輸入一起變（力、座標更新）。平移加旋轉合稱 SE(3) 對稱，是分子與物理系統的基本要求。',
          'One line separates them: invariant = output stays put (energy, classification); equivariant = output transforms with the input (forces, coordinate updates). Translation plus rotation is SE(3) symmetry, a basic requirement for molecules and physical systems.',
        ),
      },
    },
    {
      id: 'l14-s3',
      category: 'mechanism',
      shortLabel: t('SchNet 距離訊息', 'SchNet distance messages'),
      title: t('探測原子：SchNet 只看距離傳訊息', 'Probe atoms: SchNet messages read only distance'),
      body: [
        t(
          'SchNet（Schütt et al., 2017）的轉念：訊息權重由原子間距離 d_ij 經連續濾波器產生。距離旋轉不變，所以輸出自動不變。點原子看它的距離訊息。',
          'SchNet’s turn (Schütt et al., 2017): message weights come from interatomic distance d_ij through a continuous filter. Distance is rotation-invariant, so the output is invariant for free. Tap atoms to see their distance messages.',
        ),
      ],
      scene: scene({
        edges: pairs
          .filter((p) => p.d <= 1.6)
          .map((p) => ({ from: p.from, to: p.to, label: `${p.d}Å`, dashed: !bonds.some((b) => b.from === p.from && b.to === p.to) })),
        caption: t('SchNet：邊權重 = 連續濾波器 W(d_ij)，只依賴距離', 'SchNet: edge weight = continuous filter W(d_ij), depending only on distance'),
        notation: 'm_ij = h_j ⊙ W(d_ij)',
      }),
      interaction: {
        kind: 'probe',
        id: 'l14-i3',
        conceptTag: 'schnet-distance-filter',
        goal: t('探測 O 與至少一個其他原子', 'Probe O and at least one other atom'),
        minProbes: 2,
        targetNodeIds: ['O'],
        initialAnnotation: t('點一個原子：看它收到哪些距離的訊息。虛線是非鍵結的近鄰對。', 'Tap an atom: see which distances its messages come from. Dashed lines are non-bonded near pairs.'),
        nodeNotes: {
          O: t('O 收到 1.3Å（C）、1.5Å（兩個 H）、1.5Å（N）的訊息。濾波器 W(d) 是連續函數：距離差一點，權重差一點，不像離散邊類型那樣跳變。', 'O receives messages at 1.3Å (C), 1.5Å (both H), 1.5Å (N). The filter W(d) is continuous: a slightly different distance gives a slightly different weight — no jumps like discrete edge types.'),
          H1: t('H 收到 O（1.5Å）與 N（1.5Å）的訊息。注意 H 與 N 沒有化學鍵，SchNet 不需要鍵，距離近就傳訊息。', 'H receives from O (1.5Å) and N (1.5Å). Note H and N share no chemical bond — SchNet needs no bonds; closeness alone opens a message channel.'),
          H2: t('另一個 H 與 O 同樣 1.5Å，收到的訊息權重相同。兩個 H 在 SchNet 眼中完全對稱，它看不見方向。', 'The other H is also 1.5Å from O and gets identical message weights. To SchNet the two H atoms are perfectly symmetric — it cannot see direction.'),
          C: t('C 收到 O（1.3Å）與 N（1.5Å）。距離越近通常權重越大，但形狀由網路學，不由人定。', 'C receives from O (1.3Å) and N (1.5Å). Closer usually means stronger, but the shape is learned, not hand-set.'),
          N: t('N 收到 O、H、C 三個近鄰（約 1.5Å）。但 N 在 O 的哪個方向？SchNet 回答不了，這是下一步的伏筆。', 'N receives from three neighbors O, H, C (≈1.5Å). But in which direction from O does N sit? SchNet cannot say — foreshadowing the next steps.'),
        },
        discovery: t(
          '距離是天然的不變量：SchNet 用連續濾波器把 d_ij 變成訊息權重，不變性免費到手。代價是方向資訊被丟掉，兩個距離相同、方向不同的鄰居完全無法區分。',
          'Distance is a natural invariant: SchNet turns d_ij into message weights with a continuous filter, getting invariance for free. The price is direction — two neighbors at the same distance in different directions are indistinguishable.',
        ),
      },
    },
    {
      id: 'l14-s4',
      category: 'explore',
      shortLabel: t('截斷半徑', 'Cutoff radius'),
      title: t('拉動截斷半徑：誰算鄰居？', 'Drag the cutoff radius: who counts as a neighbor?'),
      body: [
        t(
          '幾何圖沒有給定的邊，鄰居由距離定義。拉動截斷半徑 r_c，看邊如何增減、計算量如何變化。',
          'Geometric graphs come with no given edges — neighbors are defined by distance. Drag the cutoff radius r_c and watch edges and cost change.',
        ),
      ],
      scene: scene({
        edges: pairs.filter((p) => p.d <= 1.6).map((p) => ({ from: p.from, to: p.to, label: `${p.d}Å` })),
        caption: t('鄰居 = 距離 ≤ r_c 的原子對；r_c 是精度與成本的旋鈕', 'Neighbors = atom pairs within r_c; the cutoff trades accuracy against cost'),
      }),
      interaction: {
        kind: 'slider-experiment',
        id: 'l14-i4',
        conceptTag: 'cutoff-radius',
        goal: t('把 r_c 拉到 2.5Å，看邊爆炸', 'Drag r_c to 2.5Å and watch edges explode'),
        paramLabel: t('截斷半徑 r_c', 'Cutoff radius r_c'),
        min: 1,
        max: 4,
        step: 1,
        initial: 1,
        valueSuffix: ' Å',
        goalAt: 3,
        meter: {
          label: t('邊數（佔全部原子對 %）', 'Edges (% of all pairs)'),
          values: Object.fromEntries(
            [1, 2, 3, 4].map((r) => {
              const rc = [1.4, 1.8, 2.5, 3.5][r - 1];
              return [r, Math.round((pairs.filter((p) => p.d <= rc).length / pairs.length) * 100)];
            }),
          ),
        },
        frames: Object.fromEntries(
          [1, 2, 3, 4].map((r) => {
            const rc = [1.4, 1.8, 2.5, 3.5][r - 1];
            const shown = pairs.filter((p) => p.d <= rc);
            const notes: Record<number, [string, string]> = {
              1: [
                'r_c=1.4Å：只有 O–C 一條邊。半徑太小，H 原子被孤立，分子被切碎了。',
                'r_c=1.4Å: only the O–C edge survives. Too small a radius isolates the H atoms and shreds the molecule.',
              ],
              2: [
                'r_c=1.8Å：近鄰都連上了（6 條邊）。典型選擇落在這一帶：夠涵蓋化學作用，又不至於全連通。',
                'r_c=1.8Å: all near neighbors connect (6 edges). Typical choices live here: wide enough for chemistry, short of fully connected.',
              ],
              3: [
                'r_c=2.5Å：9 條邊，幾乎全連通。邊數隨半徑的立方成長，大系統裡這是成本災難。',
                'r_c=2.5Å: 9 edges, nearly fully connected. Edge count grows with the cube of the radius — a cost disaster in large systems.',
              ],
              4: [
                'r_c=3.5Å：全部 10 對都連上。遠處原子的微弱作用被全額計入，訊息也被稀釋。',
                'r_c=3.5Å: all 10 pairs connect. Distant atoms’ faint influence counts at full price, and messages get diluted.',
              ],
            };
            return [
              r,
              {
                annotation: t(notes[r][0], notes[r][1]),
                scene: {
                  edges: shown.map((p) => ({ from: p.from, to: p.to, label: `${p.d}Å` })),
                  notation: `r_c = ${rc}Å · ${shown.length} edges`,
                },
                metrics: [{ label: t('邊數', 'Edges'), value: `${shown.length} / ${pairs.length}` }],
              },
            ];
          }),
        ),
        discovery: t(
          '你剛才調的是幾何 GNN 的核心旋鈕：r_c 太小丟掉作用、太大邊數爆炸。真實系統還要靠鄰居列表與平滑截斷函數，讓原子進出半徑時訊息不跳變。',
          'You just turned geometric GNNs’ core knob: too small a cutoff drops interactions, too large and edges explode. Real systems add neighbor lists and smooth cutoff functions so messages do not jump as atoms cross the radius.',
        ),
      },
    },
    {
      id: 'l14-s5',
      category: 'mechanism',
      shortLabel: t('距離 vs 方向', 'Distance vs direction'),
      title: t('切換訊息：只看距離，還是也看方向？', 'Flip the message: distance only, or direction too?'),
      body: [
        t(
          '兩個 H 距 O 都是 1.5Å，方向卻不同。切換 SchNet 式與 EGNN 式訊息，看模型能分辨什麼。',
          'Both H atoms sit 1.5Å from O in different directions. Flip between SchNet-style and EGNN-style messages and see what each can distinguish.',
        ),
      ],
      scene: scene({
        highlightNodeIds: ['O', 'H1', 'H2'],
        caption: t('同距離、不同方向：距離訊息看不見，方向訊息看得見', 'Same distance, different direction: invisible to distance messages, visible to directional ones'),
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l14-i5',
        conceptTag: 'distance-vs-direction',
        goal: t('兩種訊息都看過', 'See both message types'),
        modes: [
          {
            id: 'distance',
            label: t('(a) SchNet：只看距離', '(a) SchNet: distance only'),
            frame: {
              annotation: t('兩個 H 的訊息權重相同（d=1.5Å）。輸出不變性完美，但模型不知道 H 在左邊還是右邊，預測力或更新座標時就卡住了。', 'Both H messages carry equal weight (d=1.5Å). Invariance is perfect, but the model does not know whether H is on the left or right — predicting forces or updating coordinates stalls here.'),
              scene: {
                panelLabel: '(a)',
                edges: [
                  { from: 'O', to: 'H1', label: 'W(1.5)' },
                  { from: 'O', to: 'H2', label: 'W(1.5)' },
                  { from: 'O', to: 'C', label: 'W(1.3)' },
                ],
                notation: 'm_ij = h_j ⊙ W(d_ij)',
              },
            },
          },
          {
            id: 'direction',
            label: t('(b) EGNN：也看方向', '(b) EGNN: direction too'),
            frame: {
              annotation: t('EGNN（Satorras et al., 2021）額外用相對向量 (x_i − x_j)：兩個 H 的方向相反，座標更新的方向也相反。旋轉輸入，更新跟著旋轉，等變。', 'EGNN (Satorras et al., 2021) also uses the relative vector (x_i − x_j): the two H atoms pull in opposite directions, so their coordinate updates point opposite ways. Rotate the input and the update rotates with it — equivariant.'),
              scene: {
                panelLabel: '(b)',
                edges: [
                  { from: 'O', to: 'H1', label: 'x_O−x_H ←', directed: true, tone: 'accent' },
                  { from: 'O', to: 'H2', label: '→ x_O−x_H', directed: true, tone: 'accent' },
                  { from: 'O', to: 'C', label: 'x_O−x_C' },
                ],
                messages: [
                  { from: 'H1', to: 'O', tone: 'accent' },
                  { from: 'H2', to: 'O', tone: 'accent' },
                ],
                notation: 'Δx_i = Σ_j (x_i − x_j) · φ(m_ij)',
              },
            },
          },
        ],
        discovery: t(
          '關鍵技巧：方向只透過相對向量 (x_i − x_j) 進入，並乘上純量權重。平移時相對向量不變、旋轉時它跟著轉，等變性由構造保證，不用學。',
          'The key trick: direction enters only through relative vectors (x_i − x_j), scaled by scalar weights. Relative vectors ignore translation and rotate with the input — equivariance holds by construction, not by learning.',
        ),
      },
    },
    {
      id: 'l14-s6',
      category: 'mechanism',
      shortLabel: t('等變座標更新', 'Equivariant update'),
      title: t('拖動 EGNN 一層：座標如何被訊息推動', 'Scrub one EGNN layer: how messages push coordinates'),
      body: [
        t(
          'EGNN 的一層同時更新特徵 h 與座標 x。拖動看座標如何沿相對向量方向移動，像學出來的力場在推原子。',
          'One EGNN layer updates features h and coordinates x together. Scrub to see coordinates move along relative vectors — like a learned force field pushing atoms.',
        ),
      ],
      scene: scene({
        caption: t('EGNN 層：訊息 → 純量權重 → 沿相對向量更新座標', 'EGNN layer: messages → scalar weights → coordinate updates along relative vectors'),
        notation: 'x_i ← x_i + Σ_j (x_i − x_j) φ(m_ij)',
      }),
      interaction: {
        kind: 'timeline-scrub',
        id: 'l14-i6',
        conceptTag: 'egnn-coordinate-update',
        goal: t('拖到座標更新完成', 'Scrub until the coordinate update lands'),
        frames: [
          {
            label: t('(a) 輸入座標', '(a) Input coordinates'),
            annotation: t('起點：原子座標 x_i 與特徵 h_i。座標不是普通特徵，它必須遵守對稱性。', 'Start: atom coordinates x_i and features h_i. Coordinates are not ordinary features — they must obey the symmetry.'),
            scene: { panelLabel: '(a)', notation: '(h_i, x_i) for each atom' },
          },
          {
            label: t('(b) 算訊息', '(b) Compute messages'),
            annotation: t('訊息只看不變量：特徵與距離平方 ‖x_i−x_j‖²。先算純量，再碰方向。', 'Messages read only invariants: features and squared distances ‖x_i−x_j‖². Scalars first, direction later.'),
            scene: {
              panelLabel: '(b)',
              messages: [
                { from: 'H1', to: 'O' }, { from: 'H2', to: 'O' },
                { from: 'C', to: 'O' }, { from: 'N', to: 'C' },
              ],
              notation: 'm_ij = φ_e(h_i, h_j, ‖x_i−x_j‖²)',
            },
          },
          {
            label: t('(c) 推座標', '(c) Push coordinates'),
            annotation: t('每個鄰居沿相對向量 (x_i−x_j) 推一把，推力大小是學出的純量 φ(m_ij)。正負決定吸引或排斥。', 'Each neighbor pushes along the relative vector (x_i−x_j) with learned scalar strength φ(m_ij). The sign decides attraction or repulsion.'),
            scene: {
              panelLabel: '(c)',
              highlightNodeIds: ['O', 'H1', 'H2'],
              edges: [
                { from: 'H1', to: 'O', label: 'push', directed: true, tone: 'accent' },
                { from: 'H2', to: 'O', label: 'push', directed: true, tone: 'accent' },
                { from: 'O', to: 'C' },
                { from: 'C', to: 'N' },
              ],
              notation: 'Δx_i = Σ_j (x_i − x_j) · φ(m_ij)',
            },
          },
          {
            label: t('(d) 新座標', '(d) New coordinates'),
            annotation: t('座標更新完成：H 被輕輕推開、分子微微張開。若先旋轉輸入再跑這一層，得到的座標恰好是旋轉後的結果，等變性在每層都成立。', 'Coordinates updated: the H atoms are nudged apart and the molecule opens slightly. Rotate the input first and run this layer, and the result is exactly the rotated output — equivariance holds at every layer.'),
            scene: {
              panelLabel: '(d)',
              nodes: rotated(0).map((n) =>
                n.id === 'H1' ? { ...n, x: n.x - 18, y: n.y - 10 }
                : n.id === 'H2' ? { ...n, x: n.x + 18, y: n.y - 10 }
                : n.id === 'N' ? { ...n, x: n.x - 8, y: n.y + 6 }
                : n,
              ),
              notation: 'x_i′ = x_i + Δx_i · h_i′ = φ_h(h_i, Σ m_ij)',
            },
          },
        ],
        discovery: t(
          'EGNN 用最便宜的方式拿到等變性：純量權重 × 相對向量。不需要球諧函數這類重型數學，但表達能力也因此受限，這正是 MACE 要補的。',
          'EGNN gets equivariance cheaply: scalar weights times relative vectors. No heavy machinery like spherical harmonics — but expressivity is capped, which is exactly what MACE sets out to fix.',
        ),
      },
    },
    {
      id: 'l14-s7',
      category: 'mechanism',
      shortLabel: t('MACE 多體訊息', 'MACE many-body messages'),
      title: t('切換訊息階數：成對，還是多體？', 'Flip message order: pairwise, or many-body?'),
      body: [
        t(
          '鍵角 ∠H–O–H ≈ 106° 是三個原子的事，成對訊息要疊很多層才拼得出來。MACE（Batatia et al., 2022）讓訊息一次看多個鄰居。切換比較。',
          'The bond angle ∠H–O–H ≈ 106° involves three atoms; pairwise messages need many layers to assemble it. MACE (Batatia et al., 2022) lets one message see several neighbors at once. Flip to compare.',
        ),
      ],
      scene: scene({
        highlightNodeIds: ['H1', 'O', 'H2'],
        caption: t('多體訊息：一次捕捉鍵角等高階幾何', 'Many-body messages: capturing bond angles and higher-order geometry in one step'),
        notation: '∠H–O–H ≈ 106°',
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l14-i7',
        conceptTag: 'mace-higher-order',
        goal: t('兩種訊息階數都看過', 'See both message orders'),
        modes: [
          {
            id: 'pairwise',
            label: t('(a) 成對訊息', '(a) Pairwise'),
            frame: {
              annotation: t('SchNet / EGNN：訊息一次看一對原子。鍵角資訊要靠多層傳遞間接拼湊，層數越深越難訓。', 'SchNet / EGNN: each message sees one atom pair. Bond-angle information must be assembled indirectly over many layers, and depth gets hard to train.'),
              scene: {
                panelLabel: '(a)',
                edges: [
                  { from: 'O', to: 'H1', label: 'pair' },
                  { from: 'O', to: 'H2', label: 'pair' },
                  { from: 'O', to: 'C' },
                  { from: 'C', to: 'N' },
                ],
                notation: 'm_i = Σ_j f(h_j, d_ij)  — angles only via depth',
              },
            },
          },
          {
            id: 'many-body',
            label: t('(b) MACE 多體', '(b) MACE many-body'),
            frame: {
              annotation: t('MACE：把鄰居的方向用球諧函數編碼後做張量積，一層訊息就同時看見兩個 H 的相對角度。少層數、高精度，是目前分子勢能模型的主流路線之一。', 'MACE: neighbor directions are encoded with spherical harmonics and combined via tensor products, so one message layer sees the relative angle of both H atoms at once. Few layers, high accuracy — a leading route for molecular potentials today.'),
              scene: {
                panelLabel: '(b)',
                edges: [
                  { from: 'O', to: 'H1', label: '106°', tone: 'accent' },
                  { from: 'O', to: 'H2', label: '106°', tone: 'accent' },
                  { from: 'H1', to: 'H2', label: 'angle', dashed: true, tone: 'accent' },
                  { from: 'O', to: 'C' },
                  { from: 'C', to: 'N' },
                ],
                notation: 'm_i = Σ_{j,k} f(h_j, h_k, ∠jik)  — many-body in one layer',
              },
            },
          },
        ],
        discovery: t(
          '演化方向很清楚：SchNet 只看距離（不變），EGNN 加上方向（等變），MACE 再升到多體高階訊息。每一步都在問：還有哪些物理對稱性與幾何資訊沒被架構用上？',
          'The evolutionary direction is clear: SchNet reads distance only (invariant), EGNN adds direction (equivariant), MACE raises messages to many-body order. Each step asks: what physical symmetry and geometry is the architecture still leaving unused?',
        ),
      },
    },
    {
      id: 'l14-s8',
      category: 'explore',
      shortLabel: t('等變性檢驗', 'Equivariance check'),
      title: t('切換順序：先旋轉再預測，還是先預測再旋轉？', 'Flip the order: rotate-then-predict, or predict-then-rotate?'),
      body: [
        t(
          '等變性的操作定義：兩條路線結果相同。切換看「旋轉→預測力」與「預測力→旋轉」是否落在同一個答案。',
          'The operational definition of equivariance: both routes land on the same answer. Flip between "rotate, then predict forces" and "predict forces, then rotate".',
        ),
      ],
      scene: scene({
        caption: t('等變 = 變換與模型可交換順序', 'Equivariance = the transform and the model commute'),
        notation: 'F(Rx) = R·F(x)',
      }),
      interaction: {
        kind: 'toggle-compare',
        id: 'l14-i8',
        conceptTag: 'equivariance-commutes',
        goal: t('兩條路線都看過', 'See both routes'),
        modes: [
          {
            id: 'rotate-first',
            label: t('(a) 先旋轉再預測', '(a) Rotate, then predict'),
            frame: {
              annotation: t('把分子旋轉 90° 餵給 EGNN：預測出的力自動指向旋轉後的方向。模型從沒見過這個朝向的訓練資料也無妨。', 'Rotate the molecule 90° and feed it to EGNN: predicted forces automatically point in the rotated directions. It does not matter if training never saw this orientation.'),
              scene: {
                panelLabel: '(a)',
                nodes: rotated(90, { H1: 'F', H2: 'F' }),
                messages: [
                  { from: 'O', to: 'H1', tone: 'accent' },
                  { from: 'O', to: 'H2', tone: 'accent' },
                ],
                notation: 'F(Rx) — forces follow the molecule',
              },
            },
          },
          {
            id: 'predict-first',
            label: t('(b) 先預測再旋轉', '(b) Predict, then rotate'),
            frame: {
              annotation: t('先在原朝向預測力，再把力向量旋轉 90°：與路線 (a) 完全相同。兩條路相等，就是等變；不相等的模型在新朝向上會給出自相矛盾的物理。', 'Predict forces in the original orientation, then rotate the force vectors 90°: identical to route (a). Equality of the two routes is equivariance; a model where they differ gives self-contradictory physics at new orientations.'),
              scene: {
                panelLabel: '(b)',
                nodes: rotated(90, { H1: 'R·F', H2: 'R·F' }),
                messages: [
                  { from: 'O', to: 'H1', tone: 'success' },
                  { from: 'O', to: 'H2', tone: 'success' },
                ],
                notation: 'R·F(x) = F(Rx) ✓ same answer',
              },
            },
          },
        ],
        discovery: t(
          '對稱性建進架構 = 免費的資料增強：每個旋轉過的分子都不必再學一次。這是幾何 GNN 在分子、材料、物理模擬裡勝出的根本原因。',
          'Symmetry built into the architecture is free data augmentation: no rotated copy of a molecule ever needs relearning. That is the root reason geometric GNNs win in molecules, materials, and physics simulation.',
        ),
      },
    },
    {
      id: 'l14-s9',
      category: 'recap',
      shortLabel: t('回顧與銜接', 'Recap and bridge'),
      title: t('回顧：對稱性寫進架構', 'Recap: symmetry written into the architecture'),
      body: [
        t('點下面的句子回顧，這一課你親手旋轉過分子、調過截斷半徑。', 'Tap the lines to recap — you rotated the molecule and tuned the cutoff yourself.'),
      ],
      notes: [
        {
          text: t('不變 vs 等變：純量輸出不動，向量輸出跟著旋轉（SE(3) 對稱）。', 'Invariant vs equivariant: scalar outputs stay, vector outputs rotate along (SE(3) symmetry).'),
          nodeIds: ['O'],
        },
        {
          text: t('SchNet：訊息權重只看距離 d_ij，不變性免費，方向被丟掉。', 'SchNet: message weights read only distance d_ij — invariance for free, direction discarded.'),
          nodeIds: ['O', 'H1', 'H2'],
          edgeKeys: ['O->H1', 'O->H2'],
        },
        {
          text: t('EGNN：純量權重 × 相對向量更新座標，等變性由構造保證。', 'EGNN: scalar weights × relative vectors update coordinates; equivariance by construction.'),
          nodeIds: ['H1', 'H2'],
        },
        {
          text: t('MACE：多體高階訊息，一層就看見鍵角。', 'MACE: many-body higher-order messages see bond angles in one layer.'),
          nodeIds: ['H1', 'O', 'H2'],
        },
      ],
      callout: {
        title: t('回到主線', 'Back to the mainline'),
        body: t(
          '異質、時間、幾何，支線都整合進來了。回到主線的一個根本問題：為什麼 GNN 疊不深、傳不遠？下一課親手拆解 over-smoothing、over-squashing 與 heterophily。',
          'Heterogeneous, temporal, geometric — the branches are woven in. Back to a fundamental mainline puzzle: why can’t GNNs go deep or reach far? Next lesson takes apart over-smoothing, over-squashing, and heterophily by hand.',
        ),
      },
      scene: scene({
        highlightNodeIds: ['O'],
        messages: [{ from: 'H1', to: 'O' }, { from: 'H2', to: 'O' }, { from: 'C', to: 'O' }],
        caption: t('幾何 GNN：座標、對稱性與科學模擬', 'Geometric GNNs: coordinates, symmetry, and scientific simulation'),
        notation: 'f(Rx) = f(x) · F(Rx) = R·F(x)',
      }),
    },
  ],
};
