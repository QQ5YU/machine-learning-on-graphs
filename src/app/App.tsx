import { useCallback, useEffect, useMemo, useState } from 'react';
import { catalog, catalogById } from '../content/catalog';
import { playableLessons } from '../content/lessons';
import type { Locale } from '../content/schema';
import { ui } from '../i18n';
import { load, save } from '../shared/lib/storage';
import { IconButton } from '../shared/ui';
import { CourseDrawer } from '../features/course/CourseDrawer';
import { OutlinePage } from '../features/course/OutlinePage';
import {
  loadProgress,
  saveProgress,
  type ProgressState,
} from '../features/course/progress';
import { LessonPlayer } from '../features/lesson-player/LessonPlayer';
import { SearchOverlay } from '../features/search/SearchOverlay';
import { ReviewPage } from '../features/review/ReviewPage';
import { navigate, parseHash, type Route } from './router';

type Theme = 'light' | 'dark';

export function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  const [locale, setLocale] = useState<Locale>(() => load<Locale>('locale', 'zh-TW'));
  const [theme, setTheme] = useState<Theme>(() => load<Theme>('theme', 'light'));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());

  const strings = ui(locale);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    if (!window.location.hash) {
      // Reopen where the learner left off (persisted last position).
      const last = loadProgress().lastPosition;
      const lesson = last ? catalogById.get(last.lessonId) : undefined;
      navigate({
        view: 'lesson',
        lessonId: lesson?.id ?? 'lesson-01',
        stepIndex: lesson ? last!.stepIndex : 0,
      });
    }
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    save('locale', locale);
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    save('theme', theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    if (route.view !== 'lesson') return;
    setProgress((prev) => {
      const furthest = Math.max(
        prev.furthestStepByLesson[route.lessonId] ?? 0,
        route.stepIndex,
      );
      if (
        prev.lastPosition?.lessonId === route.lessonId &&
        prev.lastPosition?.stepIndex === route.stepIndex &&
        prev.furthestStepByLesson[route.lessonId] === furthest
      ) {
        return prev;
      }
      return {
        ...prev,
        lastPosition: {
          lessonId: route.lessonId,
          stepIndex: route.stepIndex,
          at: Date.now(),
        },
        furthestStepByLesson: {
          ...prev.furthestStepByLesson,
          [route.lessonId]: furthest,
        },
      };
    });
  }, [route]);

  const goToLesson = useCallback((lessonId: string, stepIndex = 0) => {
    setDrawerOpen(false);
    setSearchOpen(false);
    navigate({ view: 'lesson', lessonId, stepIndex });
  }, []);

  const currentCatalogLesson = useMemo(() => {
    if (route.view !== 'lesson') return null;
    return catalogById.get(route.lessonId) ?? catalog[0];
  }, [route]);

  const handleFinish = useCallback(() => {
    if (!currentCatalogLesson) return;
    setProgress((prev) =>
      prev.completedLessonIds.includes(currentCatalogLesson.id)
        ? prev
        : {
            ...prev,
            completedLessonIds: [...prev.completedLessonIds, currentCatalogLesson.id],
          },
    );
    const next = catalog[currentCatalogLesson.number]; // number is 1-based
    if (next) goToLesson(next.id);
  }, [currentCatalogLesson, goToLesson]);

  const handleGoalAchieved = useCallback(
    (key: string, conceptTag?: string, stepId?: string) => {
      setProgress((prev) => {
        if (prev.achievedStepKeys.includes(key)) return prev;
        const lessonId = key.split('/')[0];
        return {
          ...prev,
          achievedStepKeys: [...prev.achievedStepKeys, key],
          explorations:
            conceptTag && stepId
              ? [
                  ...prev.explorations,
                  {
                    lessonId,
                    questionId: stepId,
                    conceptTag,
                    at: Date.now(),
                  },
                ]
              : prev.explorations,
        };
      });
    },
    [],
  );

  const handleDetour = useCallback(
    (questionId: string, conceptTag: string, chosenOptionId?: string) => {
      if (!currentCatalogLesson) return;
      setProgress((prev) => ({
        ...prev,
        explorations: [
          ...prev.explorations,
          {
            lessonId: currentCatalogLesson.id,
            questionId,
            conceptTag,
            chosenOptionId,
            at: Date.now(),
          },
        ],
      }));
    },
    [currentCatalogLesson],
  );

  const renderMain = () => {
    if (route.view === 'review') {
      return (
        <ReviewPage
          explorations={progress.explorations}
          locale={locale}
          strings={strings}
          onNavigateLesson={(id) => goToLesson(id)}
          onClear={() => setProgress((prev) => ({ ...prev, explorations: [] }))}
        />
      );
    }
    const catalogLesson = currentCatalogLesson ?? catalog[0];
    const playable = playableLessons[catalogLesson.id];
    const prevLesson = catalog[catalogLesson.number - 2] ?? null;
    const nextLesson = catalog[catalogLesson.number] ?? null;

    if (catalogLesson.status === 'playable' && playable) {
      return (
        <LessonPlayer
          key={catalogLesson.id}
          catalogLesson={catalogLesson}
          lesson={playable}
          nextLesson={nextLesson}
          locale={locale}
          strings={strings}
          stepIndex={route.stepIndex}
          isCompleted={progress.completedLessonIds.includes(catalogLesson.id)}
          achievedStepKeys={progress.achievedStepKeys}
          furthestStep={progress.furthestStepByLesson[catalogLesson.id] ?? 0}
          onGoalAchieved={handleGoalAchieved}
          onStepChange={(stepIndex) =>
            navigate({ view: 'lesson', lessonId: catalogLesson.id, stepIndex })
          }
          onFinish={handleFinish}
          onDetour={handleDetour}
        />
      );
    }
    return (
      <OutlinePage
        catalogLesson={catalogLesson}
        prevLesson={prevLesson}
        nextLesson={nextLesson}
        locale={locale}
        strings={strings}
        onNavigateLesson={(id) => goToLesson(id)}
      />
    );
  };

  return (
    <div className="app">
      <header className="app-header">
        <IconButton label={strings.openMenu} onClick={() => setDrawerOpen(true)}>
          ☰
        </IconButton>
        <button
          type="button"
          className="app-title"
          onClick={() => goToLesson('lesson-01')}
        >
          <svg className="app-logo" viewBox="0 0 36 24" aria-hidden="true">
            <line x1="7" y1="17" x2="17" y2="7" />
            <line x1="17" y1="7" x2="29" y2="14" />
            <line x1="7" y1="17" x2="29" y2="14" />
            <circle cx="7" cy="17" r="4" className="logo-node-a" />
            <circle cx="17" cy="7" r="4" className="logo-node-b" />
            <circle cx="29" cy="14" r="4" className="logo-node-c" />
          </svg>
          {strings.appTitle}
        </button>
        <div className="app-header-actions">
          <IconButton label={strings.search} onClick={() => setSearchOpen(true)}>
            ⌕
          </IconButton>
          <div className="locale-switch" role="group" aria-label={strings.language}>
            <button
              type="button"
              className={locale === 'zh-TW' ? 'is-active' : ''}
              aria-pressed={locale === 'zh-TW'}
              onClick={() => setLocale('zh-TW')}
            >
              繁中
            </button>
            <button
              type="button"
              className={locale === 'en' ? 'is-active' : ''}
              aria-pressed={locale === 'en'}
              onClick={() => setLocale('en')}
            >
              EN
            </button>
          </div>
          <IconButton
            label={strings.toggleTheme}
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          >
            {theme === 'light' ? '☾' : '☀'}
          </IconButton>
        </div>
      </header>

      <main className="app-main">{renderMain()}</main>

      <CourseDrawer
        open={drawerOpen}
        locale={locale}
        strings={strings}
        currentLessonId={route.view === 'lesson' ? route.lessonId : null}
        completedLessonIds={progress.completedLessonIds}
        lastPosition={progress.lastPosition}
        onClose={() => setDrawerOpen(false)}
        onNavigateLesson={(id) => goToLesson(id)}
        onContinue={(lessonId, stepIndex) => goToLesson(lessonId, stepIndex)}
        onNavigateReview={() => {
          setDrawerOpen(false);
          navigate({ view: 'review' });
        }}
        onLocaleChange={setLocale}
      />

      <SearchOverlay
        open={searchOpen}
        locale={locale}
        strings={strings}
        onClose={() => setSearchOpen(false)}
        onNavigateLesson={(id) => goToLesson(id)}
      />
    </div>
  );
}
