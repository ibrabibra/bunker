'use client';

import type { TraitKey } from '@/types/game';
import { cn } from '@/lib/utils';

interface TraitArtworkProps {
  traitKey: TraitKey;
  size?: 'sm' | 'md';
  className?: string;
}

const ARTWORK_THEMES: Record<
  TraitKey,
  { bg: string; border: string; label: string }
> = {
  profession: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    label: 'Профессия',
  },
  health: {
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    label: 'Здоровье',
  },
  biology: {
    bg: 'bg-sky-50',
    border: 'border-sky-200',
    label: 'Биология',
  },
  hobby: {
    bg: 'bg-violet-50',
    border: 'border-violet-200',
    label: 'Хобби',
  },
  luggage: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    label: 'Багаж',
  },
  fact: {
    bg: 'bg-indigo-50',
    border: 'border-indigo-200',
    label: 'Доп. факт',
  },
};

export function TraitArtwork({
  traitKey,
  size = 'md',
  className,
}: TraitArtworkProps) {
  const theme = ARTWORK_THEMES[traitKey];
  const dims = size === 'sm' ? 'h-6 w-6 rounded-md p-1' : 'h-11 w-11 rounded-xl p-1.5';

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center border shadow-sm',
        theme.bg,
        theme.border,
        dims,
        className
      )}
      aria-label={theme.label}
    >
      {traitKey === 'profession' && (
        <svg viewBox="0 0 40 40" fill="none" className="h-full w-full">
          {/* Каска / портфель специалиста */}
          <rect x="6" y="14" width="28" height="19" rx="4" fill="#F59E0B" />
          <path
            d="M14 14V11C14 9.34315 15.3431 8 17 8H23C24.6569 8 26 9.34315 26 11V14"
            stroke="#92400E"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <rect x="6" y="21" width="28" height="3" fill="#D97706" />
          <rect x="17" y="19" width="6" height="7" rx="1.5" fill="#FEF3C7" />
        </svg>
      )}

      {traitKey === 'health' && (
        <svg viewBox="0 0 40 40" fill="none" className="h-full w-full">
          {/* Сердце и пульс */}
          <path
            d="M20 33.5C20 33.5 7 25.2 7 15.6C7 11.4 10.3 8 14.4 8C16.8 8 18.9 9.2 20 11C21.1 9.2 23.2 8 25.6 8C29.7 8 33 11.4 33 15.6C33 25.2 20 33.5 20 33.5Z"
            fill="#F43F5E"
          />
          <path
            d="M11 20H15.5L18 14.5L21.5 24.5L24 19H29"
            stroke="#FFF1F2"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {traitKey === 'biology' && (
        <svg viewBox="0 0 40 40" fill="none" className="h-full w-full">
          {/* Спираль ДНК */}
          <path
            d="M13 7C13 13.5 27 14.5 27 20C27 25.5 13 26.5 13 33"
            stroke="#0284C7"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M27 7C27 13.5 13 14.5 13 20C13 25.5 27 26.5 27 33"
            stroke="#38BDF8"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line x1="15" y1="11" x2="25" y2="11" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" />
          <line x1="16" y1="20" x2="24" y2="20" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" />
          <line x1="15" y1="29" x2="25" y2="29" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}

      {traitKey === 'hobby' && (
        <svg viewBox="0 0 40 40" fill="none" className="h-full w-full">
          {/* Палитра / звезда таланта */}
          <circle cx="20" cy="20" r="13" fill="#8B5CF6" />
          <path
            d="M20 11L22.6 16.6L28.7 17.4L24.2 21.6L25.4 27.6L20 24.7L14.6 27.6L15.8 21.6L11.3 17.4L17.4 16.6L20 11Z"
            fill="#FDE047"
          />
        </svg>
      )}

      {traitKey === 'luggage' && (
        <svg viewBox="0 0 40 40" fill="none" className="h-full w-full">
          {/* Туристический/выживальческий рюкзак */}
          <path
            d="M15 11C15 8.79086 16.7909 7 19 7H21C23.2091 7 25 8.79086 25 11V13H15V11Z"
            stroke="#065F46"
            strokeWidth="2.5"
          />
          <rect x="9" y="12" width="22" height="21" rx="6" fill="#10B981" />
          <rect x="13" y="21" width="14" height="8" rx="2.5" fill="#047857" />
          <line x1="12" y1="17" x2="28" y2="17" stroke="#A7F3D0" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}

      {traitKey === 'fact' && (
        <svg viewBox="0 0 40 40" fill="none" className="h-full w-full">
          {/* Секретное досье */}
          <rect x="9" y="6" width="22" height="28" rx="3.5" fill="#6366F1" />
          <circle cx="20" cy="15" r="4" fill="#E0E7FF" />
          <line x1="14" y1="23" x2="26" y2="23" stroke="#E0E7FF" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="14" y1="28" x2="22" y2="28" stroke="#C7D2FE" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
}
