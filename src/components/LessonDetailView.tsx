import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Headphones,
  Keyboard,
  Mic,
  X,
} from 'lucide-react';
import type { Lesson, StudySettings } from '../types/lesson';
import { UI_TEXT } from '../utils/i18n';
import { AudioPlayerPanel } from './AudioPlayerPanel';
import { DictationWorkspace } from './DictationWorkspace';
import { LearningGuideView } from './LearningGuideView';
import { PdfViewer } from './PdfViewer';
import { ShadowingWorkspace } from './ShadowingWorkspace';

type LessonStudyMode = 'listen' | 'shadowing' | 'dictation';

interface LessonDetailViewProps {
  lesson: Lesson;
  settings: StudySettings;
  onBack: () => void;
}

const PROGRESS_STORAGE_KEY = 'ee_lesson_steps_v1';

function loadLessonSteps(lessonId: string): number[] {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return [];
    const map = JSON.parse(raw) as Record<string, number[]>;
    return Array.isArray(map[lessonId]) ? map[lessonId] : [];
  } catch {
    return [];
  }
}

function saveLessonSteps(lessonId: string, steps: number[]): void {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    const map: Record<string, number[]> = raw ? JSON.parse(raw) : {};
    map[lessonId] = steps;
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function LessonDetailView({
  lesson,
  settings,
  onBack,
}: LessonDetailViewProps) {
  const t = UI_TEXT[settings.language];
  const [studyMode, setStudyMode] = useState<LessonStudyMode>('listen');
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const [completedSteps, setCompletedSteps] = useState<number[]>(() =>
    loadLessonSteps(lesson.id),
  );

  useEffect(() => {
    setCompletedSteps(loadLessonSteps(lesson.id));
    setStudyMode('listen');
  }, [lesson.id]);

  const toggleStep = (stepNumber: number) => {
    setCompletedSteps((prev) => {
      const next = prev.includes(stepNumber)
        ? prev.filter((n) => n !== stepNumber)
        : [...prev, stepNumber].sort((a, b) => a - b);
      saveLessonSteps(lesson.id, next);
      return next;
    });
  };

  const resetSteps = () => {
    saveLessonSteps(lesson.id, []);
    setCompletedSteps([]);
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-5">
      {/* Lesson Top Bar */}
      <div className="flex flex-col gap-4 pb-4 border-b border-indigo-100/80 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t.backToLibrary}</span>
            </button>

            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
              {lesson.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{lesson.collectionName}</span>
              <span aria-hidden="true">/</span>
              <span className="font-mono text-slate-600 dark:text-slate-300">
                {lesson.folderName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{t.audioCount(lesson.audios.length)}</span>
              <span aria-hidden="true">·</span>
              <span>{t.pdfCount(lesson.pdfs.length)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
            {/* Study Mode Tabs */}
            <div
              role="tablist"
              aria-label="Study mode"
              className="inline-flex items-center gap-1 p-1 rounded-full bg-white/90 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 shadow-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={studyMode === 'listen'}
                onClick={() => setStudyMode('listen')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                  studyMode === 'listen'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25'
                    : 'text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-slate-200'
                }`}
              >
                <Headphones className="h-3.5 w-3.5" />
                <span>{t.modeListenRead}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={studyMode === 'shadowing'}
                onClick={() => setStudyMode('shadowing')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                  studyMode === 'shadowing'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25'
                    : 'text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-slate-200'
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                <span>{t.modeShadowing}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={studyMode === 'dictation'}
                onClick={() => setStudyMode('dictation')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                  studyMode === 'dictation'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25'
                    : 'text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-slate-200'
                }`}
              >
                <Keyboard className="h-3.5 w-3.5" />
                <span>{t.modeDictation}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              aria-expanded={showGuide}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                showGuide
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                  : 'border border-slate-200/80 dark:border-slate-700 bg-white/95 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-300 hover:text-indigo-700 dark:hover:bg-slate-800 shadow-xs'
              }`}
            >
              <Compass className="h-4 w-4" />
              <span>{showGuide ? t.hideGuide : t.toggleGuide}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className={showGuide ? 'lg:col-span-9' : 'lg:col-span-12'}>
          {studyMode === 'listen' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-5 xl:col-span-4 space-y-5">
                <AudioPlayerPanel
                  lessonId={lesson.id}
                  tracks={lesson.audios}
                  settings={settings}
                  language={settings.language}
                />
              </div>

              <div className="lg:col-span-7 xl:col-span-8">
                <PdfViewer
                  lessonId={lesson.id}
                  pdfs={lesson.pdfs}
                  texts={lesson.texts}
                  language={settings.language}
                />
              </div>
            </div>
          )}

          {studyMode === 'shadowing' && (
            <ShadowingWorkspace lesson={lesson} settings={settings} />
          )}

          {studyMode === 'dictation' && (
            <DictationWorkspace lesson={lesson} settings={settings} />
          )}
        </div>

        {/* Optional Side-by-Side Learning Guide */}
        {showGuide && (
          <aside className="lg:col-span-3 rounded-2xl border border-slate-200/70 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.03] p-4 space-y-3">
            <div className="flex items-center justify-between lg:hidden">
              <span className="text-xs font-medium text-slate-500">
                {t.toggleGuide}
              </span>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={t.hideGuide}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <LearningGuideView
              language={settings.language}
              compact
              completedSteps={completedSteps}
              onToggleStep={toggleStep}
              onResetSteps={resetSteps}
            />
          </aside>
        )}
      </div>
    </div>
  );
}
