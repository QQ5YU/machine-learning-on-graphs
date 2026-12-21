import { load, save } from '../../shared/lib/storage';

/**
 * One recorded detour during exploration, grouped by concept tag in the
 * exploration-trail view ("concepts worth another look").
 */
export interface ExplorationRecord {
  lessonId: string;
  questionId: string;
  conceptTag: string;
  /** For multiple-choice: which path was explored. */
  chosenOptionId?: string;
  at: number;
}

/** Where the learner left off, restored on reopen. */
export interface LastPosition {
  lessonId: string;
  stepIndex: number;
  at: number;
}

export interface ProgressState {
  completedLessonIds: string[];
  explorations: ExplorationRecord[];
  /** Step keys (`lessonId/stepId`) whose exploration goal has been
   *  reached at least once. Revisiting such a step never re-locks Next;
   *  the transient manipulation state (slider position, …) is not kept. */
  achievedStepKeys: string[];
  /** Furthest step index reached per lesson, so the stepper stays
   *  navigable across sessions. */
  furthestStepByLesson: Record<string, number>;
  lastPosition: LastPosition | null;
}

const KEY = 'progress';

export const emptyProgress: ProgressState = {
  completedLessonIds: [],
  explorations: [],
  achievedStepKeys: [],
  furthestStepByLesson: {},
  lastPosition: null,
};

export function loadProgress(): ProgressState {
  // `mistakes` is the pre-redesign field name; migrate it forward so an
  // existing learner's trail survives the rename. Fields added later
  // (achieved goals, last position) default cleanly for old saves.
  const raw = load<Partial<ProgressState> & { mistakes?: ExplorationRecord[] }>(
    KEY,
    emptyProgress,
  );
  return {
    completedLessonIds: Array.isArray(raw.completedLessonIds)
      ? raw.completedLessonIds
      : [],
    explorations: Array.isArray(raw.explorations)
      ? raw.explorations
      : Array.isArray(raw.mistakes)
        ? raw.mistakes
        : [],
    achievedStepKeys: Array.isArray(raw.achievedStepKeys)
      ? raw.achievedStepKeys
      : [],
    furthestStepByLesson:
      raw.furthestStepByLesson && typeof raw.furthestStepByLesson === 'object'
        ? raw.furthestStepByLesson
        : {},
    lastPosition:
      raw.lastPosition &&
      typeof raw.lastPosition.lessonId === 'string' &&
      typeof raw.lastPosition.stepIndex === 'number'
        ? raw.lastPosition
        : null,
  };
}

export function saveProgress(state: ProgressState): void {
  save(KEY, state);
}

export const stepKey = (lessonId: string, stepId: string) =>
  `${lessonId}/${stepId}`;
