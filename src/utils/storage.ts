import type { StudySettings } from '../types/lesson';
import { DEFAULT_DRIVE_FOLDER_URL } from './driveScanner';

const SETTINGS_KEY = 'ee_study_settings_v2';

export const DEFAULT_SETTINGS: StudySettings = {
  defaultSpeed: 1,
  continuousPlay: true,
  repeatMode: 'off',
  theme: 'light',
  language: 'en',
  driveFolderInput: DEFAULT_DRIVE_FOLDER_URL,
};

export function loadSettings(): StudySettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<StudySettings>;
    return {
      defaultSpeed:
        parsed.defaultSpeed && [0.75, 1, 1.25, 1.5].includes(parsed.defaultSpeed)
          ? parsed.defaultSpeed
          : DEFAULT_SETTINGS.defaultSpeed,
      continuousPlay:
        typeof parsed.continuousPlay === 'boolean'
          ? parsed.continuousPlay
          : DEFAULT_SETTINGS.continuousPlay,
      repeatMode:
        parsed.repeatMode && ['off', 'one', 'all'].includes(parsed.repeatMode)
          ? parsed.repeatMode
          : DEFAULT_SETTINGS.repeatMode,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      language: parsed.language === 'vi' ? 'vi' : 'en',
      driveFolderInput:
        typeof parsed.driveFolderInput === 'string' &&
        parsed.driveFolderInput.trim().length > 0
          ? parsed.driveFolderInput
          : DEFAULT_DRIVE_FOLDER_URL,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: StudySettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}
