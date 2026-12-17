import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ListMusic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AudioTrack,
  PlaybackSpeed,
  RepeatMode,
  StudySettings,
} from '../types/lesson';
import { formatDuration } from '../utils/folderScanner';
import { AUDIO_CATEGORY_DESCRIPTIONS, UI_TEXT } from '../utils/i18n';

interface AudioPlayerPanelProps {
  lessonId: string;
  tracks: AudioTrack[];
  settings: StudySettings;
  language: 'en' | 'vi';
}

const SPEEDS: PlaybackSpeed[] = [0.75, 1, 1.25, 1.5];

export function AudioPlayerPanel({
  lessonId,
  tracks,
  settings,
  language,
}: AudioPlayerPanelProps) {
  const t = UI_TEXT[language];
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const shouldAutoPlayRef = useRef<boolean>(false);

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoadingTrack, setIsLoadingTrack] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<PlaybackSpeed>(
    settings.defaultSpeed,
  );
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(settings.repeatMode);
  const [continuousPlay, setContinuousPlay] = useState<boolean>(
    settings.continuousPlay,
  );
  const [audioError, setAudioError] = useState<string | null>(null);

  // Reset track selection when switching lessons
  useEffect(() => {
    shouldAutoPlayRef.current = false;
    setActiveIndex(0);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioError(null);
  }, [lessonId]);

  const activeTrack = tracks[activeIndex] ?? null;

  // Load selected track into <audio>
  useEffect(() => {
    let cancelled = false;

    async function loadTrack() {
      const audioEl = audioRef.current;
      if (!audioEl || !activeTrack) {
        if (objectUrlRef.current) {
          URL.revokeObjectURL(objectUrlRef.current);
          objectUrlRef.current = null;
        }
        return;
      }

      setIsLoadingTrack(true);
      setAudioError(null);
      setCurrentTime(0);
      setDuration(0);

      try {
        if (objectUrlRef.current) {
          URL.revokeObjectURL(objectUrlRef.current);
          objectUrlRef.current = null;
        }

        let srcUrl: string | null = activeTrack.streamUrl ?? null;
        if (!srcUrl && activeTrack.getFile) {
          const file = await activeTrack.getFile();
          if (cancelled) return;
          srcUrl = URL.createObjectURL(file);
          objectUrlRef.current = srcUrl;
        }

        if (!srcUrl) {
          throw new Error('Missing audio source');
        }

        audioEl.src = srcUrl;
        audioEl.playbackRate = playbackRate;
        audioEl.volume = isMuted ? 0 : volume;
        audioEl.load();

        if (shouldAutoPlayRef.current) {
          try {
            await audioEl.play();
            if (!cancelled) setIsPlaying(true);
          } catch {
            if (!cancelled) setIsPlaying(false);
          }
        }
      } catch {
        if (!cancelled) {
          setAudioError(`Unable to load "${activeTrack.name}".`);
          setIsPlaying(false);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingTrack(false);
        }
      }
    }

    loadTrack();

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

  // Sync playbackRate and volume immediately
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const selectTrack = useCallback((index: number, autoPlay = true) => {
    shouldAutoPlayRef.current = autoPlay;
    setActiveIndex(index);
    if (!autoPlay) {
      setIsPlaying(false);
    }
  }, []);

  const togglePlayPause = useCallback(async () => {
    const audioEl = audioRef.current;
    if (!audioEl || !activeTrack) return;

    if (audioEl.paused) {
      shouldAutoPlayRef.current = true;
      try {
        await audioEl.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      shouldAutoPlayRef.current = false;
      audioEl.pause();
      setIsPlaying(false);
    }
  }, [activeTrack]);

  const seekBy = useCallback((deltaSeconds: number) => {
    const audioEl = audioRef.current;
    if (!audioEl || !Number.isFinite(audioEl.duration)) return;
    const next = Math.min(
      Math.max(0, audioEl.currentTime + deltaSeconds),
      audioEl.duration,
    );
    audioEl.currentTime = next;
    setCurrentTime(next);
  }, []);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    if (audioRef.current && Number.isFinite(val)) {
      audioRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  const handlePrevTrack = () => {
    if (tracks.length === 0) return;
    if (currentTime > 3 && audioRef.current) {
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const prevIdx = activeIndex > 0 ? activeIndex - 1 : tracks.length - 1;
    selectTrack(prevIdx, isPlaying);
  };

  const handleNextTrack = () => {
    if (tracks.length === 0) return;
    const nextIdx = activeIndex < tracks.length - 1 ? activeIndex + 1 : 0;
    selectTrack(nextIdx, isPlaying);
  };

  const cycleRepeatMode = () => {
    setRepeatMode((prev) =>
      prev === 'off' ? 'one' : prev === 'one' ? 'all' : 'off',
    );
  };

  const handleTrackEnded = async () => {
    const audioEl = audioRef.current;
    if (!audioEl) return;

    if (repeatMode === 'one') {
      audioEl.currentTime = 0;
      try {
        await audioEl.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
      return;
    }

    if (continuousPlay && activeIndex < tracks.length - 1) {
      selectTrack(activeIndex + 1, true);
      return;
    }

    if (repeatMode === 'all' && tracks.length > 0) {
      if (tracks.length === 1) {
        audioEl.currentTime = 0;
        try {
          await audioEl.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      } else {
        selectTrack(0, true);
      }
      return;
    }

    setIsPlaying(false);
  };

  if (tracks.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.03] p-6 text-sm text-slate-500 dark:text-slate-400">
        {t.noAudioInLesson}
      </div>
    );
  }

  const progressPercent =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="space-y-4">
      <audio
        ref={audioRef}
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setDuration(audioRef.current.duration || 0);
            audioRef.current.playbackRate = playbackRate;
          }
        }}
        onEnded={handleTrackEnded}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        preload="metadata"
      />

      {/* Primary Player Unit */}
      <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.04] p-5 space-y-4">
        {activeTrack && (
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                {activeTrack.categoryLabel}
              </span>
              <span className="font-mono tabular-nums">
                {activeIndex + 1} / {tracks.length}
              </span>
            </div>
            <div
              className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 truncate"
              title={activeTrack.name}
            >
              {activeTrack.name}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {AUDIO_CATEGORY_DESCRIPTIONS[activeTrack.category][language]}
            </div>
          </div>
        )}

        {audioError && (
          <div className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {audioError}
          </div>
        )}

        {/* Seekbar */}
        <div className="space-y-1.5">
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(currentTime, duration || 0)}
            onChange={handleSeek}
            aria-label="Audio progress"
            disabled={!duration}
            style={{
              background: `linear-gradient(to right, #4f46e5 ${progressPercent}%, #cbd5e1 ${progressPercent}%)`,
            }}
            className="study-slider w-full h-1.5 rounded-full"
          />
          <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            <span>{formatDuration(currentTime)}</span>
            <span>{formatDuration(duration)}</span>
          </div>
        </div>

        {/* Transport buttons */}
        <div className="flex items-center justify-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handlePrevTrack}
            title={t.previousTrack}
            aria-label={t.previousTrack}
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-800 transition-colors"
          >
            <SkipBack className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => seekBy(-5)}
            title={t.rewind5}
            aria-label={t.rewind5}
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={togglePlayPause}
            disabled={isLoadingTrack}
            aria-label={isPlaying ? t.pause : t.play}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 text-white shadow-md shadow-indigo-500/25 transition-all active:scale-95 disabled:opacity-60"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5" />
            ) : (
              <Play className="h-5 w-5 translate-x-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => seekBy(5)}
            title={t.forward5}
            aria-label={t.forward5}
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleNextTrack}
            title={t.nextTrack}
            aria-label={t.nextTrack}
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-800 transition-colors"
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        {/* Speed, Repeat, Continuous, Volume */}
        <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label={t.speed}
              className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-slate-100 dark:bg-slate-800"
            >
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

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={cycleRepeatMode}
                title={
                  repeatMode === 'off'
                    ? t.repeatOff
                    : repeatMode === 'one'
                      ? t.repeatOne
                      : t.repeatAll
                }
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  repeatMode !== 'off'
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
                }`}
              >
                {repeatMode === 'one' ? (
                  <Repeat1 className="h-3.5 w-3.5" />
                ) : (
                  <Repeat className="h-3.5 w-3.5" />
                )}
                <span>
                  {repeatMode === 'off'
                    ? t.repeatOff
                    : repeatMode === 'one'
                      ? t.repeatOne
                      : t.repeatAll}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setContinuousPlay((v) => !v)}
                aria-pressed={continuousPlay}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  continuousPlay
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
                }`}
              >
                <ListMusic className="h-3.5 w-3.5" />
                <span>{t.continuousPlay}</span>
              </button>
            </div>
          </div>

          {/* Volume */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={t.volume}
              className="rounded-full p-1.5 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-slate-100 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                const next = Number(e.target.value);
                setVolume(next);
                if (next > 0 && isMuted) setIsMuted(false);
              }}
              aria-label={t.volume}
              style={{
                background: `linear-gradient(to right, #334155 ${(isMuted ? 0 : volume) * 100}%, #cbd5e1 ${(isMuted ? 0 : volume) * 100}%)`,
              }}
              className="study-slider w-28 h-1.5 rounded-full"
            />
          </div>
        </div>
      </div>

      {/* Track List */}
      <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.03] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
            {t.audioTracks}
          </h2>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {tracks.length}
          </span>
        </div>

        <ul className="divide-y divide-slate-200/70 dark:divide-slate-800">
          {tracks.map((track, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <li key={track.id}>
                <button
                  type="button"
                  onClick={() => selectTrack(idx, true)}
                  className={`w-full px-4 py-3 flex items-start gap-3 text-left transition-colors ${
                    isSelected
                      ? 'bg-indigo-50/75 dark:bg-indigo-950/35'
                      : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-mono tabular-nums ${
                      isSelected
                        ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div
                      className={`text-xs font-semibold ${
                        isSelected
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {track.categoryLabel}
                    </div>
                    <div
                      className={`text-sm truncate ${
                        isSelected
                          ? 'font-semibold text-slate-900 dark:text-white'
                          : 'font-medium text-slate-800 dark:text-slate-200'
                      }`}
                      title={track.name}
                    >
                      {track.name}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
