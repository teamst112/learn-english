import type { CurriculumGroup, Lesson } from '../types/lesson';

export const DEFAULT_DRIVE_FOLDER_ID = '1Y4rMxl2WVx2iqx7W5DVAn4OfdqPmmR7J';
export const DEFAULT_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1Y4rMxl2WVx2iqx7W5DVAn4OfdqPmmR7J?usp=sharing';

export function extractDriveFolderId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch?.[1]) {
    return folderMatch[1];
  }

  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch?.[1]) {
    return idParamMatch[1];
  }

  if (/^[a-zA-Z0-9_-]{8,128}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export async function fetchPublicDriveLibrary(
  folderId: string,
  forceRefresh = false,
): Promise<{
  rootName: string;
  lessons: Lesson[];
  collections: CurriculumGroup[];
}> {
  const params = new URLSearchParams({ folderId });
  if (forceRefresh) {
    params.set('refresh', '1');
  }

  const res = await fetch(`/api/drive/library?${params.toString()}`);
  const data = (await res.json()) as {
    rootName?: string;
    lessons?: Lesson[];
    collections?: CurriculumGroup[];
    error?: string;
  };

  if (!res.ok) {
    throw new Error(data.error || `Failed to load Google Drive (${res.status})`);
  }

  return {
    rootName: data.rootName ?? 'Effortless English',
    lessons: data.lessons ?? [],
    collections: data.collections ?? [],
  };
}
