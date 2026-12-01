interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  showDotCom?: boolean;
  className?: string;
}

export function BrandCrest({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="scGoldGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D6B57C" />
          <stop offset="50%" stopColor="#9A7445" />
          <stop offset="100%" stopColor="#C8A26A" />
        </linearGradient>
        <linearGradient id="scObsidianGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#26221F" />
          <stop offset="100%" stopColor="#141210" />
        </linearGradient>
      </defs>

      {/* Architectural beveled atelier seal */}
      <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#scObsidianGrad)" />
      <rect
        x="5.5"
        y="5.5"
        width="53"
        height="53"
        rx="12"
        stroke="url(#scGoldGrad)"
        strokeWidth="1.4"
        strokeOpacity="0.85"
      />
      <rect
        x="8.5"
        y="8.5"
        width="47"
        height="47"
        rx="9.5"
        stroke="url(#scGoldGrad)"
        strokeWidth="0.6"
        strokeOpacity="0.35"
      />

      {/* Minimal couture diamond crest at top */}
      <path d="M32 10.5L34.4 13.5L32 16.5L29.6 13.5L32 10.5Z" fill="url(#scGoldGrad)" />

      {/* Intertwined SC Luxury Serif Monogram */}
      <path
        d="M31.5 23.5C31.5 21.1 28.9 19.6 25.5 19.6C21.8 19.6 19.3 21.4 19.3 24.2C19.3 27.2 22.1 28.4 25.8 29.5C29.7 30.7 32.3 32.1 32.3 35.6C32.3 39.1 29.2 41.4 24.9 41.4C21.2 41.4 18.6 39.8 18.2 37.3"
        stroke="#FAF7F2"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M46.4 25.4C44.9 22.8 42.1 21.3 38.8 21.3C33.7 21.3 30.1 25.2 30.1 30.9C30.1 36.7 33.7 40.7 39 40.7C42.3 40.7 45.1 39.1 46.5 36.4"
        stroke="url(#scGoldGrad)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Fine atelier base rule */}
      <line
        x1="21"
        y1="47.5"
        x2="43"
        y2="47.5"
        stroke="url(#scGoldGrad)"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
    </svg>
  );
}

export function BrandLogo({
  size = 'md',
  showTagline = false,
  showDotCom = true,
  className = '',
}: BrandLogoProps) {
  const crestClass =
    size === 'sm'
      ? 'w-8 h-8'
      : size === 'lg'
        ? 'w-11 h-11 sm:w-12 sm:h-12'
        : 'w-8 h-8 sm:w-9 sm:h-9';

  const titleClass =
    size === 'sm'
      ? 'text-[15px] sm:text-[17px]'
      : size === 'lg'
        ? 'text-[22px] sm:text-[26px]'
        : 'text-[16px] sm:text-[21px]';

  return (
    <span className={`inline-flex items-center gap-2 sm:gap-2.5 shrink-0 ${className}`}>
      <BrandCrest className={`${crestClass} shrink-0 drop-shadow-xs`} />
      <span className="flex flex-col text-left leading-none">
        <span
          className={`font-serif font-semibold tracking-tight text-[#1C1917] whitespace-nowrap ${titleClass}`}
        >
          Sundas Collection
          {showDotCom && <span className="text-[#9A7445] font-medium">.com</span>}
        </span>
        {showTagline && (
          <span className="text-[9px] sm:text-[10px] font-sans font-semibold tracking-[0.24em] text-[#9A7445] uppercase mt-1">
            LUXURY ATELIER
          </span>
        )}
      </span>
    </span>
  );
}
