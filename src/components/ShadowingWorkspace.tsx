import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
} from 'lucide-react';
import type { AudioTrack, Lesson, PlaybackSpeed, StudySettings } from '../types/lesson';
import {
  analyzeTrackPauses,
  buildSyncedSentences,
  loadTrackIntroOffset,
  saveTrackIntroOffset,
  type PauseAnalysis,
} from '../utils/audioSync';
import { formatDuration } from '../utils/folderScanner';
import { UI_TEXT } from '../utils/i18n';
import type { ExtractedTranscript } from '../utils/transcriptExtractor';

interface ShadowingWorkspaceProps {
  lesson: Lesson;
  transcript: ExtractedTranscript | null;
  isLoadingTranscript: boolean;
  settings: StudySettings;
}

type ShadowingLoopMode = 'off' | 'sentence' | 'lesson';

const SPEEDS: PlaybackSpeed[] = [0.75, 1, 1.25, 1.5];

function pickDefaultTrackIndex(tracks: AudioTrack[]): number {
  const mainIdx = tracks.findIndex((t) => t.category === 'main');
  return mainIdx >= 0 ? mainIdx : 0;
}

export function ShadowingWorkspace({
  lesson,
  transcript,
  isLoadingTranscript,
  settings,
}: ShadowingWorkspaceProps) {
  const t = UI_TEXT[settings.language];
  const tracks = lesson.audios;

  const [trackIndex, setTrackIndex] = useState<number>(() =>
    pickDefaultTrackIndex(tracks),
  );
  const activeTrack = tracks[trackIndex] ?? null;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const sentenceRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const shouldPlayAfterSeekRef = useRef<boolean>(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<PlaybackSpeed>(
    settings.defaultSpeed,
  );
  const [loopMode, setLoopMode] = useState<ShadowingLoopMode>('off');
  const [activeSentenceIdx, setActiveSentenceIdx] = useState(0);
  const [pauseAnalysis, setPauseAnalysis] = useState<PauseAnalysis | null>(
    null,
  );
  const [isAnalyzingPauses, setIsAnalyzingPauses] = useState(false);
  const [introOffset, setIntroOffset] = useState<number>(() =>
    activeTrack ? loadTrackIntroOffset(lesson.id, activeTrack.id) : 0,
  );

  // Reset when lesson changes
  useEffect(() => {
    const idx = pickDefaultTrackIndex(lesson.audios);
    setTrackIndex(idx);
    setActiveSentenceIdx(0);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [lesson.id, lesson.audios]);

  // Load saved intro offset when track changes
  useEffect(() => {
    if (activeTrack) {
      setIntroOffset(loadTrackIntroOffset(lesson.id, activeTrack.id));
    }
  }, [lesson.id, activeTrack]);

  // Load audio source
  useEffect(() => {
    let cancelled = false;
    async function loadAudio() {
      const audioEl = audioRef.current;
      if (!audioEl || !activeTrack) return;

      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }

      let srcUrl = activeTrack.streamUrl ?? null;
      if (!srcUrl && activeTrack.getFile) {
        const file = await activeTrack.getFile();
        if (cancelled) return;
        srcUrl = URL.createObjectURL(file);
        objectUrlRef.current = srcUrl;
      }
      if (!srcUrl || cancelled) return;

      audioEl.src = srcUrl;
      audioEl.playbackRate = playbackRate;
      audioEl.load();
    }
    loadAudio();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTrack?.id]);

  // Clean up object URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  // Analyze natural speech pauses in background for accurate sentence boundaries
  useEffect(() => {
    let cancelled = false;
    if (!activeTrack) {
      setPauseAnalysis(null);
      return;
    }
    setIsAnalyzingPauses(true);
    analyzeTrackPauses(activeTrack)
      .then((res) => {
        if (!cancelled) setPauseAnalysis(res);
      })
      .finally(() => {
        if (!cancelled) setIsAnalyzingPauses(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTrack]);

  // Sync playbackRate
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const syncedSentences = useMemo(() => {
    if (!transcript?.sentences.length) return [];
    return buildSyncedSentences(transcript.sentences, duration, {
      introOffset,
      pauseAnalysis,
    });
  }, [transcript, duration, introOffset, pauseAnalysis]);

  const activeSentence = syncedSentences[activeSentenceIdx] ?? null;

  const jumpToSentence = useCallback(
    async (index: number, playImmediately = true) => {
      const target = syncedSentences[index];
      const audioEl = audioRef.current;
      if (!target || !audioEl) return;

      setActiveSentenceIdx(index);
      audioEl.currentTime = target.startTime;
      setCurrentTime(target.startTime);

      if (playImmediately) {
        shouldPlayAfterSeekRef.current = true;
        try {
          await audioEl.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      }
    },
    [syncedSentences],
  );

  const togglePlayPause = useCallback(async () => {
    const audioEl = audioRef.current;
    if (!audioEl || !activeTrack) return;

    if (audioEl.paused) {
      if (
        loopMode === 'sentence' &&
        activeSentence &&
        (audioEl.currentTime < activeSentence.startTime ||
          audioEl.currentTime >= activeSentence.endTime)
      ) {
        audioEl.currentTime = activeSentence.startTime;
      }
      try {
        await audioEl.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      audioEl.pause();
      setIsPlaying(false);
    }
  }, [activeTrack, activeSentence, loopMode]);

  // High-frequency poll while playing so sentence highlight & loop boundaries stay crisp
  useEffect(() => {
    if (!isPlaying) return;

    const timer = window.setInterval(() => {
      const audioEl = audioRef.current;
      if (!audioEl) return;
      const now = audioEl.currentTime;
      setCurrentTime(now);

      if (syncedSentences.length === 0) return;

      if (loopMode === 'sentence') {
        const curr = syncedSentences[activeSentenceIdx];
        if (curr && now >= curr.endTime) {
          audioEl.currentTime = curr.startTime;
          setCurrentTime(curr.startTime);
        }
        return;
      }

      // Highlight sentence matching current playback timestamp
      const foundIdx = syncedSentences.findIndex(
        (s, idx) =>
          now >= s.startTime &&
          (now < s.endTime || idx === syncedSentences.length - 1),
      );
      if (foundIdx !== -1 && foundIdx !== activeSentenceIdx) {
        setActiveSentenceIdx(foundIdx);
      }
    }, 60);

    return () => window.clearInterval(timer);
  }, [isPlaying, loopMode, syncedSentences, activeSentenceIdx]);

  // Gently keep active sentence visible in the list
  useEffect(() => {
    const el = sentenceRefs.current[activeSentenceIdx];
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [activeSentenceIdx]);

  const handleAudioEnded = async () => {
    const audioEl = audioRef.current;
    if (!audioEl) return;
    if (loopMode === 'lesson') {
      const start = syncedSentences[0]?.startTime ?? 0;
      audioEl.currentTime = start;
      setActiveSentenceIdx(0);
      try {
        await audioEl.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
      return;
    }
    if (loopMode === 'sentence' && activeSentence) {
      audioEl.currentTime = activeSentence.startTime;
      try {
        await audioEl.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
      return;
    }
    setIsPlaying(false);
  };

  const cycleLoopMode = () => {
    setLoopMode((prev) =>
      prev === 'off' ? 'sentence' : prev === 'sentence' ? 'lesson' : 'off',
    );
  };

  const adjustOffset = (delta: number) => {
    if (!activeTrack) return;
    const next = Math.max(-15, Math.min(30, Number((introOffset + delta).toFixed(2))));
    setIntroOffset(next);
    saveTrackIntroOffset(lesson.id, activeTrack.id, next);
  };

  const alignStartToCurrentTime = () => {
    if (!activeTrack) return;
    const baseStart = pauseAnalysis?.speechStart ?? 0;
    const next = Number((currentTime - baseStart).toFixed(2));
    setIntroOffset(next);
    saveTrackIntroOffset(lesson.id, activeTrack.id, next);
    setActiveSentenceIdx(0);
  };

  if (tracks.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
        {t.noAudioInLesson}
      </div>
    );
  }

  if (isLoadingTranscript) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
        {t.loadingTranscript}
      </div>
    );
  }

  if (!transcript || syncedSentences.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
        {t.noTranscriptForMode}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <audio
        ref={audioRef}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setDuration(audioRef.current.duration || 0);
            audioRef.current.playbackRate = playbackRate;
          }
        }}
        onTimeUpdate={() => {
          if (audioRef.current && !isPlaying) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={handleAudioEnded}
        preload="metadata"
      />

      {/* Top Controls Deck */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.shadowingTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.shadowingSubtitle}
            </p>
          </div>

          {tracks.length > 1 && (
            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="shadowing-track"
                className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap"
              >
                {t.audioTrackLabel}
              </label>
              <select
                id="shadowing-track"
                value={trackIndex}
                onChange={(e) => {
                  setTrackIndex(Number(e.target.value));
                  setActiveSentenceIdx(0);
                }}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 max-w-[230px]"
              >
                {tracks.map((tr, idx) => (
                  <option key={tr.id} value={idx}>
                    {tr.categoryLabel} — {tr.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Active Sentence Focus Display */}
        {activeSentence && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 sm:p-5 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              <span>
                {t.sentenceLabel(
                  activeSentenceIdx + 1,
                  syncedSentences.length,
                )}
              </span>
              <span>
                {formatDuration(activeSentence.startTime)} –{' '}
                {formatDuration(activeSentence.endTime)}
              </span>
            </div>
            <p className="text-base sm:text-lg font-medium leading-relaxed text-slate-900 dark:text-white">
              {activeSentence.text}
            </p>
          </div>
        )}

        {/* Playback Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                jumpToSentence(Math.max(0, activeSentenceIdx - 1), true)
              }
              disabled={activeSentenceIdx === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{t.prevSentence}</span>
            </button>

            <button
              type="button"
              onClick={togglePlayPause}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4" />
                  <span>{t.pause}</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>{t.play}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => jumpToSentence(activeSentenceIdx, true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.replaySentence}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                jumpToSentence(
                  Math.min(syncedSentences.length - 1, activeSentenceIdx + 1),
                  true,
                )
              }
              disabled={activeSentenceIdx >= syncedSentences.length - 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
            >
              <span>{t.nextSentence}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Speed */}
            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
              {SPEEDS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setPlaybackRate(spd)}
                  className={`px-2 py-1 rounded-md text-xs font-mono font-medium tabular-nums transition-colors ${
                    playbackRate === spd
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {spd === 1 ? '1.0x' : `${spd}x`}
                </button>
              ))}
            </div>

            {/* Loop */}
            <button
              type="button"
              onClick={cycleLoopMode}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                loopMode !== 'off'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                  : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {loopMode === 'sentence' ? (
                <Repeat1 className="h-3.5 w-3.5" />
              ) : (
                <Repeat className="h-3.5 w-3.5" />
              )}
              <span>
                {loopMode === 'off'
                  ? t.loopOff
                  : loopMode === 'sentence'
                    ? t.loopSentence
                    : t.loopLesson}
              </span>
            </button>
          </div>
        </div>

        {/* Fine-tune sync bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span>
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>
            {isAnalyzingPauses && (
              <span className="font-sans text-slate-400">
                · {t.aligningAudio}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span>{t.syncOffsetLabel}:</span>
            <button
              type="button"
              onClick={() => adjustOffset(-0.5)}
              className="rounded border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-mono hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              -0.5s
            </button>
            <span className="font-mono tabular-nums min-w-[44px] text-center text-slate-700 dark:text-slate-300">
              {introOffset >= 0 ? `+${introOffset}s` : `${introOffset}s`}
            </span>
            <button
              type="button"
              onClick={() => adjustOffset(0.5)}
              className="rounded border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-mono hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              +0.5s
            </button>
            <button
              type="button"
              onClick={alignStartToCurrentTime}
              className="rounded border border-slate-200 dark:border-slate-700 px-2 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 whitespace-nowrap"
            >
              {t.alignHere}
            </button>
          </div>
        </div>
      </div>

      {/* Sentence-by-Sentence Transcript List */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="max-h-[460px] overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
          {syncedSentences.map((sentence, idx) => {
            const isActive = idx === activeSentenceIdx;
            return (
              <button
                key={sentence.index}
                ref={(el) => {
                  sentenceRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => jumpToSentence(idx, true)}
                className={`w-full px-5 py-3.5 flex items-start gap-4 text-left transition-colors ${
                  isActive
                    ? 'bg-blue-50/80 dark:bg-blue-950/40'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-7 shrink-0 items-center justify-center rounded text-xs font-mono tabular-nums ${
                    isActive
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {idx + 1}
                </span>

                <div className="min-w-0 flex-1 space-y-1">
                  <p
                    className={`text-sm sm:text-base leading-relaxed ${
                      isActive
                        ? 'font-medium text-slate-900 dark:text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {sentence.text}
                  </p>
                  <div className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500">
                    {formatDuration(sentence.startTime)} –{' '}
                    {formatDuration(sentence.endTime)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
