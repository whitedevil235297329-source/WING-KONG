import React from 'react';

export function WingKongLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <span className="font-display font-extrabold tracking-tight text-neutral-950 text-lg sm:text-xl leading-none">
        W
        <span className="relative inline-block">
          I
          <span
            aria-hidden="true"
            className="absolute -top-[3px] left-[-1px] right-[-1px] h-[2.5px] bg-orange-600 rounded-full"
          />
        </span>
        NG KONG
      </span>
      {!compact && (
        <span
          aria-hidden="true"
          className="inline-flex flex-col items-center justify-center w-6 h-6 rounded-[4px] bg-orange-600 text-white font-display font-extrabold text-[9px] leading-[1.05] tracking-tighter shadow-xs"
        >
          <span>W</span>
          <span className="border-t border-white/60 w-3 text-center pt-[1px]">K</span>
        </span>
      )}
    </span>
  );
}

export function VegMark({ isVeg }: { isVeg: boolean }) {
  return (
    <span
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      aria-label={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      className={`inline-flex items-center justify-center w-4 h-4 rounded-[3px] border shrink-0 ${
        isVeg ? 'border-emerald-700' : 'border-red-700'
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full ${isVeg ? 'bg-emerald-700' : 'bg-red-700'}`}
      />
    </span>
  );
}

export function CategoryIllustration({
  category,
  className = 'w-20 h-20',
}: {
  category: string;
  className?: string;
}) {
  switch (category) {
    case 'Wings':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 54C16 70 30 80 48 80C66 80 80 70 80 54H16Z"
            fill="#FFF7ED"
            stroke="#171717"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M22 62H74M26 70H70" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M28 52C24 41 31 32 40 35C44 26 56 26 60 35C69 32 74 42 69 52"
            fill="#EA580C"
            stroke="#171717"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M36 44C40 40 44 42 46 46M54 41C58 38 62 41 63 45" stroke="#FFF7ED" strokeWidth="2" strokeLinecap="round" />
          <path d="M48 16V21M33 20L36 24M63 20L60 24" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'Sandos':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <ellipse cx="48" cy="52" rx="30" ry="20" fill="#FFF7ED" stroke="#171717" strokeWidth="2.4" />
          <ellipse cx="48" cy="48" rx="22" ry="13" fill="#EA580C" fillOpacity="0.18" stroke="#171717" strokeWidth="2" />
          <path d="M22 52C31 58 65 58 74 52" stroke="#EA580C" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="40" cy="46" r="2" fill="#171717" />
          <circle cx="52" cy="44" r="2" fill="#171717" />
          <circle cx="56" cy="50" r="2" fill="#171717" />
        </svg>
      );
    case 'Fries':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <path d="M30 44L34 20H41L39 44M43 44L45 16H52L51 44M55 44L59 22H66L61 44" fill="#FDBA74" stroke="#171717" strokeWidth="2.2" strokeLinejoin="round" />
          <path
            d="M27 42H69L63 78H33L27 42Z"
            fill="#EA580C"
            stroke="#171717"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <rect x="40" y="54" width="16" height="10" rx="2" fill="#FFFFFF" stroke="#171717" strokeWidth="1.8" />
        </svg>
      );
    case 'Wraps & Rolls':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <g transform="rotate(-18 48 48)">
            <rect x="20" y="34" width="56" height="28" rx="14" fill="#FFF7ED" stroke="#171717" strokeWidth="2.4" />
            <path d="M34 34L44 62M49 34L59 62" stroke="#171717" strokeWidth="2" />
            <circle cx="29" cy="48" r="6" fill="#EA580C" stroke="#171717" strokeWidth="2" />
          </g>
        </svg>
      );
    case 'WK Creations':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <path d="M55 16L49 32" stroke="#171717" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M32 32H64L59 78H37L32 32Z" fill="#FFF7ED" stroke="#171717" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M35 46H61L58 75H38L35 46Z" fill="#EA580C" fillOpacity="0.85" />
          <circle cx="63" cy="31" r="8" fill="#FDBA74" stroke="#171717" strokeWidth="2" />
          <circle cx="44" cy="58" r="2.2" fill="#FFFFFF" />
          <circle cx="52" cy="64" r="1.8" fill="#FFFFFF" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <rect x="36" y="24" width="24" height="54" rx="6" fill="#F5F5F4" stroke="#171717" strokeWidth="2.4" />
          <rect x="41" y="16" width="14" height="8" rx="2" fill="#EA580C" stroke="#171717" strokeWidth="2" />
          <path d="M36 44H60V56H36V44Z" fill="#FFFFFF" stroke="#171717" strokeWidth="2" />
        </svg>
      );
  }
}
