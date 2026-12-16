import type {
  AudioTrack,
  CurriculumGroup,
  DocumentItem,
  Lesson,
} from '../types/lesson';
import { AUDIO_CATEGORY_ORDER, classifyAudioFilename } from './audioClassifier';

const AUDIO_EXTENSIONS = new Set([
  'mp3',
  'wav',
  'm4a',
  'aac',
  'ogg',
  'flac',
  'webm',
]);

const TEXT_EXTENSIONS = new Set(['txt', 'md', 'srt', 'vtt']);

function getExtension(filename: string): string {
  const parts = filename.split('.');
  if (parts.length < 2) return '';
  return parts[parts.length - 1].toLowerCase();
}

export function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

export function isFileSystemAccessSupported(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

interface RawFileEntry {
  name: string;
  relativePath: string;
  size: number;
  getFile: () => Promise<File>;
}

function buildLessonFromEntries(
  folderPath: string,
  rootName: string,
  entries: RawFileEntry[],
): Lesson | null {
  const audios: AudioTrack[] = [];
  const pdfs: DocumentItem[] = [];
  const texts: DocumentItem[] = [];
  const otherFiles: DocumentItem[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const ext = getExtension(entry.name);

    if (AUDIO_EXTENSIONS.has(ext)) {
      const classified = classifyAudioFilename(entry.name);
      audios.push({
        id: entry.relativePath,
        name: entry.name,
        displayName: classified.displayName,
        category: classified.category,
        categoryLabel: classified.categoryLabel,
        relativePath: entry.relativePath,
        size: entry.size,
        getFile: entry.getFile,
      });
    } else if (ext === 'pdf') {
      pdfs.push({
        id: entry.relativePath,
        name: entry.name,
        type: 'pdf',
        relativePath: entry.relativePath,
        size: entry.size,
        getFile: entry.getFile,
      });
    } else if (TEXT_EXTENSIONS.has(ext)) {
      texts.push({
        id: entry.relativePath,
        name: entry.name,
        type: 'text',
        relativePath: entry.relativePath,
        size: entry.size,
        getFile: entry.getFile,
      });
    } else {
      otherFiles.push({
        id: entry.relativePath,
        name: entry.name,
        type: 'other',
        relativePath: entry.relativePath,
        size: entry.size,
        getFile: entry.getFile,
      });
    }
  }

  // Only treat a folder as a lesson if it contains at least one audio or PDF (or text doc)
  if (audios.length === 0 && pdfs.length === 0 && texts.length === 0) {
    return null;
  }

  audios.sort((a, b) => {
    const orderDiff =
      AUDIO_CATEGORY_ORDER[a.category] - AUDIO_CATEGORY_ORDER[b.category];
    if (orderDiff !== 0) return orderDiff;
    return naturalCompare(a.name, b.name);
  });

  pdfs.sort((a, b) => naturalCompare(a.name, b.name));
  texts.sort((a, b) => naturalCompare(a.name, b.name));
  otherFiles.sort((a, b) => naturalCompare(a.name, b.name));

  const segments = folderPath ? folderPath.split('/').filter(Boolean) : [];
  const folderName = segments.length > 0 ? segments[segments.length - 1] : rootName;
  const collectionName =
    segments.length > 1 ? segments.slice(0, -1).join(' / ') : rootName;

  return {
    id: folderPath || rootName,
    title: folderName,
    folderName,
    collectionName,
    relativePath: folderPath || rootName,
    audios,
    pdfs,
    texts,
    otherFiles,
  };
}

export async function scanDirectoryHandle(
  rootHandle: FileSystemDirectoryHandle,
): Promise<{
  rootName: string;
  lessons: Lesson[];
  collections: CurriculumGroup[];
}> {
  const lessons: Lesson[] = [];

  async function walkDirectory(
    dirHandle: FileSystemDirectoryHandle,
    currentPath: string,
  ): Promise<void> {
    const directFiles: RawFileEntry[] = [];
    const subDirs: { handle: FileSystemDirectoryHandle; path: string }[] = [];

    for await (const entry of dirHandle.values()) {
      if (entry.name.startsWith('.')) continue;

      if (entry.kind === 'file') {
        const fileHandle = entry as FileSystemFileHandle;
        const relPath = currentPath ? `${currentPath}/${entry.name}` : entry.name;
        directFiles.push({
          name: entry.name,
          relativePath: relPath,
          size: 0,
          getFile: () => fileHandle.getFile(),
        });
      } else if (entry.kind === 'directory') {
        const subHandle = entry as FileSystemDirectoryHandle;
        const subPath = currentPath ? `${currentPath}/${entry.name}` : entry.name;
        subDirs.push({ handle: subHandle, path: subPath });
      }
    }

    if (directFiles.length > 0) {
      const lesson = buildLessonFromEntries(
        currentPath,
        rootHandle.name,
        directFiles,
      );
      if (lesson) {
        lessons.push(lesson);
      }
    }

    subDirs.sort((a, b) => naturalCompare(a.path, b.path));
    for (const sub of subDirs) {
      await walkDirectory(sub.handle, sub.path);
    }
  }

  await walkDirectory(rootHandle, '');
  return groupLessons(rootHandle.name, lessons);
}

export function scanFileList(files: FileList | File[]): {
  rootName: string;
  lessons: Lesson[];
  collections: CurriculumGroup[];
} {
  const fileArray = Array.from(files).filter((f) => !f.name.startsWith('.'));
  if (fileArray.length === 0) {
    return { rootName: 'Selected Folder', lessons: [], collections: [] };
  }

  // Determine root folder name from webkitRelativePath if available
  const firstRel = (fileArray[0] as File & { webkitRelativePath?: string })
    .webkitRelativePath;
  const hasRelative = Boolean(firstRel && firstRel.includes('/'));
  const rootName = hasRelative ? firstRel.split('/')[0] : 'Imported Lessons';

  const folderMap = new Map<string, RawFileEntry[]>();

  for (const file of fileArray) {
    const rel =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
      file.name;
    const parts = rel.split('/').filter(Boolean);

    // Ignore hidden files or folders
    if (parts.some((p) => p.startsWith('.'))) continue;

    // Strip the root folder name if webkitRelativePath includes it
    const innerParts = hasRelative ? parts.slice(1) : parts;
    const folderPath =
      innerParts.length > 1 ? innerParts.slice(0, -1).join('/') : '';
    const relPath = innerParts.join('/');

    const existing = folderMap.get(folderPath) ?? [];
    existing.push({
      name: file.name,
      relativePath: relPath,
      size: file.size,
      getFile: async () => file,
    });
    folderMap.set(folderPath, existing);
  }

  const lessons: Lesson[] = [];
  for (const [folderPath, entries] of folderMap.entries()) {
    const lesson = buildLessonFromEntries(folderPath, rootName, entries);
    if (lesson) {
      lessons.push(lesson);
    }
  }

  return groupLessons(rootName, lessons);
}

function groupLessons(
  rootName: string,
  lessons: Lesson[],
): {
  rootName: string;
  lessons: Lesson[];
  collections: CurriculumGroup[];
} {
  lessons.sort((a, b) => {
    const colDiff = naturalCompare(a.collectionName, b.collectionName);
    if (colDiff !== 0) return colDiff;
    return naturalCompare(a.title, b.title);
  });

  const groupMap = new Map<string, Lesson[]>();
  for (const lesson of lessons) {
    const arr = groupMap.get(lesson.collectionName) ?? [];
    arr.push(lesson);
    groupMap.set(lesson.collectionName, arr);
  }

  const collections: CurriculumGroup[] = Array.from(groupMap.entries())
    .map(([name, groupLessonsList]) => ({
      name,
      lessons: groupLessonsList,
    }))
    .sort((a, b) => naturalCompare(a.name, b.name));

  return { rootName, lessons, collections };
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) {
    const remMins = mins % 60;
    return `${hrs}:${String(remMins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
