import { catalog, chapters } from '../../content/catalog';
import { pick, type Locale } from '../../content/schema';
import type { UiStrings } from '../../i18n';
import { LOCALES } from '../../i18n';
import type { LastPosition } from './progress';

interface CourseDrawerProps {
  open: boolean;
  locale: Locale;
  strings: UiStrings;
  currentLessonId: string | null;
  completedLessonIds: string[];
  lastPosition: LastPosition | null;
  onClose: () => void;
  onNavigateLesson: (lessonId: string) => void;
  onContinue: (lessonId: string, stepIndex: number) => void;
  onNavigateReview: () => void;
  onLocaleChange: (locale: Locale) => void;
}

export function CourseDrawer({
  open,
  locale,
  strings,
  currentLessonId,
  completedLessonIds,
  lastPosition,
  onClose,
  onNavigateLesson,
  onContinue,
  onNavigateReview,
  onLocaleChange,
}: CourseDrawerProps) {
  if (!open) return null;
  const completed = new Set(completedLessonIds);
  const doneCount = catalog.filter((l) => completed.has(l.id)).length;

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={strings.courseProgress}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-head">
          <div>
            <p className="drawer-title">{strings.appTitle}</p>
            <p className="drawer-subtitle">{strings.appSubtitle}</p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label={strings.closeMenu}
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="drawer-progress">
          <div className="progress-track" role="progressbar" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={catalog.length}>
            <div
              className="progress-fill"
              style={{ width: `${(doneCount / catalog.length) * 100}%` }}
            />
          </div>
          <p>{strings.lessonsDone(doneCount, catalog.length)}</p>
        </div>

        {lastPosition &&
          (lastPosition.stepIndex > 0 ||
            lastPosition.lessonId !== 'lesson-01') && (
            <button
              type="button"
              className="drawer-review-btn drawer-continue-btn"
              onClick={() =>
                onContinue(lastPosition.lessonId, lastPosition.stepIndex)
              }
            >
              {strings.continueProgress(
                catalog.find((l) => l.id === lastPosition.lessonId)?.number ?? 1,
                lastPosition.stepIndex + 1,
              )}
            </button>
          )}

        <button type="button" className="drawer-review-btn" onClick={onNavigateReview}>
          {strings.reviewTrail}
        </button>

        <nav className="drawer-nav">
          {chapters.map((chapter) => (
            <section key={chapter.id} className="drawer-chapter">
              <h3>
                {strings.chapter(chapter.number)} · {pick(chapter.title, locale)}
                <span className="drawer-era">{chapter.era}</span>
              </h3>
              <ul>
                {catalog
                  .filter((l) => l.chapterId === chapter.id)
                  .map((lesson) => (
                    <li key={lesson.id}>
                      <button
                        type="button"
                        className={[
                          'drawer-lesson',
                          lesson.id === currentLessonId ? 'is-current' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        aria-current={lesson.id === currentLessonId ? 'page' : undefined}
                        onClick={() => onNavigateLesson(lesson.id)}
                      >
                        <span
                          className={`drawer-lesson-num${completed.has(lesson.id) ? ' is-done' : ''}`}
                        >
                          {lesson.number}
                        </span>
                        <span className="drawer-lesson-main">
                          <span className="drawer-lesson-title">
                            {pick(lesson.title, locale)}
                          </span>
                          <span className="drawer-lesson-meta">
                            {strings.minutes(lesson.minutes)} ·{' '}
                            {lesson.status === 'playable'
                              ? strings.playable
                              : strings.outline}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </nav>

        <div className="drawer-foot">
          <span>{strings.language}</span>
          <div className="locale-switch" role="group" aria-label={strings.language}>
            {LOCALES.map((l) => (
              <button
                key={l.id}
                type="button"
                className={l.id === locale ? 'is-active' : ''}
                aria-pressed={l.id === locale}
                onClick={() => onLocaleChange(l.id)}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
