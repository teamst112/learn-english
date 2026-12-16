const DEFAULT_DRIVE_FOLDER_ID = '1Y4rMxl2WVx2iqx7W5DVAn4OfdqPmmR7J';
const DRIVE_ID_PATTERN = /^[a-zA-Z0-9_-]{8,128}$/;
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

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

type AudioCategory =
  | 'main'
  | 'vocabulary'
  | 'mini-story'
  | 'point-of-view'
  | 'other';

const AUDIO_CATEGORY_ORDER: Record<AudioCategory, number> = {
  main: 0,
  vocabulary: 1,
  'mini-story': 2,
  'point-of-view': 3,
  other: 4,
};

const AUDIO_CATEGORY_LABELS: Record<AudioCategory, string> = {
  main: 'Main Audio',
  vocabulary: 'Vocabulary Audio',
  'mini-story': 'Mini Story Audio',
  'point-of-view': 'Point of View Audio',
  other: 'Other Audio',
};

interface DriveAudioTrack {
  id: string;
  name: string;
  displayName: string;
  category: AudioCategory;
  categoryLabel: string;
  relativePath: string;
  size: number;
  streamUrl: string;
}

interface DriveDocumentItem {
  id: string;
  name: string;
  type: 'pdf' | 'text' | 'other';
  relativePath: string;
  size: number;
  streamUrl: string;
}

interface DriveLesson {
  id: string;
  title: string;
  folderName: string;
  collectionName: string;
  relativePath: string;
  audios: DriveAudioTrack[];
  pdfs: DriveDocumentItem[];
  texts: DriveDocumentItem[];
  otherFiles: DriveDocumentItem[];
}

interface DriveCurriculumGroup {
  name: string;
  lessons: DriveLesson[];
}

interface LibraryPayload {
  rootName: string;
  lessons: DriveLesson[];
  collections: DriveCurriculumGroup[];
}

interface ParsedEntry {
  id: string;
  name: string;
  isFolder: boolean;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec: string) =>
      String.fromCodePoint(parseInt(dec, 10)),
    );
}

function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

function getExtension(filename: string): string {
  const parts = filename.split('.');
  if (parts.length < 2) return '';
  return parts[parts.length - 1].toLowerCase();
}

function classifyAudioFilename(filename: string): {
  category: AudioCategory;
  categoryLabel: string;
  displayName: string;
} {
  const base = filename.replace(/\.[^/.]+$/, '').trim();
  const normalized = base.toLowerCase();
  let category: AudioCategory = 'other';

  if (
    /mini[\s_\-.]?story/i.test(normalized) ||
    /ministory/i.test(normalized) ||
    /(?:^|[\s_\-.(\[])ms(?:$|[\s_\-.)\]])/i.test(normalized) ||
    /listen[\s_\-.]?and[\s_\-.]?answer/i.test(normalized) ||
    /(?:^|[\s_\-.(\[])q\s*&\s*a(?:$|[\s_\-.)\]])/i.test(normalized)
  ) {
    category = 'mini-story';
  } else if (
    /points?[\s_\-.]?of[\s_\-.]?view/i.test(normalized) ||
    /(?:^|[\s_\-.(\[])pov(?:$|[\s_\-.)\]])/i.test(normalized) ||
    /perspective/i.test(normalized)
  ) {
    category = 'point-of-view';
  } else if (
    /vocab(?:ulary)?/i.test(normalized) ||
    /(?:^|[\s_\-.(\[])v(?:$|[\s_\-.)\]])/i.test(normalized)
  ) {
    category = 'vocabulary';
  } else if (
    /(?:^|[\s_\-.(\[])main(?:$|[\s_\-.)\]])/i.test(normalized) ||
    /main[\s_\-.]?(?:audio|article|story|lesson|talk)/i.test(normalized) ||
    /(?:^|[\s_\-.(\[])article(?:$|[\s_\-.)\]])/i.test(normalized) ||
    /(?:^|[\s_\-.(\[])commentary(?:$|[\s_\-.)\]])/i.test(normalized)
  ) {
    category = 'main';
  }

  return {
    category,
    categoryLabel: AUDIO_CATEGORY_LABELS[category],
    displayName: base,
  };
}

async function fetchPublicFolderEntries(
  folderId: string,
): Promise<{ folderName: string; entries: ParsedEntry[] }> {
  const url = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(
    folderId,
  )}#list`;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
  });

  if (!res.ok) {
    throw new Error(
      `Google Drive folder could not be loaded (HTTP ${res.status}). Make sure the folder is shared as "Anyone with the link".`,
    );
  }

  const html = await res.text();

  let folderName = 'Effortless English';
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  if (titleMatch?.[1]) {
    folderName = decodeHtmlEntities(titleMatch[1])
      .replace(/\s*-\s*Google Drive\s*$/i, '')
      .trim();
  }

  const entries: ParsedEntry[] = [];
  const entryRegex =
    /<div class="flip-entry" id="entry-([^"]+)"[\s\S]*?<a href="([^"]+)"[\s\S]*?<div class="flip-entry-title">([^<]+)<\/div>/g;

  for (const match of html.matchAll(entryRegex)) {
    const id = match[1];
    const href = match[2];
    const name = decodeHtmlEntities(match[3]).trim();
    if (!id || !name || name.startsWith('.')) continue;

    entries.push({
      id,
      name,
      isFolder: href.includes('/drive/folders/'),
    });
  }

  return { folderName, entries };
}

async function scanPublicDriveFolder(
  rootFolderId: string,
): Promise<LibraryPayload> {
  const rootResult = await fetchPublicFolderEntries(rootFolderId);
  const rootName = rootResult.folderName || 'Effortless English';

  const lessons: DriveLesson[] = [];
  const visitedFolderIds = new Set<string>([rootFolderId]);

  interface QueueItem {
    id: string;
    pathSegments: string[];
    preloadedEntries?: ParsedEntry[];
  }

  const queue: QueueItem[] = [
    {
      id: rootFolderId,
      pathSegments: [],
      preloadedEntries: rootResult.entries,
    },
  ];

  const processFolder = async (item: QueueItem): Promise<QueueItem[]> => {
    const entries =
      item.preloadedEntries ??
      (await fetchPublicFolderEntries(item.id)).entries;

    const subFolders: QueueItem[] = [];
    const audios: DriveAudioTrack[] = [];
    const pdfs: DriveDocumentItem[] = [];
    const texts: DriveDocumentItem[] = [];
    const otherFiles: DriveDocumentItem[] = [];

    for (const entry of entries) {
      if (entry.isFolder) {
        if (!visitedFolderIds.has(entry.id)) {
          visitedFolderIds.add(entry.id);
          subFolders.push({
            id: entry.id,
            pathSegments: [...item.pathSegments, entry.name],
          });
        }
        continue;
      }

      const ext = getExtension(entry.name);
      const relPath = [...item.pathSegments, entry.name].join('/');
      const streamUrl = `/api/drive/file/${encodeURIComponent(entry.id)}`;

      if (AUDIO_EXTENSIONS.has(ext)) {
        const classified = classifyAudioFilename(entry.name);
        audios.push({
          id: entry.id,
          name: entry.name,
          displayName: classified.displayName,
          category: classified.category,
          categoryLabel: classified.categoryLabel,
          relativePath: relPath,
          size: 0,
          streamUrl,
        });
      } else if (ext === 'pdf') {
        pdfs.push({
          id: entry.id,
          name: entry.name,
          type: 'pdf',
          relativePath: relPath,
          size: 0,
          streamUrl,
        });
      } else if (TEXT_EXTENSIONS.has(ext)) {
        texts.push({
          id: entry.id,
          name: entry.name,
          type: 'text',
          relativePath: relPath,
          size: 0,
          streamUrl,
        });
      } else {
        otherFiles.push({
          id: entry.id,
          name: entry.name,
          type: 'other',
          relativePath: relPath,
          size: 0,
          streamUrl,
        });
      }
    }

    if (audios.length > 0 || pdfs.length > 0 || texts.length > 0) {
      audios.sort((a, b) => {
        const orderDiff =
          AUDIO_CATEGORY_ORDER[a.category] - AUDIO_CATEGORY_ORDER[b.category];
        if (orderDiff !== 0) return orderDiff;
        return naturalCompare(a.name, b.name);
      });
      pdfs.sort((a, b) => naturalCompare(a.name, b.name));
      texts.sort((a, b) => naturalCompare(a.name, b.name));
      otherFiles.sort((a, b) => naturalCompare(a.name, b.name));

      const segs = item.pathSegments;
      const folderName = segs.length > 0 ? segs[segs.length - 1] : rootName;
      const collectionName =
        segs.length >= 2 ? segs[segs.length - 2] : rootName;

      lessons.push({
        id: item.id,
        title: folderName,
        folderName,
        collectionName,
        relativePath: segs.join('/') || rootName,
        audios,
        pdfs,
        texts,
        otherFiles,
      });
    }

    return subFolders;
  };

  const CONCURRENCY = 6;
  while (queue.length > 0) {
    const batch = queue.splice(0, CONCURRENCY);
    const nestedLists = await Promise.all(batch.map(processFolder));
    for (const nested of nestedLists) {
      queue.push(...nested);
    }
  }

  lessons.sort((a, b) => {
    const colDiff = naturalCompare(a.collectionName, b.collectionName);
    if (colDiff !== 0) return colDiff;
    return naturalCompare(a.title, b.title);
  });

  const groupMap = new Map<string, DriveLesson[]>();
  for (const lesson of lessons) {
    const arr = groupMap.get(lesson.collectionName) ?? [];
    arr.push(lesson);
    groupMap.set(lesson.collectionName, arr);
  }

  const collections: DriveCurriculumGroup[] = Array.from(groupMap.entries())
    .map(([name, groupLessons]) => ({
      name,
      lessons: groupLessons,
    }))
    .sort((a, b) => naturalCompare(a.name, b.name));

  return { rootName, lessons, collections };
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const rawFolderId =
    url.searchParams.get('folderId')?.trim() || DEFAULT_DRIVE_FOLDER_ID;

  if (!DRIVE_ID_PATTERN.test(rawFolderId)) {
    return Response.json(
      { error: 'Invalid Google Drive folder ID.' },
      { status: 400 },
    );
  }

  const forceRefresh = url.searchParams.get('refresh') === '1';

  try {
    const payload = await scanPublicDriveFolder(rawFolderId);
    return Response.json(payload, {
      status: 200,
      headers: {
        'Cache-Control': forceRefresh
          ? 'no-store'
          : 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Failed to load public Google Drive folder.';
    return Response.json({ error: message }, { status: 502 });
  }
}
