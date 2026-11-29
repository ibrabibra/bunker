'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, X } from 'lucide-react';
import type { Catastrophe, PublicPlayer } from '@/types/game';
import { CatastropheArtwork } from '@/components/game/CatastropheArtwork';
import { getCatastropheTheme } from '@/lib/game/catastropheThemes';
import { cn } from '@/lib/utils';

interface GameIntroOverlayProps {
  catastrophe: Catastrophe;
  bunkerCapacity: number;
  players: PublicPlayer[];
  onComplete: () => void;
}

export function GameIntroOverlay({
  catastrophe,
  bunkerCapacity,
  players,
  onComplete,
}: GameIntroOverlayProps) {
  const [stage, setStage] = useState<'catastrophe' | 'bunker'>('catastrophe');
  const theme = getCatastropheTheme(catastrophe.id);

  useEffect(() => {
    const t1 = setTimeout(() => setStage('bunker'), 2400);
    const t2 = setTimeout(() => onComplete(), 5400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-md"
    >
      <button
        type="button"
        onClick={onComplete}
        className="absolute right-4 top-4 flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
      >
        <X className="h-3.5 w-3.5" />
        Пропустить
      </button>

      <AnimatePresence mode="wait">
        {stage === 'catastrophe' ? (
          <motion.div
            key="stage-catastrophe"
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              x: [0, -5, 5, -3, 3, 0],
            }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.55 }}
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <CatastropheArtwork
              catastropheId={catastrophe.id}
              className="h-48 w-full rounded-none border-0 sm:h-56"
            />
            <div className="p-6 text-center">
              <span
                className={cn(
                  'inline-block rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider',
                  theme.badgeClass
                )}
              >
                {theme.badgeLabel}
              </span>
              <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
                {catastrophe.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {catastrophe.description}
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="stage-bunker"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="flex w-full max-w-xl flex-col items-center rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl sm:p-8"
          >
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-amber-600">
              Сбор у шлюза бункера
            </span>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Выжившие подходят к убежищу
            </h2>

            {/* Круговая сцена: бункер в центре, игроки собираются вокруг */}
            <div className="relative my-6 flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
              {/* Кольца бункера */}
              <div className="absolute inset-4 rounded-full border border-dashed border-slate-300" />
              <div className="absolute inset-12 rounded-full border border-slate-200 bg-slate-50/70" />

              {/* Центральный шлюз бункера */}
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 350, damping: 22 }}
                className="relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 border-amber-500 bg-slate-900 text-white shadow-lg"
              >
                <Shield className="h-6 w-6 text-amber-400" />
                <span className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Бункер
                </span>
                <span className="font-mono text-[11px] font-semibold text-white tabular-nums">
                  Мест: {bunkerCapacity}
                </span>
              </motion.div>

              {/* Игроки, слетающиеся вокруг бункера */}
              {players.map((p, index) => {
                const angle = (index / players.length) * Math.PI * 2 - Math.PI / 2;
                const radius = 104;
                const targetX = Math.cos(angle) * radius;
                const targetY = Math.sin(angle) * radius;

                return (
                  <motion.div
                    key={p.id}
                    initial={{
                      x: targetX * 2.2,
                      y: targetY * 2.2,
                      opacity: 0,
                      scale: 0.5,
                    }}
                    animate={{
                      x: targetX,
                      y: targetY,
                      opacity: 1,
                      scale: 1,
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 260,
                      damping: 22,
                      delay: 0.12 + index * 0.09,
                    }}
                    className="absolute z-20 flex flex-col items-center"
                  >
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-md"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {p.name.slice(0, 2).toUpperCase()}
                    </div>
                    <span className="mt-1 max-w-[74px] truncate rounded bg-white/95 px-1.5 py-0.5 text-[10px] font-semibold text-slate-800 shadow-sm border border-slate-200/80">
                      {p.name}
                    </span>
                  </motion.div>
                );
              })}
            </div>

            <p className="text-xs text-slate-500">
              Всего претендентов: <strong className="text-slate-800">{players.length}</strong> • Попадут внутрь:{' '}
              <strong className="text-amber-700">{bunkerCapacity}</strong>
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
