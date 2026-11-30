'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  SkipForward,
  Trophy,
  Vote,
  XCircle,
} from 'lucide-react';
import { getCatastropheTheme } from '@/lib/game/catastropheThemes';
import { createBrowserClient } from '@/lib/supabase/client';
import {
  getSavedPlayerName,
  getSavedSession,
  savePlayerName,
  saveSession,
} from '@/lib/storage/session';
import type {
  GameStatus,
  SanitizedRoomState,
  TraitKey,
} from '@/types/game';
import { LobbyView } from '@/components/lobby/LobbyView';
import { PlayerGridCard } from '@/components/game/PlayerGridCard';
import { TraitCardView } from '@/components/game/TraitCardView';
import { VoiceController } from '@/components/voice/VoiceController';
import { CatastropheArtwork } from '@/components/game/CatastropheArtwork';
import { GameIntroOverlay } from '@/components/game/GameIntroOverlay';
import { cn } from '@/lib/utils';

const PHASE_LABELS: Record<GameStatus, string> = {
  lobby: 'Лобби',
  reveal: 'Вскрытие карт',
  discussion: 'Дебаты',
  voting: 'Голосование',
  finished: 'Финал',
};

const TRAIT_KEYS: TraitKey[] = [
  'profession',
  'health',
  'biology',
  'hobby',
  'luggage',
  'fact',
];

interface GameRoomClientProps {
  code: string;
}

export function GameRoomClient({ code }: GameRoomClientProps) {
  const normalizedCode = code.trim().toUpperCase();

  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [state, setState] = useState<SanitizedRoomState | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [joinName, setJoinName] = useState('');
  const [joining, setJoining] = useState(false);

  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [speakingNames, setSpeakingNames] = useState<Set<string>>(new Set());
  const [showLog, setShowLog] = useState(false);
  const [introDismissed, setIntroDismissed] = useState(false);

  const handleDismissIntro = useCallback(() => {
    setIntroDismissed(true);
    if (state?.room.id && typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(`bunker_intro_${state.room.id}`, '1');
      } catch {
        // Ignore storage errors
      }
    }
  }, [state?.room.id]);

  useEffect(() => {
    if (!state?.room.id || typeof window === 'undefined') return;
    try {
      if (window.sessionStorage.getItem(`bunker_intro_${state.room.id}`) === '1') {
        setIntroDismissed(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, [state?.room.id]);

  useEffect(() => {
    const saved = getSavedSession(normalizedCode);
    if (saved) {
      setSessionToken(saved.sessionToken);
    }
    setJoinName(getSavedPlayerName());
  }, [normalizedCode]);

  const fetchRoomState = useCallback(
    async (tokenOverride?: string | null) => {
      const token = tokenOverride ?? sessionToken;
      try {
        const res = await fetch(`/api/rooms/${normalizedCode}`, {
          headers: token ? { 'x-session-token': token } : {},
          cache: 'no-store',
        });
        const data = (await res.json()) as SanitizedRoomState & {
          error?: string;
        };

        if (!res.ok) {
          setError(data.error ?? 'Комната не найдена.');
          setLoading(false);
          return;
        }

        setState(data);
        setError(null);
      } catch {
        setError('Ошибка соединения с сервером.');
      } finally {
        setLoading(false);
      }
    },
    [normalizedCode, sessionToken]
  );

  useEffect(() => {
    void fetchRoomState();
  }, [fetchRoomState]);

  const roomId = state?.room.id;
  useEffect(() => {
    if (!roomId) return;

    let supabase;
    try {
      supabase = createBrowserClient();
    } catch {
      return;
    }

    const channel = supabase
      .channel(`room-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`,
        },
        () => {
          void fetchRoomState();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [roomId, fetchRoomState]);

  // Резервный polling каждые 5 сек на случай засыпания WebSocket на мобильных
  useEffect(() => {
    if (!roomId || state?.room.status === 'finished') return;
    const interval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void fetchRoomState();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [roomId, state?.room.status, fetchRoomState]);

  useEffect(() => {
    const endsAt = state?.room.phase_ends_at;
    if (!endsAt) {
      setSecondsLeft(null);
      return;
    }

    let lastExpiryFetchAt = 0;

    const updateTimer = () => {
      const diffSec = Math.max(
        0,
        Math.ceil((new Date(endsAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diffSec);

      if (diffSec === 0 && Date.now() - lastExpiryFetchAt >= 2000) {
        lastExpiryFetchAt = Date.now();
        void fetchRoomState();
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [state?.room.phase_ends_at, fetchRoomState]);

  const currentPlayer = useMemo(() => {
    if (!state || !state.currentPlayerId) return null;
    return state.players.find((p) => p.id === state.currentPlayerId) ?? null;
  }, [state]);

  const currentTurnPlayer = useMemo(() => {
    if (!state?.room.current_turn_player_id) return null;
    return (
      state.players.find((p) => p.id === state.room.current_turn_player_id) ??
      null
    );
  }, [state]);

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = joinName.trim();
    if (!trimmed) return;

    setJoining(true);
    setError(null);
    try {
      const res = await fetch(`/api/rooms/${normalizedCode}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName: trimmed }),
      });
      const data = (await res.json()) as {
        playerId?: string;
        sessionToken?: string;
        error?: string;
      };

      if (!res.ok || !data.playerId || !data.sessionToken) {
        setError(data.error ?? 'Не удалось войти в комнату.');
        return;
      }

      savePlayerName(trimmed);
      saveSession(normalizedCode, {
        playerId: data.playerId,
        sessionToken: data.sessionToken,
        playerName: trimmed,
      });
      setSessionToken(data.sessionToken);
      await fetchRoomState(data.sessionToken);
    } catch {
      setError('Ошибка сети при входе в комнату.');
    } finally {
      setJoining(false);
    }
  };

  const runAction = async (url: string, body: Record<string, unknown> = {}) => {
    if (!sessionToken || actionLoading) return;
    setActionLoading(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-token': sessionToken,
        },
        body: JSON.stringify({ ...body, sessionToken }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Не удалось выполнить действие.');
      }
      await fetchRoomState();
    } catch {
      setError('Ошибка соединения с сервером.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <main className="bg-grid-subtle flex min-h-screen items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
          <p className="font-mono text-xs uppercase tracking-wider">
            Подключение к шлюзу {normalizedCode}...
          </p>
        </div>
      </main>
    );
  }

  if (!state) {
    return (
      <main className="bg-grid-subtle flex min-h-screen flex-col items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <AlertTriangle className="mx-auto h-9 w-9 text-red-500" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">
            Ошибка доступа к бункеру
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {error ?? 'Комната не найдена.'}
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
            На главную
          </Link>
        </div>
      </main>
    );
  }

  if (!currentPlayer) {
    return (
      <main className="bg-grid-subtle flex min-h-screen flex-col items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-amber-600">
            Комната {state.room.code} • Без регистрации
          </span>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Вход по приглашению
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Выберите никнейм — он сохранится прямо на этом устройстве.
          </p>

          <form onSubmit={handleJoinRoom} className="mt-5 space-y-4">
            <input
              type="text"
              value={joinName}
              onChange={(e) => setJoinName(e.target.value)}
              placeholder="Ваш никнейм"
              maxLength={32}
              required
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-600 focus:bg-white focus:outline-none"
            />
            {error && (
              <p className="text-xs font-medium text-red-600">{error}</p>
            )}
            <button
              type="submit"
              disabled={joining || !joinName.trim()}
              className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98] disabled:opacity-50"
            >
              {joining
                ? 'Подключение…'
                : joinName.trim()
                  ? `Войти как «${joinName.trim()}»`
                  : 'Войти в бункер'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const { room, players } = state;

  if (room.status === 'lobby') {
    return (
      <main className="bg-grid-subtle min-h-screen pb-12">
        <header className="border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <Link
              href="/"
              className="flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Выйти
            </Link>
            {sessionToken && (
              <VoiceController
                roomCode={room.code}
                username={currentPlayer.name}
                sessionToken={sessionToken}
                isAlive={currentPlayer.isAlive}
                gameStatus={room.status}
                onSpeakingChange={setSpeakingNames}
              />
            )}
          </div>
        </header>

        {error && (
          <div className="mx-auto mt-4 max-w-3xl px-4">
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
              {error}
            </div>
          </div>
        )}

        <LobbyView
          room={room}
          players={players}
          currentPlayer={currentPlayer}
          isActionLoading={actionLoading}
          onAddBots={() => runAction(`/api/rooms/${room.code}/bots`)}
          onStartGame={() => runAction(`/api/rooms/${room.code}/start`)}
        />
      </main>
    );
  }

  const isMyTurnToReveal =
    room.status === 'reveal' &&
    room.current_turn_player_id === currentPlayer.id &&
    currentPlayer.isAlive &&
    !currentPlayer.hasRevealedThisRound;

  const canIVote =
    room.status === 'voting' &&
    currentPlayer.isAlive &&
    !currentPlayer.hasVoted;

  const activeThreats = room.catastrophe?.threats ?? [];
  const latestThreat =
    activeThreats.length > 0 ? activeThreats[activeThreats.length - 1] : null;
  const catastropheTheme = getCatastropheTheme(room.catastrophe?.id);
  const lastVoteEntry = [...(room.game_log ?? [])]
    .reverse()
    .find((entry) => entry.votes && entry.votes.length > 0);
  const playerNameById = new Map(players.map((p) => [p.id, p.name]));
  const showIntroOverlay =
    !introDismissed && room.round === 1 && Boolean(room.catastrophe);

  return (
    <div
      className={cn(
        'flex min-h-screen flex-col transition-colors duration-500',
        catastropheTheme.pageBgClass
      )}
    >
      {/* Стартовая анимация катастрофы и сбора игроков вокруг бункера */}
      <AnimatePresence>
        {showIntroOverlay && room.catastrophe && (
          <GameIntroOverlay
            catastrophe={room.catastrophe}
            bunkerCapacity={room.bunker_capacity}
            players={players}
            onComplete={handleDismissIntro}
          />
        )}
      </AnimatePresence>

      {/* =====================================================================
          ЗОНА 1: Верхняя панель (Фото катастрофы, свой дизайн, раунд, фаза, таймер)
      ===================================================================== */}
      <header
        className={cn(
          'sticky top-0 z-20 border-b px-4 py-3 backdrop-blur transition-colors duration-500',
          catastropheTheme.headerBgClass,
          catastropheTheme.accentBorderClass
        )}
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <CatastropheArtwork
              catastropheId={room.catastrophe?.id}
              className="hidden h-[76px] w-28 shrink-0 sm:block"
            />
            <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-slate-900">
                #{room.code}
              </span>
              <span
                className={cn(
                  'rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider',
                  catastropheTheme.badgeClass
                )}
              >
                {catastropheTheme.badgeLabel}
              </span>
              <span className="text-sm font-bold tracking-tight text-slate-900">
                {room.catastrophe?.title ?? 'Катастрофа'}
              </span>
              <span className="rounded-md border border-slate-200 bg-white/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 tabular-nums">
                Мест: {room.bunker_capacity}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-xs text-slate-600">
              {room.catastrophe?.description}
            </p>
            {room.catastrophe?.bunkerFeatures && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {room.catastrophe.bunkerFeatures.map((feat, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                  >
                    <ShieldCheck className="h-3 w-3 text-amber-600" />
                    {feat}
                  </span>
                ))}
              </div>
            )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
              <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                Р{room.round}
              </span>
              <span className="text-slate-300">/</span>
              <span className="text-xs font-semibold text-slate-900">
                {PHASE_LABELS[room.status]}
              </span>
            </div>

            {secondsLeft !== null && (
              <div
                className={cn(
                  'flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold tabular-nums',
                  secondsLeft <= 10
                    ? 'border-red-200 bg-red-50 text-red-600'
                    : 'border-slate-200 bg-slate-50 text-slate-900'
                )}
              >
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                <span>{secondsLeft}с</span>
              </div>
            )}

            {currentPlayer.isHost && room.status === 'discussion' && (
              <button
                type="button"
                disabled={actionLoading}
                onClick={() =>
                  runAction(`/api/rooms/${room.code}/phase`, {
                    action: 'start_voting',
                  })
                }
                className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98]"
              >
                <SkipForward className="h-3.5 w-3.5 text-amber-400" />
                К голосованию
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowLog((prev) => !prev)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <ScrollText className="h-3.5 w-3.5 text-slate-500" />
              Лог
            </button>
          </div>
        </div>
      </header>

      {/* =====================================================================
          ЗОНА 2: Центральная сетка игроков + Угрозы + Баннеры фаз / Финал
      ===================================================================== */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 p-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {/* Угрозы бункера (появляются каждые 2 раунда с анимацией) */}
        <AnimatePresence>
          {activeThreats.length > 0 && (
            <motion.div
              key={`threats-box-${activeThreats.length}`}
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              className="rounded-xl border border-rose-200 bg-rose-50/85 px-4 py-3 shadow-sm"
            >
              <div className="flex items-start gap-2.5">
                <motion.div
                  animate={
                    latestThreat && latestThreat.round === room.round
                      ? { rotate: [0, -10, 10, -6, 6, 0], scale: [1, 1.15, 1] }
                      : {}
                  }
                  transition={{ duration: 0.6 }}
                >
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                </motion.div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-700 tabular-nums">
                      Угрозы бункера ({activeThreats.length})
                    </span>
                    {latestThreat && latestThreat.round === room.round && (
                      <motion.span
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="rounded bg-rose-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                      >
                        НОВАЯ • Р{room.round}
                      </motion.span>
                    )}
                  </div>
                  <div className="mt-1.5 space-y-1.5">
                    {activeThreats.map((threat) => {
                      const isNew = threat.round === room.round;
                      return (
                        <motion.div
                          key={threat.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{
                            type: 'spring',
                            stiffness: 380,
                            damping: 26,
                          }}
                          className={cn(
                            'rounded-lg px-2.5 py-1.5 text-xs',
                            isNew
                              ? 'border border-rose-300 bg-white/80 text-rose-950'
                              : 'text-rose-900'
                          )}
                        >
                          <span className="font-mono font-semibold text-rose-700">
                            [Р{threat.round}]
                          </span>{' '}
                          <span className="font-semibold">{threat.title}:</span>{' '}
                          <span className="text-rose-800">
                            {threat.description}
                          </span>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Кто за кого голосовал (результаты последнего голосования) */}
        {lastVoteEntry && lastVoteEntry.votes && (
          <motion.div
            key={lastVoteEntry.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-slate-200/90 bg-white/90 px-4 py-3 shadow-[0_1px_4px_rgba(15,23,42,0.03)]"
          >
            <div className="mb-2 flex items-center gap-2">
              <Vote className="h-3.5 w-3.5 text-slate-500" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-600 tabular-nums">
                Итоги голосования (Раунд {lastVoteEntry.round})
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {lastVoteEntry.votes.map((v, idx) => (
                <div
                  key={`${v.voterName}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                >
                  <span className="font-semibold text-slate-800">
                    {v.voterName}
                  </span>
                  <ArrowRight className="h-3 w-3 text-slate-400" />
                  <span className="font-semibold text-red-700">
                    {v.targetName}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Подсказка текущей фазы */}
        {room.status === 'reveal' && (
          <div
            className={cn(
              'rounded-xl border px-4 py-2.5 text-sm',
              isMyTurnToReveal
                ? 'border-amber-300 bg-amber-50/80 text-amber-950'
                : 'border-slate-200 bg-white text-slate-600'
            )}
          >
            {isMyTurnToReveal ? (
              <span className="font-semibold">
                Ваш ход —{' '}
                {room.round === 1
                  ? 'в 1-м раунде откройте карту «Профессия» на нижней панели.'
                  : 'выберите любую закрытую характеристику на нижней панели.'}
              </span>
            ) : (
              <span>
                Ожидаем, пока{' '}
                <strong className="font-semibold text-slate-900">
                  {currentTurnPlayer?.name ?? 'игрок'}
                </strong>{' '}
                откроет характеристику...
              </span>
            )}
          </div>
        )}

        {room.status === 'voting' && (
          <div className="rounded-xl border border-red-200 bg-red-50/85 px-4 py-3 text-sm text-red-900">
            <p className="font-semibold">
              {currentPlayer.isAlive
                ? currentPlayer.hasVoted
                  ? 'Ваш голос учтён. Ожидаем остальных выживших…'
                  : 'Голосование — выберите игрока на сетке ниже, который покинет бункер.'
                : 'Вы находитесь в режиме наблюдателя и не участвуете в голосовании.'}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {players
                .filter((p) => p.isAlive)
                .map((p) => {
                  const targetName = p.votedForPlayerId
                    ? playerNameById.get(p.votedForPlayerId)
                    : null;
                  return (
                    <div
                      key={p.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200/80 bg-white/90 px-2.5 py-1 text-xs"
                    >
                      <span className="font-semibold text-slate-800">
                        {p.name}
                      </span>
                      <ArrowRight className="h-3 w-3 text-slate-400" />
                      {targetName ? (
                        <span className="font-semibold text-red-700">
                          {targetName}
                        </span>
                      ) : (
                        <span className="italic text-slate-400">думает…</span>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* Финальный вердикт */}
        {room.status === 'finished' && room.final_summary && (
          <div
            className={cn(
              'rounded-2xl border p-6',
              room.final_summary.survived
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-red-200 bg-red-50/70'
            )}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                {room.final_summary.survived ? (
                  <CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="h-7 w-7 shrink-0 text-red-600" />
                )}
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {room.final_summary.headline}
                  </h2>
                  <ul className="mt-2 space-y-1 text-sm text-slate-700">
                    {room.final_summary.details.map((line, i) => (
                      <li key={i}>• {line}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3">
                <Trophy className="h-5 w-5 text-amber-500" />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Шанс выживания
                  </p>
                  <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                    {room.final_summary.score}%
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Опциональный журнал событий */}
        {showLog && (
          <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Журнал событий бункера
            </h3>
            <div className="space-y-1.5 text-xs text-slate-700">
              {[...(room.game_log ?? [])].reverse().map((entry) => (
                <div
                  key={entry.id}
                  className={cn(
                    'flex gap-2',
                    entry.type === 'threat' && 'font-semibold text-rose-700'
                  )}
                >
                  <span className="shrink-0 font-mono text-slate-400 tabular-nums">
                    [Р{entry.round}]
                  </span>
                  <span>{entry.message}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Сетка игроков */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {players.map((p) => (
            <PlayerGridCard
              key={p.id}
              player={p}
              isMe={p.id === currentPlayer.id}
              isCurrentTurn={room.current_turn_player_id === p.id}
              isSpeaking={speakingNames.has(p.name)}
              gameStatus={room.status}
              canVoteForThisPlayer={canIVote}
              myVotedTargetId={currentPlayer.votedForPlayerId}
              votedTargetName={
                p.votedForPlayerId
                  ? playerNameById.get(p.votedForPlayerId) ?? null
                  : null
              }
              isVotingLoading={actionLoading}
              onVote={(targetId) =>
                runAction(`/api/rooms/${room.code}/vote`, {
                  targetPlayerId: targetId,
                })
              }
            />
          ))}
        </div>
      </main>

      {/* =====================================================================
          ЗОНА 3: Нижняя панель (Моя рука + Управление микрофоном)
      ===================================================================== */}
      <footer className="sticky bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3.5 backdrop-blur">
        <div className="mx-auto max-w-7xl">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-amber-600">
                Моя рука
              </span>
              <span className="text-xs font-medium text-slate-500">
                {currentPlayer.name}
                {!currentPlayer.isAlive ? ' • Наблюдатель' : ''}
              </span>
            </div>

            {sessionToken && (
              <VoiceController
                roomCode={room.code}
                username={currentPlayer.name}
                sessionToken={sessionToken}
                isAlive={currentPlayer.isAlive}
                gameStatus={room.status}
                onSpeakingChange={setSpeakingNames}
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {TRAIT_KEYS.map((traitKey) => (
              <TraitCardView
                key={traitKey}
                traitKey={traitKey}
                card={currentPlayer.cards[traitKey]}
                canReveal={isMyTurnToReveal}
                isFirstRoundLocked={
                  room.round === 1 && traitKey !== 'profession'
                }
                isLoading={actionLoading}
                onReveal={(key) =>
                  runAction(`/api/rooms/${room.code}/reveal`, {
                    traitKey: key,
                  })
                }
              />
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
