import { useEffect, useMemo, useRef, useState } from 'react';
import { catalog } from '../../content/catalog';
import { glossary } from '../../content/glossary';
import { pick, type Locale } from '../../content/schema';
import type { UiStrings } from '../../i18n';

interface SearchOverlayProps {
  open: boolean;
  locale: Locale;
  strings: UiStrings;
  onClose: () => void;
  onNavigateLesson: (lessonId: string) => void;
}

/** Command-palette style search over lessons and glossary terms.
 *  Matches against both locales so "GCN" and "同質性" both work. */
export function SearchOverlay({
  open,
  locale,
  strings,
  onClose,
  onNavigateLesson,
}: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      inputRef.current?.focus();
    }
  }, [open ]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const { lessons, terms } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (...fields: string[]) =>
      q === '' || fields.some((f) => f.toLowerCase().includes(q));
    return {
      lessons: catalog.filter((l) =>
        match(
          l.title['zh-TW'],
          l.title.en,
          l.summary['zh-TW'],
          l.summary.en,
          ...l.keyModels,
        ),
      ),
      terms: glossary.filter((g) =>
        match(g.term['zh-TW'], g.term.en, g.definition['zh-TW'], g.definition.en),
      ),
    };
  }, [query]);

  if (!open) return null;

  const lessonNumber = (id: string) => catalog.find((l) => l.id === id)?.number ?? 0;

  return (
    <div className="search-backdrop" onClick={onClose}>
      <div
        className="search-panel"
        role="dialog"
        aria-modal="true"
        aria-label={strings.search}
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          type="search"
          className="search-input"
          placeholder={strings.searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={strings.search}
        />
        <div className="search-results">
          {lessons.length === 0 && terms.length === 0 && (
            <p className="search-empty">{strings.searchNoResults}</p>
          )}
          {lessons.length > 0 && (
            <section>
              <h3>{strings.searchLessons}</h3>
              <ul>
                {lessons.map((l) => (
                  <li key={l.id}>
                    <button type="button" onClick={() => onNavigateLesson(l.id)}>
                      <span className="search-item-num">{l.number}</span>
                      <span>
                        <span className="search-item-title">{pick(l.title, locale)}</span>
                        <span className="search-item-meta">
                          {l.era} · {l.keyModels.join(' · ')}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {terms.length > 0 && (
            <section>
              <h3>{strings.searchGlossary}</h3>
              <ul>
                {terms.map((g) => (
                  <li key={g.id}>
                    <button type="button" onClick={() => onNavigateLesson(g.lessonId)}>
                      <span className="search-item-num">§</span>
                      <span>
                        <span className="search-item-title">{pick(g.term, locale)}</span>
                        <span className="search-item-meta">
                          {pick(g.definition, locale)} ({strings.glossaryInLesson(lessonNumber(g.lessonId))})
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
