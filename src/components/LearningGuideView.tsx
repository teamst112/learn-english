import { Check, RotateCcw } from 'lucide-react';
import {
  DAILY_SCHEDULE_RULES,
  EFFORTLESS_GUIDE_STEPS,
  EFFORTLESS_LESSON_COMPONENTS,
  MINI_STORY_THREE_THINGS,
  UI_TEXT,
} from '../utils/i18n';

interface LearningGuideViewProps {
  language: 'en' | 'vi';
  compact?: boolean;
  completedSteps?: number[];
  onToggleStep?: (stepNumber: number) => void;
  onResetSteps?: () => void;
}

export function LearningGuideView({
  language,
  compact = false,
  completedSteps = [],
  onToggleStep,
  onResetSteps,
}: LearningGuideViewProps) {
  const t = UI_TEXT[language];
  const interactive = Boolean(onToggleStep);

  if (compact) {
    return (
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {t.guideHeading}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {t.stepChecklistHint}
            </p>
          </div>

          {interactive && completedSteps.length > 0 && onResetSteps && (
            <button
              type="button"
              onClick={onResetSteps}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.resetSteps}</span>
            </button>
          )}
        </div>

        <ol className="divide-y divide-slate-200/70 dark:divide-slate-800 border border-slate-200/70 dark:border-slate-800 rounded-2xl bg-white/95 dark:bg-slate-900 overflow-hidden">
          {EFFORTLESS_GUIDE_STEPS.map((step) => {
            const isChecked = completedSteps.includes(step.number);
            const content = (
              <div className="flex items-start gap-3 w-full text-left">
                <div
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-mono font-semibold tabular-nums transition-colors ${
                    isChecked
                      ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {isChecked ? <Check className="h-3.5 w-3.5" /> : step.number}
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div
                    className={`text-sm font-medium leading-snug ${
                      isChecked
                        ? 'text-slate-500 dark:text-slate-400 line-through'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {step.number}. {step.title}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {step.description[language]}
                  </p>
                </div>
              </div>
            );

            return (
              <li key={step.number}>
                {interactive ? (
                  <button
                    type="button"
                    onClick={() => onToggleStep?.(step.number)}
                    className="w-full px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    {content}
                  </button>
                ) : (
                  <div className="px-3.5 py-2.5">{content}</div>
                )}
              </li>
            );
          })}
        </ol>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            {t.guideCompactMiniStoryHeading}
          </h3>
          <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
            {MINI_STORY_THREE_THINGS.map((rule) => (
              <li key={rule.number} className="leading-relaxed">
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 mr-1.5 tabular-nums">
                  {rule.number}.
                </span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {rule.trigger[language]}:
                </span>{' '}
                {rule.action[language]}
              </li>
            ))}
          </ol>
          <p className="pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {t.guideCompactGoalText}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <header className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
          {t.guideHeading}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">
          {t.guideIntro}
        </p>
      </header>

      {/* Core Golden Rule */}
      <section className="rounded-2xl border border-indigo-100/80 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.04] p-5 sm:p-6 space-y-1.5">
        <h2 className="font-display text-base sm:text-lg font-bold text-indigo-700 dark:text-indigo-400">
          {t.guideCoreRuleTitle}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {t.guideCoreRuleBody}
        </p>
      </section>

      {/* Section 1: Suggested Daily Lesson Order */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            01. {t.guideOrderTitle}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t.guideOrderSubtitle}
          </p>
        </div>

        <ol className="divide-y divide-slate-200/70 dark:divide-slate-800 border border-slate-200/70 dark:border-slate-800/90 rounded-2xl bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.03] overflow-hidden">
          {EFFORTLESS_GUIDE_STEPS.map((step) => (
            <li key={step.number} className="px-5 py-4">
              <div className="flex items-start gap-4">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-xs text-xs font-mono font-semibold tabular-nums">
                  {step.number}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-base font-medium leading-snug text-slate-900 dark:text-slate-100">
                    {step.title}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {step.description[language]}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Section 2: Mini-Story 3-Rule Drill */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
            02. {t.guideMiniStoryTitle}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t.guideMiniStorySubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {MINI_STORY_THREE_THINGS.map((rule) => (
            <div
              key={rule.number}
              className="rounded-2xl border border-slate-200/70 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.03] p-5 space-y-2"
            >
              <div className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                0{rule.number}
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                {rule.trigger[language]}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {rule.action[language]}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: What Is Inside Each Lesson Set */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
            03. {t.guideFilesTitle}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t.guideFilesSubtitle}
          </p>
        </div>

        <div className="divide-y divide-slate-200/70 dark:divide-slate-800 border border-slate-200/70 dark:border-slate-800/90 rounded-2xl bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.03] overflow-hidden">
          {EFFORTLESS_LESSON_COMPONENTS.map((item) => (
            <div key={item.id} className="px-5 py-4 space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
                  {item.name[language]}
                </h3>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                  <span>{item.format}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.importance[language]}</span>
                </div>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.summary[language]}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Recommended Learning Schedule */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
            04. {t.guideScheduleTitle}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t.guideScheduleSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {DAILY_SCHEDULE_RULES.map((item, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200/70 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-sm shadow-indigo-950/[0.03] p-5 space-y-1.5"
            >
              <div className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {item.metric[language]}
              </div>
              <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
                {item.label[language]}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.detail[language]}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
