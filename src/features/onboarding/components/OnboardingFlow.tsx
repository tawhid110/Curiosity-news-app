import React, { useState } from 'react';
import { ArrowRight, BookOpen, Check, Compass, HelpCircle } from 'lucide-react';
import { BrandMark } from '../../../shared/components/BrandMark';
import { CATEGORIES } from '../../../shared/data/categories';
import { CategoryId } from '../../../shared/types/domain';

interface OnboardingFlowProps {
  initialInterests: CategoryId[];
  initialStep?: 0 | 1 | 2;
  onComplete: (selectedInterests: CategoryId[]) => void;
  onSkip: () => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialInterests,
  initialStep = 0,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState<0 | 1 | 2>(initialStep);
  const [selected, setSelected] = useState<CategoryId[]>(initialInterests);

  const toggleInterest = (id: CategoryId) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Curiosity"
      className="fixed inset-0 z-50 bg-[#F8F6F1]/98 dark:bg-[#0D1117]/98 backdrop-blur-sm overflow-y-auto flex items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#E4DED2] dark:border-[#273140] bg-[#FFFFFF] dark:bg-[#151B24] p-6 sm:p-10 shadow-xl my-auto">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-[#E4DED2] dark:border-[#273140]">
          <div className="flex items-center gap-2.5">
            <BrandMark className="w-7 h-7" />
            <span className="font-editorial text-xl font-bold tracking-tight text-[#171614] dark:text-[#F3F4F6]">
              Curiosity
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs font-mono tabular-nums text-[#57534E] dark:text-[#9CA3AF]">
              Step {step + 1} of 3
            </span>
            <button
              type="button"
              onClick={onSkip}
              className="min-h-[40px] px-3 rounded-lg text-xs font-medium text-[#57534E] dark:text-[#9CA3AF] hover:text-[#171614] dark:hover:text-[#F3F4F6] cursor-pointer"
            >
              Skip
            </button>
          </div>
        </div>

        {/* Step 1: Welcome */}
        {step === 0 && (
          <div className="py-8 space-y-5">
            <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
              Daily Science & Knowledge Magazine
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold leading-tight text-[#171614] dark:text-[#F3F4F6] headline-balance">
              Make scientific curiosity a rewarding three-minute daily habit.
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-[#57534E] dark:text-[#9CA3AF]">
              Explore 72 original, source-cited discoveries across the human body, cosmos, wildlife,
              physics, technology, psychology, and history—completely offline with no account or
              subscription required.
            </p>

            <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onSkip}
                className="min-h-[44px] px-4 py-2 text-sm font-medium text-[#57534E] dark:text-[#9CA3AF] hover:text-[#171614] dark:hover:text-[#F3F4F6] cursor-pointer"
              >
                Start reading right away
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <span>How it works</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: How Curiosity Works */}
        {step === 1 && (
          <div className="py-8 space-y-6">
            <div>
              <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                Designed for Lasting Understanding
              </p>
              <h2 className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
                Three calm ways to learn every day
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117]">
                <Compass className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                <h3 className="mt-3 font-editorial text-base font-semibold text-[#171614] dark:text-[#F3F4F6]">
                  Daily Discoveries
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#57534E] dark:text-[#9CA3AF]">
                  Bite-sized, thoroughly cited essays with custom scientific diagrams and adjustable text size.
                </p>
              </div>
              <div className="p-4 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117]">
                <HelpCircle className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                <h3 className="mt-3 font-editorial text-base font-semibold text-[#171614] dark:text-[#F3F4F6]">
                  Active Recall Quizzes
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#57534E] dark:text-[#9CA3AF]">
                  360 questions with immediate explanations and a Review Missed mode that strengthens weak spots.
                </p>
              </div>
              <div className="p-4 rounded-xl border border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117]">
                <BookOpen className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                <h3 className="mt-3 font-editorial text-base font-semibold text-[#171614] dark:text-[#F3F4F6]">
                  Private On-Device Library
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#57534E] dark:text-[#9CA3AF]">
                  Save favorites into collections, track weekly streaks, and import custom JSON packs locally.
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(0)}
                className="min-h-[44px] px-4 py-2 text-sm font-medium text-[#57534E] dark:text-[#9CA3AF] cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Choose Interests</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Pick Science Interests */}
        {step === 2 && (
          <div className="py-7 space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                Private On-Device Personalization
              </p>
              <h2 className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F3F4F6]">
                What sparks your curiosity most?
              </h2>
              <p className="mt-1 text-xs text-[#57534E] dark:text-[#9CA3AF]">
                Pick a few disciplines to tailor your Home feed—you can change or reset these anytime in Settings.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CATEGORIES.map((cat) => {
                const isPicked = selected.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={isPicked}
                    onClick={() => toggleInterest(cat.id)}
                    className={`min-h-[54px] px-4 py-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                      isPicked
                        ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#1D4ED8]/10 dark:bg-[#3B82F6]/15'
                        : 'border-[#E4DED2] dark:border-[#273140] bg-[#F8F6F1] dark:bg-[#0D1117] hover:border-[#1D4ED8]'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#171614] dark:text-[#F3F4F6]">
                        {cat.name}
                      </p>
                      <p className="text-[11px] text-[#57534E] dark:text-[#9CA3AF]">
                        {cat.editorialLead}
                      </p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                        isPicked
                          ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                          : 'border-[#57534E]/40 dark:border-[#9CA3AF]/40'
                      }`}
                    >
                      {isPicked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[44px] px-4 py-2 text-sm font-medium text-[#57534E] dark:text-[#9CA3AF] cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => onComplete(selected)}
                className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <span>
                  {selected.length > 0
                    ? `Start Exploring (${selected.length} selected)`
                    : 'Explore All Fields'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
