import type { AudioTrack } from '../types/lesson';
import type { TranscriptSentence } from './transcriptExtractor';

export interface SyncedSentence extends TranscriptSentence {
  startTime: number;
  endTime: number;
}

export interface PauseAnalysis {
  speechStart: number;
  speechEnd: number;
  pauseMidpoints: number[];
}

const pauseAnalysisCache = new Map<string, Promise<PauseAnalysis | null>>();

/**
 * Compute proportional sentence timings across [speechStart, speechEnd],
 * optionally snapping sentence boundaries to detected acoustic pauses.
 */
export function buildSyncedSentences(
  sentences: TranscriptSentence[],
  duration: number,
  options?: {
    introOffset?: number;
    pauseAnalysis?: PauseAnalysis | null;
  },
): SyncedSentence[] {
  if (sentences.length === 0) return [];

  // If explicit SRT/VTT timestamps exist on all sentences, honor them directly
  if (
    sentences.every(
      (s) =>
        typeof s.explicitStart === 'number' &&
        typeof s.explicitEnd === 'number',
    )
  ) {
    const offset = options?.introOffset ?? 0;
    const safeDur = Number.isFinite(duration) && duration > 0 ? duration : 0;
    return sentences.map((s) => {
      const start = Math.max(0, Number(((s.explicitStart ?? 0) + offset).toFixed(3)));
      const rawEnd = Math.max(start + 0.15, (s.explicitEnd ?? 0) + offset);
      const end =
        safeDur > 0 ? Math.min(safeDur, Number(rawEnd.toFixed(3))) : Number(rawEnd.toFixed(3));
      return {
        ...s,
        startTime: start,
        endTime: Math.max(start + 0.15, end),
      };
    });
  }

  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
  if (safeDuration <= 0) {
    return sentences.map((s, idx) => ({
      ...s,
      startTime: idx * 3,
      endTime: (idx + 1) * 3,
    }));
  }

  const introOffset = options?.introOffset ?? 0;
  const baseStart = options?.pauseAnalysis
    ? Math.max(0, options.pauseAnalysis.speechStart + introOffset)
    : Math.max(0, Math.min(safeDuration - 1, introOffset));
  const baseEnd = options?.pauseAnalysis
    ? Math.min(safeDuration, Math.max(baseStart + 1, options.pauseAnalysis.speechEnd))
    : safeDuration;

  const activeSpan = Math.max(1, baseEnd - baseStart);
  const totalWeight = sentences.reduce((acc, s) => acc + s.charWeight, 0);
  const pauseMidpoints = options?.pauseAnalysis?.pauseMidpoints ?? [];

  // Compute ideal proportional boundary timestamps first
  const boundaries: number[] = [baseStart];
  let cumulative = 0;
  for (let i = 0; i < sentences.length - 1; i++) {
    cumulative += sentences[i].charWeight;
    const targetTime = baseStart + (cumulative / totalWeight) * activeSpan;
    boundaries.push(targetTime);
  }
  boundaries.push(baseEnd);

  // Snap internal boundaries to nearest natural pause midpoint within +-2.2s
  if (pauseMidpoints.length > 0) {
    for (let i = 1; i < boundaries.length - 1; i++) {
      const target = boundaries[i];
      const minAllowed = boundaries[i - 1] + 0.45;
      const maxAllowed =
        i + 1 < boundaries.length - 1 ? boundaries[i + 1] - 0.45 : baseEnd - 0.45;

      let bestPause: number | null = null;
      let bestDist = 2.2;
      for (const p of pauseMidpoints) {
        if (p < minAllowed || p > maxAllowed) continue;
        const dist = Math.abs(p - target);
        if (dist < bestDist) {
          bestDist = dist;
          bestPause = p;
        }
      }

      if (bestPause !== null) {
        boundaries[i] = bestPause;
      }
    }
  }

  return sentences.map((s, idx) => ({
    ...s,
    startTime: Number(boundaries[idx].toFixed(2)),
    endTime: Number(Math.max(boundaries[idx] + 0.25, boundaries[idx + 1]).toFixed(2)),
  }));
}

/**
 * Analyze an audio track's RMS energy envelope to detect speech start/end
 * and natural inter-sentence silence gaps. Runs once per track in background.
 */
export async function analyzeTrackPauses(
  track: AudioTrack,
): Promise<PauseAnalysis | null> {
  const cached = pauseAnalysisCache.get(track.id);
  if (cached) return cached;

  const task = (async (): Promise<PauseAnalysis | null> => {
    try {
      let arrayBuffer: ArrayBuffer;
      if (track.streamUrl) {
        const res = await fetch(track.streamUrl);
        if (!res.ok) return null;
        arrayBuffer = await res.arrayBuffer();
      } else if (track.getFile) {
        const file = await track.getFile();
        arrayBuffer = await file.arrayBuffer();
      } else {
        return null;
      }

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      try {
        const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
        const channel = audioBuffer.getChannelData(0);
        const sampleRate = audioBuffer.sampleRate;
        const frameSec = 0.04; // 40ms frames
        const samplesPerFrame = Math.max(1, Math.floor(sampleRate * frameSec));
        const frameCount = Math.floor(channel.length / samplesPerFrame);

        if (frameCount < 10) return null;

        const rmsValues = new Float32Array(frameCount);
        let peakRms = 0;
        for (let f = 0; f < frameCount; f++) {
          let sumSq = 0;
          const offset = f * samplesPerFrame;
          for (let s = 0; s < samplesPerFrame; s++) {
            const v = channel[offset + s];
            sumSq += v * v;
          }
          const rms = Math.sqrt(sumSq / samplesPerFrame);
          rmsValues[f] = rms;
          if (rms > peakRms) peakRms = rms;
        }

        if (peakRms <= 0.001) return null;

        // Threshold relative to peak speech energy
        const silenceThreshold = Math.max(0.008, peakRms * 0.09);

        let firstSpeechFrame = 0;
        while (
          firstSpeechFrame < frameCount &&
          rmsValues[firstSpeechFrame] < silenceThreshold
        ) {
          firstSpeechFrame++;
        }

        let lastSpeechFrame = frameCount - 1;
        while (
          lastSpeechFrame > firstSpeechFrame &&
          rmsValues[lastSpeechFrame] < silenceThreshold
        ) {
          lastSpeechFrame--;
        }

        const speechStart = Math.max(0, firstSpeechFrame * frameSec - 0.12);
        const speechEnd = Math.min(
          audioBuffer.duration,
          (lastSpeechFrame + 1) * frameSec + 0.15,
        );

        // Find silence gaps >= 220ms (6+ consecutive frames)
        const minSilenceFrames = 6;
        const pauseMidpoints: number[] = [];
        let silenceRunStart = -1;

        for (let f = firstSpeechFrame; f <= lastSpeechFrame; f++) {
          if (rmsValues[f] < silenceThreshold) {
            if (silenceRunStart === -1) silenceRunStart = f;
          } else if (silenceRunStart !== -1) {
            const runLen = f - silenceRunStart;
            if (runLen >= minSilenceFrames) {
              const midFrame = silenceRunStart + runLen / 2;
              pauseMidpoints.push(Number((midFrame * frameSec).toFixed(2)));
            }
            silenceRunStart = -1;
          }
        }

        return {
          speechStart: Number(speechStart.toFixed(2)),
          speechEnd: Number(speechEnd.toFixed(2)),
          pauseMidpoints,
        };
      } finally {
        await ctx.close().catch(() => {});
      }
    } catch {
      return null;
    }
  })();

  pauseAnalysisCache.set(track.id, task);
  return task;
}

const SYNC_OFFSET_STORAGE_KEY = 'ee_sync_offsets_v1';

export function loadTrackIntroOffset(lessonId: string, trackId: string): number {
  try {
    const raw = localStorage.getItem(SYNC_OFFSET_STORAGE_KEY);
    if (!raw) return 0;
    const map = JSON.parse(raw) as Record<string, number>;
    const val = map[`${lessonId}::${trackId}`];
    return typeof val === 'number' && Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

export function saveTrackIntroOffset(
  lessonId: string,
  trackId: string,
  offset: number,
): void {
  try {
    const raw = localStorage.getItem(SYNC_OFFSET_STORAGE_KEY);
    const map: Record<string, number> = raw ? JSON.parse(raw) : {};
    map[`${lessonId}::${trackId}`] = Number(offset.toFixed(2));
    localStorage.setItem(SYNC_OFFSET_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}
