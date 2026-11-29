'use client';

import { motion } from 'framer-motion';
import {
  Bot,
  Check,
  Crown,
  Lock,
  Mic,
  MicOff,
  Skull,
  Vote,
} from 'lucide-react';
import type { GameStatus, PublicPlayer, TraitKey } from '@/types/game';
import { TraitArtwork } from '@/components/game/TraitArtwork';
import { cn } from '@/lib/utils';

const TRAIT_ORDER: { key: TraitKey; label: string }[] = [
  { key: 'profession', label: 'Профессия' },
  { key: 'health', label: 'Здоровье' },
  { key: 'biology', label: 'Биология' },
  { key: 'hobby', label: 'Хобби' },
  { key: 'luggage', label: 'Багаж' },
  { key: 'fact', label: 'Доп. факт' },
];

interface PlayerGridCardProps {
  player: PublicPlayer;
  isMe: boolean;
  isCurrentTurn: boolean;
  isSpeaking: boolean;
  gameStatus: GameStatus;
  canVoteForThisPlayer: boolean;
  myVotedTargetId: string | null;
  votedTargetName?: string | null;
  isVotingLoading: boolean;
  onVote: (targetPlayerId: string) => void;
}

export function PlayerGridCard({
  player,
  isMe,
  isCurrentTurn,
  isSpeaking,
  gameStatus,
  canVoteForThisPlayer,
  myVotedTargetId,
  votedTargetName,
  isVotingLoading,
  onVote,
}: PlayerGridCardProps) {
  const isVotedByMe = myVotedTargetId === player.id;
  const initials = player.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
      className={cn(
        'relative flex flex-col justify-between rounded-2xl border bg-white p-4 transition-all',
        !player.isAlive
          ? 'border-slate-200 bg-slate-100/70 opacity-65'
          : isSpeaking
            ? 'border-emerald-500 ring-2 ring-emerald-400/60 animate-voice-pulse'
            : isCurrentTurn
              ? 'border-amber-500 ring-2 ring-amber-400/30'
              : 'border-slate-200/90 shadow-[0_1px_4px_rgba(15,23,42,0.03)]'
      )}
    >
      {/* Шапка карточки игрока */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={cn(
              'relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white',
              !player.isAlive && 'grayscale'
            )}
            style={{ backgroundColor: player.avatarColor }}
          >
            {initials || 'И'}
            {isSpeaking && player.isAlive && (
              <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white">
                <Mic className="h-2.5 w-2.5" />
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-sm font-bold text-slate-900">
                {player.name}
              </h3>
              {isMe && (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                  Вы
                </span>
              )}
              {player.isHost && (
                <Crown
                  className="h-3.5 w-3.5 shrink-0 text-amber-500"
                  aria-label="Хост"
                />
              )}
              {player.isBot && (
                <Bot
                  className="h-3.5 w-3.5 shrink-0 text-sky-600"
                  aria-label="Бот"
                />
              )}
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              {player.isAlive ? (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  В игре
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-red-600">
                  <Skull className="h-3 w-3" />
                  Изгнан
                </span>
              )}

              {isCurrentTurn && gameStatus === 'reveal' && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                  Ходит
                </span>
              )}

              {gameStatus === 'voting' && player.isAlive && player.hasVoted && (
                <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 border border-rose-200">
                  <Check className="h-2.5 w-2.5" />
                  {votedTargetName ? `→ ${votedTargetName}` : 'Голос отдан'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Индикатор микрофона */}
        <div
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
            !player.isAlive
              ? 'border-slate-200 bg-slate-50 text-slate-400'
              : isSpeaking
                ? 'border-emerald-300 bg-emerald-50 text-emerald-600'
                : 'border-slate-200 bg-slate-50 text-slate-500'
          )}
          title={
            !player.isAlive
              ? 'Наблюдатель (без голоса)'
              : isSpeaking
                ? 'Говорит'
                : 'Микрофон подключён'
          }
        >
          {player.isAlive ? (
            <Mic className="h-3.5 w-3.5" />
          ) : (
            <MicOff className="h-3.5 w-3.5" />
          )}
        </div>
      </div>

      {/* Характеристики игрока в аккуратной таблице */}
      <div className="mt-2 divide-y divide-slate-100">
        {TRAIT_ORDER.map(({ key, label }) => {
          const card = player.cards[key];
          const isVisible = Boolean(
            card && (card.isRevealed || gameStatus === 'finished')
          );

          return (
            <div
              key={key}
              className="flex items-center justify-between gap-2 py-1.5 text-xs"
            >
              <div className="flex shrink-0 items-center gap-2">
                <TraitArtwork traitKey={key} size="sm" />
                <span className="text-[11px] font-medium text-slate-500">
                  {label}
                </span>
              </div>

              {isVisible && card ? (
                <span className="text-right font-semibold text-slate-800">
                  {card.value}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                  <Lock className="h-2.5 w-2.5" />
                  Скрыто
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Кнопка голосования в фазе voting */}
      {gameStatus === 'voting' && player.isAlive && !isMe && (
        <button
          type="button"
          disabled={!canVoteForThisPlayer || isVotingLoading}
          onClick={() => onVote(player.id)}
          className={cn(
            'mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all active:scale-[0.98]',
            isVotedByMe
              ? 'bg-red-600 text-white'
              : canVoteForThisPlayer
                ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-600 hover:text-white'
                : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400'
          )}
        >
          <Vote className="h-3.5 w-3.5" />
          <span>
            {isVotedByMe ? 'Ваш голос отдан' : 'Изгнать из бункера'}
          </span>
        </button>
      )}
    </motion.div>
  );
}
