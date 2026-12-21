import { useCallback, useEffect, useState } from 'react';
import type { CatalogLesson, Lesson, Locale } from '../../content/schema';
import { pick } from '../../content/schema';
import { chapterById } from '../../content/catalog';
import type { UiStrings } from '../../i18n';
import { GraphStage } from '../graph-stage/GraphStage';
import { QuestionCard } from '../questions/QuestionCard';
import {
  InteractionPanel,
  useInteraction,
} from '../interactions/InteractionPanel';
import { stepKey } from '../course/progress';
import { Pill } from '../../shared/ui';

interface LessonPlayerProps {
  catalogLesson: CatalogLesson;
  lesson: Lesson;
  nextLesson: CatalogLesson | null;
  locale: Locale;
  strings: UiStrings;
  stepIndex: number;
  isCompleted: boolean;
  /** Persisted step keys whose goal was reached in an earlier visit. */
  achievedStepKeys: string[];
  /** Furthest step reached in this lesson (persisted across sessions). */
  furthestStep: number;
  onStepChange: (stepIndex: number) => void;
  /** Record that this step's goal was just produced. */
  onGoalAchieved: (key: string, conceptTag?: string, stepId?: string) => void;
  /** Called when the learner finishes the final step. */
  onFinish: () => void;
  onDetour: (questionId: string, conceptTag: string, chosenOptionId?: string) => void;
}

/**
 * Step-through lesson player. On an exploration step, Next (and forward
 * step-circle jumps, and ArrowRight) become available once the learner
 * reaches the intended outcome on the graph — framed as discovery, not
 * as passing a test. Previously completed lessons re-read freely.
 */
export function LessonPlayer({
  catalogLesson,
  lesson,
  nextLesson,
  locale,
  strings,
  stepIndex,
  isCompleted,
  achievedStepKeys,
  furthestStep,
  onStepChange,
  onGoalAchieved,
  onFinish,
  onDetour,
}: LessonPlayerProps) {
  const steps = lesson.steps;
  const safeIndex = Math.min(Math.max(stepIndex, 0), steps.length - 1);
  const step = steps[safeIndex];
  const isLast = safeIndex === steps.length - 1;
  const questionCount = steps.filter((s) => s.question || s.interaction).length;
  const currentStepKey = stepKey(lesson.id, step.id);
  const achievedCurrent = achievedStepKeys.includes(currentStepKey);

  const [maxReached, setMaxReached] = useState(safeIndex);
  const [solvedCurrent, setSolvedCurrent] = useState(false);
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [hintNodeIds, setHintNodeIds] = useState<string[]>([]);
  const [noteHighlight, setNoteHighlight] = useState<{
    nodeIds: string[];
    edgeKeys: string[];
  } | null>(null);

  // Reset per-step interaction state whenever the step changes.
  useEffect(() => {
    setSolvedCurrent(false);
    setSelectedNodeIds([]);
    setHintNodeIds([]);
    setNoteHighlight(null);
    setMaxReached((prev) => Math.max(prev, safeIndex));
    window.scrollTo({ top: 0 });
  }, [safeIndex, lesson.id]);

  const interaction = useInteraction(step, () => {
    setSolvedCurrent(true);
    onGoalAchieved(currentStepKey, step.interaction?.conceptTag, step.id);
  });

  const waitingToExplore =
    Boolean(step.question || step.interaction) &&
    !solvedCurrent &&
    !achievedCurrent &&
    !isCompleted;

  // Live scene: interaction-transformed, plus any annotation-note ring.
  const baseScene = interaction?.scene ?? step.scene;
  const scene = noteHighlight
    ? {
        ...baseScene,
        highlightNodeIds: [
          ...new Set([
            ...(baseScene.highlightNodeIds ?? []),
            ...noteHighlight.nodeIds,
          ]),
        ],
        highlightEdgeKeys: [
          ...new Set([
            ...(baseScene.highlightEdgeKeys ?? []),
            ...noteHighlight.edgeKeys,
          ]),
        ],
      }
    : baseScene;
  const metrics = interaction?.metrics ?? step.metrics;

  const goNext = useCallback(() => {
    if (waitingToExplore) return;
    if (isLast) {
      onFinish();
    } else {
      onStepChange(safeIndex + 1);
    }
  }, [waitingToExplore, isLast, onFinish, onStepChange, safeIndex]);

  const goBack = useCallback(() => {
    if (safeIndex > 0) onStepChange(safeIndex - 1);
  }, [onStepChange, safeIndex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goBack]);

  const chapter = chapterById.get(catalogLesson.chapterId);
  const nextLabel = isLast
    ? nextLesson
      ? strings.nextLessonPreview(pick(nextLesson.title, locale))
      : strings.finishLesson
    : strings.nextPreview(pick(steps[safeIndex + 1].shortLabel, locale));

  const toggleNode = (nodeId: string) =>
    setSelectedNodeIds((prev) =>
      prev.includes(nodeId) ? prev.filter((id) => id !== nodeId) : [...prev, nodeId],
    );

  return (
    <article className="lesson-player">
      <header className="lesson-header">
        <p className="eyebrow">
          {chapter && `${strings.chapter(chapter.number)} · ${pick(chapter.title, locale)}`}
          {' · '}
          {strings.lessonOf(catalogLesson.number, 21)}
          {isCompleted && ` · ${strings.lessonCompleted}`}
        </p>
        <h1>{pick(catalogLesson.title, locale)}</h1>
        <div className="pill-row">
          <Pill>{strings.minutes(catalogLesson.minutes)}</Pill>
          <Pill>{strings.stepsCount(steps.length)}</Pill>
          <Pill tone="accent">{strings.questionsCount(questionCount)}</Pill>
          <Pill tone="muted">{catalogLesson.era}</Pill>
        </div>
        <p className="lesson-summary">{pick(catalogLesson.summary, locale)}</p>
      </header>

      {/* Stepper sits above the figure so the sticky bottom bar can never
          cover the step dots on mobile at the initial scroll position. */}
      <nav className="stepper" aria-label={strings.inThisLesson}>
        <div className="stepper-circles">
          {steps.map((s, i) => {
            const reachable =
              isCompleted || i <= Math.max(maxReached, furthestStep);
            return (
              <button
                key={s.id}
                type="button"
                className={[
                  'step-circle',
                  i === safeIndex ? 'is-current' : '',
                  i < safeIndex ? 'is-done' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                disabled={!reachable}
                aria-current={i === safeIndex ? 'step' : undefined}
                aria-label={`${strings.stepOf(i + 1, steps.length)}: ${pick(s.shortLabel, locale)}`}
                title={pick(s.shortLabel, locale)}
                onClick={() => reachable && onStepChange(i)}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <p className="stepper-label">
          {strings.stepOf(safeIndex + 1, steps.length)} · {pick(step.shortLabel, locale)}
        </p>
      </nav>

      <div className="card stage-card">
        <GraphStage
          scene={scene}
          locale={locale}
          strings={strings}
          figureNumber={safeIndex + 1}
          selectable={
            interaction?.selectable ||
            (step.question?.kind === 'node-selection' && !solvedCurrent)
          }
          selectedNodeIds={
            interaction?.selectable ? interaction.selectedNodeIds : selectedNodeIds
          }
          onToggleNode={interaction?.selectable ? interaction.onNodeClick : toggleNode}
          onEdgeClick={interaction?.onEdgeClick}
          hintNodeIds={hintNodeIds}
        />
        {metrics && metrics.length > 0 && (
          <div className="metric-row" aria-label="metrics">
            {metrics.map((m, i) => (
              <div key={i} className={`metric-tile tone-${m.tone ?? 'default'}`}>
                <span className="metric-label">{pick(m.label, locale)}</span>
                <span className="metric-value">{m.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <section className="step-card">
        <div className="pill-row">
          <Pill tone={step.category === 'explore' ? 'accent' : 'default'}>
            {strings.categories[step.category]}
          </Pill>
        </div>
        <h2>{pick(step.title, locale)}</h2>
        {step.body.map((paragraph, i) => (
          <p key={i}>{pick(paragraph, locale)}</p>
        ))}
        {step.notes && step.notes.length > 0 && (
          <div className="annotation-notes">
            <p className="annotation-notes-hint">{strings.interaction.noteHint}</p>
            {step.notes.map((note, i) => {
              const active =
                noteHighlight !== null &&
                noteHighlight.nodeIds === (note.nodeIds ?? []) &&
                noteHighlight.edgeKeys === (note.edgeKeys ?? []);
              return (
                <button
                  key={i}
                  type="button"
                  className={`annotation-note${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() =>
                    setNoteHighlight(
                      active
                        ? null
                        : {
                            nodeIds: note.nodeIds ?? [],
                            edgeKeys: note.edgeKeys ?? [],
                          },
                    )
                  }
                >
                  {pick(note.text, locale)}
                </button>
              );
            })}
          </div>
        )}
        {step.code && <pre className="code-block">{step.code}</pre>}
        {step.callout && (
          <aside className="callout">
            <p className="callout-title">{pick(step.callout.title, locale)}</p>
            <p>{pick(step.callout.body, locale)}</p>
          </aside>
        )}
      </section>

      {step.question && (
        <QuestionCard
          key={step.id}
          question={step.question}
          locale={locale}
          strings={strings}
          selectedNodeIds={selectedNodeIds}
          onClearSelection={() => setSelectedNodeIds([])}
          onHintHighlight={setHintNodeIds}
          onSolved={() => {
            setSolvedCurrent(true);
            onGoalAchieved(currentStepKey, step.question?.conceptTag, step.id);
          }}
          onDetour={(chosenOptionId) =>
            onDetour(step.question!.id, step.question!.conceptTag, chosenOptionId)
          }
        />
      )}

      {step.interaction && interaction && (
        <InteractionPanel
          key={step.id}
          interaction={step.interaction}
          view={interaction}
          baseScene={step.scene}
          locale={locale}
          strings={strings}
          alreadyAchieved={achievedCurrent && !solvedCurrent}
        />
      )}

      <div className="bottom-bar">
        <button
          type="button"
          className="btn btn-ghost"
          disabled={safeIndex === 0}
          onClick={goBack}
        >
          ← {strings.back}
        </button>
        <span className="keyboard-hint">{strings.keyboardHint}</span>
        <button
          type="button"
          className="btn btn-primary btn-next"
          disabled={waitingToExplore}
          aria-disabled={waitingToExplore}
          title={waitingToExplore ? strings.interaction.continueNote : undefined}
          onClick={goNext}
        >
          {nextLabel} →
        </button>
      </div>
    </article>
  );
}
