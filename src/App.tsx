import { useCallback, useEffect, useState } from 'react';
import { Menu, RefreshCw } from 'lucide-react';
import { LearningGuideView } from './components/LearningGuideView';
import { LessonDetailView } from './components/LessonDetailView';
import { LibraryView } from './components/LibraryView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import type {
  AppRoute,
  CurriculumGroup,
  Lesson,
  StudySettings,
} from './types/lesson';
import {
  DEFAULT_DRIVE_FOLDER_ID,
  extractDriveFolderId,
  fetchPublicDriveLibrary,
} from './utils/driveScanner';
import { UI_TEXT } from './utils/i18n';
import { loadSettings, saveSettings } from './utils/storage';

export default function App() {
  const [settings, setSettings] = useState<StudySettings>(() => loadSettings());
  const [route, setRoute] = useState<AppRoute>('library');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const [rootFolderName, setRootFolderName] = useState<string | null>(null);
  const [collections, setCollections] = useState<CurriculumGroup[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const t = UI_TEXT[settings.language];

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const updateSettings = useCallback((patch: Partial<StudySettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const loadLibrary = useCallback(
    async (folderInput: string, forceRefresh = false) => {
      const folderId =
        extractDriveFolderId(folderInput) ?? DEFAULT_DRIVE_FOLDER_ID;
      setIsScanning(true);
      setErrorMessage(null);

      try {
        const result = await fetchPublicDriveLibrary(folderId, forceRefresh);
        setRootFolderName(result.rootName);
        setLessons(result.lessons);
        setCollections(result.collections);
        setSelectedLessonId((prevId) => {
          if (!prevId) return null;
          return result.lessons.some((l) => l.id === prevId) ? prevId : null;
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load lessons from Google Drive.';
        setErrorMessage(message);
      } finally {
        setIsScanning(false);
      }
    },
    [],
  );

  // Load library immediately on startup without requiring sign-in
  useEffect(() => {
    loadLibrary(settings.driveFolderInput, false);
  }, [settings.driveFolderInput, loadLibrary]);

  const handleRefreshDrive = useCallback(() => {
    loadLibrary(settings.driveFolderInput, true);
  }, [loadLibrary, settings.driveFolderInput]);

  const handleUpdateDriveFolder = useCallback(
    (driveFolderInput: string) => {
      setSelectedLessonId(null);
      setRoute('library');
      updateSettings({ driveFolderInput });
    },
    [updateSettings],
  );

  const handleSelectLesson = useCallback((lesson: Lesson) => {
    setSelectedLessonId(lesson.id);
    setRoute('lesson');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const selectedLesson =
    lessons.find((l) => l.id === selectedLessonId) ?? null;
  const activeRoute: AppRoute =
    route === 'lesson' && !selectedLesson ? 'library' : route;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        activeRoute={activeRoute}
        onNavigate={(nextRoute) => {
          if (nextRoute === 'library') {
            setSelectedLessonId(null);
          }
          setRoute(nextRoute);
        }}
        rootFolderName={rootFolderName}
        lessonCount={lessons.length}
        isScanning={isScanning}
        onRefreshDrive={handleRefreshDrive}
        language={settings.language}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-4 px-4 py-3 bg-[#0B1426] text-white border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="rounded-md p-2 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedLessonId(null);
                setRoute('library');
              }}
              className="font-display text-sm font-semibold tracking-tight text-white truncate"
            >
              {t.brandTitle}
            </button>
          </div>

          <button
            type="button"
            onClick={handleRefreshDrive}
            disabled={isScanning}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isScanning ? 'animate-spin' : ''}`}
            />
            <span>{t.syncDrive}</span>
          </button>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-5 sm:p-8">
          {activeRoute === 'library' && (
            <LibraryView
              collections={collections}
              lessons={lessons}
              rootFolderName={rootFolderName}
              isScanning={isScanning}
              errorMessage={errorMessage}
              language={settings.language}
              onSelectLesson={handleSelectLesson}
              onRefreshDrive={handleRefreshDrive}
            />
          )}

          {activeRoute === 'lesson' && selectedLesson && (
            <LessonDetailView
              lesson={selectedLesson}
              settings={settings}
              onBack={() => {
                setSelectedLessonId(null);
                setRoute('library');
              }}
            />
          )}

          {activeRoute === 'guide' && (
            <LearningGuideView language={settings.language} />
          )}

          {activeRoute === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={updateSettings}
              onUpdateDriveFolder={handleUpdateDriveFolder}
              isScanning={isScanning}
              onRefreshDrive={handleRefreshDrive}
            />
          )}
        </main>
      </div>
    </div>
  );
}
