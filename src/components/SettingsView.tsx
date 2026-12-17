import { useState } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import type { PlaybackSpeed, RepeatMode, StudySettings } from '../types/lesson';
import {
  DEFAULT_DRIVE_FOLDER_URL,
  extractDriveFolderId,
} from '../utils/driveScanner';
import { UI_TEXT } from '../utils/i18n';

interface SettingsViewProps {
  settings: StudySettings;
  onUpdateSettings: (patch: Partial<StudySettings>) => void;
  onUpdateDriveFolder: (driveFolderInput: string) => void;
  isScanning: boolean;
  onRefreshDrive: () => void;
}

const SPEED_OPTIONS: PlaybackSpeed[] = [0.75, 1, 1.25, 1.5];

export function SettingsView({
  settings,
  onUpdateSettings,
  onUpdateDriveFolder,
  isScanning,
  onRefreshDrive,
}: SettingsViewProps) {
  const t = UI_TEXT[settings.language];
  const [folderDraft, setFolderDraft] = useState(settings.driveFolderInput);
  const [linkError, setLinkError] = useState<string | null>(null);

  const handleSaveDriveLink = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractDriveFolderId(folderDraft);
    if (!id) {
      setLinkError(t.invalidDriveLink);
      return;
    }
    setLinkError(null);
    onUpdateDriveFolder(folderDraft.trim());
  };

  const handleResetDefault = () => {
    setLinkError(null);
    setFolderDraft(DEFAULT_DRIVE_FOLDER_URL);
    onUpdateDriveFolder(DEFAULT_DRIVE_FOLDER_URL);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="space-y-1.5">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {t.settingsHeading}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          {t.settingsIntro}
        </p>
      </div>

      {/* Google Drive Source */}
      <section className="rounded-2xl border border-slate-200/70 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.03] divide-y divide-slate-200/70 dark:divide-slate-800">
        <div className="px-6 py-4">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            {t.driveCardTitle}
          </h2>
        </div>

        <div className="px-6 py-5">
          <form onSubmit={handleSaveDriveLink} className="space-y-3">
            <label
              htmlFor="drive-folder-input"
              className="block text-sm font-medium text-slate-900 dark:text-slate-100"
            >
              {t.driveFolderLabel}
            </label>
            <input
              id="drive-folder-input"
              type="text"
              value={folderDraft}
              onChange={(e) => setFolderDraft(e.target.value)}
              className="w-full rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t.driveFolderHelp}
            </p>

            {linkError && (
              <div className="text-xs text-red-600 dark:text-red-400">
                {linkError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={isScanning}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition-all whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isScanning ? 'animate-spin' : ''}`}
                />
                <span>{t.saveAndReload}</span>
              </button>

              <button
                type="button"
                onClick={onRefreshDrive}
                disabled={isScanning}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-indigo-200 hover:text-indigo-700 dark:hover:bg-slate-700 disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
              >
                <span>{t.syncDrive}</span>
              </button>

              {folderDraft !== DEFAULT_DRIVE_FOLDER_URL && (
                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.resetDefaultDrive}</span>
                </button>
              )}
            </div>
          </form>
        </div>
      </section>

      {/* Playback Defaults */}
      <section className="rounded-2xl border border-slate-200/70 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.03] divide-y divide-slate-200/70 dark:divide-slate-800">
        <div className="px-6 py-4">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            {t.playbackCardTitle}
          </h2>
        </div>

        <div className="px-6 py-5 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.defaultSpeedLabel}
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-100 dark:bg-slate-800 self-start sm:self-auto">
              {SPEED_OPTIONS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onUpdateSettings({ defaultSpeed: spd })}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-medium tabular-nums transition-all ${
                    settings.defaultSpeed === spd
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {spd === 1 ? '1.0x' : `${spd}x`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.continuousPlayLabel}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.continuousPlayDesc}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.continuousPlay}
              onClick={() =>
                onUpdateSettings({ continuousPlay: !settings.continuousPlay })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                settings.continuousPlay
                  ? 'bg-indigo-600'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                  settings.continuousPlay ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.defaultRepeatLabel}
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-100 dark:bg-slate-800 self-start sm:self-auto">
              {(
                [
                  { id: 'off', label: t.repeatOff },
                  { id: 'one', label: t.repeatOne },
                  { id: 'all', label: t.repeatAll },
                ] as { id: RepeatMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ repeatMode: opt.id })}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                    settings.repeatMode === opt.id
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Appearance & Language */}
      <section className="rounded-2xl border border-slate-200/70 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.03] divide-y divide-slate-200/70 dark:divide-slate-800">
        <div className="px-6 py-4">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            {t.appearanceCardTitle}
          </h2>
        </div>

        <div className="px-6 py-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.themeLabel}
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-100 dark:bg-slate-800 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                  settings.theme === 'light'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t.themeLight}
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                  settings.theme === 'dark'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t.themeDark}
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.languageLabel}
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-100 dark:bg-slate-800 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => onUpdateSettings({ language: 'en' })}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                  settings.language === 'en'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ language: 'vi' })}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                  settings.language === 'vi'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Tiếng Việt
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
