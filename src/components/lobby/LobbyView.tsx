'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  Bot,
  Check,
  Copy,
  Crown,
  Link2,
  Play,
  QrCode,
  Users,
} from 'lucide-react';
import type { PublicPlayer, RoomRecord } from '@/types/game';
import { cn } from '@/lib/utils';

interface LobbyViewProps {
  room: RoomRecord;
  players: PublicPlayer[];
  currentPlayer: PublicPlayer | null;
  isActionLoading: boolean;
  onAddBots: () => void;
  onStartGame: () => void;
}

export function LobbyView({
  room,
  players,
  currentPlayer,
  isActionLoading,
  onAddBots,
  onStartGame,
}: LobbyViewProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [inviteUrl, setInviteUrl] = useState(`/room/${room.code}`);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setInviteUrl(`${window.location.origin}/room/${room.code}`);
    }
  }, [room.code]);

  const isHost = Boolean(currentPlayer?.isHost);
  const canStart = players.length >= 4;
  const isDev = process.env.NODE_ENV !== 'production';

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-4 sm:p-6">
      {/* Заголовок, QR-код, ссылка и код доступа */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-amber-600">
              Шлюз бункера • Без регистрации
            </span>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
              Сбор группы перед катастрофой
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Минимум <span className="font-semibold text-slate-800">4 игрока</span>{' '}
              для старта. Пригласите друзей по QR-коду, ссылке или коду комнаты.
            </p>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="Скопировать код комнаты"
                className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 transition-all hover:border-slate-300 hover:bg-white active:scale-[0.98]"
              >
                <div className="text-left">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Код комнаты
                  </p>
                  <p className="font-mono text-lg font-bold tracking-widest text-slate-900 tabular-nums">
                    {room.code}
                  </p>
                </div>
                {copiedCode ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4 text-slate-400 transition-colors group-hover:text-slate-700" />
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    <span>Ссылка скопирована</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-4 w-4 text-amber-400" />
                    <span>Скопировать ссылку</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* QR-код для быстрого входа с телефона */}
          <div className="flex shrink-0 flex-col items-center rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
            <QRCodeSVG
              value={inviteUrl}
              size={112}
              bgColor="#f8fafc"
              fgColor="#0f172a"
              level="M"
            />
            <span className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <QrCode className="h-3 w-3" />
              Сканируй с телефона
            </span>
          </div>
        </div>
      </div>

      {/* Список игроков */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Users className="h-4 w-4 text-slate-400" />
            <span className="tabular-nums">Участники ({players.length}/12)</span>
          </div>
          {!canStart && (
            <span className="font-mono text-xs font-medium text-amber-700 tabular-nums">
              Ещё {4 - players.length} до старта
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {players.map((p) => (
            <motion.div
              key={p.id}
              layout
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5"
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: p.avatarColor }}
                >
                  {p.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-slate-900">
                      {p.name}
                    </span>
                    {p.id === currentPlayer?.id && (
                      <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        Вы
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {p.isBot ? 'Автономный бот' : 'Игрок'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {p.isHost && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                    <Crown className="h-3 w-3" />
                    Хост
                  </span>
                )}
                {p.isBot && <Bot className="h-4 w-4 text-sky-600" />}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Кнопки управления хоста */}
        <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          {isHost ? (
            <>
              {isDev && (
                <button
                  type="button"
                  disabled={isActionLoading || players.length >= 12}
                  onClick={onAddBots}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50"
                >
                  <Bot className="h-4 w-4 text-sky-600" />
                  <span>Добавить ботов (dev)</span>
                </button>
              )}

              <button
                type="button"
                disabled={!canStart || isActionLoading}
                onClick={onStartGame}
                className={cn(
                  'flex flex-1 items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold transition-all active:scale-[0.98] sm:flex-initial',
                  canStart
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : 'cursor-not-allowed bg-slate-100 text-slate-400'
                )}
              >
                <Play className="h-4 w-4 text-amber-400" />
                <span>Начать игру</span>
              </button>
            </>
          ) : (
            <p className="text-sm text-slate-500">
              Ожидаем запуска игры от хоста…
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
