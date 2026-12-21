/**
 * Content schema — the contract between course content (data) and the
 * rendering features (lesson player, graph stage, questions).
 *
 * Lessons are pure data. Adding a lesson never requires touching the
 * player: write a `Lesson` object, register it in `content/lessons/index.ts`,
 * and make sure its catalog entry in `content/catalog.ts` has
 * `status: 'playable'`.
 */

export type Locale = 'zh-TW' | 'en';

/** Every user-facing string in content exists in both locales. */
export interface LocalizedText {
  'zh-TW': string;
  en: string;
}

/** Shorthand constructor used throughout the lesson files. */
export const t = (zhTW: string, en: string): LocalizedText => ({
  'zh-TW': zhTW,
  en,
});

export const pick = (text: LocalizedText, locale: Locale): string =>
  text[locale];

/* ------------------------------------------------------------------ */
/* Graph scene (rendered by features/graph-stage)                      */
/* ------------------------------------------------------------------ */

export type NodeTone = 'default' | 'accent' | 'muted' | 'warn' | 'success';

export interface SceneNode {
  id: string;
  /** Position in the 640×400 stage coordinate space. */
  x: number;
  y: number;
  label: string;
  /** Small line under the label, e.g. a feature vector "[1, 0]". */
  sublabel?: string;
  tone?: NodeTone;
  /** Explicit fill (e.g. a diffusing representation color). Overrides tone. */
  fill?: string;
  /** Explicit radius in stage units (default 26). */
  radius?: number;
}

export interface SceneEdge {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  tone?: NodeTone;
  /** Draw an arrowhead at `to` (directed edge). */
  directed?: boolean;
}

/** An animated dot travelling along an edge, showing message flow. */
export interface SceneMessage {
  from: string;
  to: string;
  tone?: NodeTone;
}

export interface Scene {
  nodes: SceneNode[];
  edges: SceneEdge[];
  messages?: SceneMessage[];
  highlightNodeIds?: string[];
  /** Edge keys in `${from}->${to}` form (either direction matches). */
  highlightEdgeKeys?: string[];
  /** Paper-figure caption, rendered as "Figure N: …" under the graph. */
  caption?: LocalizedText;
  /** Subpanel label in the paper-figure style, e.g. '(a)'. */
  panelLabel?: string;
  /** Subpanel title next to the label, e.g. 輸入圖 / Input graph. */
  panelTitle?: LocalizedText;
  /** Math notation shown in the figure header, e.g. 'G = (V, E)'. */
  notation?: string;
  /** Render a data table instead of the graph (table-vs-graph contrast). */
  view?: 'graph' | 'table';
  table?: { columns: LocalizedText[]; rows: string[][] };
  /** Show the live adjacency matrix beside the graph, computed from edges. */
  matrix?: boolean;
  /** Matrix cell [rowNodeId, colNodeId] to ring (e.g. the cell that flipped). */
  matrixHighlight?: [string, string];
}

/* ------------------------------------------------------------------ */
/* Explorations (rendered by features/questions)                       */
/* ------------------------------------------------------------------ */

export interface QuestionOption {
  id: string;
  text: LocalizedText;
  /**
   * Shown after the learner first explores this path (when it is not the
   * target path). Should show what this path leads to and what to notice
   * in the graph, inviting another try — never a judgment.
   * (For the target option this is unused; keep it short.)
   */
  hint: LocalizedText;
  /**
   * Detailed explanation. For a non-target option: where that path leads
   * and how the graph actually behaves. For the target option: why this
   * is the outcome the graph produces. Shown after repeated detours, and
   * in the post-discovery "where the other paths lead" expander.
   */
  explanation: LocalizedText;
}

interface QuestionBase {
  id: string;
  prompt: LocalizedText;
  /** Concept tag used for the exploration trail, e.g. 'homophily'. */
  conceptTag: string;
}

export interface MultipleChoiceQuestion extends QuestionBase {
  kind: 'multiple-choice';
  options: QuestionOption[];
  correctOptionId: string;
}

/**
 * Predict-before-reveal: same judging as multiple choice, but framed as a
 * prediction and followed by a reveal line once solved.
 */
export interface PredictionQuestion extends QuestionBase {
  kind: 'prediction';
  options: QuestionOption[];
  correctOptionId: string;
  reveal: LocalizedText;
}

/** Answer by clicking nodes directly on the graph stage. */
export interface NodeSelectionQuestion extends QuestionBase {
  kind: 'node-selection';
  correctNodeIds: string[];
  /** Shown after the first detour submission. */
  hint: LocalizedText;
  /** Nodes highlighted on the stage together with the hint. */
  hintHighlightNodeIds?: string[];
  /** Guided-discovery explanation shown after repeated detours. */
  explanation: LocalizedText;
  /** Short confirmation shown once solved. */
  confirmation: LocalizedText;
}

export type Question =
  | MultipleChoiceQuestion
  | PredictionQuestion
  | NodeSelectionQuestion;

/* ------------------------------------------------------------------ */
/* Manipulation interactions (rendered by features/interactions)       */
/*                                                                     */
/* The learner operates the figure — drags a slider, flips a mode,    */
/* probes nodes, edits edges, scrubs rounds — and the graph reacts    */
/* live. Progression unlocks by PRODUCING the phenomenon (the goal),  */
/* never by answering. Each kind is pure data: frames describe the    */
/* scene/annotation for every reachable state, so lesson files may    */
/* compute frames programmatically (diffusion colors, hop sets, …).   */
/* ------------------------------------------------------------------ */

/** One reachable state of a manipulation: what the figure shows and the
 *  1–2 lines of annotation that follow that state. `scene` is merged
 *  shallowly over the step's base scene. */
export interface InteractionFrame {
  annotation: LocalizedText;
  scene?: Partial<Scene>;
  metrics?: MetricTile[];
}

interface InteractionBase {
  id: string;
  conceptTag: string;
  /** The phenomenon to produce, in invitation tone, e.g.
   *  「把層數拉到所有節點變成同一個顏色」. */
  goal: LocalizedText;
  /** Discovery line shown once the goal is reached. */
  discovery: LocalizedText;
}

/** Drag a parameter; the figure recomputes per frame. Goal: reach
 *  `goalAt` (at-least by default). Frames keyed by slider value. */
export interface SliderExperiment extends InteractionBase {
  kind: 'slider-experiment';
  paramLabel: LocalizedText;
  min: number;
  max: number;
  step: number;
  initial: number;
  /** Rendered around the value, e.g. prefix 'K = '. */
  valuePrefix?: string;
  valueSuffix?: string;
  frames: Record<number, InteractionFrame>;
  goalAt: number;
  goalDirection?: 'at-least' | 'at-most';
  /** Optional meter under the slider, percent per slider value. */
  meter?: { label: LocalizedText; values: Record<number, number> };
}

/** Switch between modes (mean/sum, table/graph, with/without self-loop).
 *  Goal: view every mode (or every mode in `goalModeIds`). */
export interface ToggleCompare extends InteractionBase {
  kind: 'toggle-compare';
  modes: { id: string; label: LocalizedText; frame: InteractionFrame }[];
  initialModeId?: string;
  goalModeIds?: string[];
}

/** Free exploration: tap nodes, neighbors/messages light up, readout
 *  follows. Goal: probe `minProbes` distinct nodes (and every node in
 *  `targetNodeIds` when given — finding them IS the exploration). */
export interface Probe extends InteractionBase {
  kind: 'probe';
  minProbes: number;
  targetNodeIds?: string[];
  /** Per-node annotation shown while that node is probed. */
  nodeNotes?: Record<string, LocalizedText>;
  /** Annotation before the first tap. */
  initialAnnotation: LocalizedText;
}

/** Tap two nodes to add/remove the edge between them (or tap an edge to
 *  remove it); receptive field / matrix / readout update live. */
export interface EdgeEditing extends InteractionBase {
  kind: 'edge-editing';
  /** Node whose neighborhood readout + highlight follows the edits. */
  focusNodeId?: string;
  /** Highlight nodes within this many hops of the focus (default 1). */
  highlightHops?: number;
  /** Show the live adjacency matrix beside the figure. */
  showMatrix?: boolean;
  goalCondition:
    | { type: 'edge-present'; pair: [string, string] }
    | { type: 'edge-absent'; pair: [string, string] }
    | { type: 'any-change' };
  initialAnnotation: LocalizedText;
  /** Annotation after the first edit (before the goal, if different). */
  changedAnnotation?: LocalizedText;
}

/** Scrub (or play) through message-passing rounds; messages animate
 *  along edges, node values update per frame. Goal: reach `goalIndex`
 *  (default: the last frame). */
export interface TimelineScrub extends InteractionBase {
  kind: 'timeline-scrub';
  frames: (InteractionFrame & { label: LocalizedText })[];
  goalIndex?: number;
}

export type Interaction =
  | SliderExperiment
  | ToggleCompare
  | Probe
  | EdgeEditing
  | TimelineScrub;

/** A short annotation line anchored to the figure: tapping/hovering it
 *  rings the corresponding nodes/edges on the stage. This is how
 *  explanation stays on the graph instead of in paragraphs. */
export interface AnnotationNote {
  text: LocalizedText;
  nodeIds?: string[];
  edgeKeys?: string[];
}

/* ------------------------------------------------------------------ */
/* Lessons                                                             */
/* ------------------------------------------------------------------ */

export type StepCategory =
  | 'problem'
  | 'mechanism'
  | 'explore'
  | 'case'
  | 'recap';

export interface MetricTile {
  label: LocalizedText;
  value: string;
  tone?: NodeTone;
}

export interface Step {
  id: string;
  category: StepCategory;
  /** Short label shown in the stepper and the Next-button preview. */
  shortLabel: LocalizedText;
  title: LocalizedText;
  /** Short prose only — the figure carries the explanation. Keep to
   *  1–2 brief paragraphs; prefer `notes` + interaction annotations. */
  body: LocalizedText[];
  /** Figure-anchored annotation lines; tapping one rings its nodes. */
  notes?: AnnotationNote[];
  /** Optional tinted callout (definition, warning, CS analogy…). */
  callout?: { title: LocalizedText; body: LocalizedText };
  /** Optional monospace block: adjacency matrix, one-line formula, code. */
  code?: string;
  scene: Scene;
  metrics?: MetricTile[];
  /** If present, the learner explores until reaching the intended
   *  outcome; only then does Next become available. */
  question?: Question;
  /** Manipulation interaction: operate the figure, produce the
   *  phenomenon, and Next unlocks. Preferred over `question`. */
  interaction?: Interaction;
}

export interface Lesson {
  /** Matches the catalog entry id, e.g. 'lesson-01'. */
  id: string;
  steps: Step[];
}

/* ------------------------------------------------------------------ */
/* Catalog (all 21 lessons, playable or outline)                       */
/* ------------------------------------------------------------------ */

export type LessonStatus = 'playable' | 'outline';

export interface CatalogLesson {
  id: string;
  /** 1-based position in the course. */
  number: number;
  chapterId: string;
  title: LocalizedText;
  summary: LocalizedText;
  /** Era label, e.g. '2016–2018'. */
  era: string;
  minutes: number;
  status: LessonStatus;
  /** The causal question this lesson answers. */
  keyQuestion: LocalizedText;
  keyModels: string[];
  /** One line handing the story to the next lesson. */
  bridge: LocalizedText;
}

export interface Chapter {
  id: string;
  number: number;
  title: LocalizedText;
  era: string;
}

export interface GlossaryTerm {
  id: string;
  term: LocalizedText;
  definition: LocalizedText;
  lessonId: string;
}
