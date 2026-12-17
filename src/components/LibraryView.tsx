import { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  FileText,
  Flame,
  Headphones,
  RefreshCw,
  Search,
  Sparkles,
  Subtitles,
  Wind,
  X,
} from 'lucide-react';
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

interface CurriculumTheme {
  icon: typeof BookOpen;
  iconBoxClass: string;
  badgeGradientClass: string;
}

function getCurriculumTheme(name: string): CurriculumTheme {
  const lower = name.toLowerCase();

  if (lower.includes('seven rules') || lower.includes('rule')) {
    return {
      icon: Flame,
      iconBoxClass:
        'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md shadow-amber-500/25',
      badgeGradientClass:
        'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm shadow-amber-500/25',
    };
  }

  if (lower.includes('flow')) {
    return {
      icon: Wind,
      iconBoxClass:
        'bg-gradient-to-br from-teal-400 to-emerald-500 text-white shadow-md shadow-teal-500/25',
      badgeGradientClass:
        'bg-gradient-to-br from-teal-400 to-emerald-500 text-white shadow-sm shadow-teal-500/25',
    };
  }

  if (lower.includes('original')) {
    return {
      icon: BookOpen,
      iconBoxClass:
        'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25',
      badgeGradientClass:
        'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/25',
    };
  }

  return {
    icon: Sparkles,
    iconBoxClass:
      'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25',
    badgeGradientClass:
      'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/25',
  };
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
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="text-xs font-semibold tracking-wide text-indigo-600 dark:text-indigo-400">
            {t.libraryKicker}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t.navLibrary}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <span className="truncate font-medium text-slate-700 dark:text-slate-300">
              {rootFolderName ?? 'Effortless English'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums whitespace-nowrap">
              {t.librarySubtitle(lessons.length, collections.length)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRefreshDrive}
            disabled={isScanning}
            className="inline-flex items-center gap-2 rounded-full bg-white dark:bg-slate-900 hover:bg-indigo-50/80 dark:hover:bg-slate-800 border border-indigo-100 dark:border-slate-800 shadow-sm shadow-indigo-950/[0.04] disabled:opacity-50 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-all duration-200 active:scale-[0.98] whitespace-nowrap"
          >
            <RefreshCw
              className={`h-4 w-4 text-indigo-600 dark:text-indigo-400 ${
                isScanning ? 'animate-spin' : ''
              }`}
            />
            <span>{isScanning ? t.syncingDrive : t.syncDrive}</span>
          </button>
        </div>
      </div>

      {/* Search Pill & Curriculum Filter Chips */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-indigo-500/80 dark:text-indigo-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-full border border-white/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/90 shadow-md shadow-indigo-950/[0.05] pl-12 pr-11 py-3.5 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/70 transition-shadow"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t.clearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {collections.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCollection('all')}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap active:scale-[0.97] ${
                selectedCollection === 'all'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                  : 'bg-white/90 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-800 shadow-xs hover:border-indigo-200 hover:text-indigo-700 dark:hover:text-indigo-300'
              }`}
            >
              {t.allCollections}
            </button>
            {collections.map((col) => {
              const isSelected = selectedCollection === col.name;
              return (
                <button
                  key={col.name}
                  type="button"
                  onClick={() => setSelectedCollection(col.name)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap active:scale-[0.97] ${
                    isSelected
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                      : 'bg-white/90 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-800 shadow-xs hover:border-indigo-200 hover:text-indigo-700 dark:hover:text-indigo-300'
                  }`}
                >
                  {col.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Error */}
      {errorMessage && (
        <div className="rounded-2xl border border-red-200/80 dark:border-red-900/50 bg-red-50/90 dark:bg-red-950/30 px-5 py-4 flex items-center justify-between gap-4 text-sm text-red-700 dark:text-red-300 shadow-sm">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onRefreshDrive}
            className="shrink-0 rounded-full bg-red-100 dark:bg-red-900/40 px-4 py-1.5 font-semibold hover:bg-red-200/80 transition-colors"
          >
            {t.retryDrive}
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {isScanning && (
        <div className="space-y-3">
          <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {t.scanningProgress}
          </div>
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-22 rounded-2xl border border-white/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 shadow-sm animate-pulse"
            />
          ))}
        </div>
      )}

      {/* Empty Drive Folder */}
      {!isScanning && !errorMessage && lessons.length === 0 && (
        <div className="rounded-2xl border border-white/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900 p-10 text-center space-y-4 shadow-sm shadow-indigo-950/[0.04]">
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
            {t.emptyDriveFolder}
          </p>
          <button
            type="button"
            onClick={onRefreshDrive}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition-all hover:opacity-95 active:scale-[0.98]"
          >
            <RefreshCw className="h-4 w-4" />
            <span>{t.retryDrive}</span>
          </button>
        </div>
      )}

      {/* No Search Matches */}
      {!isScanning && lessons.length > 0 && filteredCollections.length === 0 && (
        <div className="rounded-2xl border border-white/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900 p-10 text-center space-y-3 shadow-sm shadow-indigo-950/[0.04]">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t.noSearchMatches}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCollection('all');
            }}
            className="inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-950/60 px-4 py-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 transition-colors"
          >
            {t.clearSearch}
          </button>
        </div>
      )}

      {/* Curriculum Groups & Individual Lesson Cards */}
      {!isScanning &&
        filteredCollections.map((group) => {
          const theme = getCurriculumTheme(group.name);
          const SectionIcon = theme.icon;

          return (
            <section key={group.name} className="space-y-4">
              {/* Curriculum Section Header */}
              <div className="flex items-center justify-between gap-3 px-1">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${theme.iconBoxClass}`}
                  >
                    <SectionIcon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                      {group.name}
                    </h2>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                      {t.lessonsCount(group.lessons.length)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Individual Lesson Cards */}
              <div className="space-y-3">
                {group.lessons.map((lesson, lessonIdx) => {
                  const srtCount = lesson.texts.filter((doc) =>
                    /\.(srt|vtt)$/i.test(doc.name),
                  ).length;

                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => onSelectLesson(lesson)}
                      style={{
                        animationDelay: `${Math.min(lessonIdx * 30, 360)}ms`,
                      }}
                      className="animate-lesson-card group w-full rounded-2xl border border-slate-200/70 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 px-4 sm:px-5 py-4 flex items-center justify-between gap-4 text-left shadow-sm shadow-indigo-950/[0.03] hover:-translate-y-0.5 hover:border-indigo-400/80 dark:hover:border-indigo-500/70 hover:shadow-lg hover:shadow-indigo-950/[0.07] active:scale-[0.995] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        {/* Numbered Circle with Curriculum Gradient */}
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-display font-bold tabular-nums ${theme.badgeGradientClass}`}
                        >
                          {String(lessonIdx + 1).padStart(2, '0')}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="font-display text-base font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                            {lesson.title}
                          </div>

                          {/* Small Meta Chips with Icons */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50/90 dark:bg-indigo-950/50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 tabular-nums">
                              <Headphones className="h-3 w-3 shrink-0" />
                              <span>{t.audioCount(lesson.audios.length)}</span>
                            </span>

                            {lesson.pdfs.length > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-violet-50/90 dark:bg-violet-950/50 px-2.5 py-0.5 text-xs font-medium text-violet-700 dark:text-violet-300 tabular-nums">
                                <FileText className="h-3 w-3 shrink-0" />
                                <span>{t.pdfCount(lesson.pdfs.length)}</span>
                              </span>
                            )}

                            {srtCount > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50/90 dark:bg-emerald-950/50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                                <Subtitles className="h-3 w-3 shrink-0" />
                                <span>{srtCount} SRT</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right Chevron */}
                      <div className="flex items-center shrink-0">
                        <ChevronRight className="h-4.5 w-4.5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:translate-x-1 transition-all duration-200" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
    </div>
  );
}
