import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  Interaction,
  Locale,
  MetricTile,
  Scene,
  SceneEdge,
  Step,
} from '../../content/schema';
import { pick } from '../../content/schema';
import type { UiStrings } from '../../i18n';

/**
 * Manipulation interactions: the learner operates the figure and the
 * graph reacts live. `useInteraction` owns the per-step state and
 * derives the live scene; `InteractionPanel` renders the quiet
 * instrument controls under the figure. Progression unlocks when the
 * phenomenon (the interaction's goal) is produced — latched, so
 * dragging back never re-locks Next. No answering, no judgment.
 */

interface RawState {
  stepId: string;
  sliderValue: number;
  modeId: string;
  visitedModeIds: string[];
  probedIds: string[];
  probeSelected: string | null;
  edges: SceneEdge[] | null;
  pendingNode: string | null;
  lastChangedPair: [string, string] | null;
  edited: boolean;
  timelineIndex: number;
  goalLatched: boolean;
}

function defaults(step: Step): RawState {
  const it = step.interaction;
  return {
    stepId: step.id,
    sliderValue: it?.kind === 'slider-experiment' ? it.initial : 0,
    modeId:
      it?.kind === 'toggle-compare'
        ? (it.initialModeId ?? it.modes[0].id)
        : '',
    visitedModeIds:
      it?.kind === 'toggle-compare'
        ? [it.initialModeId ?? it.modes[0].id]
        : [],
    probedIds: [],
    probeSelected: null,
    edges: null,
    pendingNode: null,
    lastChangedPair: null,
    edited: false,
    timelineIndex: 0,
    goalLatched: false,
  };
}

const edgeKey = (a: string, b: string) => [a, b].sort().join('–');

/** Initial edges for edge-editing: dashed base edges are candidates
 *  the learner may add, not edges that already exist. */
const initialEdges = (step: Step): SceneEdge[] =>
  step.scene.edges.filter((e) => !e.dashed);

function neighborsOf(edges: SceneEdge[], id: string): string[] {
  const out: string[] = [];
  for (const e of edges) {
    if (e.from === id) out.push(e.to);
    else if (e.to === id) out.push(e.from);
  }
  return out;
}

function withinHops(edges: SceneEdge[], focus: string, hops: number): Set<string> {
  const seen = new Set([focus]);
  let frontier = [focus];
  for (let h = 0; h < hops; h++) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const nb of neighborsOf(edges, id)) {
        if (!seen.has(nb)) {
          seen.add(nb);
          next.push(nb);
        }
      }
    }
    frontier = next;
  }
  return seen;
}

export interface InteractionView {
  /** Live scene to render (base scene transformed by the interaction). */
  scene: Scene;
  metrics?: MetricTile[];
  /** Nodes on the stage are tappable (probe / edge-editing). */
  selectable: boolean;
  selectedNodeIds: string[];
  onNodeClick: (nodeId: string) => void;
  onEdgeClick?: (from: string, to: string) => void;
  goalMet: boolean;
  state: RawState;
  setState: (patch: Partial<RawState>) => void;
}

export function useInteraction(
  step: Step,
  onGoalReached: () => void,
): InteractionView | null {
  const it = step.interaction;
  const [raw, setRaw] = useState<RawState>(() => defaults(step));
  // When the step changes, fall back to that step's defaults immediately
  // (render-time), then sync state so later patches apply to the new step.
  const state = raw.stepId === step.id ? raw : defaults(step);
  useEffect(() => {
    if (raw.stepId !== step.id) setRaw(defaults(step));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.id]);

  const setState = (patch: Partial<RawState>) =>
    setRaw((prev) => ({
      ...(prev.stepId === step.id ? prev : defaults(step)),
      ...patch,
    }));

  const goalNow = useMemo(() => {
    if (!it) return false;
    switch (it.kind) {
      case 'slider-experiment':
        return it.goalDirection === 'at-most'
          ? state.sliderValue <= it.goalAt
          : state.sliderValue >= it.goalAt;
      case 'toggle-compare': {
        const needed = it.goalModeIds ?? it.modes.map((m) => m.id);
        return needed.every((id) => state.visitedModeIds.includes(id));
      }
      case 'probe':
        return (
          state.probedIds.length >= it.minProbes &&
          (it.targetNodeIds ?? []).every((id) => state.probedIds.includes(id))
        );
      case 'edge-editing': {
        const edges = state.edges ?? initialEdges(step);
        const has = (pair: [string, string]) =>
          edges.some((e) => edgeKey(e.from, e.to) === edgeKey(pair[0], pair[1]));
        if (it.goalCondition.type === 'edge-present') return has(it.goalCondition.pair);
        if (it.goalCondition.type === 'edge-absent')
          return state.edited && !has(it.goalCondition.pair);
        return state.edited;
      }
      case 'timeline-scrub':
        return state.timelineIndex >= (it.goalIndex ?? it.frames.length - 1);
    }
  }, [it, state, step.scene.edges]);

  const goalMet = state.goalLatched || goalNow;
  const goalCb = useRef(onGoalReached);
  goalCb.current = onGoalReached;
  useEffect(() => {
    if (goalNow && !state.goalLatched) {
      setRaw((prev) =>
        prev.stepId === step.id ? { ...prev, goalLatched: true } : prev,
      );
      goalCb.current();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goalNow, step.id]);

  const view = useMemo<InteractionView | null>(() => {
    if (!it) return null;
    const base = step.scene;
    let scene: Scene = base;
    let metrics: MetricTile[] | undefined;
    let selectable = false;
    let selectedNodeIds: string[] = [];
    let onEdgeClick: InteractionView['onEdgeClick'];

    if (it.kind === 'slider-experiment') {
      const frame = it.frames[state.sliderValue];
      if (frame) {
        scene = { ...base, ...frame.scene };
        metrics = frame.metrics;
      }
    } else if (it.kind === 'toggle-compare') {
      const mode = it.modes.find((m) => m.id === state.modeId) ?? it.modes[0];
      scene = { ...base, ...mode.frame.scene };
      metrics = mode.frame.metrics;
    } else if (it.kind === 'timeline-scrub') {
      const frame = it.frames[state.timelineIndex];
      if (frame) {
        scene = { ...base, ...frame.scene };
        metrics = frame.metrics;
      }
    } else if (it.kind === 'probe') {
      selectable = true;
      const sel = state.probeSelected;
      if (sel) {
        const nbs = neighborsOf(base.edges, sel);
        selectedNodeIds = [sel];
        scene = {
          ...base,
          nodes: base.nodes.map((n) =>
            n.id === sel
              ? { ...n, tone: 'accent' as const }
              : nbs.includes(n.id)
                ? { ...n, tone: n.tone ?? ('default' as const) }
                : { ...n, tone: 'muted' as const },
          ),
          highlightNodeIds: [sel, ...nbs],
          highlightEdgeKeys: nbs.map((nb) => `${nb}->${sel}`),
          messages: nbs.map((nb) => ({ from: nb, to: sel })),
        };
      }
    } else if (it.kind === 'edge-editing') {
      selectable = true;
      const edges = state.edges ?? initialEdges(step);
      const focus = it.focusNodeId;
      const near = focus
        ? withinHops(edges, focus, it.highlightHops ?? 1)
        : new Set<string>();
      selectedNodeIds = state.pendingNode ? [state.pendingNode] : [];
      scene = {
        ...base,
        edges,
        matrix: it.showMatrix ?? base.matrix,
        matrixHighlight: state.lastChangedPair ?? undefined,
        highlightNodeIds: focus ? [...near] : base.highlightNodeIds,
        highlightEdgeKeys: focus
          ? edges
              .filter((e) => near.has(e.from) && near.has(e.to))
              .map((e) => `${e.from}->${e.to}`)
          : base.highlightEdgeKeys,
      };
      onEdgeClick = (from, to) => {
        const current = state.edges ?? initialEdges(step);
        setState({
          edges: current.filter(
            (e) => edgeKey(e.from, e.to) !== edgeKey(from, to),
          ),
          lastChangedPair: [from, to],
          edited: true,
          pendingNode: null,
        });
      };
    }

    const onNodeClick = (nodeId: string) => {
      if (it.kind === 'probe') {
        setState({
          probeSelected: nodeId,
          probedIds: state.probedIds.includes(nodeId)
            ? state.probedIds
            : [...state.probedIds, nodeId],
        });
      } else if (it.kind === 'edge-editing') {
        if (!state.pendingNode) {
          setState({ pendingNode: nodeId });
        } else if (state.pendingNode === nodeId) {
          setState({ pendingNode: null });
        } else {
          const a = state.pendingNode;
          const current = state.edges ?? initialEdges(step);
          const exists = current.some(
            (e) => edgeKey(e.from, e.to) === edgeKey(a, nodeId),
          );
          setState({
            edges: exists
              ? current.filter((e) => edgeKey(e.from, e.to) !== edgeKey(a, nodeId))
              : [...current, { from: a, to: nodeId }],
            lastChangedPair: [a, nodeId],
            edited: true,
            pendingNode: null,
          });
        }
      }
    };

    return {
      scene,
      metrics,
      selectable,
      selectedNodeIds,
      onNodeClick,
      onEdgeClick,
      goalMet,
      state,
      setState,
    };
    // setState is stable enough for this derivation; state drives re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [it, step, state, goalMet]);

  return view;
}

/* ------------------------------------------------------------------ */

interface InteractionPanelProps {
  interaction: Interaction;
  view: InteractionView;
  baseScene: Scene;
  locale: Locale;
  strings: UiStrings;
  /** Goal was reached in an earlier visit (persisted): Next is already
   *  unlocked; the panel says so instead of re-locking. */
  alreadyAchieved: boolean;
}

export function InteractionPanel({
  interaction: it,
  view,
  baseScene,
  locale,
  strings,
  alreadyAchieved,
}: InteractionPanelProps) {
  const s = strings.interaction;
  const { state, setState, goalMet } = view;
  const [playing, setPlaying] = useState(false);

  // Timeline playback: advance one frame at a time until the end.
  useEffect(() => {
    if (!playing || it.kind !== 'timeline-scrub') return;
    if (state.timelineIndex >= it.frames.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(
      () => setState({ timelineIndex: state.timelineIndex + 1 }),
      1500,
    );
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, state.timelineIndex, it.kind]);

  let annotation: string | null = null;
  let controls: React.ReactNode = null;

  if (it.kind === 'slider-experiment') {
    const frame = it.frames[state.sliderValue];
    annotation = frame ? pick(frame.annotation, locale) : null;
    const meterPct = it.meter?.values[state.sliderValue];
    controls = (
      <div className="instrument">
        <div className="slider-row">
          <label htmlFor={`slider-${it.id}`}>{pick(it.paramLabel, locale)}</label>
          <input
            id={`slider-${it.id}`}
            type="range"
            min={it.min}
            max={it.max}
            step={it.step}
            value={state.sliderValue}
            onChange={(e) => setState({ sliderValue: Number(e.target.value) })}
          />
          <span className="slider-value">
            {it.valuePrefix ?? ''}
            {state.sliderValue}
            {it.valueSuffix ?? ''}
          </span>
        </div>
        {it.meter && meterPct !== undefined && (
          <div className="meter-row">
            <span>{pick(it.meter.label, locale)}</span>
            <span className="meter-track" aria-hidden="true">
              <span className="meter-fill" style={{ width: `${meterPct}%` }} />
            </span>
            <span className="meter-value">{meterPct}%</span>
          </div>
        )}
      </div>
    );
  } else if (it.kind === 'toggle-compare') {
    const mode = it.modes.find((m) => m.id === state.modeId) ?? it.modes[0];
    annotation = pick(mode.frame.annotation, locale);
    const needed = it.goalModeIds ?? it.modes.map((m) => m.id);
    const viewed = needed.filter((id) => state.visitedModeIds.includes(id)).length;
    controls = (
      <div className="instrument">
        <div className="mode-switch" role="group" aria-label={s.tryIt}>
          {it.modes.map((m) => (
            <button
              key={m.id}
              type="button"
              className={m.id === mode.id ? 'is-active' : ''}
              aria-pressed={m.id === mode.id}
              onClick={() =>
                setState({
                  modeId: m.id,
                  visitedModeIds: state.visitedModeIds.includes(m.id)
                    ? state.visitedModeIds
                    : [...state.visitedModeIds, m.id],
                })
              }
            >
              {pick(m.label, locale)}
            </button>
          ))}
        </div>
        <p className="instrument-readout">{s.modesViewed(viewed, needed.length)}</p>
      </div>
    );
  } else if (it.kind === 'probe') {
    const sel = state.probeSelected;
    const nbs = sel ? neighborsOf(baseScene.edges, sel) : [];
    annotation = sel
      ? pick(it.nodeNotes?.[sel] ?? it.initialAnnotation, locale)
      : pick(it.initialAnnotation, locale);
    const total = Math.max(it.minProbes, it.targetNodeIds?.length ?? 0);
    controls = (
      <div className="instrument">
        <p className="instrument-readout" aria-live="polite">
          {sel
            ? s.probeReadout(sel, nbs.join(locale === 'en' ? ', ' : '、'), nbs.length)
            : s.probeHint}
        </p>
        <p className="instrument-readout">
          {s.probeProgress(Math.min(state.probedIds.length, total), total)}
        </p>
      </div>
    );
  } else if (it.kind === 'edge-editing') {
    const edges = state.edges ?? baseScene.edges.filter((e) => !e.dashed);
    const focus = it.focusNodeId;
    const focusNbs = focus ? neighborsOf(edges, focus) : [];
    annotation = pick(
      state.edited && it.changedAnnotation
        ? it.changedAnnotation
        : it.initialAnnotation,
      locale,
    );
    controls = (
      <div className="instrument">
        <p className="instrument-readout" aria-live="polite">
          {state.pendingNode ? s.edgePending(state.pendingNode) : s.edgeHint}
        </p>
        {focus && (
          <p className="instrument-readout">
            {s.edgeReadout(focus, focusNbs.join(locale === 'en' ? ', ' : '、'))}
          </p>
        )}
      </div>
    );
  } else if (it.kind === 'timeline-scrub') {
    const frame = it.frames[state.timelineIndex];
    annotation = frame ? pick(frame.annotation, locale) : null;
    controls = (
      <div className="instrument">
        <div className="slider-row">
          <button
            type="button"
            className="btn btn-ghost timeline-play"
            onClick={() => {
              if (state.timelineIndex >= it.frames.length - 1) {
                setState({ timelineIndex: 0 });
                setPlaying(true);
              } else {
                setPlaying(!playing);
              }
            }}
          >
            {playing ? s.pause : s.play}
          </button>
          <input
            type="range"
            min={0}
            max={it.frames.length - 1}
            step={1}
            value={state.timelineIndex}
            aria-label={s.round(state.timelineIndex + 1, it.frames.length)}
            onChange={(e) => {
              setPlaying(false);
              setState({ timelineIndex: Number(e.target.value) });
            }}
          />
          <span className="slider-value">
            {s.round(state.timelineIndex + 1, it.frames.length)}
          </span>
        </div>
        {frame && (
          <p className="instrument-readout">{pick(frame.label, locale)}</p>
        )}
      </div>
    );
  }

  return (
    <section className="question-card interaction-card" aria-label={s.tryIt}>
      <p className="question-eyebrow">{s.tryIt}</p>
      <p className="interaction-goal">
        {s.goalPrefix}
        {pick(it.goal, locale)}
      </p>
      {annotation && (
        <p className="interaction-annotation" aria-live="polite">
          {annotation}
        </p>
      )}
      {controls}
      <div aria-live="polite">
        {goalMet ? (
          <div className="feedback feedback-discovery">
            <p className="feedback-title">{s.discovery}</p>
            <p>{pick(it.discovery, locale)}</p>
          </div>
        ) : alreadyAchieved ? (
          <p className="question-gate-note">{s.alreadyExplored}</p>
        ) : (
          <p className="question-gate-note">{s.continueNote}</p>
        )}
      </div>
    </section>
  );
}
