import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Pause,
  Play,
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
import {
  compareDictationAnswer,
  type DictationComparison,
} from '../utils/dictationDiff';
import { formatDuration } from '../utils/folderScanner';
import { UI_TEXT } from '../utils/i18n';
import {
  extractTrackTranscript,
  hasMatchingSubtitle,
  type ExtractedTranscript,
} from '../utils/transcriptExtractor';

interface DictationWorkspaceProps {
  lesson: Lesson;
  settings: StudySettings;
}

const SPEEDS: PlaybackSpeed[] = [0.75, 1, 1.25, 1.5];

function pickDefaultTrackIndex(lesson: Lesson, tracks: AudioTrack[]): number {
  const mainWithSrt = tracks.findIndex(
    (t) => t.category === 'main' && hasMatchingSubtitle(lesson, t),
  );
  if (mainWithSrt >= 0) return mainWithSrt;

  const anyWithSrt = tracks.findIndex((t) => hasMatchingSubtitle(lesson, t));
  if (anyWithSrt >= 0) return anyWithSrt;

  const mainIdx = tracks.findIndex((t) => t.category === 'main');
  return mainIdx >= 0 ? mainIdx : 0;
}

export function DictationWorkspace({
  lesson,
  settings,
}: DictationWorkspaceProps) {
  const t = UI_TEXT[settings.language];
  const tracks = lesson.audios;

  const [trackIndex, setTrackIndex] = useState<number>(() =>
    pickDefaultTrackIndex(lesson, tracks),
  );
  const activeTrack = tracks[trackIndex] ?? null;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [transcript, setTranscript] = useState<ExtractedTranscript | null>(
    null,
  );
  const [isLoadingTranscript, setIsLoadingTranscript] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<PlaybackSpeed>(
    settings.defaultSpeed,
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [hideTranscript, setHideTranscript] = useState(true);
  const [answerText, setAnswerText] = useState('');
  const [comparison, setComparison] = useState<DictationComparison | null>(
    null,
  );

  const [pauseAnalysis, setPauseAnalysis] = useState<PauseAnalysis | null>(
    null,
  );
  const [introOffset, setIntroOffset] = useState<number>(() =>
    activeTrack ? loadTrackIntroOffset(lesson.id, activeTrack.id) : 0,
  );

  // Reset when lesson changes
  useEffect(() => {
    setTrackIndex(pickDefaultTrackIndex(lesson, lesson.audios));
    setActiveIdx(0);
    setAnswerText('');
    setComparison(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setTranscript(null);
    setPauseAnalysis(null);
  }, [lesson]);

  // Load saved offset when track changes
  useEffect(() => {
    if (activeTrack) {
      setIntroOffset(loadTrackIntroOffset(lesson.id, activeTrack.id));
    }
  }, [lesson.id, activeTrack]);

  // Load matching .srt (or PDF fallback for main track) per active track
  useEffect(() => {
    let cancelled = false;
    if (!activeTrack) {
      setTranscript(null);
      setIsLoadingTranscript(false);
      return;
    }

    setIsLoadingTranscript(true);
    setTranscript(null);
    setPauseAnalysis(null);

    extractTrackTranscript(lesson, activeTrack)
      .then((res) => {
        if (!cancelled) setTranscript(res);
      })
      .catch(() => {
        if (!cancelled) setTranscript(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingTranscript(false);
      });

    return () => {
      cancelled = true;
    };
  }, [lesson, activeTrack]);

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

  // Only analyze acoustic pauses if transcript lacks explicit SRT/VTT timestamps
  useEffect(() => {
    let cancelled = false;
    if (!activeTrack || !transcript || transcript.hasExplicitTimestamps) {
      setPauseAnalysis(null);
      return;
    }
    analyzeTrackPauses(activeTrack).then((res) => {
      if (!cancelled) setPauseAnalysis(res);
    });
    return () => {
      cancelled = true;
    };
  }, [activeTrack, transcript]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const hasTranscript = Boolean(transcript && transcript.sentences.length > 0);

  // Build segments either from synced transcript cues or 6s audio chunks if no transcript exists
  const segments = useMemo(() => {
    if (transcript && transcript.sentences.length > 0) {
      return buildSyncedSentences(transcript.sentences, duration, {
        introOffset,
        pauseAnalysis,
      });
    }
    const safeDur = duration > 0 ? duration : 30;
    const chunkSec = 6;
    const count = Math.max(1, Math.ceil(safeDur / chunkSec));
    return Array.from({ length: count }, (_, idx) => ({
      index: idx,
      text: '',
      charWeight: 10,
      startTime: Number((idx * chunkSec).toFixed(2)),
      endTime: Number(Math.min(safeDur, (idx + 1) * chunkSec).toFixed(2)),
    }));
  }, [transcript, duration, introOffset, pauseAnalysis]);

  const activeSegment = segments[activeIdx] ?? null;

  const playSegment = useCallback(
    async (index: number, fromStart = true) => {
      const seg = segments[index];
      const audioEl = audioRef.current;
      if (!seg || !audioEl) return;

      if (
        fromStart ||
        audioEl.currentTime < seg.startTime ||
        audioEl.currentTime >= seg.endTime - 0.05
      ) {
        audioEl.currentTime = seg.startTime;
        setCurrentTime(seg.startTime);
      }

      try {
        await audioEl.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    },
    [segments],
  );

  const togglePlayPause = useCallback(async () => {
    const audioEl = audioRef.current;
    if (!audioEl || !activeSegment) return;

    if (audioEl.paused) {
      await playSegment(activeIdx, false);
    } else {
      audioEl.pause();
      setIsPlaying(false);
    }
  }, [activeIdx, activeSegment, playSegment]);

  // Stop automatically at the end of the active segment
  useEffect(() => {
    if (!isPlaying || !activeSegment) return;

    const timer = window.setInterval(() => {
      const audioEl = audioRef.current;
      if (!audioEl) return;
      const now = audioEl.currentTime;
      setCurrentTime(now);

      if (now >= activeSegment.endTime) {
        audioEl.pause();
        setIsPlaying(false);
      }
    }, 50);

    return () => window.clearInterval(timer);
  }, [isPlaying, activeSegment]);

  const goToSegment = (nextIdx: number) => {
    const clamped = Math.min(Math.max(0, nextIdx), segments.length - 1);
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    setActiveIdx(clamped);
    setAnswerText('');
    setComparison(null);
    const seg = segments[clamped];
    if (seg && audioRef.current) {
      audioElSafeSeek(audioRef.current, seg.startTime);
      setCurrentTime(seg.startTime);
    }
  };

  const handleCheckAnswer = () => {
    if (!activeSegment || !hasTranscript) return;
    setComparison(compareDictationAnswer(answerText, activeSegment.text));
  };

  const adjustOffset = (delta: number) => {
    if (!activeTrack) return;
    const next = Math.max(
      -15,
      Math.min(30, Number((introOffset + delta).toFixed(2))),
    );
    setIntroOffset(next);
    saveTrackIntroOffset(lesson.id, activeTrack.id, next);
  };

  if (tracks.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.03] p-8 text-center text-sm text-slate-500 dark:text-slate-400">
        {t.noAudioInLesson}
      </div>
    );
  }

  const progressPct =
    segments.length > 0 ? ((activeIdx + 1) / segments.length) * 100 : 0;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <audio
        ref={audioRef}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setDuration(audioRef.current.duration || 0);
            audioRef.current.playbackRate = playbackRate;
          }
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        preload="metadata"
      />

      {/* Main Dictation Card */}
      <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.04] p-5 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              {t.dictationTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.dictationSubtitle}
            </p>
            {transcript && (
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate tabular-nums">
                {t.transcriptSourceLabel(
                  transcript.sourceName,
                  transcript.sourceType,
                  transcript.sentences.length,
                )}
              </p>
            )}
          </div>

          {tracks.length > 1 && (
            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="dictation-track"
                className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap"
              >
                {t.audioTrackLabel}
              </label>
              <select
                id="dictation-track"
                value={trackIndex}
                onChange={(e) => {
                  setTrackIndex(Number(e.target.value));
                  setActiveIdx(0);
                  setAnswerText('');
                  setComparison(null);
                }}
                className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 max-w-[260px]"
              >
                {tracks.map((tr, idx) => {
                  const hasSrt = hasMatchingSubtitle(lesson, tr);
                  return (
                    <option key={tr.id} value={idx}>
                      {tr.categoryLabel} — {tr.name}
                      {hasSrt ? ' [SRT]' : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          )}
        </div>

        {isLoadingTranscript ? (
          <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-indigo-50/40 dark:bg-slate-950/60 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            {t.loadingTranscript}
          </div>
        ) : (
          <>
            {!hasTranscript && (
              <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                {t.dictationNoPdfNote}
              </div>
            )}

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                <span>
                  {hasTranscript
                    ? t.sentenceLabel(activeIdx + 1, segments.length)
                    : t.segmentLabel(activeIdx + 1, segments.length)}
                </span>
                {activeSegment && (
                  <span>
                    {formatDuration(activeSegment.startTime)} –{' '}
                    {formatDuration(activeSegment.endTime)}
                  </span>
                )}
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Audio Transport Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => goToSegment(activeIdx - 1)}
                  disabled={activeIdx === 0}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-indigo-200 hover:text-indigo-700 dark:hover:bg-slate-700 disabled:opacity-40 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>{t.prevSentence}</span>
                </button>

                <button
                  type="button"
                  onClick={togglePlayPause}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 px-5 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/25 transition-all active:scale-[0.98] whitespace-nowrap"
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
                  onClick={() => playSegment(activeIdx, true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-indigo-200 hover:text-indigo-700 dark:hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.replaySentence}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                  {SPEEDS.map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setPlaybackRate(spd)}
                      className={`px-2.5 py-1 rounded-full text-xs font-mono font-medium tabular-nums transition-all ${
                        playbackRate === spd
                          ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {spd === 1 ? '1.0x' : `${spd}x`}
                    </button>
                  ))}
                </div>

                {hasTranscript && (
                  <button
                    type="button"
                    onClick={() => setHideTranscript((h) => !h)}
                    aria-pressed={hideTranscript}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-indigo-200 hover:text-indigo-700 dark:hover:bg-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
                  >
                    {hideTranscript ? (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>{t.showTranscript}</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>{t.hideTranscript}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Optional Transcript Preview (Hidden by default for listening practice) */}
            {hasTranscript && activeSegment && (
              <div className="rounded-2xl border border-indigo-100/80 dark:border-slate-800 bg-indigo-50/45 dark:bg-slate-950/60 px-4 py-3 text-sm">
                {hideTranscript ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.transcriptHiddenHint}
                  </p>
                ) : (
                  <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                    {activeSegment.text}
                  </p>
                )}
              </div>
            )}

            {/* Answer Input Box */}
            <div className="space-y-3">
              <textarea
                rows={3}
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleCheckAnswer();
                  }
                }}
                placeholder={t.dictationPlaceholder}
                className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {hasTranscript && (
                    <button
                      type="button"
                      onClick={handleCheckAnswer}
                      disabled={!answerText.trim()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 disabled:opacity-40 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/25 transition-all whitespace-nowrap"
                    >
                      <Check className="h-4 w-4" />
                      <span>{t.checkAnswer}</span>
                    </button>
                  )}

                  {answerText && (
                    <button
                      type="button"
                      onClick={() => {
                        setAnswerText('');
                        setComparison(null);
                      }}
                      className="inline-flex items-center rounded-full border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      {t.clearAnswer}
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => goToSegment(activeIdx + 1)}
                  disabled={activeIdx >= segments.length - 1}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-40 px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                >
                  <span>{t.nextSentence}</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Comparison Result */}
            {comparison && (
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {t.accuracyLabel(
                      comparison.correctCount,
                      comparison.totalExpected,
                      comparison.accuracyPercent,
                    )}
                  </span>

                  <div className="flex flex-wrap items-center gap-3 text-slate-500 dark:text-slate-400">
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      ✓ {t.legendCorrect}
                    </span>
                    <span className="text-red-700 dark:text-red-400 font-medium">
                      ✕ {t.legendWrong}
                    </span>
                    <span className="text-amber-700 dark:text-amber-400 font-medium">
                      _ {t.legendMissing}
                    </span>
                  </div>
                </div>

                {/* Word-by-word diff */}
                <div className="flex flex-wrap gap-x-1.5 gap-y-1.5 text-sm sm:text-base leading-relaxed">
                  {comparison.tokens.map((tok, i) => {
                    if (tok.status === 'correct') {
                      return (
                        <span
                          key={i}
                          className="text-emerald-700 dark:text-emerald-400 font-medium"
                        >
                          {tok.text}
                        </span>
                      );
                    }
                    if (tok.status === 'wrong') {
                      return (
                        <span
                          key={i}
                          className="text-red-700 dark:text-red-400 line-through decoration-red-500"
                        >
                          {tok.text}
                        </span>
                      );
                    }
                    return (
                      <span
                        key={i}
                        className="text-amber-700 dark:text-amber-400 underline decoration-dashed underline-offset-4"
                      >
                        {tok.text}
                      </span>
                    );
                  })}
                </div>

                {/* Exact Answer */}
                <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t.correctTranscriptLabel}
                  </div>
                  <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
                    {comparison.expectedSentence}
                  </p>
                </div>
              </div>
            )}

            {/* Sync Offset Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">
                {formatDuration(currentTime)} / {formatDuration(duration)}
              </span>
              <div className="flex items-center gap-1.5">
                <span>{t.syncOffsetLabel}:</span>
                <button
                  type="button"
                  onClick={() => adjustOffset(-0.5)}
                  className="rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 font-mono hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-slate-800"
                >
                  -0.5s
                </button>
                <span className="font-mono tabular-nums min-w-[44px] text-center text-slate-700 dark:text-slate-300">
                  {introOffset >= 0 ? `+${introOffset}s` : `${introOffset}s`}
                </span>
                <button
                  type="button"
                  onClick={() => adjustOffset(0.5)}
                  className="rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 font-mono hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-slate-800"
                >
                  +0.5s
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function audioElSafeSeek(audioEl: HTMLAudioElement, targetSec: number) {
  try {
    audioEl.currentTime = targetSec;
  } catch {
    // Ignore if metadata not loaded yet
  }
}
