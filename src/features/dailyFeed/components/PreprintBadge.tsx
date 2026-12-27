import React from 'react';
import { FlaskConical } from 'lucide-react';

interface PreprintBadgeProps {
  variant?: 'card' | 'article';
  className?: string;
}

const PREPRINT_TOOLTIP =
  'This article summarizes a scientific preprint—early research shared prior to formal peer review.';

export const PreprintBadge: React.FC<PreprintBadgeProps> = ({
  variant = 'card',
  className = '',
}) => {
  if (variant === 'article') {
    return (
      <div
        role="note"
        aria-label="Early Research Preprint Notice"
        className={`mt-4 flex items-start gap-2.5 rounded-lg border border-amber-700/25 dark:border-amber-400/25 bg-amber-50/70 dark:bg-amber-950/25 px-3.5 py-2.5 text-xs ${className}`}
      >
        <FlaskConical
          className="w-4 h-4 text-amber-800 dark:text-amber-300 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <span className="font-semibold text-amber-900 dark:text-amber-200">
            Early Research (Preprint)
          </span>
          <span className="text-amber-900/80 dark:text-amber-200/80">
            {' — '}
            Findings come from an open-access preprint that has not yet undergone formal peer review.
          </span>
        </div>
      </div>
    );
  }

  return (
    <span
      title={PREPRINT_TOOLTIP}
      className={`inline-flex items-center gap-1 rounded-md border border-amber-700/30 dark:border-amber-400/30 bg-amber-50/80 dark:bg-amber-950/35 px-2 py-0.5 text-[11px] font-medium text-amber-900 dark:text-amber-200 whitespace-nowrap ${className}`}
    >
      <FlaskConical className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>Early Research (Preprint)</span>
    </span>
  );
};
