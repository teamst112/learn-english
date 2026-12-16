export type AudioCategory =
  | 'main'
  | 'vocabulary'
  | 'mini-story'
  | 'point-of-view'
  | 'other';

export interface AudioTrack {
  id: string;
  name: string;
  displayName: string;
  category: AudioCategory;
  categoryLabel: string;
  relativePath: string;
  size: number;
  streamUrl?: string;
  getFile?: () => Promise<File>;
}

export interface DocumentItem {
  id: string;
  name: string;
  type: 'pdf' | 'text' | 'other';
  relativePath: string;
  size: number;
  streamUrl?: string;
  getFile?: () => Promise<File>;
}

export interface Lesson {
  id: string;
  title: string;
  folderName: string;
  collectionName: string;
  relativePath: string;
  audios: AudioTrack[];
  pdfs: DocumentItem[];
  texts: DocumentItem[];
  otherFiles: DocumentItem[];
}

export interface CurriculumGroup {
  name: string;
  lessons: Lesson[];
}

export type PlaybackSpeed = 0.75 | 1 | 1.25 | 1.5;
export type RepeatMode = 'off' | 'one' | 'all';

export interface StudySettings {
  defaultSpeed: PlaybackSpeed;
  continuousPlay: boolean;
  repeatMode: RepeatMode;
  theme: 'light' | 'dark';
  language: 'en' | 'vi';
  driveFolderInput: string;
}

export type AppRoute = 'library' | 'lesson' | 'guide' | 'settings';
