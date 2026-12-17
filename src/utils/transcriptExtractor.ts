import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { AudioTrack, DocumentItem, Lesson } from '../types/lesson';
import { classifyAudioFilename } from './audioClassifier';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface TranscriptSentence {
  index: number;
  text: string;
  charWeight: number;
  /** Optional explicit timestamps if extracted from SRT/VTT */
  explicitStart?: number;
  explicitEnd?: number;
}

export interface ExtractedTranscript {
  sourceName: string;
  sourceType: 'srt' | 'pdf' | 'text';
  hasExplicitTimestamps: boolean;
  fullText: string;
  sentences: TranscriptSentence[];
}

const transcriptCache = new Map<string, Promise<ExtractedTranscript | null>>();

export function clearTranscriptCache(): void {
  transcriptCache.clear();
}

function stripExtension(filename: string): string {
  return filename.replace(/\.[^/.]+$/, '').trim();
}

function normalizeFilenameBase(filename: string): string {
  return stripExtension(filename)
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeLooseToken(filename: string): string {
  return stripExtension(filename)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function cleanSubtitleText(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\{\\[^}]+\}/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanPdfSpacing(raw: string): string {
  return raw
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\(\s+/g, '(')
    .replace(/\[\s+/g, '[')
    .replace(/\s+([)\]])/g, '$1')
    .replace(/--\s*/g, ' — ')
    .replace(/\s+—\s+/g, ' — ')
    .trim();
}

function stripBoilerplate(text: string, lessonTitle: string): string {
  let cleaned = text.trim();

  // Remove common Effortless English PDF header/footer prefixes
  cleaned = cleaned
    .replace(/^Effortless English(?:\s+Club)?\b[\s:.-]*/i, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\bwww\.effortlessenglish\S*/gi, '')
    .replace(/©\s*\d{4}[^.]*\.?/gi, '')
    .trim();

  // If the text starts with the exact lesson title followed by spaces (PDF title header)
  const titleWithoutNum = lessonTitle.replace(/^[_\d.\s-]+/, '').trim();
  if (titleWithoutNum.length >= 3) {
    const escaped = titleWithoutNum.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const titlePrefixRegex = new RegExp(`^${escaped}\\s+`, 'i');
    cleaned = cleaned.replace(titlePrefixRegex, '').trim();
  }

  return cleaned;
}

function computeSpeechWeight(sentence: string): number {
  const letters = sentence.replace(/[^a-zA-Z0-9]/g, '').length;
  const commas = (sentence.match(/[,;:—]/g) ?? []).length;
  const endStops = (sentence.match(/[.!?]/g) ?? []).length;
  return Math.max(8, letters + commas * 5 + endStops * 10);
}

export function splitIntoSentences(text: string): TranscriptSentence[] {
  if (!text.trim()) return [];

  // Protect common abbreviations and decimals so we don't split inside them
  const protectedText = text
    .replace(
      /\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e|U\.S|U\.K|a\.m|p\.m)\./gi,
      '$1<DOT>',
    )
    .replace(/(\d)\.(\d)/g, '$1<DOT>$2');

  // Split at sentence-ending punctuation followed by whitespace and a likely sentence starter
  const rawChunks = protectedText
    .split(/(?<=[.!?]["'”’)]?)\s+(?=[A-Z0-9"'“(])/)
    .map((s) => s.replace(/<DOT>/g, '.').trim())
    .filter((s) => s.length > 0);

  // Merge tiny trailing quote/fragment chunks if any
  const merged: string[] = [];
  for (const chunk of rawChunks) {
    if (
      merged.length > 0 &&
      chunk.length < 4 &&
      !/[a-zA-Z0-9]{2,}/.test(chunk)
    ) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${chunk}`;
    } else {
      merged.push(chunk);
    }
  }

  return merged.map((sentence, index) => ({
    index,
    text: sentence,
    charWeight: computeSpeechWeight(sentence),
  }));
}

function parseSrtTimestamp(ts: string): number | undefined {
  const match = ts
    .trim()
    .match(/^(?:(\d{1,2}):)?(\d{2}):(\d{2})[,.](\d{1,3})$/);
  if (!match) return undefined;
  const [, h = '0', m, s, msRaw] = match;
  const msPadded = msRaw.padEnd(3, '0');
  return (
    Number(h) * 3600 +
    Number(m) * 60 +
    Number(s) +
    Number(msPadded) / 1000
  );
}

export function parseSrtOrVtt(raw: string): TranscriptSentence[] {
  const normalized = raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/^WEBVTT[^\n]*\n+/, '');

  const lines = normalized.split('\n');
  const sentences: TranscriptSentence[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line || /^\d+$/.test(line)) {
      i++;
      continue;
    }

    if (line.includes('-->')) {
      const [startRaw, endRaw] = line.split('-->');
      const start = parseSrtTimestamp(startRaw ?? '');
      const end = parseSrtTimestamp((endRaw ?? '').trim().split(/\s+/)[0] ?? '');

      const cueLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== '') {
        // Stop cleanly if a malformed cue omitted the blank separator line
        if (lines[i].includes('-->')) break;
        if (
          /^\d+$/.test(lines[i].trim()) &&
          i + 1 < lines.length &&
          lines[i + 1].includes('-->')
        ) {
          break;
        }
        cueLines.push(lines[i].trim());
        i++;
      }

      const text = cleanSubtitleText(cueLines.join(' '));
      if (text && start !== undefined && end !== undefined) {
        sentences.push({
          index: sentences.length,
          text,
          charWeight: computeSpeechWeight(text),
          explicitStart: start,
          explicitEnd: Math.max(start + 0.15, end),
        });
      }
      continue;
    }

    i++;
  }

  return sentences;
}

export function findMatchingSubtitleDoc(
  lesson: Lesson,
  track?: AudioTrack | null,
): DocumentItem | null {
  const subtitleDocs = lesson.texts.filter((d) => /\.(srt|vtt)$/i.test(d.name));
  if (subtitleDocs.length === 0) return null;
  if (!track) return subtitleDocs[0];

  // 1. Exact base filename match (e.g. "101a Day of the Dead (main).mp3" <-> "101a Day of the Dead (main).srt")
  const trackBase = normalizeFilenameBase(track.name);
  const exactMatch = subtitleDocs.find(
    (doc) => normalizeFilenameBase(doc.name) === trackBase,
  );
  if (exactMatch) return exactMatch;

  // 2. Normalized alphanumeric match (handles "_" vs spaces or minor formatting diffs)
  const trackLoose = normalizeLooseToken(track.name);
  const looseMatch = subtitleDocs.find(
    (doc) => normalizeLooseToken(doc.name) === trackLoose,
  );
  if (looseMatch) return looseMatch;

  // 3. Unique category match (e.g. only one (ms) .srt matching (ms) track)
  const categoryMatches = subtitleDocs.filter(
    (doc) => classifyAudioFilename(doc.name).category === track.category,
  );
  if (categoryMatches.length === 1) {
    return categoryMatches[0];
  }

  // 4. If only one .srt exists in the entire lesson and this is the main or sole audio track
  if (
    subtitleDocs.length === 1 &&
    (track.category === 'main' || lesson.audios.length === 1)
  ) {
    return subtitleDocs[0];
  }

  return null;
}

export function hasMatchingSubtitle(
  lesson: Lesson,
  track: AudioTrack | null | undefined,
): boolean {
  return findMatchingSubtitleDoc(lesson, track) !== null;
}

async function readDocumentBuffer(doc: DocumentItem): Promise<ArrayBuffer> {
  if (doc.streamUrl) {
    const res = await fetch(doc.streamUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.arrayBuffer();
  }
  if (doc.getFile) {
    const file = await doc.getFile();
    return await file.arrayBuffer();
  }
  throw new Error('No document source available');
}

async function readDocumentText(doc: DocumentItem): Promise<string> {
  if (doc.streamUrl) {
    const res = await fetch(doc.streamUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  }
  if (doc.getFile) {
    const file = await doc.getFile();
    return await file.text();
  }
  throw new Error('No document source available');
}

export async function extractTrackTranscript(
  lesson: Lesson,
  track?: AudioTrack | null,
): Promise<ExtractedTranscript | null> {
  const subtitleDoc = findMatchingSubtitleDoc(lesson, track);
  const cacheKey = `${lesson.id}::${track?.id ?? 'default'}::${subtitleDoc?.id ?? 'no-srt'}`;
  const cached = transcriptCache.get(cacheKey);
  if (cached) return cached;

  const task = (async (): Promise<ExtractedTranscript | null> => {
    // 1. Prefer matching .srt / .vtt subtitle file for this specific audio track
    if (subtitleDoc) {
      const raw = await readDocumentText(subtitleDoc);
      const sentences = parseSrtOrVtt(raw);
      if (sentences.length > 0) {
        return {
          sourceName: subtitleDoc.name,
          sourceType: 'srt',
          hasExplicitTimestamps: true,
          fullText: sentences.map((s) => s.text).join(' '),
          sentences,
        };
      }
    }

    // Only fall back to the lesson PDF/plain-text article for Main Audio (or single-audio lessons)
    // so we don't mistakenly show the Main Story PDF for Vocabulary or Mini-Story tracks.
    const canFallbackToLessonArticle =
      !track || track.category === 'main' || lesson.audios.length === 1;
    if (!canFallbackToLessonArticle) {
      return null;
    }

    // 2. Fallback to PDF document
    if (lesson.pdfs.length > 0) {
      const pdfItem = lesson.pdfs[0];
      const buffer = await readDocumentBuffer(pdfItem);
      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(buffer),
      });
      const pdfDoc = await loadingTask.promise;

      try {
        const pageTexts: string[] = [];
        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
          const page = await pdfDoc.getPage(pageNum);
          const content = await page.getTextContent();
          const rawPage = content.items
            .map((item) => ('str' in item ? item.str : ''))
            .join(' ');
          const cleanedPage = cleanPdfSpacing(rawPage);
          if (cleanedPage) {
            pageTexts.push(cleanedPage);
          }
        }

        const merged = cleanPdfSpacing(pageTexts.join(' '));
        const stripped = stripBoilerplate(merged, lesson.title);
        const sentences = splitIntoSentences(stripped);
        if (sentences.length > 0) {
          return {
            sourceName: pdfItem.name,
            sourceType: 'pdf',
            hasExplicitTimestamps: false,
            fullText: stripped,
            sentences,
          };
        }
      } finally {
        await loadingTask.destroy().catch(() => {});
      }
    }

    // 3. Fallback to plain .txt/.md if present
    const plainTextDoc = lesson.texts.find(
      (d) => !/\.(srt|vtt)$/i.test(d.name),
    );
    if (plainTextDoc) {
      const raw = await readDocumentText(plainTextDoc);
      const cleaned = stripBoilerplate(cleanPdfSpacing(raw), lesson.title);
      const sentences = splitIntoSentences(cleaned);
      if (sentences.length > 0) {
        return {
          sourceName: plainTextDoc.name,
          sourceType: 'text',
          hasExplicitTimestamps: false,
          fullText: cleaned,
          sentences,
        };
      }
    }

    return null;
  })().catch((err) => {
    transcriptCache.delete(cacheKey);
    throw err;
  });

  transcriptCache.set(cacheKey, task);
  return task;
}

export async function extractLessonTranscript(
  lesson: Lesson,
): Promise<ExtractedTranscript | null> {
  const mainTrack =
    lesson.audios.find((a) => a.category === 'main') ?? lesson.audios[0] ?? null;
  return extractTrackTranscript(lesson, mainTrack);
}
