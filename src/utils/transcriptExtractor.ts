import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { DocumentItem, Lesson } from '../types/lesson';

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
  fullText: string;
  sentences: TranscriptSentence[];
}

const transcriptCache = new Map<string, Promise<ExtractedTranscript | null>>();

export function clearTranscriptCache(): void {
  transcriptCache.clear();
}

function cleanPdfSpacing(raw: string): string {
  return raw
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/([(\["])\s+/g, '$1')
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
  const titleWithoutNum = lessonTitle
    .replace(/^[_\d.\s-]+/, '')
    .trim();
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
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e|U\.S|U\.K|a\.m|p\.m)\./gi, '$1<DOT>')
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
    .match(/^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{3})$/);
  if (!match) return undefined;
  const [, h, m, s, ms] = match;
  return (
    Number(h) * 3600 + Number(m) * 60 + Number(s) + Number(ms) / 1000
  );
}

function parseSrtOrVtt(raw: string): TranscriptSentence[] {
  const blocks = raw
    .replace(/\r\n/g, '\n')
    .replace(/^WEBVTT[^\n]*\n+/, '')
    .split(/\n{2,}/);

  const sentences: TranscriptSentence[] = [];
  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx === -1) continue;

    const [startRaw, endRaw] = lines[timeLineIdx].split('-->');
    const start = parseSrtTimestamp(startRaw ?? '');
    const end = parseSrtTimestamp((endRaw ?? '').split(/\s+/)[0] ?? '');
    const text = cleanPdfSpacing(lines.slice(timeLineIdx + 1).join(' '));
    if (!text) continue;

    sentences.push({
      index: sentences.length,
      text,
      charWeight: computeSpeechWeight(text),
      explicitStart: start,
      explicitEnd: end,
    });
  }
  return sentences;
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

export async function extractLessonTranscript(
  lesson: Lesson,
): Promise<ExtractedTranscript | null> {
  const cacheKey = lesson.id;
  const cached = transcriptCache.get(cacheKey);
  if (cached) return cached;

  const task = (async (): Promise<ExtractedTranscript | null> => {
    // 1. Prefer .srt/.vtt/.txt transcript if one exists in the lesson folder
    const subtitleDoc = lesson.texts.find((d) =>
      /\.(srt|vtt)$/i.test(d.name),
    );
    if (subtitleDoc) {
      const raw = await readDocumentText(subtitleDoc);
      const sentences = parseSrtOrVtt(raw);
      if (sentences.length > 0) {
        return {
          sourceName: subtitleDoc.name,
          fullText: sentences.map((s) => s.text).join(' '),
          sentences,
        };
      }
    }

    // 2. Try PDF document (primary Effortless English lesson text)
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
            fullText: stripped,
            sentences,
          };
        }
      } finally {
        await loadingTask.destroy().catch(() => {});
      }
    }

    // 3. Fallback to plain .txt/.md if present
    if (lesson.texts.length > 0) {
      const textDoc = lesson.texts[0];
      const raw = await readDocumentText(textDoc);
      const cleaned = stripBoilerplate(cleanPdfSpacing(raw), lesson.title);
      const sentences = splitIntoSentences(cleaned);
      if (sentences.length > 0) {
        return {
          sourceName: textDoc.name,
          fullText: cleaned,
          sentences,
        };
      }
    }

    return null;
  })();

  transcriptCache.set(cacheKey, task);
  return task;
}
