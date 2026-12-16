import type { AudioCategory } from '../types/lesson';

export const AUDIO_CATEGORY_ORDER: Record<AudioCategory, number> = {
  main: 0,
  vocabulary: 1,
  'mini-story': 2,
  'point-of-view': 3,
  other: 4,
};

export const AUDIO_CATEGORY_LABELS: Record<AudioCategory, string> = {
  main: 'Main Audio',
  vocabulary: 'Vocabulary Audio',
  'mini-story': 'Mini Story Audio',
  'point-of-view': 'Point of View Audio',
  other: 'Other Audio',
};

export function classifyAudioFilename(filename: string): {
  category: AudioCategory;
  categoryLabel: string;
  displayName: string;
} {
  const base = filename.replace(/\.[^/.]+$/, '').trim();
  const normalized = base.toLowerCase();

  let category: AudioCategory = 'other';

  // 1. Mini Story patterns (checked before Main so "mini story" isn't confused with "story")
  if (
    /mini[\s_\-.]?story/i.test(normalized) ||
    /ministory/i.test(normalized) ||
    /(?:^|[\s_\-.(\[])ms(?:$|[\s_\-.)\]])/i.test(normalized) ||
    /listen[\s_\-.]?and[\s_\-.]?answer/i.test(normalized) ||
    /(?:^|[\s_\-.(\[])q\s*&\s*a(?:$|[\s_\-.)\]])/i.test(normalized)
  ) {
    category = 'mini-story';
  }
  // 2. Point of View patterns
  else if (
    /points?[\s_\-.]?of[\s_\-.]?view/i.test(normalized) ||
    /(?:^|[\s_\-.(\[])pov(?:$|[\s_\-.)\]])/i.test(normalized) ||
    /perspective/i.test(normalized)
  ) {
    category = 'point-of-view';
  }
  // 3. Vocabulary patterns
  else if (
    /vocab(?:ulary)?/i.test(normalized) ||
    /(?:^|[\s_\-.(\[])v(?:$|[\s_\-.)\]])/i.test(normalized)
  ) {
    category = 'vocabulary';
  }
  // 4. Main Audio patterns
  else if (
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
