'use client';

import { motion } from 'framer-motion';
import { Eye, Lock } from 'lucide-react';
import type { TraitCard, TraitKey } from '@/types/game';
import { TraitArtwork } from '@/components/game/TraitArtwork';
import { cn } from '@/lib/utils';

const TRAIT_LABELS: Record<TraitKey, string> = {
  profession: 'Профессия',
  health: 'Здоровье',
  biology: 'Биология',
  hobby: 'Хобби',
  luggage: 'Багаж',
  fact: 'Доп. факт',
};

interface TraitCardViewProps {
  traitKey: TraitKey;
  card: TraitCard | null;
  canReveal: boolean;
  isFirstRoundLocked: boolean;
  isLoading: boolean;
  onReveal: (traitKey: TraitKey) => void;
}

export function TraitCardView({
  traitKey,
  card,
  canReveal,
  isFirstRoundLocked,
  isLoading,
  onReveal,
}: TraitCardViewProps) {
  const label = TRAIT_LABELS[traitKey];
  const isRevealed = Boolean(card?.isRevealed);

  return (
    <motion.div
      layout
      initial={false}
      animate={{
        scale: isRevealed ? [1, 1.025, 1] : 1,
      }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      className={cn(
        'flex flex-col justify-between rounded-xl border p-3 transition-colors',
        isRevealed
          ? 'border-amber-300/90 bg-amber-50/50'
          : 'border-slate-200/90 bg-white'
      )}
    >
      <div>
        <div className="flex items-start gap-2.5">
          <TraitArtwork traitKey={traitKey} size="md" />
          <div className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {label}
            </span>
            {isRevealed ? (
              <span className="mt-0.5 inline-block font-mono text-[10px] font-semibold text-amber-700">
                ОТКРЫТО
              </span>
            ) : (
              <span className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] font-medium text-slate-400">
                <Lock className="h-2.5 w-2.5" />
                СКРЫТО
              </span>
            )}
          </div>
        </div>

        <p className="mt-2.5 text-[13px] font-semibold leading-snug text-slate-900">
          {card?.value ?? '—'}
        </p>
      </div>

      {!isRevealed && card && (
        <button
          type="button"
          disabled={!canReveal || isFirstRoundLocked || isLoading}
          onClick={() => onReveal(traitKey)}
          className={cn(
            'mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all active:scale-[0.97]',
            canReveal && !isFirstRoundLocked
              ? 'bg-slate-900 text-white hover:bg-slate-800'
              : 'cursor-not-allowed bg-slate-100 text-slate-400'
          )}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>
            {isFirstRoundLocked
              ? 'В 1 раунде — Профессия'
              : 'Открыть для всех'}
          </span>
        </button>
      )}
    </motion.div>
  );
}
