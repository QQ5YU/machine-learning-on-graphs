import { useMemo } from 'react';
import { catalogById } from '../../content/catalog';
import { pick, type Locale } from '../../content/schema';
import type { UiStrings } from '../../i18n';
import type { ExplorationRecord } from '../course/progress';

interface ReviewPageProps {
  explorations: ExplorationRecord[];
  locale: Locale;
  strings: UiStrings;
  onNavigateLesson: (lessonId: string) => void;
  onClear: () => void;
}

/**
 * 探索足跡 / exploration trail: concepts where exploration took a detour,
 * grouped by concept tag, each linking back to its lesson. Framed as
 * "worth another look", never as a mistake log.
 */
export function ReviewPage({
  explorations,
  locale,
  strings,
  onNavigateLesson,
  onClear,
}: ReviewPageProps) {
  const groups = useMemo(() => {
    const map = new Map<string, { count: number; lessonIds: Set<string> }>();
    for (const m of explorations) {
      const g = map.get(m.conceptTag) ?? { count: 0, lessonIds: new Set<string>() };
      g.count += 1;
      g.lessonIds.add(m.lessonId);
      map.set(m.conceptTag, g);
    }
    return [...map.entries()]
      .map(([conceptTag, g]) => ({ conceptTag, ...g }))
      .sort((a, b) => b.count - a.count);
  }, [explorations]);

  return (
    <article className="review-page">
      <header className="lesson-header">
        <h1>{strings.review.title}</h1>
        <p className="lesson-summary">{strings.review.intro}</p>
      </header>

      {groups.length === 0 ? (
        <section className="card outline-section">
          <p>{strings.review.empty}</p>
        </section>
      ) : (
        <>
          {groups.map((g) => (
            <section key={g.conceptTag} className="card review-group">
              <div className="review-group-head">
                <code className="concept-tag">{g.conceptTag}</code>
                <span>{strings.review.detours(g.count)}</span>
              </div>
              <div className="pill-row">
                {[...g.lessonIds].map((lessonId) => {
                  const lesson = catalogById.get(lessonId);
                  if (!lesson) return null;
                  return (
                    <button
                      key={lessonId}
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => onNavigateLesson(lessonId)}
                    >
                      {strings.review.goToLesson}：{lesson.number}. {pick(lesson.title, locale)}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
          <button type="button" className="btn btn-ghost" onClick={onClear}>
            {strings.review.clear}
          </button>
        </>
      )}
    </article>
  );
}
