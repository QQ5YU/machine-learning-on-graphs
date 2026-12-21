import type { CatalogLesson, Locale } from '../../content/schema';
import { pick } from '../../content/schema';
import { chapterById } from '../../content/catalog';
import type { UiStrings } from '../../i18n';
import { Pill } from '../../shared/ui';

interface OutlinePageProps {
  catalogLesson: CatalogLesson;
  prevLesson: CatalogLesson | null;
  nextLesson: CatalogLesson | null;
  locale: Locale;
  strings: UiStrings;
  onNavigateLesson: (lessonId: string) => void;
}

/**
 * Structured outline for lessons whose full interactive version has not
 * shipped yet. Honest by design: clearly badged, never completable.
 */
export function OutlinePage({
  catalogLesson,
  prevLesson,
  nextLesson,
  locale,
  strings,
  onNavigateLesson,
}: OutlinePageProps) {
  const chapter = chapterById.get(catalogLesson.chapterId);
  return (
    <article className="outline-page">
      <header className="lesson-header">
        <p className="eyebrow">
          {chapter && `${strings.chapter(chapter.number)} · ${pick(chapter.title, locale)}`}
          {' · '}
          {strings.lessonOf(catalogLesson.number, 21)}
        </p>
        <h1>{pick(catalogLesson.title, locale)}</h1>
        <div className="pill-row">
          <Pill tone="muted">{strings.outlinePage.badge}</Pill>
          <Pill>{strings.minutes(catalogLesson.minutes)}</Pill>
          <Pill tone="muted">{catalogLesson.era}</Pill>
        </div>
        <p className="lesson-summary">{pick(catalogLesson.summary, locale)}</p>
      </header>

      <section className="card outline-section">
        <h2>{strings.outlinePage.keyQuestion}</h2>
        <p className="outline-key-question">{pick(catalogLesson.keyQuestion, locale)}</p>
      </section>

      <section className="card outline-section">
        <h2>{strings.outlinePage.keyModels}</h2>
        <div className="pill-row">
          {catalogLesson.keyModels.map((m) => (
            <Pill key={m} tone="accent">
              {m}
            </Pill>
          ))}
        </div>
      </section>

      <section className="card outline-section">
        <h2>{strings.outlinePage.bridge}</h2>
        <p>{pick(catalogLesson.bridge, locale)}</p>
        <p className="outline-note">{strings.outlinePage.note}</p>
      </section>

      <div className="bottom-bar">
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!prevLesson}
          onClick={() => prevLesson && onNavigateLesson(prevLesson.id)}
        >
          ← {prevLesson ? pick(prevLesson.title, locale) : strings.back}
        </button>
        <button
          type="button"
          className="btn btn-primary btn-next"
          disabled={!nextLesson}
          onClick={() => nextLesson && onNavigateLesson(nextLesson.id)}
        >
          {nextLesson ? strings.nextLessonPreview(pick(nextLesson.title, locale)) : strings.finishLesson} →
        </button>
      </div>
    </article>
  );
}
