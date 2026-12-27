import React from 'react';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-7 h-7' }) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" rx="14" className="fill-[#0D1117] dark:fill-[#1C2430]" />
      <circle
        cx="32"
        cy="32"
        r="21"
        stroke="#E4DED2"
        strokeWidth="1.75"
        strokeOpacity="0.9"
      />
      <circle
        cx="32"
        cy="32"
        r="16.5"
        stroke="#3B82F6"
        strokeWidth="1.25"
        strokeDasharray="3.5 2.5"
      />
      <path
        d="M32 13L35.4 28.6L51 32L35.4 35.4L32 51L28.6 35.4L13 32L28.6 28.6L32 13Z"
        fill="#F8F6F1"
      />
      <circle cx="32" cy="32" r="3.4" fill="#1D4ED8" />
      <circle cx="32" cy="32" r="1.2" fill="#F8F6F1" />
    </svg>
  );
};
