'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, Plus } from 'lucide-react';
import {
  getSavedPlayerName,
  savePlayerName,
  saveSession,
} from '@/lib/storage/session';

export default function HomePage() {
  const router = useRouter();
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [loadingMode, setLoadingMode] = useState<'create' | 'join' | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPlayerName(getSavedPlayerName());
  }, []);

  const handleCreateRoom = async () => {
    const name = playerName.trim();
    if (!name) {
      setError('Сначала введите ваш позывной.');
      return;
    }

    setLoadingMode('create');
    setError(null);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName: name }),
      });
      const data = (await res.json()) as {
        code?: string;
        playerId?: string;
        sessionToken?: string;
        error?: string;
      };

      if (!res.ok || !data.code || !data.playerId || !data.sessionToken) {
        setError(data.error ?? 'Не удалось создать комнату.');
        return;
      }

      savePlayerName(name);
      saveSession(data.code, {
        playerId: data.playerId,
        sessionToken: data.sessionToken,
        playerName: name,
      });

      router.push(`/room/${data.code}`);
    } catch {
      setError('Ошибка соединения с сервером.');
    } finally {
      setLoadingMode(null);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = playerName.trim();
    const code = roomCode.trim().toUpperCase();

    if (!name) {
      setError('Введите ваш позывной.');
      return;
    }
    if (code.length < 4 || code.length > 6) {
      setError('Код комнаты должен содержать от 4 до 6 символов.');
      return;
    }

    setLoadingMode('join');
    setError(null);
    try {
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName: name }),
      });
      const data = (await res.json()) as {
        code?: string;
        playerId?: string;
        sessionToken?: string;
        error?: string;
      };

      if (!res.ok || !data.code || !data.playerId || !data.sessionToken) {
        setError(data.error ?? 'Не удалось войти в комнату.');
        return;
      }

      savePlayerName(name);
      saveSession(data.code, {
        playerId: data.playerId,
        sessionToken: data.sessionToken,
        playerName: name,
      });

      router.push(`/room/${data.code}`);
    } catch {
      setError('Ошибка соединения с сервером.');
    } finally {
      setLoadingMode(null);
    }
  };

  return (
    <main className="bg-grid-subtle flex min-h-screen flex-col items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        className="w-full max-w-[420px] rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.06)] sm:p-8"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-mono text-[11px] font-medium uppercase tracking-widest text-slate-500">
                Протокол выживания
              </span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
              Бункер Онлайн
            </h1>
          </div>
          <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-slate-600">
            4–12 чел.
          </span>
        </div>

        <div className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="player-name"
              className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700"
            >
              <span>Ваш никнейм</span>
              <span className="font-normal text-[11px] text-slate-400">
                сохраняется на устройстве
              </span>
            </label>
            <input
              id="player-name"
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Например: Сталкер"
              maxLength={32}
              autoComplete="nickname"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-colors hover:border-slate-300 focus:border-amber-600 focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50/80 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loadingMode !== null}
            onClick={handleCreateRoom}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98] disabled:opacity-50"
          >
            <Plus className="h-4 w-4 text-amber-400" />
            <span>
              {loadingMode === 'create'
                ? 'Создаём комнату...'
                : 'Создать новую комнату'}
            </span>
          </button>

          <div className="relative flex items-center py-0.5">
            <div className="flex-grow border-t border-slate-200" />
            <span className="mx-3 shrink text-[11px] font-medium uppercase tracking-wider text-slate-400">
              или по коду
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <form onSubmit={handleJoinRoom} className="flex gap-2">
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="BNKR42"
              maxLength={6}
              aria-label="Код комнаты"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-sm font-semibold uppercase tracking-widest text-slate-900 placeholder-slate-400 transition-colors hover:border-slate-300 focus:border-amber-600 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loadingMode !== null}
              className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-all hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50"
            >
              <span>{loadingMode === 'join' ? '...' : 'Войти'}</span>
              <ArrowRight className="h-4 w-4 text-slate-500" />
            </button>
          </form>
        </div>

        <p className="mt-6 border-t border-slate-100 pt-4 text-center text-[11px] text-slate-400">
          Встроенный голосовой чат • Защита закрытых карт
        </p>
      </motion.div>
    </main>
  );
}
