import { useState } from 'react';
import type { Locale, Question } from '../../content/schema';
import { pick } from '../../content/schema';
import type { UiStrings } from '../../i18n';

interface QuestionCardProps {
  question: Question;
  locale: Locale;
  strings: UiStrings;
  /** Node-selection only: nodes currently circled on the graph stage. */
  selectedNodeIds: string[];
  onClearSelection: () => void;
  /** Ask the stage to ring these nodes ("notice this" highlight). */
  onHintHighlight: (nodeIds: string[]) => void;
  onSolved: () => void;
  /** Record a detour in the exploration trail. */
  onDetour: (chosenOptionId?: string) => void;
}

/**
 * Exploration, not an exam. The learner picks a path and watches what
 * the graph does:
 *  - First detour: show where that path leads + what to notice, invite
 *    another try. No judgment language, no red/green, no lock icons.
 *  - Repeated detours: fuller guided-discovery explanation; explored
 *    paths subtly dim so the remaining ones stand out.
 *  - Reaching the intended outcome: discovery tone ("你看到了嗎——")
 *    plus an expandable look at where the other paths lead.
 * Progression rule is unchanged: the parent keeps Next unavailable
 * until `onSolved` fires. Remount per step via `key` to reset state.
 */
export function QuestionCard({
  question,
  locale,
  strings,
  selectedNodeIds,
  onClearSelection,
  onHintHighlight,
  onSolved,
  onDetour,
}: QuestionCardProps) {
  const [attempts, setAttempts] = useState(0);
  const [solved, setSolved] = useState(false);
  const [exploredOptionIds, setExploredOptionIds] = useState<string[]>([]);
  const [lastExploredOptionId, setLastExploredOptionId] = useState<string | null>(null);

  const q = strings.question;
  const heading =
    question.kind === 'prediction'
      ? q.prediction
      : question.kind === 'node-selection'
        ? q.nodeSelection
        : q.explore;

  const markSolved = () => {
    setSolved(true);
    onHintHighlight([]);
    onSolved();
  };

  const handleOption = (optionId: string) => {
    if (solved || exploredOptionIds.includes(optionId)) return;
    if (question.kind === 'node-selection') return;
    if (optionId === question.correctOptionId) {
      markSolved();
      return;
    }
    setAttempts((n) => n + 1);
    setLastExploredOptionId(optionId);
    setExploredOptionIds((prev) => [...prev, optionId]);
    onDetour(optionId);
  };

  const handleNodeSubmit = () => {
    if (solved || question.kind !== 'node-selection') return;
    const target = new Set(question.correctNodeIds);
    const reached =
      selectedNodeIds.length === target.size &&
      selectedNodeIds.every((id) => target.has(id));
    if (reached) {
      markSolved();
      return;
    }
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    onDetour(undefined);
    if (nextAttempts === 1) {
      onHintHighlight(question.hintHighlightNodeIds ?? []);
    } else {
      // After the guided explanation, ring the set the graph points to —
      // the learner still circles it themselves to move on.
      onHintHighlight(question.correctNodeIds);
    }
  };

  const exploredOption =
    question.kind !== 'node-selection' && lastExploredOptionId
      ? question.options.find((o) => o.id === lastExploredOptionId)
      : undefined;
  const targetOption =
    question.kind !== 'node-selection'
      ? question.options.find((o) => o.id === question.correctOptionId)
      : undefined;

  return (
    <section className="question-card" aria-label={heading}>
      <p className="question-eyebrow">{heading}</p>
      <p className="question-prompt">{pick(question.prompt, locale)}</p>

      {question.kind !== 'node-selection' && (
        <div className="question-options" role="group">
          {question.options.map((option, i) => {
            const explored = exploredOptionIds.includes(option.id);
            const isTargetPick = solved && option.id === question.correctOptionId;
            const isLastExplored = !solved && option.id === lastExploredOptionId;
            return (
              <button
                key={option.id}
                type="button"
                className={[
                  'question-option',
                  isTargetPick ? 'is-discovered' : '',
                  isLastExplored ? 'is-explored-current' : '',
                  explored && !isLastExplored ? 'is-explored' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                disabled={explored || solved}
                aria-disabled={explored || solved}
                title={explored ? q.exploredOption : undefined}
                onClick={() => handleOption(option.id)}
              >
                <span className="question-option-key">{String.fromCharCode(65 + i)}</span>
                <span>{pick(option.text, locale)}</span>
                {isTargetPick && <span className="question-option-dot" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}

      {question.kind === 'node-selection' && !solved && (
        <div className="question-node-actions">
          <span className="question-node-live" aria-live="polite">
            {selectedNodeIds.length === 0
              ? q.noneSelected
              : q.selectedNames([...selectedNodeIds].sort().join(locale === 'en' ? ', ' : '、'))}
          </span>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={selectedNodeIds.length === 0}
            onClick={onClearSelection}
          >
            {q.clearSelection}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={selectedNodeIds.length === 0}
            onClick={handleNodeSubmit}
          >
            {q.submit}
          </button>
        </div>
      )}

      <div aria-live="polite">
        {!solved && attempts === 1 && (
          <div className="feedback feedback-detour">
            <p className="feedback-title">
              {q.detourFirst} · {q.noticeLabel}
            </p>
            <p>
              {question.kind === 'node-selection'
                ? pick(question.hint, locale)
                : exploredOption && pick(exploredOption.hint, locale)}
            </p>
          </div>
        )}

        {!solved && attempts >= 2 && (
          <div className="feedback feedback-guide">
            <p className="feedback-title">
              {q.detourAgain} · {q.explanationLabel}
            </p>
            <p>
              {question.kind === 'node-selection'
                ? pick(question.explanation, locale)
                : exploredOption && pick(exploredOption.explanation, locale)}
            </p>
          </div>
        )}

        {solved && (
          <div className="feedback feedback-discovery">
            <p className="feedback-title">{q.discovery}</p>
            <p>
              {question.kind === 'node-selection'
                ? pick(question.confirmation, locale)
                : targetOption && pick(targetOption.explanation, locale)}
            </p>
            {question.kind === 'prediction' && (
              <p>
                <strong>{q.revealLabel}：</strong>
                {pick(question.reveal, locale)}
              </p>
            )}
            {question.kind !== 'node-selection' && (
              <details className="feedback-details">
                <summary>{q.otherPaths}</summary>
                <ul>
                  {question.options
                    .filter((o) => o.id !== question.correctOptionId)
                    .map((o) => (
                      <li key={o.id}>
                        <strong>{pick(o.text, locale)}</strong>
                        <br />
                        {pick(o.explanation, locale)}
                      </li>
                    ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </div>

      {!solved && <p className="question-gate-note">{q.continueNote}</p>}
    </section>
  );
}
