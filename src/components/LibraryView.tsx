import { useMemo, useState } from 'react';
import { ChevronRight, RefreshCw, Search, X } from 'lucide-react';
import type { CurriculumGroup, Lesson } from '../types/lesson';
import { UI_TEXT } from '../utils/i18n';

interface LibraryViewProps {
  collections: CurriculumGroup[];
  lessons: Lesson[];
  rootFolderName: string | null;
  isScanning: boolean;
  errorMessage: string | null;
  language: 'en' | 'vi';
  onSelectLesson: (lesson: Lesson) => void;
  onRefreshDrive: () => void;
}

export function LibraryView({
  collections,
  lessons,
  rootFolderName,
  isScanning,
  errorMessage,
  language,
  onSelectLesson,
  onRefreshDrive,
}: LibraryViewProps) {
  const t = UI_TEXT[language];
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCollection, setSelectedCollection] = useState<string>('all');

  const filteredCollections = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return collections
      .filter(
        (group) =>
          selectedCollection === 'all' || group.name === selectedCollection,
      )
      .map((group) => {
        if (!query) return group;
        const matchingLessons = group.lessons.filter((lesson) => {
          if (lesson.title.toLowerCase().includes(query)) return true;
          if (lesson.folderName.toLowerCase().includes(query)) return true;
          if (lesson.collectionName.toLowerCase().includes(query)) return true;
          if (
            lesson.audios.some(
              (a) =>
                a.name.toLowerCase().includes(query) ||
                a.categoryLabel.toLowerCase().includes(query),
            )
          ) {
            return true;
          }
          if (lesson.pdfs.some((p) => p.name.toLowerCase().includes(query))) {
            return true;
          }
          return false;
        });
        return { ...group, lessons: matchingLessons };
      })
      .filter((group) => group.lessons.length > 0);
  }, [collections, searchQuery, selectedCollection]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t.navLibrary}
          </h1>
          <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <span className="truncate font-medium text-slate-700 dark:text-slate-300">
              {rootFolderName ?? 'Effortless English'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums whitespace-nowrap">
              {t.lessonsCount(lessons.length)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRefreshDrive}
            disabled={isScanning}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap"
          >
            <RefreshCw
              className={`h-4 w-4 ${isScanning ? 'animate-spin' : ''}`}
            />
            <span>{isScanning ? t.syncingDrive : t.syncDrive}</span>
          </button>
        </div>
      </div>

      {/* Search & Curriculum Filter Tabs */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-9 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t.clearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {collections.length > 1 && (
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 overflow-x-auto">
            <button
              type="button"
              onClick={() => setSelectedCollection('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCollection === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t.allCollections}
            </button>
            {collections.map((col) => (
              <button
                key={col.name}
                type="button"
                onClick={() => setSelectedCollection(col.name)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedCollection === col.name
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {col.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Error */}
      {errorMessage && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 px-4 py-3 flex items-center justify-between gap-4 text-sm text-red-700 dark:text-red-300">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onRefreshDrive}
            className="shrink-0 font-medium underline hover:no-underline"
          >
            {t.retryDrive}
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {isScanning && (
        <div className="space-y-3">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.scanningProgress}
          </div>
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-20 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
            />
          ))}
        </div>
      )}

      {/* Empty Drive Folder */}
      {!isScanning && !errorMessage && lessons.length === 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
            {t.emptyDriveFolder}
          </p>
          <button
            type="button"
            onClick={onRefreshDrive}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] dark:bg-blue-600 px-4 py-2 text-sm font-medium text-white"
          >
            <RefreshCw className="h-4 w-4" />
            <span>{t.retryDrive}</span>
          </button>
        </div>
      )}

      {/* No Search Matches */}
      {!isScanning && lessons.length > 0 && filteredCollections.length === 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t.noSearchMatches}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCollection('all');
            }}
            className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            {t.clearSearch}
          </button>
        </div>
      )}

      {/* Curriculum Groups & Lesson Rows */}
      {!isScanning &&
        filteredCollections.map((group) => (
          <section key={group.name} className="space-y-3">
            <div className="flex items-baseline justify-between gap-4 px-1">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {group.name}
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {t.lessonsCount(group.lessons.length)}
              </span>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              {group.lessons.map((lesson) => {
                const categorySummary = Array.from(
                  new Set(lesson.audios.map((a) => a.categoryLabel)),
                ).join(' · ');

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => onSelectLesson(lesson)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group focus:outline-none focus-visible:bg-slate-50 dark:focus-visible:bg-slate-800/70"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-baseline gap-2.5 min-w-0">
                        <span className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 truncate group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                          {lesson.title}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>{t.audioCount(lesson.audios.length)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{t.pdfCount(lesson.pdfs.length)}</span>
                        {lesson.texts.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{t.textCount(lesson.texts.length)}</span>
                          </>
                        )}
                        {categorySummary && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-600 dark:text-slate-300 truncate max-w-md">
                              {categorySummary}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 group-hover:translate-x-0.5 transition-all" />
                  </button>
                );
              })}
            </div>
          </section>
        ))}
    </div>
  );
}
